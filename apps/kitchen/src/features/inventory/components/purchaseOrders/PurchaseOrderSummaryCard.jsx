const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
  }).format(Number(amount) || 0);

const PurchaseOrderSummaryCard = ({
  po,
  onSend,
  onConfirm,
  onCancel,
  onReceiveStock,
  onMarkAsReceived,
}) => {
  const items = po?.items ?? [];

  const subtotal = Number(po?.subtotal ?? 0);
  const taxPercentage = Number(po?.taxPercentage ?? 0);
  const taxAmount = Number(po?.taxAmount ?? 0);
  const totalAmount = Number(po?.totalAmount ?? 0);

  const amountReceived = items.reduce((sum, item) => {
    const received = Number(item.receivedQuantity ?? 0);
    const unitCost = Number(item.unitCost ?? 0);
    return sum + received * unitCost;
  }, 0);

  const pendingAmount = Math.max(totalAmount - amountReceived, 0);

  const allowed = po?.allowedActions ?? [];

  return (
    <aside className="bg-slate border-surface-200/70 h-fit w-full rounded-xl border p-5 shadow-sm">
      <h2 className="text-brand-900 text-base font-semibold">Order Summary</h2>

      <div className="mt-5 space-y-4">
        <div className="flex items-center justify-between text-sm">
          <span className="text-surface-600">Subtotal</span>
          <span className="text-surface-600 font-medium">
            {formatCurrency(subtotal)}
          </span>
        </div>

        <div className="flex items-center justify-between text-sm">
          <span className="text-surface-600">Tax ({taxPercentage}%)</span>
          <span className="text-surface-600 font-medium">
            {formatCurrency(taxAmount)}
          </span>
        </div>

        <div className="border-surface-200/70 flex items-center justify-between border-b pb-4 text-sm">
          <span className="text-surface-600">Total Amount</span>
          <span className="text-primary-600 font-semibold">
            {formatCurrency(totalAmount)}
          </span>
        </div>

        <div className="flex items-center justify-between text-sm">
          <span className="text-surface-600">Amount Received</span>
          <span className="text-surface-600 font-medium">
            {formatCurrency(amountReceived)}
          </span>
        </div>

        <div className="flex items-center justify-between text-sm">
          <span className="text-surface-600">Pending Amount</span>
          <span className="font-semibold text-red-500">
            {formatCurrency(pendingAmount)}
          </span>
        </div>
      </div>

      <div className="border-surface-200/70 mt-6 border-t pt-5">
        <h3 className="text-surface-600 text-sm font-semibold">
          Quick Actions
        </h3>

        <div className="mt-4 space-y-3">
          {allowed.includes("send") && (
            <button
              type="button"
              onClick={onSend}
              className="text-brand-900 w-full rounded-lg bg-blue-600 px-4 py-3 text-sm font-medium transition hover:bg-blue-700"
            >
              Send to Supplier
            </button>
          )}

          {allowed.includes("confirm") && (
            <button
              type="button"
              onClick={onConfirm}
              className="text-brand-900 w-full rounded-lg bg-indigo-600 px-4 py-3 text-sm font-medium transition hover:bg-indigo-700"
            >
              Mark as Confirmed
            </button>
          )}

          {allowed.includes("receive") && (
            <button
              type="button"
              onClick={onReceiveStock}
              className="hover:bg-white-700 bg-primary-500 text-brand-900 w-full rounded-lg px-4 py-3 text-sm font-medium transition"
            >
              Receive Stock
            </button>
          )}

          {allowed.includes("receiveAll") && (
            <button
              type="button"
              onClick={onMarkAsReceived}
              className="bg-slate border-surface-200 text-surface-600 hover:bg-background-100 w-full rounded-lg border px-4 py-3 text-sm font-medium transition"
            >
              Mark as Received
            </button>
          )}

          {allowed.includes("cancel") && (
            <button
              type="button"
              onClick={onCancel}
              className="w-full rounded-lg border border-red-800 px-4 py-3 text-sm font-medium text-red-500 transition hover:bg-rose-50/40"
            >
              Cancel PO
            </button>
          )}

          {allowed.length === 0 && (
            <p className="text-surface-600 text-center text-xs">
              No actions available — this order is {po?.status?.toLowerCase()}.
            </p>
          )}
        </div>
      </div>
    </aside>
  );
};

export default PurchaseOrderSummaryCard;
