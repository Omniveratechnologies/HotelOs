// Rate plan CRUD + manual rate sync to Aiosell. Rate changes re-push via
// aiosellSyncRates as a non-blocking side effect (same pattern as inventory).
import RatePlan from "../models/RatePlan.js";
import RoomType from "#/modules/room-types/models/RoomType.js";
import { ratePlanDTO } from "../dto/ratePlan.dto.js";
import { aiosellSyncRates } from "#/shared/services/inventory.service.js";
import { deriveRatePlanCode } from "@hotelos/utils";
import {
  KIND_RATE_PLAN,
  getRoomTypeStatus,
  resolveChannelStatus,
} from "#/modules/channel-manager/approvals/approval.service.js";
import {
  recordApprovalChange,
  detectMappingChange,
  updateEntitySyncStatus,
  CHANNEL_RATE_PLAN_FIELDS,
} from "#/modules/channel-manager/approvals/approval-helpers.js";

import logger from "#/utils/logger.js";

// =====================================================
// ENTERPRISE-ONLY REVENUE & YIELD INSIGHTS
// =====================================================

export const getYieldInsights = async (req, res) => {
  try {
    const plans = await RatePlan.find({ hotelId: req.user.hotelId })
      .select("rate")
      .lean();
    const rates = plans
      .map((p) => Number(p.rate))
      .filter((r) => Number.isFinite(r) && r > 0);
    const averageRate = rates.length
      ? Number((rates.reduce((a, b) => a + b, 0) / rates.length).toFixed(2))
      : 0;

    return res.status(200).json({
      success: true,
      data: {
        ratePlanCount: plans.length,
        minRate: rates.length ? Math.min(...rates) : 0,
        maxRate: rates.length ? Math.max(...rates) : 0,
        averageRate,
        recommendation: averageRate
          ? "Review low-occupancy rate plans and test a controlled yield adjustment."
          : "Create rate plans to unlock yield recommendations.",
      },
    });
  } catch (error) {
    logger.error(error, "Get Yield Insights Error");
    return res.status(500).json({
      success: false,
      message: "Failed to compute yield insights",
    });
  }
};

// =====================================================
// GET ALL RATE PLANS (hotel-scoped)
// =====================================================

export const getRatePlans = async (req, res) => {
  try {
    const ratePlans = await RatePlan.find({
      hotelId: req.user.hotelId,
    }).sort({ ratePlanCode: 1 });

    return res.status(200).json({
      success: true,
      message: "Rate plans fetched successfully",
      data: ratePlans.map(ratePlanDTO),
    });
  } catch (error) {
    logger.error(error, "Get Rate Plans Error");

    return res.status(500).json({
      success: false,
      message: "Failed to fetch rate plans",
    });
  }
};

// =====================================================
// CREATE RATE PLAN
// =====================================================

export const createRatePlan = async (req, res) => {
  try {
    const { name, ratePlanCode, roomCode, rate, occupancy, mealPlan } =
      req.validated.body;

    const roomCodeValue = roomCode.trim().toLowerCase();
    // The room code identifies the room TYPE — every rate plan belongs to a
    // locally-mirrored RoomType, so the label follows the type's name.
    const roomTypeDoc = await RoomType.findOne({
      hotelId: req.user.hotelId,
      roomCode: roomCodeValue,
    });
    if (!roomTypeDoc) {
      return res.status(400).json({
        success: false,
        message: `Room type "${roomCodeValue}" not found — add it under Room Types first`,
      });
    }
    const roomTypeLabel = roomTypeDoc.name;

    // The Aiosell rate plan code is constructive (room + occupancy + meal plan);
    // clients may omit it and we build it here.
    const code = ratePlanCode?.trim()
      ? ratePlanCode.trim().toLowerCase()
      : deriveRatePlanCode(roomCodeValue, occupancy, mealPlan);
    // A rate plan can only be pushed once BOTH its room type and its own
    // ratePlanCode exist in Aiosell (both are created manually + approved).
    const codeStatus = await resolveChannelStatus(
      req.user.hotelId,
      KIND_RATE_PLAN,
      code,
    );
    const roomStatus = await getRoomTypeStatus(req.user.hotelId, roomCodeValue);
    const channelSyncStatus =
      codeStatus === "completed" && roomStatus === "completed"
        ? "completed"
        : "under_review";

    const ratePlan = await RatePlan.create({
      name: name.trim(),
      ratePlanCode: code,
      roomCode: roomCodeValue,
      roomType: roomTypeLabel,
      rate,
      occupancy,
      mealPlan: mealPlan || "EP",
      channelSyncStatus,
      hotelId: req.user.hotelId,
    });

    // Record an under-review change request so super-admin can verify after
    // creating the rate plan manually in Aiosell. No automatic push — the
    // manual flow owns the property.
    await recordApprovalChange(req.user.hotelId, KIND_RATE_PLAN, code, {
      requestedBy: req.user.id,
      before: null,
      after: {
        name: ratePlan.name,
        ratePlanCode: code,
        roomCode: roomCodeValue,
        roomType: roomTypeLabel,
        occupancy,
        mealPlan: mealPlan || "EP",
        rate,
      },
    });

    return res.status(201).json({
      success: true,
      message: "Rate plan created successfully",
      data: ratePlanDTO(ratePlan),
    });
  } catch (error) {
    logger.error(error, "Create Rate Plan Error");

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "A rate plan with this code already exists in your hotel",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to create rate plan",
    });
  }
};

