/**
 * @file models.js
 * @description Centralized Mongoose Model Registry for HotelOS.
 *
 * In Node.js / Mongoose architectures where background workers (BullMQ), seed scripts,
 * or cron jobs run in standalone processes without importing the Express `app.js` route tree,
 * Mongoose schemas are not automatically registered in memory. When any query performs a
 * `.populate()` across cross-module models (e.g. Booking -> User, Room -> Hotel), Mongoose throws:
 *   "Schema hasn't been registered for model '<ModelName>'. Use mongoose.model(name, schema)"
 *
 * Importing this file and invoking `registerAllModels()` immediately after `connectDB()`
 * guarantees that every domain schema is safely registered in `mongoose.models` across all runner processes.
 */

import "#/modules/users/models/User.js";
import "#/modules/hotels/models/Hotel.js";
import "#/modules/rooms/models/Room.js";
import "#/modules/room-types/models/RoomType.js";
import "#/modules/rate-plans/models/RatePlan.js";
import "#/modules/bookings/models/Booking.js";
import "#/modules/bookings/models/Counter.js";
import "#/modules/check-ins/models/CheckInSession.js";
import "#/modules/key-cards/models/KeyCard.js";
import "#/modules/corporate-companies/models/CorporateCompany.js";
import "#/modules/kiosks/models/KioskDevice.js";
import "#/modules/sessions/models/Session.js";
import "#/modules/sessions/models/KioskHandoff.js";
import "#/modules/service-requests/models/ServiceRequest.js";
import "#/modules/orders/models/Order.js";
import "#/modules/food-items/models/FoodItem.js";
import "#/modules/outlets/models/Outlet.js";
import "#/modules/tables/models/Table.js";
import "#/modules/leads/models/Lead.js";
import "#/modules/invites/models/UserInvite.js";
import "#/modules/integrations/models/FolioTransaction.js";
import "#/modules/channel-manager/config/models/ChannelManagerConfig.js";
import "#/modules/channel-manager/approvals/models/ChannelApproval.js";
import "#/modules/channel-manager/webhooks/models/ChannelMessage.js";
import "#/modules/subscriptions/models/SubscriptionPlan.js";
import "#/modules/subscriptions/models/HotelSubscription.js";
import "#/modules/subscriptions/models/SubscriptionInvoice.js";
import "#/modules/subscriptions/models/SubscriptionOffer.js";
import "#/modules/subscriptions/models/SubscriptionWebhookEvent.js";
import "#/modules/onboarding/models/OnboardingCheckout.js";
import "#/modules/billing/models/Bill.js";
import "#/modules/billing/models/BillingEntity.js";
import "#/modules/billing/models/BillingSettings.js";
import "#/modules/billing/models/BillingWorkflow.js";
import "#/modules/billing/models/Charge.js";
import "#/modules/billing/models/Coupon.js";
import "#/modules/billing/models/InvoiceSeries.js";
import "#/modules/billing/models/KOT.js";
import "#/modules/billing/models/Payment.js";
import "#/modules/billing/models/PlatformPaymentSettings.js";
import "#/modules/billing/models/Refund.js";
import "#/modules/billing/models/TaxRule.js";
import "#/modules/menu/models/Category.js";
import "#/modules/menu/models/Discount.js";
import "#/modules/menu/models/ModifierGroup.js";
import "#/modules/menu/models/PricingRule.js";
import "#/modules/upselling/models/FastItem.js";
import "#/modules/upselling/models/PostOrderOffer.js";
import "#/modules/upselling/models/SmartRecommendationRule.js";
import "#/modules/upselling/models/UpsellEvent.js";
import "#/modules/upselling/models/UpsellRule.js";
import "#/modules/inventory/models/Inventory.js";
import "#/modules/inventory/models/PurchaseHistory.js";
import "#/modules/inventory/models/PurchaseOrder.js";
import "#/modules/inventory/models/Recipe.js";
import "#/modules/inventory/models/StockAdjustment.js";
import "#/modules/inventory/models/StockBatch.js";
import "#/modules/inventory/models/StockUsage.js";
import "#/modules/inventory/models/Supplier.js";
import "#/modules/inventory/models/Wastage.js";
import "#/modules/staff-management/models/staffManagement.js";
import "#/modules/staff-management/models/staffDesignation.js";
import "#/modules/staff-management/models/staffImport.js";
import "#/modules/staff-management/models/staffShift.js";
import "#/modules/shift-schedule/models/staffAssignment.js";
import "#/modules/attendance/models/attendanceAudit.js";
import "#/modules/attendance/models/attendanceDevice.js";
import "#/modules/attendance/models/attendanceRecord.js";
import "#/modules/attendance/models/attendanceRule.js";
import "#/modules/attendance/models/deviceCommand.js";
import "#/modules/attendance/models/deviceEvent.js";
import "#/modules/leaveManagement/models/leaveBalance.js";
import "#/modules/leaveManagement/models/leaveRequest.js";
import "#/modules/leaveManagement/models/leaveType.js";
import "#/modules/leaveManagement/models/notification.js";
import "#/modules/leaveManagement/models/notificationQueue.js";
import "#/modules/holiday/models/Holiday.js";
import "#/modules/staff-reports/models/monthlyStaffSummary.js";
import "#/modules/staff-reports/models/reportJob.js";
import "#/modules/face-recognition/models/faceAudit.js";
import "#/modules/face-recognition/models/faceProfile.js";
import "#/modules/face-recognition/models/faceSample.js";
import "#/modules/content/models/MarketingVideoSetting.js";
import "#/shared/services/audit.service.js";

/**
 * Ensures all application schemas are registered with Mongoose.
 * Safe to invoke multiple times (Mongoose retains singletons).
 */
export function registerAllModels() {
  // All domain models imported above are automatically compiled into mongoose.models
}
