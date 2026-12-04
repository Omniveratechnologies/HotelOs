import {
  Package as FiPackage,
  Pencil as FiEdit2,
  Trash2 as FiTrash2,
} from "lucide-react";
import { useMemo } from "react";
import Table from "@/components/ui/Table";

const ReceiveStockTable = ({ items, handleEdit, handleRemove }) => {
  const columns = [
    {
      key: "serialNumber",
      label: "#",
      render: (row, index) => index + 1,
    },
    {
      key: "inventoryItem",
      label: "Item Name",
      render: (row) => row.inventoryItem || "-",
    },
    {
      key: "category",
      label: "Category",
      render: (row) => row.category || "-",
    },
    {
      key: "quantity",
      label: "Quantity",
      render: (row) => row.quantity || "-",
    },
    {
      key: "unit",
      label: "Unit",
      render: (row) => row.unit || "-",
    },
    {
      key: "unitCost",
      label: "Unit Cost (₹)",
      render: (row) => `₹${row.unitCost}`,
    },
    {
      key: "totalCost",
      label: "Total (₹)",
      render: (row) => (
        <span className="text-brand-900 font-semibold">
          ₹{row.totalCost.toLocaleString("en-IN")}
        </span>
      ),
    },

    {
      key: "batchNumber",
      label: "Batch",
      render: (row) => row.batchNumber || "-",
    },

    {
      key: "expiryDate",
      label: "Expiry Date",
      render: (row) => row.expiryDate || "-",
    },

    {
      key: "action",
      label: "Action",
      render: (row) => (
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => handleEdit(row)}
            className="hover:bg-white-500/10 text-surface-600 flex h-9 w-9 items-center justify-center rounded-lg transition"
            title="Edit"
          >
            <FiEdit2 size={16} />
          </button>

          <button
            type="button"
            onClick={() => handleRemove(row.id)}
            className="text-surface-600 flex h-9 w-9 items-center justify-center rounded-lg transition hover:bg-rose-600/10 hover:text-red-500"
            title="Remove"
          >
            <FiTrash2 size={16} />
          </button>
        </div>
      ),
    },
  ];

  const totalCost = useMemo(() => {
    return items.reduce((total, item) => total + item.totalCost, 0);
  }, [items]);
  return (
    <div className="border-surface-200 bg-background-50 mt-6 rounded-2xl border p-6">
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h2 className="text-brand-900 text-lg font-semibold">
            Items to Receive
          </h2>

          <p className="text-surface-600 mt-1 text-sm">
            {items.length} item{items.length !== 1 ? "s" : ""} added
          </p>
        </div>

        <div className="text-right">
          <p className="text-surface-600">Total Cost</p>

          <p className="text-primary-600 text-xl font-semibold">
            ₹{totalCost.toLocaleString("en-IN")}
          </p>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="border-surface-200 rounded-xl border border-dashed px-6 py-12 text-center">
          <FiPackage className="text-surface-600 mx-auto mb-3" size={34} />

          <p className="text-brand-900 text-sm font-medium">
            No items added yet
          </p>

          <p className="text-surface-600 mt-1 text-xs">
            Add stock details using the form above
          </p>
        </div>
      ) : (
        <Table
          columns={columns}
          data={items}
          emptyMessage="No items added yet"
        />
      )}
    </div>
  );
};

export default ReceiveStockTable;
