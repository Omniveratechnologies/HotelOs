import {
  useMutation,
  useQuery,
  useQueryClient,
  queryKeys,
} from "@hotelos/query";
import { apiFetch } from "@hotelos/api";

const endpoints = {
  orders: "/api/kitchen/orders",
  dashboard: "/api/kitchen/dashboard",
  menu: "/api/orders/food-items",
  billing: "/api/v1/billing/bills",
  inventory: "/api/inventory/items",
  staff: "/api/v1/staff",
};

function useKitchenQuery(queryKey, endpoint) {
  return useQuery({
    queryKey,
    queryFn: ({ signal }) => apiFetch(endpoint, { auth: true, signal }),
  });
}

/**
 * Composite hook that provides unified access to kitchen server state.
 * Data lives in TanStack Query under the shared `queryKeys.kitchen*` namespaces;
 * realtime invalidations from `@hotelos/socket` therefore reach every consumer.
 * @returns {object} Combined kitchen queries, mutations, and refresh helpers.
 */
export function useKitchenOS() {
  const queryClient = useQueryClient();

  const ordersQuery = useKitchenQuery(
    queryKeys.kitchenOrders.all,
    endpoints.orders,
  );
  const dashboardQuery = useKitchenQuery(
    queryKeys.kitchenDashboard.all,
    endpoints.dashboard,
  );
  const menuQuery = useKitchenQuery(queryKeys.kitchenMenu.all, endpoints.menu);
  const billingQuery = useKitchenQuery(
    queryKeys.kitchenBilling.all,
    endpoints.billing,
  );
  const inventoryQuery = useKitchenQuery(
    queryKeys.kitchenInventory.all,
    endpoints.inventory,
  );
  const staffQuery = useKitchenQuery(
    queryKeys.kitchenStaff.all,
    endpoints.staff,
  );

  const invalidate = (queryKey) => queryClient.invalidateQueries({ queryKey });

  const createOrderMut = useMutation({
    mutationFn: (payload) =>
      apiFetch(endpoints.orders, { method: "POST", body: payload, auth: true }),
    onSuccess: () => invalidate(queryKeys.kitchenOrders.all),
  });

  const updateOrderStatusMut = useMutation({
    mutationFn: ({ id, status }) =>
      apiFetch(`${endpoints.orders}/${id}/status`, {
        method: "PATCH",
        body: { status },
        auth: true,
      }),
    onSuccess: () => invalidate(queryKeys.kitchenOrders.all),
  });

  const refreshAll = () =>
    Promise.all([
      invalidate(queryKeys.kitchenOrders.all),
      invalidate(queryKeys.kitchenDashboard.all),
      invalidate(queryKeys.kitchenMenu.all),
      invalidate(queryKeys.kitchenBilling.all),
      invalidate(queryKeys.kitchenInventory.all),
      invalidate(queryKeys.kitchenStaff.all),
    ]);

  return {
    // Queries
    orders: ordersQuery.data,
    ordersLoading: ordersQuery.isLoading,
    ordersError: ordersQuery.error,
    stats: dashboardQuery.data,
    statsLoading: dashboardQuery.isLoading,
    statsError: dashboardQuery.error,
    menuItems: menuQuery.data,
    menuLoading: menuQuery.isLoading,
    menuError: menuQuery.error,
    bills: billingQuery.data,
    billingLoading: billingQuery.isLoading,
    billingError: billingQuery.error,
    inventory: inventoryQuery.data,
    inventoryLoading: inventoryQuery.isLoading,
    inventoryError: inventoryQuery.error,
    staff: staffQuery.data,
    staffLoading: staffQuery.isLoading,
    staffError: staffQuery.error,

    // Query helpers
    refetchOrders: ordersQuery.refetch,
    refetchStats: dashboardQuery.refetch,
    refetchMenu: menuQuery.refetch,
    refetchBilling: billingQuery.refetch,
    refetchInventory: inventoryQuery.refetch,
    refetchStaff: staffQuery.refetch,
    invalidate,
    refreshAll,

    // Mutation helpers
    createOrder: (payload) => createOrderMut.mutateAsync(payload),
    updateOrderStatus: (id, status) =>
      updateOrderStatusMut.mutateAsync({ id, status }),
  };
}
