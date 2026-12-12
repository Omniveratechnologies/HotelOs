import { api } from "../apiFetch.js";

// Public
export async function fetchPublicPlans() {
  const res = await api.get("/api/v1/subscriptions/public-plans");
  return res.plans || [];
}

export async function fetchPublicHotelSubscriptionStatus(hotelId) {
  return api.get(`/api/v1/subscriptions/public-status/${hotelId}`);
}

// Sub-Admin self-service
export async function fetchMySubscription() {
  return api.get("/api/v1/subscriptions/me", { auth: true });
}

export async function validateSubscriptionOffer(payload) {
  const res = await api.post(
    "/api/v1/subscriptions/me/validate-offer",
    payload,
    {
      auth: true,
    },
  );
  return res.quote;
}

export async function createSubscriptionCheckout(payload) {
  return api.post("/api/v1/subscriptions/me/checkout", payload, { auth: true });
}

export async function verifySubscriptionPayment(payload) {
  return api.post("/api/v1/subscriptions/me/verify", payload, { auth: true });
}

export async function fetchMySubscriptionInvoices() {
  const res = await api.get("/api/v1/subscriptions/me/invoices", {
    auth: true,
  });
  return res.invoices || [];
}

export async function downloadSubscriptionInvoicePdf(invoiceId) {
  return api.blob(`/api/v1/subscriptions/me/invoices/${invoiceId}/pdf`, {
    auth: true,
  });
}

// Super Admin
export async function fetchFeatureCatalog() {
  const res = await api.get("/api/v1/subscriptions/feature-catalog", {
    auth: true,
  });
  return res.catalog || [];
}

export async function fetchAllPlans() {
  const res = await api.get("/api/v1/subscriptions/plans", { auth: true });
  return res.plans || [];
}

export async function createPlan(payload) {
  const res = await api.post("/api/v1/subscriptions/plans", payload, {
    auth: true,
  });
  return res.plan;
}

export async function updatePlan(planId, payload) {
  const res = await api.patch(
    `/api/v1/subscriptions/plans/${planId}`,
    payload,
    {
      auth: true,
    },
  );
  return res.plan;
}

export async function deletePlan(planId) {
  return api.delete(`/api/v1/subscriptions/plans/${planId}`, { auth: true });
}

export async function fetchAllOffers() {
  const res = await api.get("/api/v1/subscriptions/offers", { auth: true });
  return res.offers || [];
}

export async function createOffer(payload) {
  const res = await api.post("/api/v1/subscriptions/offers", payload, {
    auth: true,
  });
  return res.offer;
}

export async function updateOffer(offerId, payload) {
  const res = await api.patch(
    `/api/v1/subscriptions/offers/${offerId}`,
    payload,
    {
      auth: true,
    },
  );
  return res.offer;
}

export async function deleteOffer(offerId) {
  return api.delete(`/api/v1/subscriptions/offers/${offerId}`, { auth: true });
}

export async function fetchSubscriptions() {
  const res = await api.get("/api/v1/subscriptions/hotels", { auth: true });
  return res.subscriptions || [];
}

export async function saveSubscription(hotelId, payload) {
  return api.put(`/api/v1/subscriptions/hotels/${hotelId}`, payload, {
    auth: true,
  });
}

export async function fetchHotelSubscriptionInvoices(hotelId) {
  const res = await api.get(
    `/api/v1/subscriptions/hotels/${hotelId}/invoices`,
    {
      auth: true,
    },
  );
  return res.invoices || [];
}

export async function createSubscriptionPaymentLink(hotelId, payload) {
  return api.post(
    `/api/v1/subscriptions/hotels/${hotelId}/payment-link`,
    payload,
    {
      auth: true,
    },
  );
}

export async function markSubscriptionPaid(hotelId, payload) {
  return api.patch(
    `/api/v1/subscriptions/hotels/${hotelId}/mark-paid`,
    payload,
    {
      auth: true,
    },
  );
}

export async function fetchAllSubscriptionInvoices() {
  const res = await api.get("/api/v1/subscriptions/invoices", { auth: true });
  return res.invoices || [];
}

export async function cancelQueuedDowngrade(hotelId) {
  return api.delete(
    `/api/v1/subscriptions/hotels/${hotelId}/queued-downgrade`,
    { auth: true },
  );
}

export async function cancelMyQueuedDowngrade() {
  return api.delete("/api/v1/subscriptions/me/queued-downgrade", {
    auth: true,
  });
}

export async function fetchGatewaySettings() {
  const res = await api.get("/api/v1/subscriptions/gateway-settings", {
    auth: true,
  });
  return res.settings;
}

export async function saveGatewaySettings(payload) {
  const res = await api.patch(
    "/api/v1/subscriptions/gateway-settings",
    payload,
    {
      auth: true,
    },
  );
  return res.settings;
}

export async function testGatewayConnection() {
  return api.post("/api/v1/subscriptions/gateway-test", {}, { auth: true });
}
