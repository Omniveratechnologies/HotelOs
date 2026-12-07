"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { Icon } from "@/components/ui/MarketingIcons";
import { THEMES } from "@/data/themes";
import type { VideoSource } from "@/hooks/useContentVideos";

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2";

// Only trusted, backend-normalized embed URLs reach this iframe. The tokens
// are kept in a constant so the player keeps same-origin embed capabilities.
const EMBED_SANDBOX =
  "allow-scripts allow-same-origin allow-presentation allow-popups";

/**
 * Renders nothing unless a video is configured — CTAs must not advertise a
 * player that cannot open. The player uses an iframe for embeds and a native
 * video element for direct uploads.
 */
export default function VideoModalButton({
  video,
  theme = "gold",
  label = "Watch Video",
  buttonClass,
}: {
  video?: VideoSource | null;
  theme?: "gold" | "rose";
  label?: string;
  buttonClass?: string;
}) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const t = THEMES[theme];

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    const previousOverflow = document.body.style.overflow;
    const trigger = triggerRef.current;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKeyDown);
    closeRef.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      trigger?.focus();
    };
  }, [open]);

  if (!video?.kind || !video.src) return null;

  const isEmbed = video.kind === "youtube" || video.kind === "vimeo";

  return (
    <>
      <button
        type="button"
        ref={triggerRef}
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        className={
          buttonClass ||
          `border-surface-300 text-brand-900 hover:bg-background-100 inline-flex cursor-pointer items-center gap-3 rounded-full border bg-white px-5 py-3 text-sm font-semibold transition-colors ${focusRing}`
        }
      >
        <span
          className={`flex h-6 w-6 items-center justify-center rounded-full text-white ${t.playCircle}`}
        >
          <Icon name="play" className="h-3 w-3 fill-current" />
        </span>
        {label}
      </button>

      {open &&
        createPortal(
          <div
            className="fixed inset-0 z-[60] flex items-center justify-center p-4"
            role="presentation"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) setOpen(false);
            }}
          >
            <div
              className="bg-brand-950/70 absolute inset-0 backdrop-blur-sm"
              aria-hidden="true"
            />
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="marketing-video-title"
              className="border-surface-200 relative w-full max-w-3xl rounded-2xl border bg-white p-4 shadow-2xl"
            >
              <div className="mb-3 flex items-center justify-between gap-4">
                <h2
                  id="marketing-video-title"
                  className="text-brand-900 text-base font-bold"
                >
                  {label}
                </h2>
                <button
                  type="button"
                  ref={closeRef}
                  onClick={() => setOpen(false)}
                  aria-label="Close video"
                  className={`text-brand-700 hover:bg-surface-100 rounded-lg p-2 ${focusRing}`}
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              {isEmbed ? (
                <iframe
                  src={video.src}
                  title={label}
                  className="aspect-video w-full rounded-xl"
                  sandbox={EMBED_SANDBOX}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              ) : (
                <video
                  src={video.src}
                  controls
                  autoPlay
                  playsInline
                  className="aspect-video w-full rounded-xl bg-black"
                >
                  Your browser does not support embedded video.
                </video>
              )}
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
