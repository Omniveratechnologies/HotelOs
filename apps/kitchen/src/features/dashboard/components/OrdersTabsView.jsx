import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Button,
  DataTable,
  Pagination,
  TabsWithCounts,
} from "@hotelos/ui/components";
import { RefreshCw } from "lucide-react";
import { queryKeys } from "@hotelos/query";

import { kitchenOrdersApi } from "@/api/kitchenApi.js";
import KitchenStatusChip from "@/components/KitchenStatusChip.jsx";
import OrderCard from "./OrderCard.jsx";
import OrderActionConfirmDialog from "@/features/orders/components/OrderActionConfirmDialog.jsx";
import OrderDetailsModal from "@/features/orders/components/OrderDetailsModal.jsx";
import {
  getOrderedFrom,
  OrderItemThumb,
} from "@/features/orders/components/OrderDetails.jsx";

const ACTIVE_TABS = [
  { id: "NEW", label: "New" },
  { id: "PREPARING", label: "Preparing" },
  { id: "READY", label: "Ready" },
  { id: "READY TO SERVE", label: "Ready to Serve" },
];
const HISTORY_TABS = [
  { id: "SERVED", label: "Served" },
  { id: "REJECTED", label: "Rejected" },
  { id: "CANCELLED", label: "Cancelled" },
];
const TABS = [...ACTIVE_TABS, ...HISTORY_TABS];
const HISTORY_IDS = new Set(HISTORY_TABS.map((tab) => tab.id));
const HISTORY_LIMIT = 10;

function historyTime(order) {
  const value =
    order.servedAt ||
    order.rejectedAt ||
    order.cancelledAt ||
    order.statusChangedAt;
  return value ? new Date(value).toLocaleString("en-IN") : "-";
}

