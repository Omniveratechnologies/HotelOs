import { useState } from "react";
import { initialsOf } from "../../utils/faceUtils.js";

const FaceAvatar = ({ src, name, size = "h-9 w-9", className = "" }) => {
  const [failed, setFailed] = useState(false);

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={name || "Staff"}
        loading="lazy"
        decoding="async"
        onError={() => setFailed(true)}
        className={`${size} border-surface-200 shrink-0 rounded-full border object-cover ${className}`}
      />
    );
  }
  return (
    <span
      aria-label={name || "Staff"}
      className={`${size} border-surface-200 bg-background-100 text-surface-600 inline-flex shrink-0 items-center justify-center rounded-full border text-[11px] font-semibold ${className}`}
    >
      {initialsOf(name)}
    </span>
  );
};

export default FaceAvatar;
