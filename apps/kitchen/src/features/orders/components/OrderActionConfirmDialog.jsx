import { useEffect, useState } from "react";
import { Button, Modal } from "@hotelos/ui/components";
import {
  getDefaultReason,
  getReasonSuggestions,
} from "@/features/orders/utils/reasonSuggestions.js";
import OrderDetails from "./OrderDetails.jsx";

export default function OrderActionConfirmDialog({
  pending,
  onClose,
  onConfirm,
}) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (pending) {
      setReason(getDefaultReason(pending.action.nextStatus));
      setError("");
    }
  }, [pending]);

  if (!pending) return null;

  const { order, action } = pending;

  const handleConfirm = () => {
    const value = reason.trim();
    if (value.length < 3) {
      setError("Please enter a reason (at least 3 characters).");
      return;
    }
    onConfirm(order._id, action.nextStatus, value);
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={action.confirmTitle}
      subtitle={`${order.locationLabel} → ${action.nextStatus.replaceAll("_", " ")}`}
      maxWidth="2xl"
    >
      <div className="space-y-4">
        <OrderDetails order={order} compact />

        <div>
          <label
            htmlFor="order-action-reason"
            className="text-brand-900 mb-1.5 block text-sm font-medium"
          >
            Reason <span className="text-rose-600">*</span>
          </label>
          <div className="mb-2 flex flex-wrap gap-1.5">
            {getReasonSuggestions(action.nextStatus).map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                onClick={() => {
                  setReason(suggestion);
                  setError("");
                }}
                className={`rounded-full border px-2.5 py-1 text-xs transition ${
                  reason === suggestion
                    ? "border-primary-500 bg-primary-50 text-primary-700"
                    : "border-surface-200 text-surface-600 hover:border-primary-300 hover:text-brand-900 bg-white"
                }`}
              >
                {suggestion}
              </button>
            ))}
          </div>
          <textarea
            id="order-action-reason"
            rows={3}
            value={reason}
            onChange={(event) => {
              setReason(event.target.value);
              setError("");
            }}
            placeholder="Enter the reason for this status change"
            className="border-surface-200 text-brand-900 placeholder:text-surface-500 focus:border-primary-400 focus:ring-primary-400 w-full rounded-lg border bg-white px-3 py-2 text-sm outline-none focus:ring-1"
          />
          {error && (
            <p role="alert" className="mt-1 text-xs text-rose-600">
              {error}
            </p>
          )}
        </div>

        <div className="border-surface-200 flex justify-end gap-2 border-t pt-4">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button variant={action.variant} onClick={handleConfirm}>
            Confirm {action.label}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
