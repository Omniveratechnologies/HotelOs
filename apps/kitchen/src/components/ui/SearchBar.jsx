import { Search } from "lucide-react";

/** Light-themed search input compatible with the legacy SearchBar props. */
const SearchBar = ({
  searchTerm = "",
  setSearchTerm,
  placeholder = "Search...",
  className = "",
}) => (
  <div className={`relative min-w-0 flex-1 sm:max-w-xs ${className}`}>
    <Search
      size={15}
      aria-hidden="true"
      className="text-surface-500 absolute top-1/2 left-3 -translate-y-1/2"
    />
    <input
      type="search"
      value={searchTerm}
      onChange={(event) => setSearchTerm?.(event.target.value)}
      placeholder={placeholder}
      aria-label={placeholder}
      className="border-surface-200 text-brand-900 placeholder:text-surface-500 focus:border-primary-400 focus:ring-primary-400 w-full rounded-lg border bg-white py-2 pr-3 pl-9 text-sm outline-none focus:ring-1"
    />
  </div>
);

export default SearchBar;
