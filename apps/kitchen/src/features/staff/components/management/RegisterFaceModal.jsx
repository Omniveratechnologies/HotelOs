import { useState, useEffect, useRef } from "react";
import { ScanFace, X } from "lucide-react";
import Button from "@/components/ui/button/Button";

const RegisterFaceModal = ({ open, staffId, onClose, onSubmit, loading }) => {
  const [embeddingRef, setEmbeddingRef] = useState("");
  const [error, setError] = useState("");
  const [stream, setStream] = useState(null);
  const [cameraError, setCameraError] = useState("");
  const videoRef = useRef(null);

  useEffect(() => {
    if (!open) return;

    let active = true;
    let mediaStream;

    const startCamera = async () => {
      try {
        mediaStream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: "user",
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });

        if (!active) {
          mediaStream.getTracks().forEach((track) => track.stop());
          return;
        }

        setStream(mediaStream);
        setCameraError("");
      } catch {
        if (active) {
          setCameraError(
            "Camera access failed. Allow camera permission and try again.",
          );
        }
      }
    };

    startCamera();

    return () => {
      active = false;
      mediaStream?.getTracks().forEach((track) => track.stop());
      setStream((currentStream) => {
        currentStream?.getTracks().forEach((track) => track.stop());
        return null;
      });
    };
  }, [open]);

  useEffect(() => {
    if (!videoRef.current || !stream) return;

    videoRef.current.srcObject = stream;

    videoRef.current.play().catch(() => {
      setCameraError("Could not start the camera preview.");
    });
  }, [stream]);

  const submit = async (event) => {
    event.preventDefault();

    if (!embeddingRef.trim()) {
      setError("Enter a valid reference from your face-recognition system.");
      return;
    }

    setError("");

    try {
      await onSubmit(embeddingRef.trim());
      setEmbeddingRef("");
    } catch (err) {
      setError(err.message || "Face registration failed.");
    }
  };

  if (!open) return null;

  return (
    <div
      className="bg-background-100/30 fixed inset-0 z-50 flex items-center justify-center p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="register-face-title"
        className="border-surface-200 w-full max-w-md rounded-xl border bg-white p-6"
      >
        <div className="mb-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <ScanFace className="text-primary-600" />
            <h2 id="register-face-title" className="font-semibold">
              Register Face
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="text-surface-600 hover:bg-background-100 rounded p-2 focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:outline-none"
            aria-label="Close face registration"
          >
            <X size={18} />
          </button>
        </div>

        <p className="text-surface-600 mb-4 text-sm">
          Staff ID: <span className="text-surface-600">{staffId}</span>
        </p>

        <form onSubmit={submit} className="space-y-4">
          <div>
            <label
              className="text-surface-600 mb-2 block text-xs"
              htmlFor="embeddingRef"
            >
              Face embedding reference
            </label>

            <input
              id="embeddingRef"
              value={embeddingRef}
              onChange={(event) => setEmbeddingRef(event.target.value)}
              className="border-surface-200 bg-background-50 w-full rounded-lg border px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
              placeholder="Reference returned by your face provider"
            />
          </div>

          {error && (
            <p role="alert" className="text-xs text-rose-600">
              {error}
            </p>
          )}

          <video
            ref={videoRef}
            autoPlay
            muted
            playsInline
            className="bg-background-100 aspect-video w-full rounded-lg object-cover"
          />

          {cameraError && (
            <p role="alert" className="text-sm text-rose-600">
              {cameraError}
            </p>
          )}

          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={onClose}>
              Cancel
            </Button>

            <Button type="submit" disabled={loading}>
              {loading ? "Registering..." : "Register Face"}
            </Button>
          </div>
        </form>
      </section>
    </div>
  );
};

export default RegisterFaceModal;
