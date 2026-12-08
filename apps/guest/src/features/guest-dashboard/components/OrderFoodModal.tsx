import { useEffect, useMemo, useState } from "react";
import { fetchPaymentConfig } from "@/features/guest-dashboard/services/orderApi";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { QtyStepper } from "./QtyStepper";
import { PaymentChoice } from "./PaymentChoice";
import { ModalSuccessOverlay } from "./ModalSuccessOverlay";
import { SHEET_CONTENT } from "./card-classes";
import { useGuestDashboard } from "@/features/guest-dashboard/context/useGuestDashboard";
import { MODAL_SUCCESS_MS } from "@/features/guest-dashboard/constants/service-flows";
import { formatMoney } from "@/features/guest-dashboard/utils/format";

export function OrderFoodModal({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { menu, placeOrder, retryPayment, hasPendingPayment } =
    useGuestDashboard();
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [payment, setPayment] = useState<"COD" | "ONLINE">("COD");
  const [onlinePaymentEnabled, setOnlinePaymentEnabled] = useState(false);

  useEffect(() => {
    if (!open) return;
    fetchPaymentConfig()
      .then((cfg) => {
        setOnlinePaymentEnabled(Boolean(cfg?.onlinePaymentEnabled));
        if (!cfg?.onlinePaymentEnabled) setPayment("COD");
      })
      .catch(() => {
        setOnlinePaymentEnabled(false);
        setPayment("COD");
      });
  }, [open]);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const categories = useMemo(() => {
    const map = new Map<string, typeof menu>();
    for (const item of menu) {
      if (!map.has(item.category)) map.set(item.category, []);
      map.get(item.category)!.push(item);
    }
    return Array.from(map.entries());
  }, [menu]);

  const { cartItems, total, count } = useMemo(() => {
    const items: { foodItemId: string; quantity: number }[] = [];
    let sum = 0,
      units = 0;
    for (const item of menu) {
      const qty = quantities[item.id] ?? 0;
      if (qty > 0) {
        items.push({ foodItemId: item.id, quantity: qty });
        sum += qty * item.price;
        units += qty;
      }
    }
    return { cartItems: items, total: sum, count: units };
  }, [quantities, menu]);

  const submit = async () => {
    setPending(true);
    setError(null);
    try {
      // Keep the dialog open until checkout actually resolves so failures and
      // cancellations are visible to the guest instead of a dead dialog.
      await placeOrder(cartItems, payment);
      setSuccess(true);
      setTimeout(() => {
        setSuccess(false);
        setQuantities({});
        onOpenChange(false);
      }, MODAL_SUCCESS_MS);
    } catch (err) {
      if (err instanceof Error && err.message === "Payment was cancelled") {
        setError(
          "Payment was cancelled. Your cart is still available — try again.",
        );
        return;
      }
      setError(err instanceof Error ? err.message : "Couldn't place order");
    } finally {
      setPending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={`${SHEET_CONTENT} sm:max-w-3xl`}>
        <DialogHeader className="border-border shrink-0 border-b px-5 py-5 text-left sm:px-6">
          <DialogTitle className="font-display text-2xl">
            In-Room Dining
          </DialogTitle>
          <DialogDescription>
            Served to your suite in 25–40 minutes. Kitchen open 24 hours.
          </DialogDescription>
        </DialogHeader>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <div className="divide-border divide-y px-5 sm:px-6">
            {categories.map(([category, items]) => (
              <section key={category} className="py-6">
                <h3 className="text-muted-foreground mb-3 text-xs font-bold tracking-[0.18em] uppercase">
                  {category}
                </h3>
                <ul className="space-y-2">
                  {items.map((item) => (
                    <li
                      key={item.id}
                      className="border-border bg-card hover:border-brass grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border p-4 transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold">{item.name}</p>
                        {item.description ? (
                          <p className="text-muted-foreground truncate text-sm">
                            {item.description}
                          </p>
                        ) : null}
                        <p className="text-primary mt-1 text-sm font-semibold">
                          {formatMoney(item.price)}
                        </p>
                      </div>
                      <QtyStepper
                        label={item.name}
                        value={quantities[item.id] ?? 0}
                        onChange={(qty) =>
                          setQuantities((c) => ({ ...c, [item.id]: qty }))
                        }
                      />
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </div>

        <div className="border-border bg-secondary/40 shrink-0 space-y-4 border-t px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6 sm:py-5">
          {onlinePaymentEnabled ? (
            <PaymentChoice
              value={payment === "COD" ? "cod" : "online"}
              onChange={(v) => setPayment(v === "cod" ? "COD" : "ONLINE")}
            />
          ) : (
            <p className="text-muted-foreground text-xs">
              Payment method: Cash / Room Charge on delivery
            </p>
          )}

          {error ? (
            <p
              role="alert"
              className="bg-destructive/10 text-destructive flex flex-wrap items-center gap-2 rounded-xl px-4 py-2 text-sm"
            >
              {error} — your cart is safe.
              <button
                type="button"
                onClick={async () => {
                  setError(null);
                  try {
                    if (hasPendingPayment) {
                      await retryPayment();
                    } else {
                      await submit();
                    }
                  } catch (retryErr) {
                    setError(
                      retryErr instanceof Error
                        ? retryErr.message
                        : "Retry failed",
                    );
                  }
                }}
                className="rounded-full font-semibold underline underline-offset-4"
              >
                Retry payment
              </button>
            </p>
          ) : null}

          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4">
            <p
              className="min-w-0 text-base font-semibold sm:text-lg"
              aria-live="polite"
            >
              <span className="font-display text-primary text-2xl">
                {formatMoney(total)}
              </span>
              <span className="text-muted-foreground ml-2 text-sm font-normal">
                {count} item{count === 1 ? "" : "s"}
              </span>
            </p>
            <Button
              size="lg"
              className="min-h-12 rounded-full px-8"
              disabled={cartItems.length === 0 || pending}
              onClick={submit}
            >
              {pending ? "Sending…" : "Place Order"}
            </Button>
          </div>
        </div>

        {success ? <ModalSuccessOverlay /> : null}
      </DialogContent>
    </Dialog>
  );
}
