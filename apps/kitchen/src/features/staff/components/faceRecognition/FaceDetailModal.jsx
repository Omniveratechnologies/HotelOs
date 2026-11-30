import ActionButton from "@/components/ui/button/ActionButton.jsx";
import Modal from "@/components/ui/Modal.jsx";
import StatusBadge from "@/components/ui/StatusBadge.jsx";
import FaceAvatar from "./FaceAvatar.jsx";
import { api, formatDate, imageUrl } from "../../utils/faceUtils.js";
import { useAsyncData } from "@/hooks/useAsyncData.js";

const ANGLE_LABEL = {
  FRONT: "Front",
  LEFT: "Left",
  RIGHT: "Right",
  UP: "Up",
  DOWN: "Down",
};

const FaceDetailModal = ({ row, onClose, onUpdate, onDelete }) => {
  const { data: detail, error } = useAsyncData(
    async (signal) => {
      if (!row) throw new Error("No row");
      const res = await api(`/${row._id}`, { signal });
      return res.data;
    },
    [row],
  );

  if (!row) return null;

  return (
    <Modal
      open
      onClose={onClose}
      title="Face photos"
      maxWidth="max-w-lg"
      footer={
        <>
          <ActionButton variant="outline" onClick={onClose}>
            Close
          </ActionButton>
          <ActionButton variant="outline" onClick={() => onUpdate(row)}>
            Update face
          </ActionButton>
          <ActionButton variant="danger" onClick={() => onDelete(row)}>
            Delete face data
          </ActionButton>
        </>
      }
    >
      <div className="flex items-center gap-3">
        <FaceAvatar src={row.photoUrl} name={row.name} size="h-11 w-11" />
        <div className="min-w-0 flex-1">
          <p className="text-brand-900 truncate text-sm font-semibold">
            {row.name}
          </p>
          <p className="text-surface-600 text-[11px]">
            {row.staffId} · {row.department} · {row.designation}
          </p>
        </div>
        <StatusBadge status={detail?.faceStatus || row.faceStatus} />
      </div>

      {error && (
        <p role="alert" className="mt-4 text-xs text-rose-600">
          {error}
        </p>
      )}
      {!detail && !error && (
        <p className="text-surface-600 mt-4 text-xs">Loading...</p>
      )}

      {detail && (
        <>
          <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-[11px]">
            <dt className="text-surface-600">Registered on</dt>
            <dd className="text-surface-600">
              {formatDate(detail.registeredAt)}
            </dd>
            <dt className="text-surface-600">Last updated</dt>
            <dd className="text-surface-600">
              {formatDate(detail.lastEnrolledAt)}
              {detail.lastEnrolledBy ? ` by ${detail.lastEnrolledBy}` : ""}
            </dd>
            <dt className="text-surface-600">Average quality</dt>
            <dd className="text-surface-600">
              {Math.round(detail.avgQuality * 100)}%
            </dd>
            <dt className="text-surface-600">Consent</dt>
            <dd className="text-surface-600">
              {detail.consent.given
                ? `Given on ${formatDate(detail.consent.givenAt)}`
                : "Not recorded"}
            </dd>
          </dl>

          <div
            className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-5"
            aria-label="Stored photos"
          >
            {detail.samples.map((sample) => (
              <figure key={sample._id} className="space-y-1">
                <img
                  src={imageUrl(sample.imagePath)}
                  alt={`${ANGLE_LABEL[sample.angle] || sample.angle} photo of ${row.name}`}
                  loading="lazy"
                  decoding="async"
                  className="border-surface-200 aspect-square w-full rounded-md border bg-white object-cover"
                />
                <figcaption className="text-surface-600 text-center text-[10px]">
                  {ANGLE_LABEL[sample.angle] || sample.angle} ·{" "}
                  {Math.round(sample.qualityScore * 100)}%
                </figcaption>
              </figure>
            ))}
            {!detail.samples.length && (
              <p className="text-surface-600 col-span-full text-xs">
                No photos stored.
              </p>
            )}
          </div>
        </>
      )}
    </Modal>
  );
};

export default FaceDetailModal;
