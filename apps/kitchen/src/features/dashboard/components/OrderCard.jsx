import { motion } from "framer-motion";
import Actions from "@/features/orders/utils/orderActions.js";

const borderColors = {
  NEW: "border-l-yellow-600",
  PREPARING: "border-l-yellow-600",
  READY: "border-l-yellow-600",
  "OUT FOR DELIVERY": "border-l-yellow-600",
  REJECTED: "border-l-red-600",
};

const OrderCard = ({ order, updateStatus }) => {
  const actions = Actions[order.status];

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.25 }}
      whileHover={{ scale: 1.01 }}
      className={`border-surface-200 border bg-white ${borderColors[order.status]} flex h-[45vh] max-h-[500px] min-h-[320px] flex-col overflow-hidden rounded-md border-l-4 shadow-md`}
    >
      <div
        className="mb-4 h-px"
        style={{
          background:
            "repeating-linear-gradient(to right, #555 0 6px, transparent 6px 14px)",
        }}
      ></div>
      <div className="border-surface-200 flex items-center justify-between border-b px-3 py-2">
        <div>
          <h2 className="text-brand-900 text-lg font-bold tracking-wide">
            {order.locationLabel}
          </h2>
        </div>

        <div className="text-right">
          <p className="text-surface-600 text-xs">{order.age}</p>
        </div>
      </div>

      <div className="flex-1 px-3 py-3">
        <p className="text-surface-600 mb-2 text-xs tracking-widest uppercase">
          Items
        </p>

        <div className="space-y-1">
          {order.items.map((item) => (
            <p key={item._id} className="text-surface-600 truncate text-sm">
              • {item.name} × {item.quantity}
            </p>
          ))}

          <p className="text-surface-600 text-[11px] tracking-widest uppercase">
            Payment : {order.paymentMethod}
          </p>
        </div>
      </div>

      {(actions?.buttons?.length > 0 || order.status === "REJECTED") && (
        <div className="border-surface-200 border-t p-2">
          {actions?.buttons?.length > 0 && (
            <div
              className={`grid gap-2 ${
                actions.buttons.length === 2 ? "grid-cols-2" : "grid-cols-1"
              }`}
            >
              {actions.buttons.map((button) => (
                <button
                  key={button.label}
                  onClick={() => updateStatus(order._id, button.nextStatus)}
                  className={`rounded py-2 text-xs font-bold transition ${button.className}`}
                >
                  {button.label}
                </button>
              ))}
            </div>
          )}

          {order.status === "REJECTED" && (
            <div className="rounded bg-red-900 py-2 text-center text-sm font-bold text-rose-600">
              REJECTED
            </div>
          )}
        </div>
      )}
    </motion.div>
  );
};

export default OrderCard;
