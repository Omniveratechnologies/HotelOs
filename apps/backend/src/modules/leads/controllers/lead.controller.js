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

export async function listLeads(req, res, next) {
  try {
    const { status, source, search } = req.validated.query;
    const filter = {};
    if (status) filter.status = status;
    if (source) filter.source = source;
    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.$or = [
        { name: { $regex: escaped, $options: "i" } },
        { email: { $regex: escaped, $options: "i" } },
        { phone: { $regex: escaped, $options: "i" } },
      ];
    }
    const leads = await Lead.find(filter)
      .sort({ createdAt: -1 })
      .limit(300)
      .lean();
    res.json({ leads });
  } catch (err) {
    next(err);
  }
}

export async function updateLead(req, res, next) {
  try {
    const body = { ...req.validated.body };
    if (body.status === "CONVERTED") body.convertedAt = new Date();
    const lead = await Lead.findByIdAndUpdate(
      req.params.leadId,
      { $set: body },
      { new: true, runValidators: true },
    ).lean();
    if (!lead) return res.status(404).json({ message: "Lead not found" });
    res.json({ lead });
  } catch (err) {
    next(err);
  }
}
