import { LoaderCircle } from "lucide-react";

// Static shell shown while the checkout route reads its URL parameters.
export default function CheckoutLoading({
  label = "Preparing your checkout…",
}: {
  label?: string;
}) {
  return (
    <div className="bg-background-50 flex min-h-[60vh] items-center justify-center px-5 py-14">
      <div
        className="flex flex-col items-center gap-3 text-center"
        role="status"
      >
        <LoaderCircle
          size={28}
          className="text-brand-800 animate-spin"
          aria-hidden="true"
        />
        <p className="text-brand-800 text-sm font-semibold">{label}</p>
      </div>
    </div>
  );
}
