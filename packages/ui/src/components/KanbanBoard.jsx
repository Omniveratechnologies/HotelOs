import { Children, isValidElement } from "react";
import { cn } from "@hotelos/utils";
import { EmptyState } from "./EmptyState.jsx";
import { StatusChip } from "./StatusChip.jsx";

const EMPTY_COLUMNS = [];

/** Column tones map onto the shared StatusChip's fixed variant set. */
const TONE_VARIANTS = {
  neutral: "neutral",
  info: "info",
  pending: "pending",
  warning: "pending",
  success: "confirmed",
  danger: "cancelled",
};

/**
 * @typedef {Object} KanbanColumnMeta
 * @property {string} [id] - Column id, matched against each child's `column`, `columnId` or `status` prop.
 * @property {string} title - Column heading.
 * @property {number} [count] - Overrides the count derived from children.
 * @property {'neutral'|'info'|'pending'|'warning'|'success'|'danger'} [tone] - Status dot tone.
 * @property {string} [emptyTitle] - Empty-state title shown when the column has no children.
 * @property {React.ReactNode} [children] - Explicit column content (otherwise board children are matched by id).
 * @property {string} [className] - Extra classes for the column.
 */

/**
 * A single Kanban column: sticky light header with title, count and optional
 * tone dot, plus an EmptyState when there is no content. Children own their
 * own styling and animation.
 *
 * @param {Object} props - Component properties.
 * @param {string} props.title - Column heading.
 * @param {number} [props.count] - Item count (derived from children when omitted).
 * @param {'neutral'|'info'|'pending'|'warning'|'success'|'danger'} [props.tone] - Status dot tone.
 * @param {string} [props.emptyTitle] - Empty-state title.
 * @param {React.ReactNode} props.children - Column content.
 * @param {string} [props.className] - Extra classes for the column.
 * @returns {React.ReactElement}
 */
export function KanbanColumn({
  title,
  count,
  tone,
  emptyTitle,
  children,
  className = "",
}) {
  const items = Children.toArray(children);
  const displayCount = typeof count === "number" ? count : items.length;

  return (
    <section
      className={cn("flex min-h-0 min-w-0 flex-col", className)}
      aria-label={title}
    >
      <div className="border-surface-200 bg-background-50 sticky top-0 z-10 flex items-center justify-between gap-2 border-b px-3 py-3">
        <h2 className="text-brand-900 truncate text-xs font-semibold tracking-wider uppercase">
          {title}
        </h2>
        <StatusChip
          variant={TONE_VARIANTS[tone] || "neutral"}
          dot={Boolean(tone)}
          className="shrink-0"
        >
          {displayCount}
        </StatusChip>
      </div>

      <div className="flex flex-1 flex-col gap-3 overflow-y-auto p-3">
        {items.length > 0 ? (
          items
        ) : (
          <EmptyState
            title={emptyTitle || "Nothing here yet"}
            className="py-10"
          />
        )}
      </div>
    </section>
  );
}

/**
 * Light Kanban board shell. Given column metadata, it matches board children
 * to columns by `column` / `columnId` / `status` props, or renders explicit
 * `column.children`. With no columns supplied, children are rendered directly.
 * No animation is applied here — card children manage their own transitions.
 *
 * @param {Object} props - Component properties.
 * @param {KanbanColumnMeta[]} [props.columns] - Column metadata.
 * @param {React.ReactNode} props.children - Cards to distribute among columns.
 * @param {string} [props.className] - Extra classes for the board grid.
 * @returns {React.ReactElement}
 */
export function KanbanBoard({
  columns = EMPTY_COLUMNS,
  children,
  className = "",
}) {
  const items = Children.toArray(children);

  return (
    <div
      className={cn(
        "grid grid-cols-[repeat(auto-fit,minmax(min(100%,260px),1fr))] gap-4",
        className,
      )}
    >
      {columns.length === 0
        ? items
        : columns.map((column) => {
            const columnId = column.id ?? column.key;
            const columnChildren =
              column.children != null
                ? Children.toArray(column.children)
                : columnId
                  ? items.filter(
                      (child) =>
                        isValidElement(child) &&
                        (child.props?.column ??
                          child.props?.columnId ??
                          child.props?.status) === columnId,
                    )
                  : items;

            return (
              <KanbanColumn
                key={columnId ?? column.title}
                title={column.title}
                count={column.count ?? columnChildren.length}
                tone={column.tone}
                emptyTitle={column.emptyTitle}
                className={column.className}
              >
                {columnChildren}
              </KanbanColumn>
            );
          })}
    </div>
  );
}

export default KanbanBoard;
