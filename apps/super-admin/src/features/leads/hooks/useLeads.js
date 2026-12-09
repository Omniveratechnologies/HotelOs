import {
  useQuery,
  useMutation,
  useQueryClient,
  queryKeys,
} from "@hotelos/query";
import { leadsApi } from "@hotelos/api";

export function useLeads(filters = {}) {
  const query = useQuery({
    queryKey: queryKeys.leads.list(filters),
    queryFn: () => leadsApi.fetchLeads(filters),
  });

  return {
    ...query,
    leads: query.data || [],
    isLoading: query.isLoading,
    error: query.error ? query.error.message || "Failed to load leads" : null,
  };
}

export function useLeadMutations() {
  const queryClient = useQueryClient();
  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: queryKeys.leads.all });

  const updateLead = useMutation({
    mutationFn: ({ id, payload }) => leadsApi.updateLead(id, payload),
    onSuccess: invalidate,
  });

  return { updateLead };
}
