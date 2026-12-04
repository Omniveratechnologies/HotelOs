import Lead from "../models/Lead.js";
import logger from "#/utils/logger.js";

export async function createLead(req, res, next) {
  try {
    const lead = await Lead.create(req.validated.body);
    logger.info(
      { leadId: lead._id, planCode: lead.planCode },
      "New marketing lead captured",
    );
    res.status(201).json({ success: true, data: { id: lead._id } });
  } catch (err) {
    next(err);
  }
}
