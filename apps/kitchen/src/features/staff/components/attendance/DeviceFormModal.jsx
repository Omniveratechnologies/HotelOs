import { useMemo, useState } from "react";

import Modal from "@/components/ui/Modal";
import ActionButton from "@/components/ui/button/ActionButton";
import { TYPE_OPTIONS } from "../../utils/deviceFormat.js";

const EMPTY = {
  name: "",
  deviceCode: "",
  type: "FACE_RECOGNITION",
  location: "",
  ipAddress: "",
  configText: "{}",
};

const inputClass =
  "w-full rounded-lg border border-surface-200 bg-background-50 px-3 py-2 text-sm text-brand-900 outline-none placeholder:text-surface-600 focus:border-emerald-500";

const Field = ({ label, hint, children }) => (
  <label className="text-surface-600 block text-xs">
    <span className="text-surface-600 mb-1.5 block font-medium">{label}</span>
    {children}
    {hint && (
      <span className="text-surface-600 mt-1 block text-[10px]">{hint}</span>
    )}
  </label>
);

const DeviceFormModal = ({ open, device, onClose, onSubmit }) => {
  const editing = Boolean(device);
  // Key changes when modal opens/closes or device changes, triggering remount
  const formKey = open ? (device ? device._id : "new") : "closed";

  const initialValues = useMemo(
    () =>
      device
        ? {
            name: device.name,
            deviceCode: device.deviceCode,
            type: device.type,
            location: device.location,
            ipAddress: device.ipAddress || "",
            configText: JSON.stringify(device.config || {}, null, 2),
          }
        : EMPTY,
    [device],
  );

  const [values, setValues] = useState(() => initialValues);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const set = (name) => (event) =>
    setValues((previous) => ({ ...previous, [name]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();

    let config;
    try {
      config = values.configText.trim() ? JSON.parse(values.configText) : {};
      if (!config || typeof config !== "object" || Array.isArray(config))
        throw new Error();
    } catch {
      setError('Settings must be a JSON object, for example {"volume": 7}.');
      return;
    }

    setSaving(true);
    setError("");
    try {
      await onSubmit({
        name: values.name,
        type: values.type,
        location: values.location,
        ipAddress: values.ipAddress,
        config,
        ...(values.deviceCode.trim() ? { deviceCode: values.deviceCode } : {}),
      });
    } catch (requestError) {
      setError(requestError.message);
      setSaving(false);
    }
  };

  return (
    <Modal
      key={formKey}
      open={open}
      onClose={saving ? undefined : onClose}
      title={editing ? `Edit ${device.name}` : "Add Device"}
      footer={
        <>
          <ActionButton variant="outline" onClick={onClose} disabled={saving}>
            Cancel
          </ActionButton>
          <ActionButton
            type="submit"
            onClick={() =>
              document.getElementById("device-form")?.requestSubmit()
            }
            disabled={saving}
          >
            {saving ? "Saving..." : editing ? "Save Changes" : "Add Device"}
          </ActionButton>
        </>
      }
    >
      <form id="device-form" onSubmit={submit} className="space-y-4" noValidate>
        {error && (
          <p
            role="alert"
            className="rounded-lg border border-red-500/30 bg-rose-50/50 px-3 py-2 text-xs text-rose-600"
          >
            {error}
          </p>
        )}

        <Field label="Device Name">
          <input
            value={values.name}
            onChange={set("name")}
            placeholder="Front Desk Kiosk"
            className={inputClass}
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Device Type">
            <select
              value={values.type}
              onChange={set("type")}
              className={inputClass}
            >
              {TYPE_OPTIONS.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Location">
            <input
              value={values.location}
              onChange={set("location")}
              placeholder="Main Lobby"
              className={inputClass}
            />
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Device ID"
            hint={editing ? "" : "Leave empty to generate one (ADV-FD-001)"}
          >
            <input
              value={values.deviceCode}
              onChange={set("deviceCode")}
              placeholder="ADV-FD-001"
              className={`${inputClass} font-mono`}
            />
          </Field>
          <Field label="IP Address">
            <input
              value={values.ipAddress}
              onChange={set("ipAddress")}
              placeholder="192.168.1.10"
              className={inputClass}
            />
          </Field>
        </div>

        <Field
          label="Settings (JSON)"
          hint="Sent to the device as its configuration."
        >
          <textarea
            value={values.configText}
            onChange={set("configText")}
            rows={4}
            spellCheck={false}
            className={`${inputClass} font-mono text-xs`}
          />
        </Field>
      </form>
    </Modal>
  );
};

export default DeviceFormModal;
