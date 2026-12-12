/**
 * Shared domain types for the hotel service platform.
 */

export type ServiceKind =
  "food" | "amenities" | "restaurant" | "reception" | "housekeeping";
export type Status = string;
export type PaymentMethod = "cod" | "online";
export interface AmenityItem {
  name: string;
  note: string;
}

export type GuestStatus = "ACTIVE" | "CHECKED_OUT";

export interface RoomInfo {
  id: string;
  roomNumber: string;
  type: string;
  status: string;
}

export interface GuestInfo {
  id: string;
  name: string;
  username: string;
  role: string;
  hotelId: string;
  hotelName?: string | null;
  checkIn: string | null;
  checkOut: string | null;
  dndEnabled: boolean;
  bookingStatus?: string;
  reservationNo?: string | null;
  room: RoomInfo | null;
  wifi: { networkName: string | null; password: string | null } | null;
}

export interface MenuItem {
  id: string;
  name: string;
  description?: string;
  price: number;
  category: string;
  isAvailable: boolean;
}

export interface OrderItem {
  foodItemId: string;
  name: string;
  price: number;
  quantity: number;
}

export interface Order {
  id: string;
  items: OrderItem[];
  totalAmount: number;
  paymentMethod: "COD" | "ONLINE";
  status:
    | "NEW"
    | "PREPARING"
    | "READY"
    | "READY_TO_SERVE"
    | "SERVED"
    | "REJECTED"
    | "CANCELLED";
  paymentStatus: "PENDING" | "PAID" | "FAILED" | "REFUNDED";
  createdAt: string;
  updatedAt: string;
}

export interface PaymentGatewayData {
  gateway: "CASHFREE" | "RAZORPAY";
  gatewayOrderId: string;
  paymentSessionId?: string;
  environment?: "sandbox" | "production";
  keyId?: string;
  amount: number;
  currency: string;
}

export interface OrderPaymentResponse {
  id: string;
  payment?: PaymentGatewayData | undefined;
}

export interface PublicPaymentConfig {
  onlinePaymentEnabled: boolean;
  gateway: "CASHFREE" | "RAZORPAY" | null;
  environment?: "sandbox" | "production";
  keyId?: string;
}

export type ServiceRequestType =
  | "AMENITY"
  | "HOUSEKEEPING"
  | "RESTAURANT"
  | "RECEPTION"
  | "MAINTENANCE"
  | "MEDICINE"
  | "TRANSPORT"
  | "SPA"
  | "EMERGENCY"
  | "LAUNDRY"
  | "CONCIERGE"
  | "WAKEUP_CALL"
  | "ROOM_CONTROL"
  | "FEEDBACK";

export interface ServiceRequest {
  id: string;
  type: ServiceRequestType;
  description?: string;
  items: string[];
  status:
    "REQUESTED" | "ACKNOWLEDGED" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";
  createdAt: string;
  updatedAt: string;
  details?: Record<string, unknown>;
}
