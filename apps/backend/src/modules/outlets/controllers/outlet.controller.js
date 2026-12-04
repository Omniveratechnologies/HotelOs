import Outlet from "../models/Outlet.js";
import { getHotelEntitlements } from "#/modules/subscriptions/services/entitlement.service.js";

export async function listOutlets(req, res, next) {
  try {
    const hotelId = req.user.hotelId;
    const outlets = await Outlet.find({ hotelId })
      .sort({ createdAt: 1 })
      .lean();
    res.json({ outlets });
  } catch (err) {
    next(err);
  }
}

export async function getOutlet(req, res, next) {
  try {
    const outlet = await Outlet.findOne({
      _id: req.params.outletId,
      hotelId: req.user.hotelId,
    }).lean();
    if (!outlet) return res.status(404).json({ message: "Outlet not found" });
    res.json({ outlet });
  } catch (err) {
    next(err);
  }
}

export async function createOutlet(req, res, next) {
  try {
    const hotelId = req.user.hotelId;
    const { name, code, type, description, isActive } = req.validated.body;
    const generatedCode =
      code?.toUpperCase() ||
      name
        .replace(/[^A-Za-z0-9]/g, "")
        .slice(0, 6)
        .toUpperCase() +
        "_" +
        String(Date.now()).slice(-3);

    const outlet = await Outlet.create({
      hotelId,
      name,
      code: generatedCode,
      type,
      description,
      isActive,
    });
    res.status(201).json({ outlet });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: "Outlet code already exists" });
    }
    next(err);
  }
}

export async function updateOutlet(req, res, next) {
  try {
    // Reactivating an outlet consumes a plan slot, so re-check the limit.
    if (req.validated.body.isActive === true) {
      const entitlements = await getHotelEntitlements(req.user.hotelId);
      if (
        entitlements?.limits?.maxOutlets !== null &&
        entitlements?.limits?.maxOutlets !== undefined &&
        entitlements.usage.outlets >= entitlements.limits.maxOutlets
      ) {
        return res.status(403).json({
          code: "PLAN_LIMIT_REACHED",
          message: `Plan limit reached: ${entitlements.usage.outlets}/${entitlements.limits.maxOutlets} outlets used.`,
        });
      }
    }
    const outlet = await Outlet.findOneAndUpdate(
      { _id: req.params.outletId, hotelId: req.user.hotelId },
      { $set: req.validated.body },
      { new: true, runValidators: true },
    ).lean();
    if (!outlet) return res.status(404).json({ message: "Outlet not found" });
    res.json({ outlet });
  } catch (err) {
    next(err);
  }
}

export async function deleteOutlet(req, res, next) {
  try {
    const outlet = await Outlet.findOneAndDelete({
      _id: req.params.outletId,
      hotelId: req.user.hotelId,
    });
    if (!outlet) return res.status(404).json({ message: "Outlet not found" });
    res.json({ message: "Outlet deleted" });
  } catch (err) {
    next(err);
  }
}
