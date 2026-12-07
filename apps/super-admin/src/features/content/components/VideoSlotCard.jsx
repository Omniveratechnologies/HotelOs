import { useState } from "react";
import { Link2, Trash2, UploadCloud, VideoOff } from "lucide-react";
import {
  Button,
  ConfirmDialog,
  EmptyState,
  InlineBanner,
  Input,
  ProgressBar,
  SectionCard,
} from "@hotelos/ui/components";
import { uploadToR2 } from "../api/uploadVideo.js";
import {
  deriveVideoSource,
  formatBytes,
  formatTimestamp,
  MAX_UPLOAD_BYTES,
  SUPPORTED_UPLOAD_TYPES,
  uploadPreviewUrl,
  validateHttpsUrl,
} from "../utils/video.js";
import VideoPreview from "./VideoPreview.jsx";

const IDLE_UPLOAD = { status: "idle", progress: 0, fileName: "" };

const TOGGLE_CLASS = (active) =>
  `inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
    active
      ? "bg-primary-500 text-white shadow-xs"
      : "text-brand-700 hover:bg-white hover:text-brand-900"
  }`;

export default function VideoSlotCard({
  slot,
  label,
  description,
  settings,
  publicBaseUrl,
  mutations,
}) {
  const slotData = settings[slot] || {};
  const savedLink = slotData.linkUrl || "";
  const hasUpload = Boolean(slotData.uploadKey);

  // A toggle is only a local override until its PATCH succeeds; the server
  // setting becomes authoritative again afterwards. Switching modes never
  // deletes an upload, so users can switch back without losing their file.
  const [modeOverride, setModeOverride] = useState(null);
  const mode = modeOverride ?? (slotData.mode === "UPLOAD" ? "UPLOAD" : "LINK");

  const [linkDraft, setLinkDraft] = useState(null);
  const linkValue = linkDraft ?? savedLink;
  const [linkError, setLinkError] = useState("");
  const [notice, setNotice] = useState(null);
  const [uploadState, setUploadState] = useState(IDLE_UPLOAD);
  const [dragging, setDragging] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const { saveLink, setMode, requestUploadUrl, confirmUpload, deleteUpload } =
    mutations;
  const uploadBusy =
    requestUploadUrl.isPending ||
    confirmUpload.isPending ||
    uploadState.status !== "idle";

  const resolved = slotData.resolved;
  const backendPreview =
    slotData.mode === mode && resolved?.kind && resolved?.src ? resolved : null;
  let preview = null;
  if (mode === "LINK") {
    preview = backendPreview || deriveVideoSource(savedLink);
  } else if (hasUpload) {
    preview =
      backendPreview ||
      (publicBaseUrl
        ? {
            kind: "mp4",
            src: uploadPreviewUrl(publicBaseUrl, slotData.uploadKey),
          }
        : null);
  }

  const notify = (variant, text) => setNotice({ variant, text });

  async function handleModeChange(nextMode) {
    if (nextMode === mode) return;
    setNotice(null);
    setModeOverride(nextMode);
    try {
      await setMode.mutateAsync({
        slot,
        mode: nextMode,
        linkUrl: savedLink || null,
      });
      setModeOverride(null);
    } catch (err) {
      // Keep the attempted mode visible so the user can retry or switch back.
      notify("error", err?.message || "Could not change the video mode.");
    }
  }

  async function handleSaveLink(event) {
    event.preventDefault();
    const error = validateHttpsUrl(linkValue);
    if (error) {
      setLinkError(error);
      return;
    }
    setLinkError("");
    setNotice(null);
    try {
      await saveLink.mutateAsync({ slot, linkUrl: linkValue.trim() });
      setLinkDraft(null);
      setModeOverride(null);
      notify("success", "Link saved.");
    } catch (err) {
      notify("error", err?.message || "Could not save the link.");
    }
  }

  async function handleFile(file) {
    if (!file || uploadBusy) return;
    setNotice(null);
    if (!SUPPORTED_UPLOAD_TYPES.includes(file.type)) {
      notify("error", "Only MP4 and WebM videos are supported.");
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      notify("error", "Video must be 250 MB or smaller.");
      return;
    }

    setUploadState({ status: "uploading", progress: 0, fileName: file.name });
    try {
      // The backend signs the upload URL with this exact content type.
      const ticket = await requestUploadUrl.mutateAsync({
        slot,
        fileName: file.name,
        contentType: file.type,
        size: file.size,
      });
      if (!ticket?.uploadUrl || !ticket?.key) {
        throw new Error("The server did not return an upload URL.");
      }
      await uploadToR2(ticket.uploadUrl, file, (progress) =>
        setUploadState((current) => ({ ...current, progress })),
      );
      setUploadState((current) => ({ ...current, status: "confirming" }));
      await confirmUpload.mutateAsync({
        slot,
        key: ticket.key,
        fileName: file.name,
        contentType: file.type,
        size: file.size,
      });
      setUploadState(IDLE_UPLOAD);
      setModeOverride(null);
      notify("success", "Video uploaded and saved.");
    } catch (err) {
      setUploadState(IDLE_UPLOAD);
      notify("error", err?.message || "Upload failed. Please try again.");
    }
  }

  async function handleDelete() {
    try {
      await deleteUpload.mutateAsync(slot);
      setConfirmOpen(false);
      setUploadState(IDLE_UPLOAD);
      notify("success", "Uploaded video deleted.");
    } catch (err) {
      notify("error", err?.message || "Could not delete the uploaded video.");
    }
  }

  return (
    <SectionCard
      title={
        <span className="block">
          <span className="text-brand-900 block text-base font-semibold">
            {label}
          </span>
          {description && (
            <span className="mt-0.5 block text-xs font-normal text-gray-500">
              {description}
            </span>
          )}
        </span>
      }
      action={
        <div
          className="inline-flex rounded-lg border border-gray-200 bg-gray-50 p-1"
          role="group"
          aria-label={`${label} video mode`}
        >
          {[
            { value: "LINK", text: "Link", icon: Link2 },
            { value: "UPLOAD", text: "Upload", icon: UploadCloud },
          ].map(({ value, text, icon: Icon }) => (
            <button
              key={value}
              type="button"
              aria-pressed={mode === value}
              onClick={() => handleModeChange(value)}
              className={TOGGLE_CLASS(mode === value)}
            >
              <Icon size={14} aria-hidden="true" />
              {text}
            </button>
          ))}
        </div>
      }
    >
      <div className="space-y-4">
        {notice && (
          <InlineBanner variant={notice.variant}>{notice.text}</InlineBanner>
        )}

        <div className="rounded-xl border border-gray-200 bg-slate-50 p-3">
          <p className="text-brand-900 mb-2 text-xs font-semibold tracking-wide uppercase">
            Preview
          </p>
          {preview?.src ? (
            <VideoPreview
              key={preview.src}
              kind={preview.kind}
              src={preview.src}
              title={`${label} video preview`}
            />
          ) : (
            <EmptyState
              icon={VideoOff}
              title="No video configured"
              hint="Save a link or upload a video to preview it here."
              className="py-8"
            />
          )}
        </div>

        {mode === "LINK" ? (
          <form onSubmit={handleSaveLink} className="space-y-3">
            <Input
              id={`${slot}-link-url`}
              label="Video URL"
              type="url"
              inputMode="url"
              placeholder="https://…"
              value={linkValue}
              onChange={(event) => {
                setLinkDraft(event.target.value);
                if (linkError) setLinkError("");
              }}
              error={linkError || undefined}
              hint="YouTube, Vimeo or a direct https .mp4 link."
            />
            <div className="flex flex-wrap items-center gap-3">
              <Button type="submit" size="sm" loading={saveLink.isPending}>
                Save link
              </Button>
              <span className="text-xs text-gray-500">
                Saved link:{" "}
                {savedLink ? (
                  <a
                    href={savedLink}
                    target="_blank"
                    rel="noreferrer"
                    title={savedLink}
                    className="text-primary-600 inline-block max-w-[220px] truncate align-bottom underline-offset-2 hover:underline"
                  >
                    {savedLink}
                  </a>
                ) : (
                  "none"
                )}
              </span>
            </div>
          </form>
        ) : (
          <div className="space-y-3">
            <div
              onDragOver={(event) => {
                event.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(event) => {
                event.preventDefault();
                setDragging(false);
                handleFile(event.dataTransfer.files?.[0]);
              }}
              className={`flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed p-5 text-center transition ${
                dragging
                  ? "border-primary-500 bg-primary-50"
                  : "border-gray-300 bg-white"
              }`}
            >
              <UploadCloud
                size={24}
                className="text-brand-700/60"
                aria-hidden="true"
              />
              <p className="text-brand-900 text-sm font-semibold">
                Drag &amp; drop a video here
              </p>
              <p className="text-xs text-gray-500">
                MP4 or WebM · up to 250 MB
              </p>
              <label
                className={`mt-1 cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                  uploadBusy
                    ? "pointer-events-none border-gray-200 text-gray-400"
                    : "text-brand-900 border-gray-200 hover:bg-gray-50"
                }`}
              >
                <input
                  type="file"
                  accept={SUPPORTED_UPLOAD_TYPES.join(",")}
                  aria-label={`Choose ${label} video`}
                  disabled={uploadBusy}
                  className="sr-only"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    event.target.value = "";
                    handleFile(file);
                  }}
                />
                Choose file
              </label>
            </div>

            {uploadState.status !== "idle" && (
              <ProgressBar
                value={
                  uploadState.status === "confirming"
                    ? 100
                    : uploadState.progress
                }
                label={
                  uploadState.status === "confirming"
                    ? "Saving video…"
                    : `Uploading ${uploadState.fileName}…`
                }
              />
            )}

            {hasUpload && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-gray-200 bg-white p-3">
                <div className="min-w-0">
                  <p className="text-brand-900 truncate text-sm font-semibold">
                    {slotData.fileName || "Uploaded video"}
                  </p>
                  <p className="text-xs text-gray-500">
                    {formatBytes(slotData.size)} · Uploaded{" "}
                    {formatTimestamp(slotData.uploadedAt)}
                  </p>
                </div>
                <Button
                  variant="dangerGhost"
                  size="sm"
                  icon={Trash2}
                  onClick={() => setConfirmOpen(true)}
                >
                  Delete uploaded video
                </Button>
              </div>
            )}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Delete uploaded video?"
        message="This removes the uploaded object from storage. The slot will no longer play this video."
        confirmLabel="Delete video"
        cancelLabel="Keep video"
        loading={deleteUpload.isPending}
        onConfirm={handleDelete}
      />
    </SectionCard>
  );
}
