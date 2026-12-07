import { useEffect, useRef, useState } from "react";
import { getSubscriptionBlockInfo } from "./SubscriptionExpiredScreen.jsx";

const ACTIVE_STATUSES = new Set(["ACTIVE", "TRIAL", "GRACE"]);

/**
 * Decides whether a tenant portal should be replaced by the friendly renewal
 * screen. It combines three cheap sources — entitlements already present in
 * the session, an API error carrying `SUBSCRIPTION_*`, and the public status
 * endpoint — without requiring any new backend route.
 *
 * @param {Object} options
 * @param {string|null} [options.hotelId] - Hotel from the user/session.
 * @param {(hotelId: string) => Promise<object>} [options.fetchStatus] - Public status fetcher.
 * @param {object|null} [options.entitlements] - Entitlements from login/session.
 * @param {unknown} [options.error] - API error to inspect for a block code.
 * @param {string|null} [options.hotelName] - Display name for the screen.
 * @param {boolean} [options.enabled=true] - Set false while a session is loading.
 * @returns {{blocked: boolean, ownerContact: object, message: string|null, hotelName: string|null, status: string|null}}
 */
export function useSubscriptionBlock({
  hotelId = null,
  fetchStatus = null,
  entitlements = null,
  error = null,
  hotelName = null,
  enabled = true,
} = {}) {
  const [snapshot, setSnapshot] = useState({ hotelId: null, data: null });
  const fetchRef = useRef(fetchStatus);

  useEffect(() => {
    fetchRef.current = fetchStatus;
  }, [fetchStatus]);

  useEffect(() => {
    let active = true;

    if (!enabled || !hotelId || typeof fetchRef.current !== "function") {
      return () => {
        active = false;
      };
    }

    Promise.resolve(fetchRef.current(hotelId))
      .then((res) => {
        if (active) {
          setSnapshot({ hotelId, data: res?.data || res || null });
        }
      })
      .catch(() => {
        // A failed status lookup must never hide the portal behind a blank screen.
      });

    return () => {
      active = false;
    };
  }, [hotelId, enabled]);

  const publicStatus = snapshot.hotelId === hotelId ? snapshot.data : null;
  const errorInfo = getSubscriptionBlockInfo(error);
  const status =
    publicStatus?.status || entitlements?.status || errorInfo?.status || null;
  const blocked =
    Boolean(errorInfo) ||
    Boolean(status && !ACTIVE_STATUSES.has(status)) ||
    publicStatus?.isActive === false;

  const ownerContact =
    (publicStatus && Object.keys(publicStatus.ownerContact || {}).length
      ? publicStatus.ownerContact
      : null) ||
    (entitlements && Object.keys(entitlements.ownerContact || {}).length
      ? entitlements.ownerContact
      : null) ||
    errorInfo?.ownerContact ||
    {};

  return {
    blocked,
    ownerContact,
    message: errorInfo?.message || null,
    hotelName: hotelName || entitlements?.hotelName || null,
    status,
  };
}

export default useSubscriptionBlock;
