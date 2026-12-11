import {
  useQuery,
  useMutation,
  useQueryClient,
  queryKeys,
} from "@hotelos/query";
import { serviceRequestsApi } from "@hotelos/api";

/**
 * Hook to fetch all service requests across hotels for super-admin.
 * @returns {object} Query result with serviceRequests array, isLoading, and error.
 */
export function useSuperAdminServiceRequests() {
  const query = useQuery({
    queryKey: queryKeys.requests.list("admin"),
    queryFn: async () => {
      const rows = await serviceRequestsApi.getAdminRequests();
      return (Array.isArray(rows) ? rows : []).map((r) => ({
        ...r,
        id: r.id || r._id,
        subject:
          r.description ||
          `${String(r.type || "SERVICE").replace(/_/g, " ")}${r.roomNumber ? ` · Room ${r.roomNumber}` : ""}`,
        createdAt: r.createdAt
          ? new Date(r.createdAt).toLocaleString("en-IN", {
              dateStyle: "medium",
              timeStyle: "short",
            })
          : "—",
      }));
    },
  });

  return {
    ...query,
    serviceRequests: query.data || [],
    isLoading: query.isLoading,
    error: query.error
      ? query.error.message || "Failed to load requests"
      : null,
  };
}

/**
 * Mutation hook to update the status of a service request.
 * @returns {import('@tanstack/react-query').UseMutationResult}
 */
export function useUpdateSuperAdminServiceRequestStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ requestId, status }) => {
      return serviceRequestsApi.updateAdminRequestStatus(requestId, status);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.requests.all });
    },
  });
}
