import { API_BASE_URL } from "@/config/api";

export class ApiError extends Error {
  status: number;
  code: string | null;
  data: unknown;
  constructor(message: string, status: number, code = null, data = null) {
    super(message);
    this.status = status;
    this.code = code;
    this.data = data;
  }
}

export function getStoredToken(): string | null {
  return localStorage.getItem("auth_token");
}

function handleUnauthorized() {
  localStorage.removeItem("auth_token");
  localStorage.removeItem("auth_user");
  // Full reload forces AuthContext to re-check localStorage and show LoginPage
  window.location.href = "/";
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const token = getStoredToken();

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  const json = await res.json().catch(() => ({}));

  if (res.status === 401) {
    // Do not force a full reload on the login endpoint — invalid credentials
    // legitimately return 401 and LoginPage renders the error inline.
    if (!path.includes("/auth/login")) {
      handleUnauthorized();
    }
    throw new ApiError(
      json.message || "Session expired — please log in again",
      401,
      json.code,
      json.data,
    );
  }

  if (res.status === 403) {
    // Preserve subscription-expiry info so the guest portal can show the
    // owner contact and a useful "Back to login" path instead of a generic
    // error.
    throw new ApiError(
      json.message || "Access forbidden",
      403,
      json.code,
      json.data,
    );
  }

  if (!res.ok || !json.success) {
    throw new ApiError(
      json.message || "Request failed",
      res.status,
      json.code,
      json.data,
    );
  }

  return json.data as T;
}
