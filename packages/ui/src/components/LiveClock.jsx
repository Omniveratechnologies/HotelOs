import { useEffect, useState } from "react";
import { cn } from "@hotelos/utils";

/**
 * Live clock with an optional date line, formatted for en-US. Updates once per
 * second and clears its interval on unmount. Light theme only.
 *
 * @param {Object} props - Component properties.
 * @param {boolean} [props.showSeconds=true] - Include seconds in the time.
 * @param {boolean} [props.showDate=true] - Show the date below the time.
 * @param {string} [props.className] - Extra classes for the container.
 * @returns {React.ReactElement}
 */
export function LiveClock({
  showSeconds = true,
  showDate = true,
  className = "",
}) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  const time = now.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    ...(showSeconds ? { second: "2-digit" } : {}),
    hour12: true,
  });
  const date = now.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  return (
    <div
      role="timer"
      aria-live="off"
      className={cn("flex flex-col gap-0.5 leading-tight", className)}
    >
      <span className="text-brand-900 text-sm font-semibold tabular-nums">
        {time}
      </span>
      {showDate && <span className="text-surface-600 text-xs">{date}</span>}
    </div>
  );
}

export default LiveClock;
