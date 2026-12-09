// Dynamically loads the Cashfree v3 browser SDK only when payment starts.
// Nothing from the SDK (or its sandbox URLs) is bundled into the page.

export interface CashfreeError {
  message?: string;
  description?: string;
  errorCode?: string;
  errorSubCode?: string;
}

export interface CashfreeCheckoutResult {
  orderId?: string;
  status?: string;
  error?: CashfreeError;
}

export interface CashfreeInstance {
  checkout(options: {
    paymentSessionId: string;
    redirectTarget: "_modal";
  }): Promise<CashfreeCheckoutResult>;
}

export interface CashfreeFactory {
  (config: { mode: "sandbox" | "production" }): CashfreeInstance;
  new (config: { mode: "sandbox" | "production" }): CashfreeInstance;
}

type CashfreeWindow = Window & { Cashfree?: CashfreeFactory };

const SDK_URL = "https://sdk.cashfree.com/js/v3/cashfree.js";
const SCRIPT_ID = "cashfree-checkout-sdk";
let sdkPromise: Promise<CashfreeFactory> | null = null;

export function loadCashfreeSdk(): Promise<CashfreeFactory> {
  if (sdkPromise) return sdkPromise;

  sdkPromise = new Promise<CashfreeFactory>((resolve, reject) => {
    const browserWindow = window as CashfreeWindow;
    if (typeof browserWindow.Cashfree === "function") {
      resolve(browserWindow.Cashfree);
      return;
    }

    let script = document.getElementById(SCRIPT_ID) as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement("script");
      script.id = SCRIPT_ID;
      script.src = SDK_URL;
      script.async = true;
      document.head.appendChild(script);
    }

    script.addEventListener("load", () => {
      if (typeof browserWindow.Cashfree === "function") {
        resolve(browserWindow.Cashfree);
      } else {
        sdkPromise = null;
        reject(new Error("Payment SDK could not be initialised."));
      }
    });
    script.addEventListener("error", () => {
      sdkPromise = null;
      reject(
        new Error("Payment SDK could not be loaded. Check your connection."),
      );
    });
  });

  return sdkPromise;
}

export async function openCashfreeCheckout(
  paymentSessionId: string,
  environment: string,
): Promise<CashfreeCheckoutResult> {
  const Cashfree = await loadCashfreeSdk();
  const mode = environment === "production" ? "production" : "sandbox";

  // The v3 SDK supports both callable and constructible forms depending on
  // build; support both so a future SDK change cannot break checkout.
  let client: CashfreeInstance;
  try {
    client = Cashfree({ mode });
  } catch {
    client = new Cashfree({ mode });
  }
  return client.checkout({ paymentSessionId, redirectTarget: "_modal" });
}

export function paymentErrorText(error: unknown): string {
  if (!error) return "The payment could not be completed.";
  if (typeof error === "string") return error;
  const value = error as CashfreeError & { message?: string };
  return (
    value.description ||
    value.message ||
    "The payment could not be completed. Please try again."
  );
}

export function isPaymentCancelled(error: unknown): boolean {
  return /cancel|dropped|abandon|void|close/i.test(paymentErrorText(error));
}
