import {
  Pencil as FiEdit2,
  Eye as FiEye,
  Trash2 as FiTrash2,
} from "lucide-react";
import Table from "@/components/ui/Table";
import StatusBadge from "@/components/ui/StatusBadge";
import { EMPTY_ARRAY } from "@/constants/defaults.js";

const OrdersTable = ({
  orders = EMPTY_ARRAY,
  onEdit,
  onDelete,
  onView,
  showActions = true,
}) => {
  const columns = [
    {
      key: "orderNumber",
      label: "#",
      render: (order) => (
        <span className="text-brand-900 font-medium">
          {order.orderNumber || "-"}
        </span>
      ),
    },

    {
      key: "createdAt",
      label: "Date & Time",
      render: (order) => {
        if (!order.createdAt) return "-";

        return (
          <span className="text-surface-600">
            {new Date(order.createdAt).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </span>
        );
      },
    },

    {
      key: "locationLabel",
      label: "Room",
      render: (order) => (
        <span className="text-surface-600">{order.locationLabel || "-"}</span>
      ),
    },

    {
      key: "guestId",
      label: "Guest Name",
      render: (order) => (
        <span className="text-surface-600">{order.guestName || "-"}</span>
      ),
    },

    {
      key: "items",
      label: "Menu Items",
      render: (order) => (
        <div>
          <p className="text-brand-900 font-medium">{order.foodItem || "-"}</p>

          <p className="text-surface-600 mt-0.5 text-[10px]">
            Qty: {order.quantity || 0}
          </p>
        </div>
      ),
    },

    {
      key: "totalAmount",
      label: "Total Amount",
      render: (order) => (
        <span className="text-primary-600 font-medium">
          ₹{order.totalAmount ?? 0}
        </span>
      ),
    },

    {
      key: "paymentStatus",
      label: "Payment Method",
      render: (order) => (
        <span
          className={`text-xs font-medium ${
            order.paymentStatus === "PAID"
              ? "text-primary-600"
              : "text-primary-600"
          }`}
        >
          {order.paymentStatus || "-"}
        </span>
      ),
    },

    {
      key: "status",
      label: "Status",
      render: (order) => <StatusBadge status={order.status} />,
    },

    ...(showActions
      ? [
          {
            key: "actions",
            label: "Actions",
            render: (order) => (
              <div className="flex items-center gap-2">
                {onView && (
                  <button
                    type="button"
                    onClick={() => onView(order)}
                    className="text-surface-600 hover:bg-background-100 hover:text-brand-700 rounded-md transition"
                    title="View"
                  >
                    <FiEye size={15} />
                  </button>
                )}
                {onEdit && (
                  <button
                    type="button"
                    onClick={() => onEdit(order)}
                    className="text-surface-600 rounded-md transition hover:bg-blue-400/10"
                    title="Edit"
                  >
                    <FiEdit2 size={15} />
                  </button>
                )}

                {onDelete && (
                  <button
                    type="button"
                    onClick={() => onDelete(order._id)}
                    className="text-surface-600 hover:bg-background-100 rounded-md transition hover:text-rose-600"
                    title="Delete"
                  >
                    <FiTrash2 size={15} />
                  </button>
                )}
              </div>
            ),
          },
        ]
      : []),
  ];

  return (
    <Table columns={columns} data={orders} emptyMessage="No orders found" />
  );
};

export default OrdersTable;
