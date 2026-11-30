import { useState } from "react";
import { cn } from "@hotelos/utils";

const SIZES = {
  sm: "h-8 w-8 text-xs",
  md: "h-10 w-10 text-sm",
  lg: "h-12 w-12 text-base",
  xl: "h-16 w-16 text-xl",
};

const getInitials = (name = "") =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");

/**
 * User avatar with an initials fallback when no image is available or the
 * image fails to load. Light theme only.
 *
 * @param {Object} props - Component properties.
 * @param {string} [props.src] - Image URL.
 * @param {string} [props.name] - Display name, used for initials and alt text.
 * @param {'sm'|'md'|'lg'|'xl'} [props.size='md'] - Avatar size.
 * @param {string} [props.className] - Extra classes for the avatar.
 * @returns {React.ReactElement}
 */
export function Avatar({ src, name = "", size = "md", className = "" }) {
  const [failedSrc, setFailedSrc] = useState(null);
  const dimensions = SIZES[size] || SIZES.md;
  const showImage = Boolean(src) && failedSrc !== src;

  if (showImage) {
    return (
      <img
        src={src}
        alt={name}
        loading="lazy"
        onError={() => setFailedSrc(src)}
        className={cn(
          "shrink-0 rounded-full object-cover",
          dimensions,
          className,
        )}
      />
    );
  }

  return (
    <span
      role="img"
      aria-label={name || "Avatar"}
      className={cn(
        "bg-brand-50 text-brand-700 inline-flex shrink-0 items-center justify-center rounded-full font-semibold",
        dimensions,
        className,
      )}
    >
      {getInitials(name) || "?"}
    </span>
  );
}

export default Avatar;
