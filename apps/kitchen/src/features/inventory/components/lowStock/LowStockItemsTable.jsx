import { Eye as FiEye, ShoppingCart as FiShoppingCart } from "lucide-react";
import Table from "@/components/ui/Table.jsx";
import { EMPTY_ARRAY } from "@/constants/defaults.js";

const LowStockTable = ({
  items = EMPTY_ARRAY,
  onReorder,
  onView,
  selectedIds = EMPTY_ARRAY,
  onToggleItem,
}) => {
  const columns = [
    {
      key: "select",
      label: "",
      render: (row) => (
        <input
          type="checkbox"
          checked={selectedIds.includes(row._id)}
          onChange={() => onToggleItem(row._id)}
          className="h-4 w-4 cursor-pointer accent-emerald-400"
        />
      ),
    },

    {
      key: "serialNumber",
      label: "#",
      render: (_, index) => index + 1,
    },
    {
      key: "name",
      label: "Item",
    },
    {
      key: "category",
      label: "Category",
    },
    {
      key: "currentStock",
      label: "Current Stock",
      render: (row) => (
        <span className="text-brand-900 font-medium">
          {row.currentStock} {row.unit}
        </span>
      ),
    },
    {
      key: "minimumStock",
      label: "Minimum Stock",
      render: (row) => (
        <span>
          {row.minimumStock} {row.unit}
        </span>
      ),
    },
    {
      key: "reorderQuantity",
      label: "Recommended Order Qty",
      render: (row) => (
        <span>
          {row.reorderQuantity} {row.unit}
        </span>
      ),
    },
    {
      key: "unit",
      label: "Unit",
      render: (row) => <span>{row.unit}</span>,
    },
    {
      key: "action",
      label: "Actions",
      render: (row) => (
        <div className="flex items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => onReorder(row)}
            className="text-surface-600 rounded-md border p-2 transition hover:bg-gray-500/20"
            title="Reorder"
          >
            <FiShoppingCart size={15} />
          </button>

          <button
            type="button"
            onClick={() => onView(row)}
            className="text-surface-600 hover:bg-background-100 hover:text-brand-900 rounded-md border p-2 transition"
            title="View Details"
          >
            <FiEye size={15} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <Table
      columns={columns}
      data={items}
      emptyMessage="No low stock items found"
    />
  );
};

export default LowStockTable;
