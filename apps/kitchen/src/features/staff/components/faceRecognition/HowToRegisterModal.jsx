import ActionButton from "@/components/ui/button/ActionButton.jsx";
import Modal from "@/components/ui/Modal.jsx";

const STEPS = [
  [
    "Select the staff member",
    "Pick them from the list or press Register / Update on their row.",
  ],
  [
    "Get their consent",
    "Tell them their face is stored encrypted for attendance, then tick the consent box.",
  ],
  [
    "Capture 3–5 photos",
    "Good light, face inside the green frame, neutral expression. Turn the head a little between photos.",
  ],
  [
    "Save",
    "Press Register Face. Kiosks receive the new face automatically within moments.",
  ],
];

const HowToRegisterModal = ({ open, onClose }) => {
  if (!open) return null;
  return (
    <Modal
      open
      onClose={onClose}
      title="How to register a face"
      maxWidth="max-w-md"
      footer={<ActionButton onClick={onClose}>Got it</ActionButton>}
    >
      <ol className="space-y-3">
        {STEPS.map(([title, text], i) => (
          <li key={title} className="flex gap-3">
            <span className="bg-primary-500 text-brand-900 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold">
              {i + 1}
            </span>
            <span>
              <span className="text-brand-900 block text-xs font-medium">
                {title}
              </span>
              <span className="text-surface-600 block text-[11px]">{text}</span>
            </span>
          </li>
        ))}
      </ol>
    </Modal>
  );
};

export default HowToRegisterModal;
