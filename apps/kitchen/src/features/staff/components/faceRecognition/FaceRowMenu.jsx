import {
  Image as FiImage,
  MoreVertical as FiMoreVertical,
  Trash2 as FiTrash2,
  Camera as FiCamera,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
const FaceRowMenu = ({ row, onSelect, onView, onDelete }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const registered = row.faceStatus === "REGISTERED";

  useEffect(() => {
    if (!open) return undefined;
    const close = (event) => {
      if (
        event.type === "keydown"
          ? event.key === "Escape"
          : !ref.current?.contains(event.target)
      )
        setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  const item =
    "flex w-full items-center gap-2 px-3 py-2 text-left text-xs text-surface-600 hover:bg-white";
  const run = (fn) => () => {
    setOpen(false);
    fn(row);
  };

  return (
    <div ref={ref} className="relative inline-block">
      <button
        type="button"
        aria-label={`More actions for ${row.name}`}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="text-surface-600 hover:text-brand-900 rounded-md p-1.5 hover:bg-white"
      >
        <FiMoreVertical size={15} />
      </button>
      {open && (
        <div
          role="menu"
          className="border-surface-200 absolute right-0 z-20 mt-1 w-44 overflow-hidden rounded-lg border bg-white py-1 shadow-xl"
        >
          <button
            type="button"
            role="menuitem"
            className={item}
            onClick={run(onSelect)}
          >
            <FiCamera size={13} />{" "}
            {registered ? "Update face" : "Register face"}
          </button>
          {registered && (
            <>
              <button
                type="button"
                role="menuitem"
                className={item}
                onClick={run(onView)}
              >
                <FiImage size={13} /> View photos
              </button>
              <button
                type="button"
                role="menuitem"
                className={`${item} text-rose-600`}
                onClick={run(onDelete)}
              >
                <FiTrash2 size={13} /> Delete face data
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
};

export default FaceRowMenu;
