export const MAX_UPLOAD_BYTES = 250 * 1024 * 1024;
export const SUPPORTED_UPLOAD_TYPES = ["video/mp4", "video/webm"];

export function validateHttpsUrl(value) {
  const trimmed = (value || "").trim();
  if (!trimmed) return "Enter a video URL.";
  try {
    const url = new URL(trimmed);
    if (url.protocol !== "https:") return "Only https:// links are supported.";
    return null;
  } catch {
    return "Enter a valid https:// URL.";
  }
}

/**
 * Client-side link resolution for previews. The backend also returns a
 * resolved source; this handles links before/without that field.
 */
export function deriveVideoSource(linkUrl) {
  if (!linkUrl) return null;
  let url;
  try {
    url = new URL(linkUrl);
  } catch {
    return null;
  }
  const host = url.hostname.toLowerCase().replace(/^www\./, "");

  if (
    host === "youtu.be" ||
    host === "youtube.com" ||
    host.endsWith(".youtube.com")
  ) {
    const id =
      host === "youtu.be"
        ? url.pathname.split("/").find(Boolean)
        : url.searchParams.get("v") ||
          url.pathname.match(/^\/(?:embed|shorts|live)\/([^/]+)/)?.[1];
    return id
      ? {
          kind: "youtube",
          src: `https://www.youtube.com/embed/${encodeURIComponent(id)}`,
        }
      : null;
  }

  if (host === "vimeo.com" || host.endsWith(".vimeo.com")) {
    const id = url.pathname.split("/").find(Boolean);
    return /^\d+$/.test(id || "")
      ? { kind: "vimeo", src: `https://player.vimeo.com/video/${id}` }
      : null;
  }

  if (/\.mp4$/i.test(url.pathname)) {
    return { kind: "mp4", src: url.toString() };
  }
  return null;
}

export function uploadPreviewUrl(publicBaseUrl, uploadKey) {
  if (!publicBaseUrl || !uploadKey) return null;
  return `${publicBaseUrl.replace(/\/$/, "")}/${uploadKey.replace(/^\//, "")}`;
}

export function formatBytes(bytes) {
  const value = Number(bytes);
  if (!Number.isFinite(value) || value <= 0) return "—";
  const units = ["B", "KB", "MB", "GB"];
  let size = value;
  let unit = 0;
  while (size >= 1024 && unit < units.length - 1) {
    size /= 1024;
    unit += 1;
  }
  const rounded = size >= 10 || unit === 0 ? Math.round(size) : size.toFixed(1);
  return `${rounded} ${units[unit]}`;
}

export function formatTimestamp(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? String(value)
    : date.toLocaleString("en-IN");
}
