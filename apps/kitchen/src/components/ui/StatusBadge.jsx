import KitchenStatusChip from "@/components/KitchenStatusChip.jsx";

/** Legacy StatusBadge prop shape backed by the shared StatusChip. */
const StatusBadge = ({ status }) => <KitchenStatusChip status={status} />;

export default StatusBadge;
