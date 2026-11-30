import { useQuery } from "@tanstack/react-query";
import { useParams } from "react-router";
import {
  Header,
  SectionCard,
  EmptyState,
  LoadingScreen,
} from "@hotelos/ui/components";
import { queryKeys } from "@hotelos/query";

import { kitchenOrdersApi } from "@/api/kitchenApi.js";
import KitchenStatusChip from "@/components/KitchenStatusChip.jsx";

export default function OrderDetailPage() {
  const { id } = useParams();
  const { data: orders = [], isLoading } = useQuery({
    queryKey: queryKeys.kitchenOrders.list(),
    queryFn: kitchenOrdersApi.list,
  });

  if (isLoading) return <LoadingScreen />;

  const order = orders.find((item) => item._id === id || item.id === id);

  return (
    <div className="bg-background-50 min-h-screen">
      <Header
        pageTitle="Order Details"
        pageDescription={order?.locationLabel || `Order ${id}`}
      />
      <main className="p-4 sm:p-6">
        {!order ? (
          <EmptyState
            title="Order not found"
            hint="This order may have been removed."
          />
        ) : (
          <SectionCard title="Summary">
            <dl className="grid gap-4 sm:grid-cols-2">
              <div>
                <dt className="text-surface-600 text-xs">Status</dt>
                <dd>
                  <KitchenStatusChip status={order.status} />
                </dd>
              </div>
              <div>
                <dt className="text-surface-600 text-xs">Location</dt>
                <dd className="text-sm font-medium">
                  {order.locationLabel || "-"}
                </dd>
              </div>
              <div>
                <dt className="text-surface-600 text-xs">Payment</dt>
                <dd className="text-sm font-medium">
                  {order.paymentMethod || "-"}
                </dd>
              </div>
              <div>
                <dt className="text-surface-600 text-xs">Total</dt>
                <dd className="text-sm font-medium">
                  ₹{order.totalAmount ?? 0}
                </dd>
              </div>
            </dl>
            <div className="mt-6">
              <h3 className="mb-2 text-sm font-semibold">Items</h3>
              <ul className="divide-surface-200 divide-y text-sm">
                {(order.items || []).map((item, index) => (
                  <li key={item._id || index} className="py-2">
                    {item.name} × {item.quantity ?? 1}
                  </li>
                ))}
              </ul>
            </div>
          </SectionCard>
        )}
      </main>
    </div>
  );
}
