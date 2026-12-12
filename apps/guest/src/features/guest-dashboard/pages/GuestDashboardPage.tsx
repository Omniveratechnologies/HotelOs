import { useState } from "react";
import { Info } from "lucide-react";
import { Toaster } from "@/components/ui/sonner";
import { useAuth } from "@/features/auth/context/useAuth";
import { DashboardHeader } from "@/features/guest-dashboard/components/DashboardHeader";
import { ErrorBanner } from "@/features/guest-dashboard/components/ErrorBanner";
import { OrderAmenitiesModal } from "@/features/guest-dashboard/components/OrderAmenitiesModal";
import { OrderFoodModal } from "@/features/guest-dashboard/components/OrderFoodModal";
import { OrdersList } from "@/features/guest-dashboard/components/OrdersList";
import { ServicesGrid } from "@/features/guest-dashboard/components/ServicesGrid";
import { WifiCard } from "@/features/guest-dashboard/components/WifiCard";
import { useGuestDashboard } from "@/features/guest-dashboard/context/useGuestDashboard";

export function GuestDashboardPage() {
  const [foodOpen, setFoodOpen] = useState(false);
  const [amenitiesOpen, setAmenitiesOpen] = useState(false);
  const { bookingStatus } = useAuth();
  const { guest } = useGuestDashboard();

  const isCheckedIn = bookingStatus === "checked-in";
  const isCheckedOut = bookingStatus === "checked-out";
  const isUpcoming =
    bookingStatus === "reserved" || bookingStatus === "confirmed";

  return (
    <div className="bg-background text-foreground min-h-dvh font-sans">
      <Toaster position="top-right" />
      <main className="mx-auto max-w-[1440px] px-3 py-3 sm:px-6 sm:py-6 lg:px-8">
        <DashboardHeader />
        <ErrorBanner />

        {isCheckedOut && (
          <div className="mt-4 rounded-2xl border border-sky-500/30 bg-sky-500/10 p-4 text-sm text-sky-950 dark:text-sky-200">
            <div className="flex items-center gap-2 font-bold">
              <Info className="size-4 text-sky-600" />
              <span>Stay Completed · Order & Service Request History</span>
            </div>
            <p className="mt-1 text-xs text-sky-800/90 dark:text-sky-300/80">
              Thank you for staying with us! Your in-room services have
              concluded. You can review your past dining orders, requests, and
              room charges below.
            </p>
          </div>
        )}

        {isUpcoming && (
          <div className="mt-4 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-950 dark:text-amber-200">
            <div className="flex items-center gap-2 font-bold">
              <Info className="size-4 text-amber-600" />
              <span>Upcoming Reservation · Check-In Required</span>
            </div>
            <p className="mt-1 text-xs text-amber-800/90 dark:text-amber-300/80">
              Welcome! Your reservation{" "}
              {guest?.reservationNo ? `(#${guest.reservationNo})` : ""} is
              confirmed. In-room dining, luxury amenities, and housekeeping
              requests will activate once you complete check-in at the front
              desk or self-check-in kiosk.
            </p>
          </div>
        )}

        <div className="mt-4">
          <ServicesGrid
            onOpenFood={() => {
              if (isCheckedIn) setFoodOpen(true);
            }}
            onOpenAmenities={() => {
              if (isCheckedIn) setAmenitiesOpen(true);
            }}
          />
        </div>
        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
          <OrdersList />
          <WifiCard />
        </div>
      </main>
      <OrderFoodModal
        open={foodOpen && isCheckedIn}
        onOpenChange={setFoodOpen}
      />
      <OrderAmenitiesModal
        open={amenitiesOpen && isCheckedIn}
        onOpenChange={setAmenitiesOpen}
      />
    </div>
  );
}
