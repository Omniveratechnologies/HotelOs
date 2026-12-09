import { PDFDocument } from "pdfkit";

export function generateSubscriptionInvoicePdf(invoice, hotel) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 45, size: "A4" });
    const chunks = [];
    doc.on("data", (c) => chunks.push(c));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    // Header
    doc
      .fontSize(20)
      .font("Helvetica-Bold")
      .text("HotelOS Subscription Invoice");
    doc.moveDown(0.3);
    doc
      .fontSize(10)
      .font("Helvetica")
      .fillColor("#555555")
      .text(`Invoice No: ${invoice.invoiceNumber}`)
      .text(
        `Date: ${new Date(invoice.createdAt || Date.now()).toLocaleDateString("en-IN")}`,
      )
      .text(`Status: ${invoice.status}`)
      .text(
        `Gateway: ${invoice.gateway}${invoice.cfPaymentId ? ` (Payment ID: ${invoice.cfPaymentId})` : ""}`,
      );

    doc.moveDown(1);
    doc
      .fillColor("#111111")
      .fontSize(12)
      .font("Helvetica-Bold")
      .text("Billed To:");
    doc
      .fontSize(10)
      .font("Helvetica")
      .text(hotel?.name || "Hotel Property")
      .text(`Hotel Code: ${hotel?.hotelCode || "-"}`)
      .text(hotel?.email || "")
      .text(
        [hotel?.address, hotel?.city, hotel?.state, hotel?.pincode]
          .filter(Boolean)
          .join(", "),
      )
      .text(hotel?.gstin ? `GSTIN: ${hotel.gstin}` : "");

    if (invoice.periodStart && invoice.periodEnd) {
      doc.moveDown(0.8);
      doc
        .fontSize(10)
        .text(
          `Billing Period: ${new Date(invoice.periodStart).toLocaleDateString("en-IN")} to ${new Date(invoice.periodEnd).toLocaleDateString("en-IN")}`,
        );
    }

    doc.moveDown(1);
    doc.fontSize(11).font("Helvetica-Bold").text("Line Items");
    doc
      .moveTo(45, doc.y + 4)
      .lineTo(550, doc.y + 4)
      .stroke("#cccccc");
    doc.moveDown(0.6);

    for (const item of invoice.lineItems || []) {
      doc
        .fontSize(10)
        .font("Helvetica")
        .text(`${item.description} (Qty: ${item.quantity})`, 45, doc.y, {
          continued: true,
          width: 380,
        })
        .text(`INR ${Number(item.amount).toFixed(2)}`, { align: "right" });
      doc.moveDown(0.3);
    }

    doc.moveDown(0.5);
    doc.moveTo(45, doc.y).lineTo(550, doc.y).stroke("#cccccc");
    doc.moveDown(0.6);

    const addTotalRow = (label, value, bold = false) => {
      doc
        .fontSize(10)
        .font(bold ? "Helvetica-Bold" : "Helvetica")
        .text(label, 330, doc.y, { continued: true, width: 120 })
        .text(`INR ${Number(value).toFixed(2)}`, { align: "right" });
      doc.moveDown(0.25);
    };

    addTotalRow("Subtotal", invoice.subtotal);
    if (invoice.discountAmount > 0) {
      addTotalRow(
        `Discount${invoice.offerCode ? ` (${invoice.offerCode})` : ""}`,
        -invoice.discountAmount,
      );
    }
    addTotalRow(`GST (${invoice.gstPercent || 18}%)`, invoice.gstAmount);
    addTotalRow("Total Amount", invoice.totalAmount, true);

    if (invoice.deviceSummary) {
      doc.moveDown(1);
      doc
        .fontSize(10)
        .font("Helvetica-Bold")
        .text("Included Devices / Hardware Scope:");
      doc.font("Helvetica").text(invoice.deviceSummary);
    }

    doc.moveDown(1.2);
    doc
      .fontSize(8.5)
      .fillColor("#666666")
      .text(
        invoice.taxAndThirdPartyNotes ||
          "Software subscription totals exclude third-party charges (SMS, WhatsApp, payment gateway, OTA). Taxes applied as per law.",
      );

    doc.end();
  });
}
