import { Header, LiveClock } from "@hotelos/ui/components";
import SearchBar from "./SearchBar.jsx";

/**
 * Backwards-compatible page header built on the shared HotelOS Header.
 * The global KitchenLayout owns the sidebar, so this component only renders
 * the sticky page header.
 */
const Navbar = ({
  title,
  subtitle,
  breadcrumb,
  pageAction,
  showPageHeading = false,
  searchTerm,
  setSearchTerm,
  placeholder = "Search...",
}) => {
  return (
    <Header
      pageTitle={title}
      pageDescription={breadcrumb || subtitle}
      className="flex items-center gap-3"
    >
      {!showPageHeading && (
        <SearchBar
          searchTerm={searchTerm}
          setSearchTerm={setSearchTerm}
          placeholder={placeholder || "Search order, items,..."}
        />
      )}
      {showPageHeading && pageAction ? <div>{pageAction}</div> : null}
      <LiveClock className="hidden shrink-0 text-right sm:block" />
    </Header>
  );
};

export default Navbar;
