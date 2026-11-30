import { Pencil as FiEdit2, Trash2 as FiTrash2 } from "lucide-react";
import { useMemo } from "react";
import Table from "@/components/ui/Table";

const StockOutUsageTable = ({ items, handleEdit, handleRemove }) => {
  const columns = [
    {
      key: "serialNumber",
      label: "#",
      render: (_, index) => index + 1,
    },
    {
      key: "inventoryItem",
      label: "Item Name",
      render: (row) => row.inventoryItemName || "-",
    },
    {
      key: "category",
      label: "Category",
      render: (row) => row.category || "-",
    },
    {
      key: "quantityUsed",
      label: "Quantity",
      render: (row) => row.quantityUsed || "-",
    },
    {
      key: "unit",
      label: "Unit",
      render: (row) => row.unit || "-",
    },
    {
      key: "usageType",
      label: "Reason",
      render: (row) => row.usageType || "-",
    },
    {
      key: "department",
      label: "Department",
      render: (row) => row.department || "-",
    },
    {
      key: "reference",
      label: "Reference",
      render: (row) => row.reference || "-",
    },
    {
      key: "action",
      label: "Actions",
      render: (row) => (
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => handleEdit(row)}
            className="border-surface-200 text-surface-600 rounded-md border p-1.5 transition"
          >
            <FiEdit2 size={14} />
          </button>

          <button
            type="button"
            onClick={() => handleRemove(row.id)}
            className="border-surface-200 text-surface-600 rounded-md border p-1.5 transition hover:border-red-500 hover:text-rose-600"
          >
            <FiTrash2 size={14} />
          </button>
        </div>
      ),
    },
  ];

  const totalItems = items.length;

  const totalQuantity = useMemo(() => {
    return items.reduce(
      (total, item) => total + Number(item.quantityUsed || 0),
      0,
    );
  }, [items]);

  return (
    <div className="border-surface-200 bg-background-100 rounded-xl border p-3">
      <div className="mb-3 flex items-center gap-2">
        <h2 className="text-brand-900 text-sm font-semibold">
          Items to be Issued
        </h2>

        <span className="text-primary-600 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-medium">
          {totalItems} items
        </span>
      </div>

      <Table columns={columns} data={items} />

      <div className="border-surface-200 bg-background-50 mt-3 flex items-center justify-between rounded-lg border px-4 py-3 text-xs">
        <span className="text-surface-600">
          Total Items:
          <span className="text-primary-600 ml-1 font-semibold">
            {totalItems}
          </span>
        </span>

        <span className="text-surface-600">
          Total Quantity:
          <span className="text-primary-600 ml-1 font-semibold">
            {totalQuantity}
          </span>
        </span>
      </div>
    </div>
  );
};

export default StockOutUsageTable;
