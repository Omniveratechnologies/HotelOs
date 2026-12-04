import {
  ChevronDown as FiChevronDown,
  Search as FiSearch,
  X as FiX,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import useDebounce from "@/hooks/useDebounce.js";
import FaceAvatar from "./FaceAvatar.jsx";
import { api, inputCls, query } from "../../utils/faceUtils.js";
import { useAsyncData } from "@/hooks/useAsyncData.js";

const FaceStaffSelect = ({ value, onChange, disabled }) => {
  const [open, setOpen] = useState(false);
  const [term, setTerm] = useState("");
  const search = useDebounce(term.trim(), 250);
  const ref = useRef(null);

  const { data: options = [], loading } = useAsyncData(
    async (signal) => {
      if (!open) throw new Error("Not open");
      const res = await api(
        `/staff-options?${query({ q: search, limit: 20 })}`,
        {
          signal,
        },
      );
      return res.data;
    },
    [open, search],
  );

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

  const pick = (option) => {
    onChange(option);
    setOpen(false);
    setTerm("");
  };

  return (
    <div ref={ref} className="relative">
      <div className="border-surface-200 flex items-center rounded-lg border bg-white focus-within:border-emerald-400">
        <button
          type="button"
          disabled={disabled}
          onClick={() => setOpen((v) => !v)}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-label="Select staff"
          className="text-surface-600 flex min-w-0 flex-1 items-center gap-2 px-3 py-2 text-left text-xs disabled:opacity-60"
        >
          {value ? (
            <>
              <FaceAvatar
                src={value.photoUrl}
                name={value.name}
                size="h-6 w-6"
              />
              <span className="truncate">
                {value.name} ({value.staffId})
              </span>
            </>
          ) : (
            <span className="text-surface-600">Choose a staff member</span>
          )}

          {value && !disabled && (
            <button
              type="button"
              aria-label="Clear selection"
              onClick={() => onChange(null)}
              className="text-surface-600 hover:text-brand-900 p-2"
            >
              <FiX size={14} />
            </button>
          )}
        </button>
        <FiChevronDown size={14} className="text-surface-600 mr-3" />
      </div>

      {open && (
        <div className="border-surface-200 absolute z-30 mt-1 w-full rounded-lg border bg-white p-2 shadow-xl">
          <div className="relative mb-2">
            <FiSearch
              size={13}
              className="text-surface-600 pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2"
            />
            <input
              autoFocus
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              placeholder="Search name or ID"
              aria-label="Search staff to select"
              className={`${inputCls} pl-8`}
            />
          </div>
          <ul
            role="listbox"
            aria-label="Staff"
            className="max-h-56 overflow-y-auto"
          >
            {options.map((option) => (
              <li
                key={option._id}
                role="option"
                aria-selected={value?._id === option._id}
              >
                <button
                  type="button"
                  onClick={() => pick(option)}
                  className="text-surface-600 flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs hover:bg-white"
                >
                  <FaceAvatar
                    src={option.photoUrl}
                    name={option.name}
                    size="h-6 w-6"
                  />
                  <span className="min-w-0 flex-1 truncate">
                    {option.name}{" "}
                    <span className="text-surface-600">({option.staffId})</span>
                  </span>
                  {option.faceStatus === "REGISTERED" && (
                    <span className="text-primary-600 text-[10px]">
                      Registered
                    </span>
                  )}
                </button>
              </li>
            ))}
            {!options.length && (
              <li className="text-surface-600 px-2 py-3 text-center text-[11px]">
                {loading ? "Searching..." : "No staff found."}
              </li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
};

export default FaceStaffSelect;
