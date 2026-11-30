import { useState } from "react";
import { forgotPassword, forgotUsername } from "@hotelos/api";

export default function RecoveryModal({ mode, onClose }) {
  const [recoveryInput, setRecoveryInput] = useState("");
  const [recoveryLoading, setRecoveryLoading] = useState(false);
  const [recoveryMessage, setRecoveryMessage] = useState("");
  const [recoveryError, setRecoveryError] = useState("");

  async function handleRecovery(e) {
    e.preventDefault();

    setRecoveryMessage("");
    setRecoveryError("");

    if (!recoveryInput.trim()) {
      setRecoveryError(
        mode === "username"
          ? "Please enter your email address."
          : "Please enter your email or username.",
      );
      return;
    }

    setRecoveryLoading(true);

    try {
      const message =
        mode === "username"
          ? await forgotUsername(recoveryInput, "KITCHEN")
          : await forgotPassword(recoveryInput, "KITCHEN");

      setRecoveryMessage(message);
    } catch (err) {
      console.error("Recovery error:", err);
      setRecoveryError(
        err.message || "Something went wrong. Please try again.",
      );
    } finally {
      setRecoveryLoading(false);
    }
  }

  return (
    <div className="bg-background-100/60 fixed inset-0 z-50 flex items-center justify-center px-6 backdrop-blur-xs">
      <div className="border-surface-200 text-brand-900 w-full max-w-md rounded-2xl border bg-white p-7 shadow-2xl">
        {/* Header */}
        <div className="mb-6 flex items-start justify-between">
          <div>
            <h2 className="text-2xl font-semibold">
              {mode === "username" ? "Forgot username?" : "Forgot password?"}
            </h2>
            <p className="text-brand-900/60 mt-1 text-sm">
              {mode === "username"
                ? "Enter your registered email and we'll send your username."
                : "Enter your registered email or username and we'll send password reset instructions."}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="text-brand-900/50 hover:text-brand-900 text-xl transition-colors"
          >
            ×
          </button>
        </div>

        <form onSubmit={handleRecovery} className="space-y-5">
          <div>
            <label
              htmlFor="recoveryInput"
              className="text-brand-900/80 mb-1.5 block text-sm font-medium"
            >
              {mode === "username"
                ? "Registered Email"
                : "Registered Email or Username"}
            </label>
            <input
              id="recoveryInput"
              type={mode === "username" ? "email" : "text"}
              required
              autoFocus
              value={recoveryInput}
              onChange={(e) => setRecoveryInput(e.target.value)}
              placeholder={
                mode === "username"
                  ? "chef@hotel.com"
                  : "chef@hotel.com or username"
              }
              className="border-surface-200 bg-background-50 text-brand-900 focus:border-primary-400 w-full rounded-lg border px-4 py-2.5 transition-colors outline-none"
            />
          </div>

          {/* Recovery error */}
          {recoveryError && (
            <div className="rounded-lg border border-red-500/30 bg-rose-600/10 px-4 py-3 text-sm text-rose-600">
              {recoveryError}
            </div>
          )}

          {/* Recovery message */}
          {recoveryMessage && (
            <div className="bg-primary-500/10 text-primary-600 rounded-lg border border-emerald-500/30 px-4 py-3 text-sm">
              {recoveryMessage}
            </div>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="border-surface-200 text-brand-900/80 hover:hover:bg-background-100 rounded-lg border px-5 py-2.5 text-sm font-medium transition-colors"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={recoveryLoading}
              className="bg-primary-500 text-brand-900 hover:bg-primary-600 rounded-lg px-5 py-2.5 text-sm font-medium transition-colors disabled:opacity-60"
            >
              {recoveryLoading
                ? "Sending..."
                : mode === "username"
                  ? "Send Username"
                  : "Send Instructions"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
