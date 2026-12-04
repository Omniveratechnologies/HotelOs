const StockAdjustmentDifference = ({
  currentStock = 0,
  physicalStock = "",
  unit = "",
}) => {
  const current = Number(currentStock) || 0;
  const physical = physicalStock === "" ? null : Number(physicalStock);

  const difference = physical === null ? null : physical - current;

  const isIncrease = difference > 0;
  const isDecrease = difference < 0;

  const differenceColor = isIncrease
    ? "text-primary-600"
    : isDecrease
      ? "text-rose-600"
      : "text-surface-600";

  return (
    <div>
      <label className="text-surface-600 mb-1.5 block text-xs font-medium">
        Difference
      </label>

      <div
        className={`inline-flex min-h-11 items-center rounded-lg px-4 py-2.5 text-sm font-semibold ${
          difference === null
            ? "bg-background-100 text-surface-600"
            : isIncrease
              ? "bg-primary-500/10"
              : isDecrease
                ? "bg-rose-600/10"
                : "bg-background-100"
        } ${differenceColor}`}
      >
        {difference === null
          ? "—"
          : `${difference > 0 ? "+" : ""}${difference} ${unit}`}
      </div>
    </div>
  );
};

export default StockAdjustmentDifference;
