import { X as FiX } from "lucide-react";
import StatusBadge from "@/components/ui/StatusBadge";

const ViewOrderModal = ({ isOpen, onClose, order }) => {
  if (!isOpen || !order) return null;

  const details = [
    {
      label: "Order ID",
      value: order.orderNumber || "-",
    },
    {
      label: "Guest Name",
      value: order.guestName || "-",
    },
    {
      label: "Room Number",
      value: order.locationLabel || "-",
    },
    {
      label: "Food Item",
      value: order.foodItem || "-",
    },
    {
      label: "Quantity",
      value: order.quantity || 0,
    },
    {
      label: "Payment",
      value: order.paymentStatus || "-",
    },
    {
      label: "Order Time",
      value: order.createdAt
        ? new Date(order.createdAt).toLocaleString([], {
            dateStyle: "medium",
            timeStyle: "short",
          })
        : "-",
    },
  ];

  return (
    <div
      className="bg-background-100/30 fixed inset-0 z-[100] flex items-center justify-center px-4"
      onClick={onClose}
    >
      <div
        className="border-surface-200 bg-background-100 w-full max-w-lg rounded-xl border shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="border-surface-200 flex items-center justify-between border-b px-5 py-4">
          <div>
            <h2 className="text-brand-900 text-base font-semibold">
              Order Details
            </h2>

            <p className="text-surface-600 mt-1 text-xs">
              View complete order information
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="text-surface-600 hover:bg-background-100 hover:text-brand-900 flex h-8 w-8 items-center justify-center rounded-lg transition"
          >
            <FiX size={18} />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2">
          {details.map((detail) => (
            <div key={detail.label}>
              <p className="text-surface-600 mb-1 text-[11px] font-medium tracking-wide uppercase">
                {detail.label}
              </p>

              <p className="text-brand-900 text-sm">{detail.value}</p>
            </div>
          ))}

          <div>
            <p className="text-surface-600 mb-1 text-[11px] font-medium tracking-wide uppercase">
              Status
            </p>

            <StatusBadge status={order.status} />
          </div>
        </div>

        <div className="border-surface-200 flex justify-end border-t px-5 py-4">
          <button
            type="button"
            onClick={onClose}
            className="border-surface-200 text-surface-600 hover:bg-background-100 hover:text-brand-900 rounded-lg border px-4 py-2 text-xs font-medium transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default ViewOrderModal;
