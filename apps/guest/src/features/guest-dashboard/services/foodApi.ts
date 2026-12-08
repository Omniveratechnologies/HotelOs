import { apiRequest } from "@/services/apiClient";
import type { MenuItem } from "@/features/guest-dashboard/types/guest-dashboard";

export async function fetchFoodItems(): Promise<MenuItem[]> {
  return apiRequest<MenuItem[]>("/food-items");
}
