import { useState } from "react";
import {
  Header,
  Button,
  Input,
  TwoFactorSecurityCard,
  ChangePasswordCard,
} from "@hotelos/ui/components";

import { useMyHotel, useUpdateMyHotel } from "../hooks/useHotelSettings.js";

const sliceDate = (value) => (value ? String(value).slice(0, 10) : "");

function SettingsForm({ hotel, onSave, saving }) {
  const [draft, setDraft] = useState(hotel || {});
  const [errors, setErrors] = useState({});

  function setField(field, value) {
    setDraft((previous) => ({ ...previous, [field]: value }));
  }

  const valueOf = (field, fallback = "") => {
    const value = draft?.[field];

    return value !== undefined && value !== null ? value : fallback;
  };

  async function handleSubmit(e) {
    e.preventDefault();

    if (!valueOf("name").trim()) {
      setErrors({ name: "Hotel name is required." });
      return;
    }

    const checkIn = valueOf("checkInTime", "14:00");
    const checkOut = valueOf("checkOutTime", "12:00");

    // Overnight stays are valid: check-out "12:00" after check-in "14:00"
    // means midday the next day. Compare as minutes-since-midnight and only
    // reject same-day check-outs that are not after check-in.
    const toMinutes = (t) => {
      const [h, m] = String(t || "")
        .split(":")
        .map(Number);
      return Number.isFinite(h) && Number.isFinite(m) ? h * 60 + m : null;
    };
    const checkInM = toMinutes(checkIn);
    const checkOutM = toMinutes(checkOut);

    if (checkInM !== null && checkOutM !== null && checkOutM === checkInM) {
      setErrors({
        checkOutTime: "Check-out time must differ from check-in time.",
      });
      return;
    }

    setErrors({});

    // Send only the fields the user actually changed
    const payload = {};

    for (const field of [
      "name",
      "phone",
      "address",
      "city",
      "state",
      "pincode",
      "gstin",
      "taxPercent",
      "checkInTime",
      "checkOutTime",
      "wifiNetworkName",
      "wifiPassword",
      "cancellationPolicy",
      "termsAndConditions",
    ]) {
      if (draft[field] !== hotel[field]) {
        payload[field] =
          typeof draft[field] === "string"
            ? draft[field].trim() || undefined
            : draft[field];
      }
    }

    await onSave(payload);
  }

  return (
    <div className="space-y-6">
      {/* CHANNEL SUMMARY */}
      <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-xs">
        <div className="border-b border-gray-100 px-6 py-5">
          <h2 className="font-display text-brand-900 text-lg font-semibold">
            Channel Manager
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Your property's channel connection.
          </p>
        </div>

        <div className="grid gap-5 px-6 py-5 sm:grid-cols-2">
          <div>
            <p className="text-xs font-semibold tracking-wider text-gray-400 uppercase">
              Hotel code
            </p>
            <p className="text-brand-900 mt-1 font-mono text-sm">
              {hotel.hotelCode || "—"}
            </p>
          </div>

          <div>
            <p className="text-xs font-semibold tracking-wider text-gray-400 uppercase">
              Property code
            </p>
            <p className="text-brand-900 mt-1 font-mono text-sm">
              {hotel.aiosellHotelCode || "—"}
            </p>
          </div>

          <div>
            <p className="text-xs font-semibold tracking-wider text-gray-400 uppercase">
              Email (reviewed by super admin)
            </p>
            <p className="text-brand-900 mt-1 text-sm">{hotel.email || "—"}</p>
          </div>

          <div>
            <p className="text-xs font-semibold tracking-wider text-gray-400 uppercase">
              Subscription
            </p>
            <p className="text-brand-900 mt-1 text-sm">
              {sliceDate(hotel.subscriptionStartDate)} —{" "}
              {sliceDate(hotel.subscriptionEndDate)}
            </p>
          </div>
        </div>
      </div>

      {/* EDITABLE DETAILS */}
      <form
        onSubmit={handleSubmit}
        className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-xs"
      >
        <div className="border-b border-gray-100 px-6 py-5">
          <h2 className="font-display text-brand-900 text-lg font-semibold">
            Property details
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Edit the information shown to staff and guests.
          </p>
        </div>

        <div className="px-6 py-5">
          <Input
            name="name"
            label="Hotel name"
            value={valueOf("name")}
            onChange={(e) => setField("name", e.target.value)}
            error={errors.name}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              name="phone"
              label="Phone number"
              type="tel"
              value={valueOf("phone")}
              onChange={(e) => setField("phone", e.target.value)}
            />

            <Input
              name="city"
              label="City"
              value={valueOf("city")}
              onChange={(e) => setField("city", e.target.value)}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              name="state"
              label="State / Province"
              value={valueOf("state")}
              onChange={(e) => setField("state", e.target.value)}
            />

            <Input
              name="pincode"
              label="Pincode / Postal code"
              value={valueOf("pincode")}
              onChange={(e) => setField("pincode", e.target.value)}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              name="gstin"
              label="GSTIN (Tax ID)"
              value={valueOf("gstin")}
              onChange={(e) => setField("gstin", e.target.value.toUpperCase())}
            />

            <Input
              name="taxPercent"
              label="Default Tax Rate (%)"
              type="number"
              min="0"
              value={valueOf("taxPercent")}
              onChange={(e) =>
                setField(
                  "taxPercent",
                  e.target.value ? Number(e.target.value) : "",
                )
              }
            />
          </div>

          <Input
            name="address"
            label="Address"
            value={valueOf("address")}
            onChange={(e) => setField("address", e.target.value)}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              name="checkInTime"
              label="Check-in time"
              type="time"
              value={valueOf("checkInTime")}
              onChange={(e) => setField("checkInTime", e.target.value)}
            />

            <Input
              name="checkOutTime"
              label="Check-out time"
              type="time"
              value={valueOf("checkOutTime")}
              onChange={(e) => setField("checkOutTime", e.target.value)}
              error={errors.checkOutTime}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              name="wifiNetworkName"
              label="WiFi network name"
              value={valueOf("wifiNetworkName")}
              onChange={(e) => setField("wifiNetworkName", e.target.value)}
            />

            <Input
              name="wifiPassword"
              label="WiFi password"
              value={valueOf("wifiPassword")}
              onChange={(e) => setField("wifiPassword", e.target.value)}
            />
          </div>

          <Input
            name="cancellationPolicy"
            label="Standard cancellation policy"
            value={valueOf("cancellationPolicy")}
            onChange={(e) => setField("cancellationPolicy", e.target.value)}
          />

          <Input
            name="termsAndConditions"
            label="Terms & conditions (printed on GRC)"
            value={valueOf("termsAndConditions")}
            onChange={(e) => setField("termsAndConditions", e.target.value)}
          />
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-gray-100 px-6 py-4">
          <Button type="submit" loading={saving}>
            Save changes
          </Button>
        </div>
      </form>
    </div>
  );
}