export default function OrdersTabsView() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("NEW");
  const [page, setPage] = useState(1);
  const [pending, setPending] = useState(null);
  const [viewOrder, setViewOrder] = useState(null);
  const [notice, setNotice] = useState("");

  const isHistory = HISTORY_IDS.has(activeTab);

  const {
    data: orders = [],
    isLoading,
    refetch,
  } = useQuery({
    queryKey: queryKeys.kitchenOrders.list(),
    queryFn: kitchenOrdersApi.list,
    refetchInterval: 15000,
    refetchOnWindowFocus: true,
  });

  const historyQuery = useQuery({
    queryKey: queryKeys.kitchenOrders.history(activeTab, page, HISTORY_LIMIT),
    queryFn: () =>
      kitchenOrdersApi.history({
        status: activeTab,
        page,
        limit: HISTORY_LIMIT,
      }),
    enabled: isHistory,
    refetchInterval: 15000,
    keepPreviousData: true,
  });

  const mutation = useMutation({
    mutationFn: ({ id, status, reason }) =>
      kitchenOrdersApi.updateStatus(id, status, reason),
    onSuccess: (updated, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.kitchenOrders.all });
      setPending(null);
      setNotice(
        `${variables.status.replaceAll("_", " ")} updated successfully.`,
      );
    },
    onError: (error) => {
      setNotice(error.message || "Failed to update the order.");
    },
  });

  const counts = useMemo(() => {
    const result = Object.fromEntries(TABS.map((tab) => [tab.id, 0]));
    orders.forEach((order) => {
      if (result[order.status] !== undefined) result[order.status] += 1;
    });
    return result;
  }, [orders]);

  const activeOrders = useMemo(
    () =>
      orders
        .filter((order) => order.status === activeTab)
        .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt)),
    [orders, activeTab],
  );

  const historyRows = historyQuery.data?.data || [];
  const historyTotal = historyQuery.data?.total || 0;
  const totalPages = historyQuery.data?.totalPages || 1;

  const handleTabChange = (id) => {
    setActiveTab(id);
    setPage(1);
    setNotice("");
  };

  const handleConfirm = (id, status, reason) => {
    mutation.mutate({ id, status, reason });
  };

  const columns = [
    {
      label: "Order",
      key: "_id",
      render: (row) => <span className="font-mono">#{row._id?.slice(-6)}</span>,
    },
    {
      label: "Ordered from",
      key: "orderedFrom",
      render: (row) => (
        <div>
          <p className="font-medium">{getOrderedFrom(row)}</p>
          <p className="text-surface-600 text-xs">{row.age}</p>
        </div>
      ),
    },
    {
      label: "Items",
      key: "items",
      render: (row) => (
        <div className="flex flex-wrap items-center gap-2">
          {(row.items || []).slice(0, 3).map((item, index) => (
            <div key={item._id || index} className="flex items-center gap-1">
              <OrderItemThumb item={item} size={24} />
              <span className="text-xs">
                {item.name} ×{item.quantity ?? 1}
              </span>
            </div>
          ))}
        </div>
      ),
    },
    {
      label: "Total",
      key: "totalAmount",
      render: (row) => `₹${row.totalAmount ?? 0}`,
    },
    {
      label: "Payment",
      key: "paymentMethod",
      render: (row) => row.paymentMethod,
    },
    {
      label: "Status",
      key: "status",
      render: (row) => <KitchenStatusChip status={row.status} />,
    },
    {
      label: "Reason",
      key: "statusReason",
      render: (row) => (
        <span className="text-surface-600 text-xs">
          {row.statusReason || "-"}
        </span>
      ),
    },
    { label: "When", key: "when", render: (row) => historyTime(row) },
    {
      label: "Actions",
      key: "actions",
      render: (row) => (
        <Button variant="ghost" size="sm" onClick={() => setViewOrder(row)}>
          View
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <div className="flex justify-end">
          <Button
            variant="secondary"
            size="sm"
            icon={RefreshCw}
            onClick={() => refetch()}
          >
            Refresh
          </Button>
        </div>
        <div className="border-surface-200 w-full min-w-0 rounded-xl border bg-white px-2 shadow-2xs">
          <TabsWithCounts
            tabs={TABS.map((tab) => ({ ...tab, count: counts[tab.id] || 0 }))}
            activeId={activeTab}
            onChange={handleTabChange}
          />
        </div>
      </div>

      {notice && (
        <div className="border-primary-200 bg-primary-50 text-primary-800 rounded-lg border px-3 py-2 text-sm">
          {notice}
        </div>
      )}

      {isHistory ? (
        <div className="space-y-3">
          <div className="border-surface-200 rounded-xl border bg-white p-4">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-brand-900 text-sm font-semibold">
                {TABS.find((tab) => tab.id === activeTab)?.label} orders (
                {historyTotal})
              </h2>
            </div>
            <DataTable
              columns={columns}
              data={historyRows}
              loading={historyQuery.isLoading}
              emptyTitle={`No ${TABS.find((tab) => tab.id === activeTab)?.label.toLowerCase()} orders`}
              emptyDescription="Orders with this status will appear here."
            />
          </div>
          <div className="flex justify-end">
            <Pagination
              page={page}
              totalPages={totalPages}
              onChange={setPage}
            />
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {activeOrders.map((order) => (
            <OrderCard
              key={order._id}
              order={order}
              onAction={(selected, action) =>
                setPending({ order: selected, action })
              }
              onView={setViewOrder}
            />
          ))}
          {!isLoading && activeOrders.length === 0 && (
            <p className="border-surface-200 text-surface-600 col-span-full rounded-xl border border-dashed bg-white p-8 text-center text-sm">
              No orders in this stage right now.
            </p>
          )}
        </div>
      )}

      <OrderActionConfirmDialog
        pending={pending}
        onClose={() => setPending(null)}
        onConfirm={handleConfirm}
      />
      <OrderDetailsModal order={viewOrder} onClose={() => setViewOrder(null)} />
    </div>
  );
}
