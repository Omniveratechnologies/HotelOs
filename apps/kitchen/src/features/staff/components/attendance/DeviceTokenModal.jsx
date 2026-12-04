import { Check as FiCheck, Copy as FiCopy } from "lucide-react";
import { useState } from "react";
import Modal from "@/components/ui/Modal";
import ActionButton from "@/components/ui/button/ActionButton";

const DeviceTokenModal = ({ open, device, token, onClose }) => {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(token);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Device token"
      maxWidth="max-w-md"
      footer={<ActionButton onClick={onClose}>I have saved it</ActionButton>}
    >
      <p className="text-surface-600 text-sm">
        <span className="text-brand-900 font-medium">{device?.name}</span> (
        {device?.deviceCode}) uses this token to talk to the server.
      </p>
      <p className="bg-primary-500/10 text-primary-600 mt-2 rounded-lg border border-yellow-500/30 px-3 py-2 text-xs">
        This is the only time the token is shown. Copy it into the device now. A
        lost token can be replaced with "New device token".
      </p>

      <div className="mt-3 flex items-center gap-2">
        <input
          readOnly
          value={token || ""}
          aria-label="Device token"
          onFocus={(event) => event.target.select()}
          className="border-surface-200 bg-background-50 text-primary-600 min-w-0 flex-1 rounded-lg border px-3 py-2 font-mono text-xs outline-none"
        />
        <button
          type="button"
          onClick={copy}
          className="border-surface-200 text-surface-600 hover:bg-background-100 inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs"
        >
          {copied ? <FiCheck size={13} /> : <FiCopy size={13} />}{" "}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
    </Modal>
  );
};

export default DeviceTokenModal;