export default function SettingsPage() {
  const { hotel, isLoading: loading, error: loadError } = useMyHotel();
  const updateMyHotelMutation = useUpdateMyHotel();
  const [toast, setToast] = useState({ message: "", type: "success" });

  async function handleSave(payload) {
    try {
      await updateMyHotelMutation.mutateAsync(payload);
      setToast({
        message: "Hotel details saved and under review.",
        type: "success",
      });
    } catch (error) {
      console.error("Save hotel error:", error);
      setToast({
        message: error.message || "Failed to save hotel details.",
        type: "error",
      });
    }
  }

  return (
    <div className="flex min-w-0 flex-1 flex-col">
      {/* TOPBAR */}
      <Header
        pageTitle="Hotel Info"
        pageDescription="Your property's details and channel configuration."
      />

      <main className="max-w-3xl px-6 py-8 lg:px-10">
        {toast.message && (
          <div
            className={`mb-6 flex items-center justify-between rounded-lg px-4 py-3 text-sm ${
              toast.type === "error"
                ? "border border-rose-200 bg-rose-50 text-rose-700"
                : "border border-emerald-200 bg-emerald-50 text-emerald-700"
            }`}
          >
            {toast.message}

            <button
              type="button"
              className="ml-4 font-semibold"
              onClick={() => setToast({ message: "", type: "success" })}
            >
              OK
            </button>
          </div>
        )}

        {loadError && (
          <div className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {loadError}
          </div>
        )}

        {loading ? (
          <div className="text-brand-900/60 rounded-2xl border border-gray-100 bg-white p-10 text-center text-sm shadow-xs">
            Loading hotel details...
          </div>
        ) : hotel ? (
          <div className="space-y-8">
            <SettingsForm
              key={hotel.id || "hotel"}
              hotel={hotel}
              onSave={handleSave}
              saving={updateMyHotelMutation.isPending}
            />
            <TwoFactorSecurityCard />
            <ChangePasswordCard />
          </div>
        ) : (
          <div className="space-y-8">
            <TwoFactorSecurityCard />
            <ChangePasswordCard />
          </div>
        )}
      </main>
    </div>
  );
}
