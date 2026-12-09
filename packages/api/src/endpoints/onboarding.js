import { api } from "../apiFetch.js";

/** Self-serve HOTELOS onboarding — all endpoints are public and token-scoped. */
export async function previewOnboardingQuote(payload) {
  const res = await api.post("/api/v1/onboarding/quote", payload);
  return res.quote;
}

export async function startOnboardingCheckout(payload) {
  return api.post("/api/v1/onboarding/checkout", payload);
}

export async function fetchOnboardingCheckout(token) {
  return api.get(`/api/v1/onboarding/checkout/${token}`);
}

export async function verifyOnboardingCheckout(token, cfOrderId) {
  return api.post(`/api/v1/onboarding/checkout/${token}/verify`, { cfOrderId });
}

export async function retryOnboardingCheckout(token) {
  return api.post(`/api/v1/onboarding/checkout/${token}/retry`);
}

export async function cancelOnboardingCheckout(token) {
  return api.post(`/api/v1/onboarding/checkout/${token}/cancel`);
}
