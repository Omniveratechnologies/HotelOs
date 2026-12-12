export interface GatewayCheckoutOptions {
  gateway: "CASHFREE" | "RAZORPAY";
  gatewayOrderId: string;
  paymentSessionId?: string;
  environment?: "sandbox" | "production";
  keyId?: string;
  amount: number;
  currency: string;
  guestName?: string;
  onSuccess: (verification: {
    gateway: "CASHFREE" | "RAZORPAY";
    gatewayOrderId: string;
    gatewayPaymentId?: string;
    gatewaySignature?: string;
  }) => void | Promise<void>;
  onDismiss: () => void;
  onError?: (message: string) => void;
}

declare global {
  interface Window {
    Cashfree?: (opts: { mode: "sandbox" | "production" }) => {
      checkout: (opts: {
        paymentSessionId: string;
        redirectTarget?: "_modal" | "_self" | "_blank";
      }) => Promise<{ error?: { message?: string }; paymentDetails?: unknown }>;
    };
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
    };
  }
}

export async function openPaymentCheckout(options: GatewayCheckoutOptions) {
  if (options.gateway === "CASHFREE") {
    if (!window.Cashfree || !options.paymentSessionId) {
      throw new Error("Cashfree checkout SDK not loaded.");
    }
    const cf = window.Cashfree({
      mode: options.environment === "production" ? "production" : "sandbox",
    });
    const res = await cf.checkout({
      paymentSessionId: options.paymentSessionId,
      redirectTarget: "_modal",
    });
    if (res?.error) {
      const message = res.error.message || "Payment could not be completed";
      if (options.onError) options.onError(message);
      else options.onDismiss();
      return;
    }
    // A modal dismissal without payment resolves with no error AND no
    // paymentDetails. Only treat the result as a success when the gateway
    // confirms payment; otherwise treat it as a dismissal.
    if (!res?.paymentDetails) {
      options.onDismiss();
      return;
    }
    await options.onSuccess({
      gateway: "CASHFREE",
      gatewayOrderId: options.gatewayOrderId,
    });
    return;
  }

  if (!window.Razorpay) {
    throw new Error("Razorpay checkout SDK not loaded.");
  }

  const rzp = new window.Razorpay({
    key: options.keyId,
    amount: options.amount,
    currency: options.currency,
    name: "HotelOS — In-Room Dining",
    description: "Food order payment",
    order_id: options.gatewayOrderId,
    handler: (resp: {
      razorpay_order_id: string;
      razorpay_payment_id: string;
      razorpay_signature: string;
    }) =>
      options.onSuccess({
        gateway: "RAZORPAY",
        gatewayOrderId: resp.razorpay_order_id,
        gatewayPaymentId: resp.razorpay_payment_id,
        gatewaySignature: resp.razorpay_signature,
      }),
    prefill: { name: options.guestName ?? "Guest" },
    theme: { color: "#0f4a3c" },
    modal: { ondismiss: options.onDismiss },
  });
  rzp.open();
}
