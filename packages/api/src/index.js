export { api, apiFetch, ApiError } from "./apiFetch.js";

// Re-export all endpoint modules
export * as authApi from "./endpoints/auth.js";
export * as hotelsApi from "./endpoints/hotels.js";
export * as roomsApi from "./endpoints/rooms.js";
export * as roomTypesApi from "./endpoints/roomTypes.js";
export * as ratePlansApi from "./endpoints/ratePlans.js";
export * as guestsApi from "./endpoints/guests.js";
export * as reservationsApi from "./endpoints/reservations.js";
export * as ordersApi from "./endpoints/orders.js";
export * as serviceRequestsApi from "./endpoints/serviceRequests.js";
export * as dashboardApi from "./endpoints/dashboard.js";
export * as staffApi from "./endpoints/staff.js";
export * as invitationsApi from "./endpoints/invitations.js";
export * as subscriptionsApi from "./endpoints/subscriptions.js";
export * as usersApi from "./endpoints/users.js";
export * as reportsApi from "./endpoints/reports.js";
export * as checkInApi from "./endpoints/checkIn.js";
export * as frontDeskApi from "./endpoints/frontDesk.js";
export * as keyCardsApi from "./endpoints/keyCards.js";
export * as kioskDevicesApi from "./endpoints/kioskDevices.js";
export * as corporateCompaniesApi from "./endpoints/corporateCompanies.js";
export * as tablesApi from "./endpoints/tables.js";
export * as outletsApi from "./endpoints/outlets.js";
export * as leadsApi from "./endpoints/leads.js";
export * as onboardingApi from "./endpoints/onboarding.js";
export * as contentApi from "./endpoints/content.js";
export * as auditApi from "./endpoints/audit.js";

// Also re-export direct functions for convenient imports
export {
  getStoredToken,
  getStoredUser,
  isAuthenticated,
  clearAuth,
  storeAuth,
  login,
  forgotUsername,
  forgotPassword,
  getResetPasswordAccounts,
  selectResetPasswordAccount,
  resetPassword,
  changePassword,
} from "./endpoints/auth.js";
export * from "./endpoints/auth.js";
export * from "./endpoints/hotels.js";
export * from "./endpoints/rooms.js";
export * from "./endpoints/roomTypes.js";
export {
  getRatePlans,
  createRatePlan,
  updateRatePlan,
  deleteRatePlan,
  syncRatePlans,
} from "./endpoints/ratePlans.js";
export * from "./endpoints/guests.js";
export * from "./endpoints/reservations.js";
export * from "./endpoints/orders.js";
export * from "./endpoints/serviceRequests.js";
export * from "./endpoints/dashboard.js";
export * from "./endpoints/staff.js";
export * from "./endpoints/invitations.js";
export * from "./endpoints/subscriptions.js";
export * from "./endpoints/users.js";
export * from "./endpoints/reports.js";
export * from "./endpoints/checkIn.js";
export * from "./endpoints/frontDesk.js";
export * from "./endpoints/keyCards.js";
export * from "./endpoints/kioskDevices.js";
export * from "./endpoints/corporateCompanies.js";
export * from "./endpoints/tables.js";
export * from "./endpoints/leads.js";
export * from "./endpoints/onboarding.js";
export * from "./endpoints/content.js";
export * from "./endpoints/audit.js";
