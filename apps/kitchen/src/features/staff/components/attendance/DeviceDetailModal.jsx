import Modal from "@/components/ui/Modal";
import ActionButton from "@/components/ui/button/ActionButton";
import { DeviceStatusBadge, DeviceTypePill } from "./DeviceBadges.jsx";
import { fetchDevice } from "../../services/deviceApi.js";
import { formatLastSync, timeAgo } from "../../utils/deviceFormat.js";
import { useAsyncData } from "@/hooks/useAsyncData.js";

const Row = ({ label, children }) => (
  <div>
    <dt className="text-surface-600 text-[10px] tracking-wide uppercase">
      {label}
    </dt>
    <dd className="text-surface-600 mt-0.5 text-sm">{children || "-"}</dd>
  </div>
);

const DeviceDetailModal = ({
  open,
  device,
  onClose,
  onCommand,
  onEdit,
  onRegenerate,
  onRemove,
  refreshKey = 0,
}) => {
  const { data: fresh } = useAsyncData(async () => {
    if (!open || !device) throw new Error("Not open");
    const detail = await fetchDevice(device._id);
    return { detail, events: detail.events || [] };
  }, [open, device, refreshKey]);

  if (!device) return null;
  const current = fresh || device;
  const live = current.status !== "OFFLINE";

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={current.name}
      maxWidth="max-w-xl"
    >
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <DeviceStatusBadge status={current.status} />
        <DeviceTypePill type={current.type} />
        <span className="text-surface-600 font-mono text-[11px]">
          {current.deviceCode}
        </span>
      </div>

      <dl className="grid grid-cols-2 gap-x-6 gap-y-3.5 sm:grid-cols-3">
        <Row label="Location">{current.location}</Row>
        <Row label="IP Address">{current.ipAddress}</Row>
        <Row label="Firmware">{current.firmwareVersion}</Row>
        <Row label="Last Seen">
          {current.lastSeenAt ? timeAgo(current.lastSeenAt) : "Never"}
        </Row>
        <Row label="Last Sync">{formatLastSync(current.lastSyncAt)}</Row>
        <Row label="Sync Errors">
          {String(current.consecutiveSyncErrors ?? 0)}
        </Row>
      </dl>

      <div className="mt-5 flex flex-wrap gap-2">
        {[
          ["TEST_CONNECTION", "Test Connection"],
          ["SYNC_NOW", "Sync Now"],
          ["RESTART", "Restart"],
        ].map(([type, label]) => (
          <ActionButton
            key={type}
            variant="outline"
            disabled={!live}
            onClick={() => onCommand(current, type)}
          >
            {label}
          </ActionButton>
        ))}
        {!live && (
          <span className="text-surface-600 self-center text-[11px]">
            Commands need the device to be online.
          </span>
        )}
      </div>

      <h3 className="text-surface-600 mt-5 mb-2 text-xs font-semibold">
        Recent events
      </h3>
      {events.length === 0 ? (
        <p className="text-surface-600 text-xs">No events yet.</p>
      ) : (
        <ul className="max-h-40 space-y-2 overflow-y-auto pr-1">
          {events.slice(0, 8).map((event) => (
            <li key={event._id} className="flex justify-between gap-3 text-xs">
              <span className="text-surface-600">{event.message}</span>
              <span className="text-surface-600 shrink-0">
                {timeAgo(event.createdAt || event.at)}
              </span>
            </li>
          ))}
        </ul>
      )}

      <div className="border-surface-200 mt-5 flex flex-wrap justify-between gap-2 border-t pt-4">
        <div className="flex gap-2">
          <ActionButton variant="outline" onClick={() => onEdit(current)}>
            Edit
          </ActionButton>
          <ActionButton variant="outline" onClick={() => onRegenerate(current)}>
            New device token
          </ActionButton>
        </div>
        <ActionButton variant="danger" onClick={() => onRemove(current)}>
          Remove
        </ActionButton>
      </div>
    </Modal>
  );
};

export default DeviceDetailModal;
