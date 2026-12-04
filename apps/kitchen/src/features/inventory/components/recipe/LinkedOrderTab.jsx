import { ShoppingBag as FiShoppingBag } from "lucide-react";
import { useEffect, useState } from "react";
import Table from "@/components/ui/Table.jsx";
import StatusBadge from "@/components/ui/StatusBadge.jsx";
import API_BASE_URL from "@/config/api.js";

const LinkedOrdersTab = ({ recipeId }) => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!recipeId) return;

    fetch(`${API_BASE_URL}/inventory/recipes/${recipeId}/orders`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => setOrders(data?.data || []))
      .catch(() => setOrders([]))
      .finally(() => setLoading(false));
  }, [recipeId]);

  const columns = [
    { key: "orderNumber", label: "Order #" },
    { key: "date", label: "Date" },
    { key: "quantity", label: "Qty" },
    {
      key: "status",
      label: "Status",
      render: (row) => <StatusBadge status={row.status} />,
    },
  ];

  if (loading) {
    return (
      <div className="text-surface-600 py-10 text-center text-sm">
        Loading...
      </div>
    );
  }

  if (orders.length === 0) {
    return (
      <div className="bg-slate border-surface-200/70 rounded-xl border p-10 text-center">
        <FiShoppingBag size={32} className="mx-auto mb-3 text-gray-700" />
        <p className="text-surface-600 text-sm font-medium">
          No linked orders yet
        </p>
        <p className="text-surface-600 mt-1 text-xs">
          Orders that include this menu item will be listed here.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-slate border-surface-200/70 rounded-xl border p-5">
      <h2 className="text-brand-900 mb-4 text-base font-semibold">
        Linked Orders
      </h2>
      <Table columns={columns} data={orders} emptyMessage="No linked orders" />
    </div>
  );
};

export default LinkedOrdersTab;
