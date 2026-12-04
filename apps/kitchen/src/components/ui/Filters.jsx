import { Filter as FiFilter } from "lucide-react";
const Filters = ({ filters, values, onChange }) => {
  return (
    <div className="border-surface-200 flex flex-wrap items-center gap-3">
      {filters.map((filter) => (
        <div key={filter.name} className="relative">
          <FiFilter
            size={14}
            className="text-surface-600 pointer-events-none absolute top-1/2 left-3 -translate-y-1/2"
          />

          <select
            value={values[filter.name]}
            onChange={(e) => onChange(filter.name, e.target.value)}
            className="border-surface-200 bg-background-50 text-surface-600 w-40 appearance-none rounded-lg border py-2 pr-8 pl-9 text-xs outline-none"
          >
            {filter.options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      ))}
    </div>
  );
};

export default Filters;
