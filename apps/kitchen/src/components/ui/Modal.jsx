import { X as FiX } from "lucide-react";
import { useEffect, useRef } from "react";
const FOCUSABLE =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

const Modal = ({
  open,
  onClose,
  title,
  children,
  footer,
  maxWidth = "max-w-lg",
}) => {
  const dialogRef = useRef(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return undefined;

    const opener = document.activeElement;
    const dialog = dialogRef.current;

    const focusables = dialog
      ? Array.from(dialog.querySelectorAll(FOCUSABLE))
      : [];
    const first =
      focusables.find((element) => element.dataset.close === undefined) ||
      focusables[0];
    first?.focus();

    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        onCloseRef.current?.();
        return;
      }

      if (event.key !== "Tab" || !dialog) return;

      const items = Array.from(dialog.querySelectorAll(FOCUSABLE));
      if (items.length === 0) return;

      const firstItem = items[0];
      const lastItem = items[items.length - 1];

      if (event.shiftKey && document.activeElement === firstItem) {
        event.preventDefault();
        lastItem.focus();
      } else if (!event.shiftKey && document.activeElement === lastItem) {
        event.preventDefault();
        firstItem.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      if (opener instanceof HTMLElement) opener.focus();
    };
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="bg-background-100/30 fixed inset-0 z-[60] flex items-center justify-center p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose?.();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`max-h-[90vh] w-full ${maxWidth} border-surface-200 text-brand-900 overflow-y-auto rounded-xl border bg-white shadow-2xl`}
      >
        <div className="border-surface-200 flex items-center justify-between border-b px-4 py-3 sm:px-5 sm:py-4">
          <h2 className="text-sm font-semibold">{title}</h2>
          <button
            type="button"
            data-close
            onClick={onClose}
            aria-label="Close"
            className="text-surface-600 hover:bg-background-100 hover:text-brand-900 rounded-md p-1 transition"
          >
            <FiX size={16} />
          </button>
        </div>

        <div className="px-4 py-3 sm:px-5 sm:py-4">{children}</div>

        {footer && (
          <div className="border-surface-200 flex items-center justify-end gap-2 border-t px-5 py-3">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};

export default Modal;
