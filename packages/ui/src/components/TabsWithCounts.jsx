import { useEffect, useRef, useState } from "react";
import { cn } from "@hotelos/utils";

/**
 * @typedef {Object} TabWithCount
 * @property {string} id - Stable tab identifier.
 * @property {string} label - Tab label.
 * @property {number} [count] - Optional count badge.
 */

function Chevron({ direction }) {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <path
        d={direction === "left" ? "m15 18-6-6 6-6" : "m9 6 6 6-6 6"}
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Underline tabs with count badges. The strip scrolls horizontally across the
 * full available width (thin scrollbar + arrow buttons) and never creates a
 * vertical scrollbar. Keyboard operable via arrow/Home/End keys.
 *
 * @param {{ tabs: TabWithCount[], activeId: string, onChange: (id: string) => void, className?: string }} props
 */
export function TabsWithCounts({ tabs, activeId, onChange, className = "" }) {
  const scrollRef = useRef(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateArrows = () => {
    const element = scrollRef.current;
    if (!element) return;
    setCanScrollLeft(element.scrollLeft > 2);
    setCanScrollRight(
      element.scrollLeft + element.clientWidth < element.scrollWidth - 2,
    );
  };

  useEffect(() => {
    updateArrows();
    window.addEventListener("resize", updateArrows);
    return () => window.removeEventListener("resize", updateArrows);
  }, [tabs.length]);

  const scrollTabs = (direction) => {
    scrollRef.current?.scrollBy({
      left: direction === "left" ? -240 : 240,
      behavior: "smooth",
    });
  };

  const handleKeyDown = (event, index) => {
    let next = null;
    if (event.key === "ArrowRight") next = (index + 1) % tabs.length;
    if (event.key === "ArrowLeft")
      next = (index - 1 + tabs.length) % tabs.length;
    if (event.key === "Home") next = 0;
    if (event.key === "End") next = tabs.length - 1;
    if (next !== null) {
      event.preventDefault();
      onChange(tabs[next].id);
    }
  };

  return (
    <div className="relative w-full min-w-0">
      {canScrollLeft && (
        <button
          type="button"
          aria-label="Scroll tabs left"
          onClick={() => scrollTabs("left")}
          className="text-surface-600 hover:text-brand-900 absolute top-1/2 left-0 z-10 flex h-8 w-7 -translate-y-1/2 items-center justify-center rounded-r-md border border-gray-200 bg-white shadow-sm"
        >
          <Chevron direction="left" />
        </button>
      )}

      <div
        ref={scrollRef}
        role="tablist"
        onScroll={updateArrows}
        className={cn(
          "scrollbar-thin flex w-full gap-1 overflow-x-auto overflow-y-hidden border-b border-gray-200",
          className,
        )}
      >
        {tabs.map((tab, index) => {
          const active = tab.id === activeId;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              tabIndex={active ? 0 : -1}
              onClick={() => onChange(tab.id)}
              onKeyDown={(event) => handleKeyDown(event, index)}
              className={cn(
                "flex shrink-0 items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-medium whitespace-nowrap transition-colors focus-visible:outline-none",
                active
                  ? "border-brand-700 text-brand-900"
                  : "text-surface-500 hover:text-brand-800 border-transparent",
              )}
            >
              {tab.label}
              {tab.count != null && (
                <span
                  className={cn(
                    "flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-xs font-semibold",
                    active
                      ? "bg-brand-50 text-brand-700"
                      : "text-surface-500 bg-gray-100",
                  )}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {canScrollRight && (
        <button
          type="button"
          aria-label="Scroll tabs right"
          onClick={() => scrollTabs("right")}
          className="text-surface-600 hover:text-brand-900 absolute top-1/2 right-0 z-10 flex h-8 w-7 -translate-y-1/2 items-center justify-center rounded-l-md border border-gray-200 bg-white shadow-sm"
        >
          <Chevron direction="right" />
        </button>
      )}
    </div>
  );
}

export default TabsWithCounts;
