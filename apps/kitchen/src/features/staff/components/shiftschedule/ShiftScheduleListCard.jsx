import { Plus as FiPlus } from "lucide-react";
import { useMemo } from "react";
import ActionButton from "@/components/ui/button/ActionButton.jsx";
import DeleteButton from "@/components/ui/button/DeleteButton.jsx";
import EditButton from "@/components/ui/button/EditButton.jsx";
import Table from "@/components/ui/Table.jsx";
import { ShiftDot, StatusPill } from "./ShiftBadges.jsx";

const ShiftscheduleListCard = ({
  shifts,
  loading,
  onAdd,
  onEdit,
  onDelete,
  sectionRef,
}) => {
  const columns = useMemo(
    () => [
      { key: "serial", label: "#", render: (_row, index) => index + 1 },
      {
        key: "name",
        label: "Shift Name",
        render: (row) => (
          <span className="text-brand-900 inline-flex items-center gap-2 font-medium">
            <ShiftDot color={row.color} />
            {row.name}
          </span>
        ),
      },
      {
        key: "time",
        label: "Time",
        render: (row) => (
          <div className="leading-tight">
            {row.timeLines.map((line) => (
              <p key={line} className="whitespace-nowrap">
                {line}
              </p>
            ))}
          </div>
        ),
      },
      {
        key: "duration",
        label: "Duration",
        render: (row) => row.durationLabel,
      },
      {
        key: "assigned",
        label: "Assigned Staff",
        render: (row) => row.assignedCount,
      },
      {
        key: "status",
        label: "Status",
        render: (row) => <StatusPill status={row.status} />,
      },
      {
        key: "actions",
        label: "Actions",
        render: (row) => (
          <div className="flex items-center justify-center gap-1">
            <EditButton onClick={() => onEdit(row)} />
            <DeleteButton onClick={() => onDelete(row)} />
          </div>
        ),
      },
    ],
    [onEdit, onDelete],
  );

  return (
    <section
      ref={sectionRef}
      aria-label="Shift list"
      className="border-surface-200 rounded-lg border"
    >
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <h2 className="text-brand-900 text-sm font-semibold">
          Shift List ({shifts.length})
        </h2>
        <ActionButton
          variant="outline"
          icon={<FiPlus size={13} />}
          onClick={onAdd}
        >
          Add Shift
        </ActionButton>
      </div>
      <div
        className={
          loading ? "opacity-60 transition-opacity" : "transition-opacity"
        }
      >
        <Table
          columns={columns}
          data={shifts}
          minWidthClass="min-w-[620px]"
          emptyMessage={
            loading
              ? "Loading shifts..."
              : "No shifts yet. Add your first shift."
          }
        />
      </div>
    </section>
  );
};

export default ShiftscheduleListCard;
