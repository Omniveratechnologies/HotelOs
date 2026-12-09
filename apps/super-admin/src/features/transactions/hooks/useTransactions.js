import { useQuery, queryKeys } from "@hotelos/query";
import { subscriptionsApi } from "@hotelos/api";

/**
 * Real SaaS subscription payment transactions (invoices) across all hotels.
 * Replaces the previous mock food-transaction data source.
 */
export function useTransactions() {
  const query = useQuery({
    queryKey: queryKeys.subscriptions.invoices(),
    queryFn: () => subscriptionsApi.fetchAllSubscriptionInvoices(),
  });

  const invoices = query.data || [];

  return {
    ...query,
    invoices,
    // Kept for the dashboard summary which previously used mock rows.
    transactions: invoices.map((invoice) => ({
      id: invoice._id,
      amount: invoice.status === "PAID" ? Number(invoice.totalAmount || 0) : 0,
    })),
    isLoading: query.isLoading,
    error: query.error
      ? query.error.message || "Failed to load transactions"
      : null,
  };
}
