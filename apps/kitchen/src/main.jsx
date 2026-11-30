import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./app/App.jsx";

window.addEventListener("hotelos:unauthorized", () => {
  window.location.href = "/login";
});

// Attach the shared auth token to every API fetch, including legacy call sites
// that still use `fetch()` directly. This is required for staff/report
// endpoints that resolve hotel context from the JWT.
const nativeFetch = window.fetch.bind(window);
window.fetch = (input, init = {}) => {
  const url = typeof input === "string" ? input : input?.url;
  if (typeof url === "string" && url.includes("/api/")) {
    const token = localStorage.getItem("auth_token");
    if (token) {
      const headers = new Headers(init.headers || {});
      if (!headers.has("Authorization")) {
        headers.set("Authorization", `Bearer ${token}`);
      }
      return nativeFetch(input, { ...init, headers });
    }
  }
  return nativeFetch(input, init);
};

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
