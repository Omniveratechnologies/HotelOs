import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Header, LiveClock } from "@hotelos/ui/components";
import { queryKeys } from "@hotelos/query";

import { kitchenOrdersApi } from "@/api/kitchenApi.js";
import OrderBoard from "../components/OrderBoard.jsx";

/** Full-screen kitchen display: the live Kanban order board. */
export default function KitchenDisplayPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");

  const { data: orders = [] } = useQuery({
    queryKey: queryKeys.kitchenOrders.list({ display: true }),
    queryFn: kitchenOrdersApi.list,
    refetchInterval: 10000,
  });

  const mutation = useMutation({
    mutationFn: ({ id, status }) => kitchenOrdersApi.updateStatus(id, status),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.kitchenOrders.all }),
  });

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return orders;
    return orders.filter((order) =>
      Object.values(order).some((value) =>
        String(value ?? "")
          .toLowerCase()
          .includes(term),
      ),
    );
  }, [orders, search]);

  return (
    <div className="bg-background-50 min-h-screen">
      <Header
        pageTitle="Kitchen Display"
        pageDescription="Live order queue — NEW, PREPARING, READY and OUT FOR DELIVERY"
        className="flex items-center gap-3"
      >
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search order, items,..."
          aria-label="Search orders"
          className="border-surface-200 focus:border-primary-400 w-48 rounded-lg border bg-white px-3 py-2 text-sm outline-none"
        />
        <LiveClock className="hidden shrink-0 text-right sm:block" />
      </Header>
      <main className="p-4 sm:p-6">
        <OrderBoard
          orders={filtered}
          updateStatus={(id, status) => mutation.mutate({ id, status })}
        />
      </main>
    </div>
  );
}
