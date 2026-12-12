import { useGuestDashboard } from "@/features/guest-dashboard/context/useGuestDashboard";

/** Dashboard-level failure notice with an optional retry action. */
export function ErrorBanner() {
  const { failure, runFailureRetry } = useGuestDashboard();
  if (!failure) return null;

  // POS-specific 403 notice: show a dedicated message when the property's
  // subscription doesn't include POS access.
  const isPosRestricted =
    failure.status === 403 ||
    failure.code === "PLAN_FEATURE_RESTRICTED" ||
    /pos|outlet/i.test(failure.message);

  return (
    <div
      role="alert"
      className={`border-destructive/30 bg-destructive/10 text-destructive mt-6 flex flex-wrap items-center gap-3 rounded-2xl border px-5 py-4 text-sm font-medium ${isPosRestricted ? "border-amber-200 bg-amber-50 text-amber-900" : ""}`}
    >
      {isPosRestricted ? (
        <>
          <span className="min-w-0">
            {failure.code === "PLAN_FEATURE_RESTRICTED"
              ? "POS access is not included in your current subscription. Please contact the property owner to enable dining and outlet services."
              : failure.message}
          </span>
        </>
      ) : (
        <span className="min-w-0">{failure.message}</span>
      )}
      {failure.retry ? (
        <button
          type="button"
          onClick={runFailureRetry}
          className="focus-visible:ring-ring min-h-11 rounded-full px-3 font-semibold underline underline-offset-4 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
        >
          Retry
        </button>
      ) : null}
    </div>
  );
}
