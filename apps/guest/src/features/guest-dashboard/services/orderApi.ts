import { apiRequest } from "@/services/apiClient";
import type {
  Order,
  OrderPaymentResponse,
  PublicPaymentConfig,
} from "@/features/guest-dashboard/types/guest-dashboard";

export async function fetchPaymentConfig(): Promise<PublicPaymentConfig> {
  return apiRequest<PublicPaymentConfig>("/orders/payment-config");
}

export async function placeOrder(
  items: { foodItemId: string; quantity: number }[],
  paymentMethod: "COD" | "ONLINE",
): Promise<OrderPaymentResponse> {
  return apiRequest<OrderPaymentResponse>("/orders", {
    method: "POST",
    body: JSON.stringify({ items, paymentMethod }),
  });
}

export async function verifyPayment(payload: {
  orderId: string;
  gateway: "CASHFREE" | "RAZORPAY";
  gatewayOrderId: string;
  gatewayPaymentId?: string;
  gatewaySignature?: string;
}): Promise<Order> {
  return apiRequest<Order>("/orders/verify-payment", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function fetchMyOrders(): Promise<Order[]> {
  return apiRequest<Order[]>("/orders");
}
