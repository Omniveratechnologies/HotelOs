import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { GuestDashboardContext } from "./guest-dashboard-context";
import { fetchMyProfile } from "@/features/guest-dashboard/services/guestApi";
import { fetchFoodItems } from "@/features/guest-dashboard/services/foodApi";
import { ApiError } from "@/services/apiClient";
import {
  createServiceRequest as createServiceRequestApi,
  fetchMyServiceRequests,
} from "@/features/guest-dashboard/services/serviceRequestApi";
import type {
  GuestInfo,
  MenuItem,
  Order,
  PaymentGatewayData,
  ServiceRequest,
  ServiceRequestType,
} from "@/features/guest-dashboard/types/guest-dashboard";
import { updateDND as updateDndApi } from "@/features/guest-dashboard/services/dndApi";
import {
  placeOrder as placeOrderApi,
  verifyPayment as verifyPaymentApi,
  fetchMyOrders,
} from "@/features/guest-dashboard/services/orderApi";
import { openPaymentCheckout } from "@/features/guest-dashboard/services/paymentCheckout";
import {
  connectGuestSocket,
  type GuestSocketHandlers,
} from "@/services/socket";
import type { Socket } from "socket.io-client";

type LoadState = "loading" | "success" | "error";

type Failure = {
  message: string;
  retry: (() => void) | null;
  code: string | null;
  status: number | null;
};

export type GuestDashboardValue = {
  guest: GuestInfo | null;
  guestState: LoadState;
  refetchGuest: () => void;
  dnd: boolean;
  dndPending: boolean;
  toggleDND: (value: boolean) => void;

  menu: MenuItem[];
  menuState: LoadState;

  orders: Order[];
  ordersState: LoadState;
  placeOrder: (
    items: { foodItemId: string; quantity: number }[],
    paymentMethod: "COD" | "ONLINE",
  ) => Promise<void>;
  /** Retry checkout for the order that was already created, without creating a duplicate. */
  retryPayment: () => Promise<void>;
  hasPendingPayment: boolean;
  refreshOrders: () => Promise<void>;

  requests: ServiceRequest[];
  requestsState: LoadState;
  sendServiceRequest: (
    type: ServiceRequestType,
    description?: string,
    items?: string[],
    details?: Record<string, unknown>,
  ) => Promise<void>;
  refreshRequests: () => Promise<void>;

  refreshing: boolean;
  refreshAll: () => Promise<void>;

  failure: Failure | null;
  runFailureRetry: () => void;
  clearFailure: () => void;
};

