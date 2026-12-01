import { motion } from "framer-motion";
import { Button } from "@hotelos/ui/components";
import { getOrderActions } from "@/features/orders/utils/orderActions.js";
import {
  getOrderedFrom,
  OrderItemThumb,
} from "@/features/orders/components/OrderDetails.jsx";

export const DUE_AFTER_MINUTES = 30;

export function isOrderDue(order) {
  if (!order?.createdAt) return false;
  const minutes = (Date.now() - new Date(order.createdAt).getTime()) / 60000;
  return minutes >= DUE_AFTER_MINUTES;
}

const borderColors = {
  NEW: "border-l-slate-400",
  PREPARING: "border-l-primary-500",
  READY: "border-l-emerald-600",
  "OUT FOR DELIVERY": "border-l-blue-600",
  REJECTED: "border-l-rose-600",
  CANCELLED: "border-l-rose-500",
  DELIVERED: "border-l-emerald-700",
};

const OrderCard = ({ order, onAction, onView }) => {
  const actions = getOrderActions(order.status);
  const due = isOrderDue(order);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      whileHover={{ scale: 1.005 }}
      className={`border-surface-200 flex flex-col overflow-hidden rounded-xl border border-l-4 bg-white shadow-2xs ${borderColors[order.status] || "border-l-slate-300"}`}
    >
      <div className="border-surface-200 flex items-start justify-between gap-2 border-b px-3 py-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-brand-900 truncate text-sm font-semibold">
              {order.locationLabel}
            </h3>
            {due && (
              <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                DUE
              </span>
            )}
          </div>
          <p className="text-surface-600 truncate text-[11px]">
            {getOrderedFrom(order)}
          </p>
        </div>
        <span className="text-surface-600 shrink-0 text-xs">{order.age}</span>
      </div>

      <div className="flex-1 px-3 py-2">
        <div className="space-y-1.5">
          {(order.items || []).map((item, index) => (
            <div key={item._id || index} className="flex items-center gap-2">
              <OrderItemThumb item={item} size={28} />
              <span className="text-brand-900 min-w-0 flex-1 truncate text-xs">
                {item.name}
              </span>
              <span className="text-surface-600 shrink-0 text-xs">
                ×{item.quantity ?? 1}
              </span>
            </div>
          ))}
        </div>
        <p className="text-surface-600 mt-2 text-[11px]">
          Payment: {order.paymentMethod} · ₹{order.totalAmount ?? 0}
        </p>
      </div>

      <div className="border-surface-200 flex flex-wrap gap-1.5 border-t p-2">
        <Button variant="ghost" size="sm" onClick={() => onView?.(order)}>
          View
        </Button>
        {actions.map((action) => (
          <Button
            key={action.nextStatus}
            variant={action.variant}
            size="sm"
            onClick={() => onAction?.(order, action)}
          >
            {action.label}
          </Button>
        ))}
      </div>
    </motion.div>
  );
};

export default OrderCard;
