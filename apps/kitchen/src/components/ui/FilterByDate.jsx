const FilterByDate = ({ value, onChange, label = "Filter by date" }) => {
  return (
    <div className="relative w-40">
      <input
        type="date"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="border-surface-200 bg-background-50 text-surface-600 w-full rounded-lg border py-2 pr-3 pl-9 text-xs outline-none focus:border-white"
        aria-label={label}
      />
    </div>
  );
};

export default FilterByDate;
