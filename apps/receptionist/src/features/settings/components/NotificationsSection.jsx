import { useEffect, useState } from "react";
import { authApi } from "@hotelos/api";

const DEFAULT_PREFS = {
  newBooking: false,
  checkIn: false,
  checkOut: false,
  foodOrder: false,
  serviceRequest: false,
  lowOccupancy: false,
};

export default function NotificationsSection() {
  const [notifs, setNotifs] = useState(() => {
    const storedNotifs = localStorage.getItem("notificationPreferences");
    if (storedNotifs) {
      try {
        return { ...DEFAULT_PREFS, ...JSON.parse(storedNotifs) };
      } catch {
        return DEFAULT_PREFS;
      }
    }
    return DEFAULT_PREFS;
  });
  const [statusMsg, setStatusMsg] = useState("");

  useEffect(() => {
    let active = true;
    authApi
      .getMe()
      .then((me) => {
        if (!active || !me?.notificationPreferences) return;
        const merged = { ...DEFAULT_PREFS, ...me.notificationPreferences };
        setNotifs(merged);
        localStorage.setItem("notificationPreferences", JSON.stringify(merged));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  async function togglePref(key) {
    const next = { ...notifs, [key]: !notifs[key] };
    setNotifs(next);
    localStorage.setItem("notificationPreferences", JSON.stringify(next));
    try {
      await authApi.updateProfile({ notificationPreferences: next });
      setStatusMsg("Preferences synced to your account.");
    } catch {
      setStatusMsg("Saved locally (offline fallback).");
    }
  }

  return (
    <div className="space-y-3">
      {Object.entries(notifs).map(([k, v]) => (
        <div
          key={k}
          className="flex items-center justify-between border-b border-gray-50 py-2 last:border-0"
        >
          <div>
            <div className="text-brand-900 text-sm font-medium capitalize">
              {k.replace(/([A-Z])/g, " $1").trim()}
            </div>
            <div className="text-xs text-gray-400">
              Receive alerts for this event
            </div>
          </div>
          <button
            type="button"
            onClick={() => togglePref(k)}
            className={`relative h-6 w-12 rounded-full transition-all duration-200 ${v ? "bg-brand-900" : "bg-gray-200"}`}
          >
            <div
              className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-all duration-200 ${v ? "left-6" : "left-0.5"}`}
            />
          </button>
        </div>
      ))}
      <p className="text-[11px] text-gray-500">
        {statusMsg || "Notification preferences sync with your staff profile."}
      </p>
    </div>
  );
}
