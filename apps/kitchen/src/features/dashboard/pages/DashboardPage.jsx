import { useQuery } from "@tanstack/react-query";
import { Header, LiveClock } from "@hotelos/ui/components";
import { queryKeys } from "@hotelos/query";

import { kitchenOrdersApi } from "@/api/kitchenApi.js";
import DashboardStatus from "../components/DashboardStatus.jsx";
import OrdersTabsView from "../components/OrdersTabsView.jsx";

export default function DashboardPage() {
  const { data: orders = [] } = useQuery({
    queryKey: queryKeys.kitchenOrders.list(),
    queryFn: kitchenOrdersApi.list,
    refetchInterval: 15000,
    refetchOnWindowFocus: true,
  });

  return (
    <div className="bg-background-50 text-brand-900 min-h-screen">
      <Header
        pageTitle="Kitchen Dashboard"
        pageDescription="Live order queue and order history"
        className="flex items-center gap-3"
      >
        <LiveClock className="hidden shrink-0 text-right sm:block" />
      </Header>

      <main className="space-y-5 p-4 sm:p-6">
        <DashboardStatus orders={orders} />
        <OrdersTabsView />
      </main>
    </div>
  );
}
