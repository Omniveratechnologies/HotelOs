import { useEffect, useState } from "react";
import { Save, Bell, CreditCard, User, Zap } from "lucide-react";
import {
  Header,
  Input,
  Button,
  TwoFactorSecurityCard,
  ChangePasswordCard,
} from "@hotelos/ui/components";
import {
  authApi,
  getStoredUser,
  storeAuth,
  getStoredToken,
} from "@hotelos/api";
import {
  useGatewayMutations,
  useGatewaySettings,
} from "../../subscriptions/hooks/useSubscriptions.js";

const SECRET_MASK = "••••••••";
const FIELD =
  "border-surface-200 w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm outline-none";

function formatTestedAt(value) {
  if (!value) return "—";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime())
    ? String(value)
    : parsed.toLocaleString("en-IN");
}

function SectionCard({ icon: Icon, title, description, children }) {
  return (
    <div className="border-surface-200 rounded-2xl border bg-white p-5 sm:p-6">
      <div className="mb-5 flex items-start gap-3">
        <div className="bg-primary-100 text-primary-600 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg">
          <Icon size={17} strokeWidth={2.25} />
        </div>
        <div>
          <h3 className="font-display text-brand-900 font-bold">{title}</h3>
          {description && (
            <p className="text-brand-700/60 mt-0.5 text-sm">{description}</p>
          )}
        </div>
      </div>
      {children}
    </div>
  );
}

function Toggle({ checked, onChange, label, description }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 py-3">
      <span>
        <span className="text-brand-900 block text-sm font-semibold">
          {label}
        </span>
        {description && (
          <span className="text-brand-700/60 block text-xs">{description}</span>
        )}
      </span>
      <button
        type="button"
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
          checked ? "bg-primary-500" : "bg-brand-950/15"
        }`}
      >
        <span
          className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
            checked ? "translate-x-5" : "translate-x-0.5"
          }`}
        />
      </button>
    </label>
  );
}

