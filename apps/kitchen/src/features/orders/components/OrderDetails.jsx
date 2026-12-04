import KitchenStatusChip from "@/components/KitchenStatusChip.jsx";

export function OrderItemThumb({ item, size = 40 }) {
  const src = item?.image || item?.images?.[0];
  if (!src) {
    return (
      <div
        className="bg-background-100 text-surface-600 flex shrink-0 items-center justify-center rounded-lg text-[10px]"
        style={{ width: size, height: size }}
      >
        IMG
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={item?.name || "Item"}
      width={size}
      height={size}
      loading="lazy"
      onError={(event) => {
        event.currentTarget.style.display = "none";
      }}
      className="border-surface-200 shrink-0 rounded-lg border object-cover"
      style={{ width: size, height: size }}
    />
  );
}

export function getOrderedFrom(order) {
  return order?.orderedFrom || order?.locationLabel || "Counter";
}

export default function OrderDetails({ order, compact = false }) {
  if (!order) return null;

  return (
    <div className={`space-y-4 ${compact ? "text-xs" : "text-sm"}`}>
      <div className="border-surface-200 bg-background-50 rounded-xl border p-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="text-primary-600 text-xs font-semibold tracking-wider uppercase">
              Ordered from
            </p>
            <p className="text-brand-900 font-medium">
              {getOrderedFrom(order)}
            </p>
          </div>
          <KitchenStatusChip status={order.status} />
        </div>
        <div className="text-surface-600 mt-2 flex flex-wrap gap-4 text-xs">
          <span>Age: {order.age}</span>
          <span>Payment: {order.paymentMethod}</span>
          <span>Total: ₹{order.totalAmount ?? 0}</span>
        </div>
      </div>

      <div>
        <p className="text-surface-600 mb-2 text-xs font-semibold tracking-wider uppercase">
          Items
        </p>
        <ul className="divide-surface-200 border-surface-200 divide-y rounded-xl border bg-white">
          {(order.items || []).map((item, index) => (
            <li
              key={item._id || index}
              className="flex items-center gap-3 p-2.5"
            >
              <OrderItemThumb item={item} size={compact ? 36 : 48} />
              <div className="min-w-0 flex-1">
                <p className="text-brand-900 truncate font-medium">
                  {item.name}
                </p>
                <p className="text-surface-600 text-xs">
                  Qty {item.quantity ?? 1} · ₹{item.price ?? 0}
                </p>
              </div>
            </li>
          ))}
          {(order.items || []).length === 0 && (
            <li className="text-surface-600 p-3">No items recorded.</li>
          )}
        </ul>
      </div>

      {order.statusReason && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
          <span className="font-semibold">Reason: </span>
          {order.statusReason}
        </div>
      )}
    </div>
  );
}
