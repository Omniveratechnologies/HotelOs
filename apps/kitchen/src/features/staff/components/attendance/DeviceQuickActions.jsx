import {
  Plus as FiPlus,
  RefreshCw as FiRefreshCw,
  Settings as FiSettings,
  Zap as FiZap,
} from "lucide-react";
const Action = ({ icon, label, hint, onClick, busy }) => (
  <button
    type="button"
    onClick={onClick}
    disabled={busy}
    className="border-surface-200 hover:bg-background-100/60 flex w-full items-center gap-3 rounded-lg border px-3 py-2.5 text-left transition disabled:opacity-60"
  >
    <span className="bg-primary-500/10 text-primary-600 flex h-8 w-8 shrink-0 items-center justify-center rounded-md">
      {icon}
    </span>
    <span className="min-w-0">
      <span className="text-surface-600 block text-xs font-medium">
        {label}
      </span>
      <span className="text-surface-600 block truncate text-[10px]">
        {hint}
      </span>
    </span>
  </button>
);

const DeviceQuickActions = ({
  onAdd,
  onTest,
  onSyncAll,
  onSettings,
  syncing = false,
}) => (
  <section
    aria-label="Quick actions"
    className="border-surface-200 bg-background-100 flex h-full flex-col rounded-xl border p-4"
  >
    <h2 className="text-brand-900 mb-3 text-sm font-semibold">Quick Actions</h2>
    <div className="grid flex-1 content-start gap-2 sm:grid-cols-2">
      <Action
        icon={<FiPlus size={15} />}
        label="Add Device"
        hint="Register a new kiosk"
        onClick={onAdd}
      />
      <Action
        icon={<FiZap size={15} />}
        label="Test Connection"
        hint="Check one device now"
        onClick={onTest}
      />
      <Action
        icon={
          <FiRefreshCw size={15} className={syncing ? "animate-spin" : ""} />
        }
        label="Sync All Devices"
        hint="Ask every live device to sync"
        onClick={onSyncAll}
        busy={syncing}
      />
      <Action
        icon={<FiSettings size={15} />}
        label="Device Settings"
        hint="Edit name, IP and config"
        onClick={onSettings}
      />
    </div>
  </section>
);

export default DeviceQuickActions;