export function GuestDashboardProvider({ children }: { children: ReactNode }) {
  const [guest, setGuest] = useState<GuestInfo | null>(null);
  const [guestState, setGuestState] = useState<LoadState>("loading");

  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [menuState, setMenuState] = useState<LoadState>("loading");

  const [orders, setOrders] = useState<Order[]>([]);
  const [ordersState, setOrdersState] = useState<LoadState>("loading");

  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [requestsState, setRequestsState] = useState<LoadState>("loading");

  const [refreshing, setRefreshing] = useState(false);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [dndPending, setDndPending] = useState(false);
  const dndTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const clearFailure = useCallback(() => setFailure(null), []);
  const reportFailure = useCallback(
    (
      message: string,
      retry: (() => void) | null = null,
      code: string | null = null,
      status: number | null = null,
    ) => setFailure({ message, retry, code, status }),
    [],
  );

  const toggleDND = useCallback(
    (value: boolean) => {
      setGuest((current) =>
        current ? { ...current, dndEnabled: value } : current,
      );
      setDndPending(true);
      if (dndTimer.current) clearTimeout(dndTimer.current);
      dndTimer.current = setTimeout(() => {
        updateDndApi(value)
          .catch(() => {
            reportFailure("Couldn't update Do Not Disturb. Please retry.");
            setGuest((current) =>
              current ? { ...current, dndEnabled: !value } : current,
            );
          })
          .finally(() => setDndPending(false));
      }, 500);
    },
    [reportFailure],
  );

  useEffect(
    () => () => {
      if (dndTimer.current) clearTimeout(dndTimer.current);
    },
    [],
  );

  const loadGuest = useCallback(async () => {
    setGuestState("loading");
    try {
      const result = await fetchMyProfile();
      setGuest(result);
      setGuestState("success");
    } catch {
      setGuestState("error");
    }
  }, []);

  const loadMenu = useCallback(async () => {
    setMenuState("loading");
    try {
      const result = await fetchFoodItems();
      setMenu(result);
      setMenuState("success");
    } catch {
      setMenuState("error");
    }
  }, []);

  const loadOrders = useCallback(async () => {
    setOrdersState("loading");
    try {
      const result = await fetchMyOrders();
      setOrders(result);
      setOrdersState("success");
    } catch {
      setOrdersState("error");
    }
  }, []);

  const loadRequests = useCallback(async () => {
    setRequestsState("loading");
    try {
      const result = await fetchMyServiceRequests();
      setRequests(result);
      setRequestsState("success");
    } catch {
      setRequestsState("error");
    }
  }, []);

  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect -- intentionally trigger the initial async data fetch on mount, which sets loading state synchronously
    loadGuest();
    loadMenu();
    loadOrders();
    loadRequests();
  }, [loadGuest, loadMenu, loadOrders, loadRequests]);

  const socketRef = useRef<Socket | null>(null);
  const hasConnectedRef = useRef(false);

  // Handlers live in a ref so the same function reference is attached and
  // detached (socket.off needs the identical reference). setOrders/setRequests/
  // setGuest are stable state setters, so mount-time closures are safe.
  const socketHandlersRef = useRef<GuestSocketHandlers>({
    onOrderCreated: (order: Order) => setOrders((prev) => [order, ...prev]),
    onOrderUpdated: (order: Order) =>
      setOrders((prev) => prev.map((o) => (o.id === order.id ? order : o))),
    onRequestCreated: (request: ServiceRequest) =>
      setRequests((prev) => [request, ...prev]),
    onRequestUpdated: (request: ServiceRequest) =>
      setRequests((prev) =>
        prev.map((r) => (r.id === request.id ? request : r)),
      ),
    onDndUpdated: (newDnd: boolean) => {
      setGuest((current) =>
        current ? { ...current, dndEnabled: newDnd } : current,
      );
    },
  });

  useEffect(() => {
    if (!guest?.id) return;

    hasConnectedRef.current = false;

    const { socket, release } = connectGuestSocket(socketHandlersRef.current);

    socket.on("connect", () => {
      if (hasConnectedRef.current) {
        // Reconnected — refetch so events missed while offline are recovered.
        loadOrders();
        loadRequests();
      }
      hasConnectedRef.current = true;
    });

    socketRef.current = socket;

    return () => {
      release();
      socketRef.current = null;
      hasConnectedRef.current = false;
    };
  }, [guest?.id, loadOrders, loadRequests]);

  const [pendingPayment, setPendingPayment] = useState<{
    orderId: string;
    payment: PaymentGatewayData;
  } | null>(null);

  const runCheckout = useCallback(
    async (orderId: string, paymentData: PaymentGatewayData) => {
      await new Promise<void>((resolve, reject) => {
        openPaymentCheckout({
          gateway: paymentData.gateway,
          gatewayOrderId: paymentData.gatewayOrderId,
          paymentSessionId: paymentData.paymentSessionId,
          environment: paymentData.environment,
          keyId: paymentData.keyId,
          amount: paymentData.amount,
          currency: paymentData.currency,
          guestName: guest?.name,
          onSuccess: async (verification) => {
            try {
              await verifyPaymentApi({ orderId, ...verification });
              setPendingPayment(null);
              await loadOrders();
              resolve();
            } catch (err) {
              reject(
                err instanceof Error
                  ? err
                  : new Error("Payment verification failed"),
              );
            }
          },
          onDismiss: () => {
            reject(new Error("Payment was cancelled by you"));
          },
          onError: (message) => {
            reject(new Error(`Payment failed: ${message}`));
          },
        }).catch(reject);
      });
    },
    [loadOrders, guest],
  );

  const retryPayment = useCallback(async () => {
    if (!pendingPayment) return;
    await runCheckout(pendingPayment.orderId, pendingPayment.payment);
  }, [pendingPayment, runCheckout]);

  const placeOrder = useCallback(
    async (
      items: { foodItemId: string; quantity: number }[],
      paymentMethod: "COD" | "ONLINE",
    ) => {
      try {
        const result = await placeOrderApi(items, paymentMethod);

        if (paymentMethod === "COD" || !result.payment) {
          await loadOrders();
          return;
        }

        // Keep the created order so a cancelled/failed payment can be retried
        // against the SAME order instead of creating duplicates.
        setPendingPayment({ orderId: result.id, payment: result.payment });
        await runCheckout(result.id, result.payment);
      } catch (err) {
        const apiErr = err as ApiError;
        reportFailure(
          err instanceof Error ? err.message : "Failed to place order",
          // oxlint-disable-next-line react/immutability -- retry resolves through the stable callback defined above
          () => retryPayment(),
          apiErr?.code ?? null,
          apiErr?.status ?? null,
        );
        throw err;
      }
    },
    [loadOrders, reportFailure, runCheckout, retryPayment],
  );

  const sendServiceRequest = useCallback(
    async (
      type: ServiceRequestType,
      description?: string,
      items?: string[],
      details?: Record<string, unknown>,
    ) => {
      try {
        await createServiceRequestApi(type, description, items, details);
        await loadRequests();
      } catch (err) {
        const apiErr = err as ApiError;
        reportFailure(
          err instanceof Error ? err.message : "Failed to send request",
          null,
          apiErr?.code ?? null,
          apiErr?.status ?? null,
        );
        throw err;
      }
    },
    [loadRequests, reportFailure],
  );

  const refreshAll = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([
        loadGuest(),
        loadMenu(),
        loadOrders(),
        loadRequests(),
      ]);
    } finally {
      setRefreshing(false);
    }
    // oxlint-disable-next-line react/memo-dependencies -- all four loaders are stable useCallback functions whose identities never change
  }, [loadGuest, loadMenu, loadOrders, loadRequests]);

  const runFailureRetry = useCallback(() => {
    const retry = failure?.retry;
    setFailure(null);
    retry?.();
  }, [failure]);

  const value = useMemo<GuestDashboardValue>(
    () => ({
      guest,
      guestState,
      refetchGuest: loadGuest,
      dnd: guest?.dndEnabled ?? false,
      dndPending,
      toggleDND,
      menu,
      menuState,
      orders,
      ordersState,
      placeOrder,
      retryPayment,
      hasPendingPayment: Boolean(pendingPayment),
      refreshOrders: loadOrders,
      requests,
      requestsState,
      sendServiceRequest,
      refreshRequests: loadRequests,
      refreshing,
      refreshAll,
      failure,
      runFailureRetry,
      clearFailure,
    }),
    [
      guest,
      guestState,
      loadGuest,
      dndPending,
      toggleDND,
      menu,
      menuState,
      orders,
      ordersState,
      placeOrder,
      retryPayment,
      pendingPayment,
      loadOrders,
      requests,
      requestsState,
      sendServiceRequest,
      loadRequests,
      refreshing,
      refreshAll,
      failure,
      runFailureRetry,
      clearFailure,
    ],
  );

  return (
    <GuestDashboardContext.Provider value={value}>
      {children}
    </GuestDashboardContext.Provider>
  );
}
