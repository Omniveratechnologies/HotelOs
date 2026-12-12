const raw = import.meta.env["VITE_API_URL"];
let cleaned: string;
if (!raw) {
  if (import.meta.env.PROD) {
    throw new Error("VITE_API_URL must be set for production guest builds");
  }
  // Local development fallback only.
  cleaned = "http://localhost:5001";
} else {
  cleaned = raw.trim().replace(/\/+$/, "");
}
export const API_BASE_URL = cleaned.endsWith("/api/v1")
  ? cleaned
  : `${cleaned}/api/v1`;
