import {
  useQuery,
  useMutation,
  useQueryClient,
  queryKeys,
} from "@hotelos/query";
import { subscriptionsApi } from "@hotelos/api";

export function useSubscriptions() {
  const query = useQuery({
    queryKey: queryKeys.subscriptions.list(),
    queryFn: () => subscriptionsApi.fetchSubscriptions(),
  });

  return {
    ...query,
    subscriptions: query.data || [],
    isLoading: query.isLoading,
    error: query.error
      ? query.error.message || "Failed to load subscriptions"
      : null,
  };
}

export function useSaveSubscription() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ hotelId, data }) =>
      subscriptionsApi.saveSubscription(hotelId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.subscriptions.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.hotels.all });
    },
  });
}

export function useHotelSubscriptionInvoices(hotelId) {
  const query = useQuery({
    queryKey: queryKeys.subscriptions.hotelInvoices(hotelId),
    queryFn: () => subscriptionsApi.fetchHotelSubscriptionInvoices(hotelId),
    enabled: Boolean(hotelId),
  });

  return { ...query, invoices: query.data || [] };
}

export function useCreateSubscriptionPaymentLink() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ hotelId, payload }) =>
      subscriptionsApi.createSubscriptionPaymentLink(hotelId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.subscriptions.all });
    },
  });
}

export function useMarkSubscriptionPaid() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ hotelId, payload }) =>
      subscriptionsApi.markSubscriptionPaid(hotelId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.subscriptions.all });
    },
  });
}

export function useCancelQueuedDowngrade() {
  const queryClient = useQueryClient();
  return useMutation({
    /** @param {string} hotelId */
    mutationFn: (hotelId) => subscriptionsApi.cancelQueuedDowngrade(hotelId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.subscriptions.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.hotels.all });
    },
  });
}

export function useGatewaySettings() {
  const query = useQuery({
    queryKey: queryKeys.subscriptions.gatewaySettings(),
    queryFn: () => subscriptionsApi.fetchGatewaySettings(),
  });

  return {
    ...query,
    settings: query.data || {},
  };
}

export function useGatewayMutations() {
  const queryClient = useQueryClient();
  const invalidate = () =>
    queryClient.invalidateQueries({
      queryKey: queryKeys.subscriptions.gatewaySettings(),
    });

  const saveSettings = useMutation({
    mutationFn: (payload) => subscriptionsApi.saveGatewaySettings(payload),
    onSuccess: invalidate,
  });

  const testConnection = useMutation({
    mutationFn: () => subscriptionsApi.testGatewayConnection(),
    onSuccess: invalidate,
  });

  return { saveSettings, testConnection };
}

export function useFeatureCatalog() {
  const query = useQuery({
    queryKey: queryKeys.subscriptions.featureCatalog(),
    queryFn: () => subscriptionsApi.fetchFeatureCatalog(),
    staleTime: 5 * 60 * 1000,
  });

  return { ...query, catalog: query.data || [] };
}

export function usePlans() {
  const query = useQuery({
    queryKey: queryKeys.subscriptions.plans(),
    queryFn: () => subscriptionsApi.fetchAllPlans(),
  });

  return {
    ...query,
    plans: query.data || [],
  };
}

export function usePlanMutations() {
  const queryClient = useQueryClient();
  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: queryKeys.subscriptions.all });

  const createPlan = useMutation({
    mutationFn: (payload) => subscriptionsApi.createPlan(payload),
    onSuccess: invalidate,
  });

  const updatePlan = useMutation({
    mutationFn: ({ planId, payload }) =>
      subscriptionsApi.updatePlan(planId, payload),
    onSuccess: invalidate,
  });

  const deletePlan = useMutation({
    mutationFn: (planId) => subscriptionsApi.deletePlan(planId),
    onSuccess: invalidate,
  });

  return { createPlan, updatePlan, deletePlan };
}

export function useOffers() {
  const query = useQuery({
    queryKey: queryKeys.subscriptions.offers(),
    queryFn: () => subscriptionsApi.fetchAllOffers(),
  });

  return {
    ...query,
    offers: query.data || [],
  };
}

export function useOfferMutations() {
  const queryClient = useQueryClient();
  const invalidate = () =>
    queryClient.invalidateQueries({
      queryKey: queryKeys.subscriptions.offers(),
    });

  const createOffer = useMutation({
    mutationFn: (payload) => subscriptionsApi.createOffer(payload),
    onSuccess: invalidate,
  });

  const updateOffer = useMutation({
    mutationFn: ({ offerId, payload }) =>
      subscriptionsApi.updateOffer(offerId, payload),
    onSuccess: invalidate,
  });

  const deleteOffer = useMutation({
    mutationFn: (offerId) => subscriptionsApi.deleteOffer(offerId),
    onSuccess: invalidate,
  });

  return { createOffer, updateOffer, deleteOffer };
}

export function useAllSubscriptionInvoices() {
  const query = useQuery({
    queryKey: queryKeys.subscriptions.invoices(),
    queryFn: () => subscriptionsApi.fetchAllSubscriptionInvoices(),
  });

  return {
    ...query,
    invoices: query.data || [],
  };
}