// =====================================================
// UPDATE RATE PLAN
// =====================================================

export const updateRatePlan = async (req, res) => {
  try {
    const { id } = req.validated.params;
    const {
      name,
      ratePlanCode,
      roomCode,
      roomType,
      rate,
      occupancy,
      mealPlan,
      isActive,
    } = req.validated.body;

    const allowedUpdates = {};

    if (name !== undefined) {
      allowedUpdates.name = name.trim();
    }

    if (ratePlanCode !== undefined) {
      allowedUpdates.ratePlanCode = ratePlanCode.trim().toLowerCase();
    }

    if (roomCode !== undefined) {
      const nextCode = String(roomCode).trim().toLowerCase();

      if (!nextCode) {
        return res.status(400).json({
          success: false,
          message: "Room code cannot be empty",
        });
      }

      const current = await RatePlan.findOne({
        _id: id,
        hotelId: req.user.hotelId,
      });

      if (current && current.roomCode === nextCode) {
        // Code unchanged — nothing to re-map.
        allowedUpdates.roomCode = nextCode;
      } else {
        const roomTypeDoc = await RoomType.findOne({
          hotelId: req.user.hotelId,
          roomCode: nextCode,
        });
        if (!roomTypeDoc) {
          return res.status(400).json({
            success: false,
            message: `Room type "${nextCode}" not found — add it under Room Types first`,
          });
        }
        allowedUpdates.roomCode = nextCode;
        allowedUpdates.roomType = roomTypeDoc.name;
      }
    }

    if (roomType !== undefined) {
      allowedUpdates.roomType = roomType;
    }

    if (rate !== undefined) {
      allowedUpdates.rate = rate;
    }

    if (occupancy !== undefined) {
      allowedUpdates.occupancy = occupancy;
    }

    if (mealPlan !== undefined) {
      allowedUpdates.mealPlan = mealPlan;
    }

    if (isActive !== undefined) {
      allowedUpdates.isActive = Boolean(isActive);
    }

    const previousPlan = CHANNEL_RATE_PLAN_FIELDS.some(
      (field) => allowedUpdates[field] !== undefined,
    )
      ? await RatePlan.findOne({
          _id: id,
          hotelId: req.user.hotelId,
        })
      : null;

    const ratePlan = await RatePlan.findOneAndUpdate(
      {
        _id: id,
        hotelId: req.user.hotelId,
      },
      allowedUpdates,
      {
        new: true,
        runValidators: true,
      },
    );

    if (!ratePlan) {
      return res.status(404).json({
        success: false,
        message: "Rate plan not found",
      });
    }

    // Any edit to the Aiosell mapping/config re-opens the request to
    // "under_review" — super-admin re-verifies the change in Aiosell.
    if (previousPlan) {
      const { changed, before, after } = detectMappingChange(
        previousPlan,
        ratePlan,
        CHANNEL_RATE_PLAN_FIELDS,
      );

      if (changed) {
        const approval = await recordApprovalChange(
          req.user.hotelId,
          KIND_RATE_PLAN,
          ratePlan.ratePlanCode,
          {
            requestedBy: req.user.id,
            before,
            after,
          },
        );

        updateEntitySyncStatus(ratePlan, approval);
        await ratePlan.save();
      }
    }

    return res.status(200).json({
      success: true,
      message: "Rate plan updated successfully",
      data: ratePlanDTO(ratePlan),
    });
  } catch (error) {
    logger.error(error, "Update Rate Plan Error");

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "A rate plan with this code already exists in your hotel",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to update rate plan",
    });
  }
};

// =====================================================
// DELETE RATE PLAN
// =====================================================

export const deleteRatePlan = async (req, res) => {
  try {
    const { id } = req.validated.params;
    const ratePlan = await RatePlan.findOneAndDelete({
      _id: id,
      hotelId: req.user.hotelId,
    });

    if (!ratePlan) {
      return res.status(404).json({
        success: false,
        message: "Rate plan not found",
      });
    }

    // =================================================
    // SYNC RATES TO AIOSELL (non-critical side effect)
    // =================================================

    try {
      await aiosellSyncRates(req.user.hotelId);
    } catch (syncError) {
      logger.error(syncError, "Rate sync after rate plan deletion failed");
    }

    return res.status(200).json({
      success: true,
      message: "Rate plan deleted successfully",
    });
  } catch (error) {
    logger.error(error, "Delete Rate Plan Error");

    return res.status(500).json({
      success: false,
      message: "Failed to delete rate plan",
    });
  }
};

// =====================================================
// SYNC ALL RATES TO AIOSELL (manual trigger)
// =====================================================

export const syncAllRates = async (req, res) => {
  try {
    const { startDate, endDate } = req.validated.body || {};

    const result = await aiosellSyncRates(req.user.hotelId, startDate, endDate);

    if (!result.ok) {
      return res.status(400).json({
        success: false,
        message: result.error || "Failed to sync rates",
      });
    }

    return res.status(200).json({
      success: true,
      message: `Rates synced to Aiosell successfully (${startDate || "today"} to ${endDate || "+30 days"})`,
      data: result.data || null,
    });
  } catch (error) {
    logger.error(error, "Sync All Rates Error");

    return res.status(500).json({
      success: false,
      message: error.message || "Failed to sync rates",
    });
  }
};
