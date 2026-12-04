import { cn } from "@hotelos/utils";

const BUTTON_BASE =
  "flex h-8 min-w-8 cursor-pointer items-center justify-center rounded-md border px-2 text-xs font-medium transition-colors focus-visible:ring-brand-300 focus-visible:ring-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-40";
const BUTTON_IDLE =
  "border-surface-200 text-surface-600 hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700";
const BUTTON_ACTIVE = "border-brand-900 bg-brand-900 text-white";

/**
 * Builds a compact page list with ellipses for large ranges.
 *
 * @param {number} page - Current page (1-based).
 * @param {number} totalPages - Number of pages.
 * @param {number} siblingCount - Pages shown on either side of the current page.
 * @returns {(number|string)[]} Page numbers interleaved with ellipsis markers.
 */
function getPageItems(page, totalPages, siblingCount) {
  const siblings = Math.max(0, Math.floor(siblingCount));
  const first = 1;
  const last = totalPages;
  const left = Math.max(first + 1, page - siblings);
  const right = Math.min(last - 1, page + siblings);
  const items = [first];

  if (left > first + 1) items.push("start-ellipsis");
  for (let current = left; current <= right; current += 1) {
    items.push(current);
  }
  if (right < last - 1) items.push("end-ellipsis");
  if (last > first) items.push(last);

  return items;
}

function ChevronIcon({ direction }) {
  return (
    <svg
      aria-hidden="true"
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polyline
        points={direction === "left" ? "15 18 9 12 15 18" : "9 18 15 12 9 18"}
      />
    </svg>
  );
}

/**
 * Light-theme pagination with previous/next controls, numbered pages and
 * ellipses for long ranges. Renders nothing when there is at most one page.
 *
 * @param {Object} props - Component properties.
 * @param {number} props.page - Current page (1-based).
 * @param {number} props.totalPages - Total number of pages.
 * @param {(page: number) => void} [props.onChange] - Called with the new page.
 * @param {number} [props.siblingCount=1] - Pages shown around the current page.
 * @param {string} [props.className] - Extra classes for the container.
 * @returns {React.ReactElement|null}
 */
export function Pagination({
  page,
  totalPages,
  onChange,
  siblingCount = 1,
  className = "",
}) {
  const pages = Number(totalPages) || 0;
  if (pages <= 1) return null;

  const current = Math.min(Math.max(Math.trunc(Number(page)) || 1, 1), pages);
  const goTo = (next) => {
    if (typeof onChange === "function" && next !== current) onChange(next);
  };

  return (
    <nav
      aria-label="Pagination"
      className={cn(
        "flex flex-wrap items-center justify-between gap-3 px-2 py-3",
        className,
      )}
    >
      <p className="text-surface-600 mx-2 text-xs">
        Page {current} of {pages}
      </p>

      <div className="flex items-center gap-1">
        <button
          type="button"
          aria-label="Previous page"
          disabled={current === 1}
          onClick={() => goTo(current - 1)}
          className={cn(BUTTON_BASE, BUTTON_IDLE)}
        >
          <ChevronIcon direction="left" />
        </button>

        {getPageItems(current, pages, siblingCount).map((item) =>
          typeof item === "number" ? (
            <button
              key={item}
              type="button"
              aria-label={`Page ${item}`}
              aria-current={item === current ? "page" : undefined}
              onClick={() => goTo(item)}
              className={cn(
                BUTTON_BASE,
                item === current ? BUTTON_ACTIVE : BUTTON_IDLE,
              )}
            >
              {item}
            </button>
          ) : (
            <span
              key={item}
              aria-hidden="true"
              className="text-surface-500 flex h-8 min-w-8 items-center justify-center text-xs"
            >
              …
            </span>
          ),
        )}

        <button
          type="button"
          aria-label="Next page"
          disabled={current === pages}
          onClick={() => goTo(current + 1)}
          className={cn(BUTTON_BASE, BUTTON_IDLE)}
        >
          <ChevronIcon direction="right" />
        </button>
      </div>
    </nav>
  );
}

export default Pagination;
