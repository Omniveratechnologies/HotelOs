import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import {
  getResetPasswordAccounts,
  resetPassword,
  selectResetPasswordAccount,
} from "@hotelos/api";

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const urlToken = searchParams.get("token");
  const selectionToken = searchParams.get("selectionToken");

  const [activeToken, setActiveToken] = useState(urlToken || "");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Multi-account selection state
  const [accounts, setAccounts] = useState([]);
  const [accountsLoading, setAccountsLoading] = useState(
    Boolean(selectionToken && !urlToken),
  );
  const [selectedUsername, setSelectedUsername] = useState("");
  const [selectedAccountName, setSelectedAccountName] = useState("");

  useEffect(() => {
    if (selectionToken && !activeToken) {
      let isMounted = true;

      getResetPasswordAccounts(selectionToken)
        .then((data) => {
          if (!isMounted) return;
          const list = data?.accounts || [];
          setAccounts(list);
          if (list.length > 0) {
            setSelectedUsername(list[0].username);
          }
        })
        .catch((err) => {
          if (!isMounted) return;
          console.error("Failed to load accounts:", err);
          setError(
            err.message ||
              "This account selection link is invalid or has expired. Please request a new link.",
          );
        })
        .finally(() => {
          if (isMounted) setAccountsLoading(false);
        });

      return () => {
        isMounted = false;
      };
    }
  }, [selectionToken, activeToken]);

  const handleSelectAccount = async (e) => {
    e.preventDefault();
    if (!selectedUsername) {
      setError("Please select an account to proceed.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const res = await selectResetPasswordAccount({
        token: selectionToken,
        username: selectedUsername,
      });

      if (res?.resetToken) {
        setActiveToken(res.resetToken);
        setSelectedAccountName(selectedUsername);
      } else {
        throw new Error("Unable to select account. Please try again.");
      }
    } catch (err) {
      console.error("Select account error:", err);
      setError(err.message || "Failed to select account.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!activeToken) {
      setError("Invalid or missing password reset link.");
      return;
    }

    if (!password || !confirmPassword) {
      setError("Please enter your new password.");
      return;
    }

    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    try {
      setLoading(true);

      await resetPassword({ token: activeToken, password });

      setSuccess(
        "Your password has been reset successfully. Redirecting to login...",
      );

      setTimeout(() => {
        navigate("/login");
      }, 1800);
    } catch (err) {
      setError(err.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const showAccountSelection = Boolean(selectionToken && !activeToken);

  return (
    <div className="bg-background-50 text-brand-900 relative flex min-h-screen items-center justify-center px-6">
      {/* Brand Header */}
      <div className="absolute top-8 left-8 flex items-center gap-2.5">
        <span className="bg-primary-500/20 flex h-9 w-9 items-center justify-center rounded-full">
          <svg viewBox="0 0 24 24" fill="#f59e0b" className="h-4 w-4">
            <path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z" />
          </svg>
        </span>
        <span className="text-xl font-semibold tracking-wide">
          Food<span className="text-primary-600">Hub</span>
        </span>
      </div>

      <div className="border-surface-200 w-full max-w-md rounded-2xl border bg-white px-8 py-10 shadow-xl">
        <h1 className="mb-1 text-2xl font-semibold">
          {showAccountSelection ? "Select Account" : "Reset Password"}
        </h1>

        <p className="text-brand-900/60 mb-8 text-sm">
          {showAccountSelection
            ? "Choose which account you would like to reset password for:"
            : selectedAccountName
              ? `Create a new password for account @${selectedAccountName}.`
              : "Create a new password for your Kitchen account."}
        </p>

        {error && (
          <div className="mb-5 rounded-lg border border-red-500/30 bg-rose-600/10 px-4 py-3 text-sm text-rose-600">
            {error}
          </div>
        )}

        {success && (
          <div className="bg-primary-500/10 text-primary-600 mb-5 rounded-lg border border-emerald-500/30 px-4 py-3 text-sm">
            {success}
          </div>
        )}

        {showAccountSelection ? (
          <div>
            {accountsLoading ? (
              <div className="text-brand-900/50 py-8 text-center text-sm">
                Loading accounts...
              </div>
            ) : accounts.length === 0 ? (
              <div className="text-brand-900/50 py-4 text-center text-sm">
                No accounts available for selection.
              </div>
            ) : (
              <form onSubmit={handleSelectAccount} className="space-y-4">
                <div className="space-y-2.5">
                  {accounts.map((acc) => {
                    const isSelected = selectedUsername === acc.username;
                    return (
                      <label
                        key={acc.username}
                        className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-all ${
                          isSelected
                            ? "bg-primary-500/10 border-amber-500 shadow-xs"
                            : "border-surface-200 hover:border-white/20"
                        }`}
                      >
                        <input
                          type="radio"
                          name="account"
                          value={acc.username}
                          checked={isSelected}
                          onChange={() => setSelectedUsername(acc.username)}
                          className="text-primary-600 mt-1 focus:ring-amber-500"
                        />
                        <div className="flex-1">
                          <div className="text-brand-900 font-semibold">
                            {acc.hotelName}
                          </div>
                          <div className="text-primary-600 text-sm font-medium">
                            @{acc.username}
                          </div>
                          {acc.name && (
                            <div className="text-brand-900/50 mt-0.5 text-xs">
                              {acc.name}
                            </div>
                          )}
                        </div>
                      </label>
                    );
                  })}
                </div>

                <button
                  type="submit"
                  disabled={loading || !selectedUsername}
                  className="bg-primary-500 text-brand-900 hover:bg-primary-600 mt-4 w-full rounded-xl px-5 py-3 font-medium transition-colors disabled:opacity-60"
                >
                  {loading ? "Continuing..." : "Continue to Reset Password"}
                </button>
              </form>
            )}
          </div>
        ) : (
          <div>
            {!activeToken && !error && (
              <div className="mb-5 rounded-lg border border-red-500/30 bg-rose-600/10 px-4 py-3 text-sm text-rose-600">
                Invalid or missing password reset link.
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label
                  htmlFor="password"
                  className="text-brand-900/80 mb-1.5 block text-sm font-medium"
                >
                  New Password
                </label>
                <input
                  id="password"
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="border-surface-200 bg-background-50 text-brand-900 focus:border-primary-400 w-full rounded-lg border px-4 py-2.5 transition-colors outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="confirmPassword"
                  className="text-brand-900/80 mb-1.5 block text-sm font-medium"
                >
                  Confirm New Password
                </label>
                <input
                  id="confirmPassword"
                  type="password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="border-surface-200 bg-background-50 text-brand-900 focus:border-primary-400 w-full rounded-lg border px-4 py-2.5 transition-colors outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={loading || !activeToken}
                className="bg-primary-500 text-brand-900 hover:bg-primary-600 w-full rounded-xl px-5 py-3 font-medium transition-colors disabled:opacity-60"
              >
                {loading ? "Resetting..." : "Reset Password"}
              </button>
            </form>
          </div>
        )}

        <div className="mt-6 text-center">
          <Link
            to="/login"
            className="text-brand-900/60 hover:text-primary-600 text-sm font-medium transition-colors"
          >
            Back to Login
          </Link>
        </div>
      </div>
    </div>
  );
}
