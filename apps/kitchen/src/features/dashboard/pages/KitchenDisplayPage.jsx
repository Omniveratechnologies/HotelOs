import { Header, LiveClock } from "@hotelos/ui/components";
import OrdersTabsView from "../components/OrdersTabsView.jsx";

/** Full-width kitchen display: tabs only, no KPI strip. */
export default function KitchenDisplayPage() {
  return (
    <div className="bg-background-50 text-brand-900 min-h-screen">
      <Header
        pageTitle="Kitchen Display"
        pageDescription="Live order queue — select a stage to manage orders"
        className="flex items-center gap-3"
      >
        <LiveClock className="hidden shrink-0 text-right sm:block" />
      </Header>
      <main className="p-4 sm:p-6">
        <OrdersTabsView />
      </main>
    </div>
  );
}
