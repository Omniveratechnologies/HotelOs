// Compatibility constant for legacy fetch call sites. All new code should use
// `@/api/kitchenApi.js` or `@hotelos/api` instead.
const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5001";

export const API_BASE_URL = `${API_URL.replace(/\/$/, "")}/api`;
export default API_BASE_URL;
