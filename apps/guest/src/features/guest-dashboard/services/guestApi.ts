import { apiRequest } from "@/services/apiClient";
import type { GuestInfo } from "@/features/guest-dashboard/types/guest-dashboard";

export async function fetchMyProfile(): Promise<GuestInfo> {
  return apiRequest<GuestInfo>("/guests/me");
}
