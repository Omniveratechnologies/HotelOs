import Counter from "#/modules/bookings/models/Counter.js";

/**
 * Allocate the next subscription invoice number. Uses an atomic counter so
 * concurrent creates can never produce duplicate numbers (the countDocuments()
 * + 1 approach was racy).
 */
export async function generateSubscriptionInvoiceNumber() {
  const year = new Date().getFullYear();
  const scope = `subscription-invoice:${year}`;
  const counter = await Counter.findOneAndUpdate(
    { scope },
    { $inc: { seq: 1 } },
    { upsert: true, new: true },
  );
  return `INV-SUB-${year}-${String(counter.seq).padStart(5, "0")}`;
}
