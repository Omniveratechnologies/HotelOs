import { useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Header, LiveClock } from "@hotelos/ui/components";
import { queryKeys } from "@hotelos/query";

import { kitchenOrdersApi } from "@/api/kitchenApi.js";
import DashboardStatus from "../components/DashboardStatus.jsx";
import OrderBoard from "../components/OrderBoard.jsx";

export default function DashboardPage() {
  const queryClient = useQueryClient();
  const { data: orders = [], isLoading } = useQuery({
    queryKey: queryKeys.kitchenOrders.list(),
    queryFn: kitchenOrdersApi.list,
    refetchInterval: 15000,
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }) => kitchenOrdersApi.updateStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.kitchenOrders.all,
      });
    },
  });

  const updateStatus = (id, status) => statusMutation.mutate({ id, status });

  const filteredOrders = useMemo(() => orders, [orders]);

  return (
    <div className="bg-background-50 text-brand-900 min-h-screen">
      <Header
        pageTitle="Kitchen Dashboard"
        pageDescription="Real-time orders. Faster service. Happier Customers."
        className="flex items-center gap-3"
      >
        <LiveClock className="hidden shrink-0 text-right sm:block" />
      </Header>

      <main className="space-y-5 p-4 sm:p-6">
        <DashboardStatus orders={orders} loading={isLoading} />
        <OrderBoard orders={filteredOrders} updateStatus={updateStatus} />
      </main>
    </div>
  );
}
