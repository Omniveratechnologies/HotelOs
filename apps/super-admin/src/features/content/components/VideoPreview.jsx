import { useEffect, useState } from "react";
import { VideoOff } from "lucide-react";

/**
 * Inline preview for a resolved video source. The parent keys this component
 * by src so a new link resets the load/error state without an effect.
 */
export default function VideoPreview({ kind, src, title = "Video preview" }) {
  const [iframeLoaded, setIframeLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const isEmbed = kind === "youtube" || kind === "vimeo";

  useEffect(() => {
    // Cross-origin embeds rarely emit an error event, so treat a slow/no-load
    // embed as unreachable instead of showing a permanently blank frame.
    if (!isEmbed || iframeLoaded) return undefined;
    const timer = setTimeout(() => setFailed(true), 12000);
    return () => clearTimeout(timer);
  }, [isEmbed, iframeLoaded]);

  if (failed || !src || !["youtube", "vimeo", "mp4"].includes(kind)) {
    return (
      <div className="flex aspect-video flex-col items-center justify-center gap-2 rounded-lg border border-rose-200 bg-rose-50 p-4 text-center text-sm text-rose-700">
        <VideoOff size={24} aria-hidden="true" />
        <p className="font-semibold">Preview unavailable</p>
        <p className="max-w-sm text-xs">
          Check that the link is a valid, reachable YouTube, Vimeo or MP4 video.
        </p>
      </div>
    );
  }

  if (kind === "mp4") {
    return (
      <video
        controls
        preload="metadata"
        aria-label={title}
        className="aspect-video w-full rounded-lg bg-black"
        onError={() => setFailed(true)}
      >
        <source src={src} />
        Your browser does not support embedded video playback.
      </video>
    );
  }

  return (
    <iframe
      title={title}
      src={src}
      className="aspect-video w-full rounded-lg border border-gray-200 bg-black"
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
      referrerPolicy="strict-origin-when-cross-origin"
      // YouTube/Vimeo players need scripts + their own origin; the iframe is
      // still cross-origin, and top-level navigation/Pointer Lock stay blocked.
      // eslint-disable-next-line react/iframe-missing-sandbox
      sandbox="allow-scripts allow-same-origin allow-presentation allow-popups"
      allowFullScreen
      onLoad={() => setIframeLoaded(true)}
    />
  );
}