export default function SettingsPage() {
  const storedUser = getStoredUser() || {};
  const [name, setName] = useState(storedUser.name || "Super Admin");
  const [email, setEmail] = useState(storedUser.email || "");
  const [notifyExpiry, setNotifyExpiry] = useState(true);
  const [notifyRequests, setNotifyRequests] = useState(true);
  const [notifyTransactions, setNotifyTransactions] = useState(false);
  const [saved, setSaved] = useState(false);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState("");

  useEffect(() => {
    let active = true;
    authApi
      .getMe()
      .then((me) => {
        if (!active || !me) return;
        if (me.name) setName(me.name);
        if (me.email) setEmail(me.email);
        const prefs = me.notificationPreferences || {};
        if (typeof prefs.notifyExpiry === "boolean")
          setNotifyExpiry(prefs.notifyExpiry);
        if (typeof prefs.notifyRequests === "boolean")
          setNotifyRequests(prefs.notifyRequests);
        if (typeof prefs.notifyTransactions === "boolean")
          setNotifyTransactions(prefs.notifyTransactions);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);
  const { settings = {} } = useGatewaySettings();
  const { saveSettings, testConnection } = useGatewayMutations();
  // Only user edits live in state; server values are derived so a refetch can
  // never overwrite unsaved input or reveal a stored secret.
  const [gatewayEdits, setGatewayEdits] = useState({});
  const gateway = {
    cashfreeEnv: gatewayEdits.cashfreeEnv ?? settings.cashfreeEnv ?? "sandbox",
    cashfreeAppId: gatewayEdits.cashfreeAppId ?? settings.cashfreeAppId ?? "",
    cashfreeApiVersion:
      gatewayEdits.cashfreeApiVersion ??
      settings.cashfreeApiVersion ??
      "2026-01-01",
    cashfreeSecretKey: gatewayEdits.cashfreeSecretKey ?? "",
    cashfreeWebhookSecret: gatewayEdits.cashfreeWebhookSecret ?? "",
  };
  const [gatewayMessage, setGatewayMessage] = useState(null);
  const [testResult, setTestResult] = useState(null);

  const setGatewayField = (key, value) =>
    setGatewayEdits((current) => ({ ...current, [key]: value }));

  async function handleGatewaySave(e) {
    e.preventDefault();
    setGatewayMessage(null);
    const payload = {
      cashfreeEnv: gateway.cashfreeEnv,
      cashfreeAppId: gateway.cashfreeAppId,
      cashfreeApiVersion: gateway.cashfreeApiVersion,
    };
    if (
      gateway.cashfreeSecretKey &&
      gateway.cashfreeSecretKey !== SECRET_MASK
    ) {
      payload.cashfreeSecretKey = gateway.cashfreeSecretKey;
    }
    if (
      gateway.cashfreeWebhookSecret &&
      gateway.cashfreeWebhookSecret !== SECRET_MASK
    ) {
      payload.cashfreeWebhookSecret = gateway.cashfreeWebhookSecret;
    }
    try {
      await saveSettings.mutateAsync(payload);
      setGatewayMessage({
        ok: true,
        text: "Gateway settings saved. Secrets are stored encrypted and are never shown again.",
      });
      setGatewayEdits((current) => ({
        ...current,
        cashfreeSecretKey: "",
        cashfreeWebhookSecret: "",
      }));
    } catch (err) {
      setGatewayMessage({
        ok: false,
        text: err?.message || "Could not save gateway settings.",
      });
    }
  }

  async function handleGatewayTest() {
    setGatewayMessage(null);
    setTestResult(null);
    try {
      const result = await testConnection.mutateAsync();
      setTestResult({
        ok: Boolean(result?.ok),
        text: result?.message || "Connection check completed.",
        environment: result?.environment,
        testedAt: new Date().toISOString(),
      });
    } catch (err) {
      setTestResult({
        ok: false,
        text: err?.message || "Could not reach the gateway.",
      });
    }
  }

  async function handleSave(e) {
    e.preventDefault();
    setProfileSaving(true);
    setProfileError("");
    try {
      const updated = await authApi.updateProfile({
        name,
        email,
        notificationPreferences: {
          notifyExpiry,
          notifyRequests,
          notifyTransactions,
        },
      });
      const current = getStoredUser();
      const token = getStoredToken();
      if (current && token) {
        storeAuth(token, {
          ...current,
          name: updated.name,
          email: updated.email,
        });
      }
      setSaved(true);
      setTimeout(() => setSaved(false), 2200);
    } catch (err) {
      setProfileError(err?.message || "Failed to save profile settings.");
    } finally {
      setProfileSaving(false);
    }
  }

  return (
    <>
      <Header
        pageTitle="Settings"
        pageDescription="Manage your admin profile, security, and notifications."
      />

      <main className="flex-1 space-y-5 px-6 py-8 lg:px-10">
        <form onSubmit={handleSave} className="space-y-5">
          <SectionCard
            icon={User}
            title="Profile"
            description="This information is visible to your team."
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Full name"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              <Input
                label="Email address"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </SectionCard>

          <SectionCard
            icon={Bell}
            title="Notifications"
            description="Choose what you get notified about."
          >
            <div className="divide-surface-200 divide-y">
              <Toggle
                checked={notifyExpiry}
                onChange={setNotifyExpiry}
                label="Subscription expiry alerts"
                description="Get notified 7 days before a hotel's subscription expires."
              />
              <Toggle
                checked={notifyRequests}
                onChange={setNotifyRequests}
                label="New service requests"
                description="Get notified when a hotel submits a new request."
              />
              <Toggle
                checked={notifyTransactions}
                onChange={setNotifyTransactions}
                label="Daily transaction summary"
                description="A daily email with food transaction totals per hotel."
              />
            </div>
          </SectionCard>

          <div className="flex items-center gap-3">
            <Button type="submit" icon={Save} disabled={profileSaving}>
              {profileSaving ? "Saving…" : "Save changes"}
            </Button>
            {saved && (
              <span className="text-primary-600 text-sm font-medium">
                Saved.
              </span>
            )}
            {profileError && (
              <span className="text-sm font-medium text-rose-600">
                {profileError}
              </span>
            )}
          </div>
        </form>

        <form onSubmit={handleGatewaySave} className="space-y-5">
          <SectionCard
            icon={CreditCard}
            title="Payment Gateway (Cashfree)"
            description="Platform-wide Cashfree credentials used for subscription checkouts and payment links."
          >
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    className="text-brand-900 mb-1.5 block text-sm font-semibold"
                    htmlFor="cashfree-env"
                  >
                    Environment
                  </label>
                  <select
                    id="cashfree-env"
                    className={FIELD}
                    value={gateway.cashfreeEnv}
                    onChange={(e) =>
                      setGatewayField("cashfreeEnv", e.target.value)
                    }
                  >
                    <option value="sandbox">Sandbox (test)</option>
                    <option value="production">Production (live)</option>
                  </select>
                </div>
                <Input
                  label="API version"
                  value={gateway.cashfreeApiVersion}
                  onChange={(e) =>
                    setGatewayField("cashfreeApiVersion", e.target.value)
                  }
                  placeholder="2026-01-01"
                />
              </div>

              <Input
                label="App ID"
                value={gateway.cashfreeAppId}
                onChange={(e) =>
                  setGatewayField("cashfreeAppId", e.target.value)
                }
                placeholder="Cashfree app ID"
              />

              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Secret key"
                  type="password"
                  autoComplete="off"
                  value={
                    settings.hasCashfreeSecret && !gateway.cashfreeSecretKey
                      ? SECRET_MASK
                      : gateway.cashfreeSecretKey
                  }
                  onChange={(e) =>
                    setGatewayField("cashfreeSecretKey", e.target.value)
                  }
                  hint={
                    settings.hasCashfreeSecret
                      ? "A secret is configured. Leave it unchanged to keep it, or type a new one to replace it."
                      : "No secret configured yet."
                  }
                />
                <Input
                  label="Webhook secret"
                  type="password"
                  autoComplete="off"
                  value={
                    settings.hasWebhookSecret && !gateway.cashfreeWebhookSecret
                      ? SECRET_MASK
                      : gateway.cashfreeWebhookSecret
                  }
                  onChange={(e) =>
                    setGatewayField("cashfreeWebhookSecret", e.target.value)
                  }
                  hint={
                    settings.hasWebhookSecret
                      ? "Leave unchanged to keep the existing webhook secret."
                      : "No webhook secret configured yet."
                  }
                />
              </div>

              {settings.source && (
                <p className="text-brand-700/60 text-xs">
                  Configuration source: {settings.source}
                </p>
              )}

              {gatewayMessage && (
                <div
                  className={`rounded-lg border p-3 text-sm ${
                    gatewayMessage.ok
                      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                      : "border-rose-200 bg-rose-50 text-rose-700"
                  }`}
                >
                  {gatewayMessage.text}
                </div>
              )}

              {testResult && (
                <div
                  className={`rounded-lg border p-3 text-sm font-medium ${
                    testResult.ok
                      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                      : "border-rose-200 bg-rose-50 text-rose-700"
                  }`}
                >
                  {testResult.ok ? "Connection passed" : "Connection failed"} ·{" "}
                  {testResult.text}
                  {(testResult.environment || testResult.testedAt) && (
                    <span className="block text-xs font-normal opacity-80">
                      {testResult.environment
                        ? `Environment: ${testResult.environment}`
                        : ""}
                      {testResult.environment && testResult.testedAt
                        ? " · "
                        : ""}
                      {testResult.testedAt
                        ? `Tested ${formatTestedAt(testResult.testedAt)}`
                        : ""}
                    </span>
                  )}
                </div>
              )}

              {settings.lastTestedAt && (
                <p className="text-brand-700/60 text-xs">
                  Last tested {formatTestedAt(settings.lastTestedAt)} —{" "}
                  {settings.lastTestResult || "no result recorded"}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-3 border-t pt-4">
                <Button
                  type="submit"
                  variant="secondary"
                  icon={Save}
                  loading={saveSettings.isPending}
                >
                  Save gateway settings
                </Button>
                <Button
                  type="button"
                  icon={Zap}
                  onClick={handleGatewayTest}
                  loading={testConnection.isPending}
                  className="ring-primary-200 ring-2"
                >
                  Test connection
                </Button>
                <span className="text-brand-700/60 text-xs">
                  Secrets are masked after saving and never displayed.
                </span>
              </div>
            </div>
          </SectionCard>
        </form>

        <TwoFactorSecurityCard />
        <ChangePasswordCard />
      </main>
    </>
  );
}
