const TABS = [
  { key: "overview", label: "Shift Overview" },
  { key: "roster", label: "Staff Schedule" },
  { key: "calendar", label: "Shift Calendar" },
];

const ShiftscheduleTabs = ({ active, onChange }) => (
  <div
    role="tablist"
    aria-label="Shift & Schedule views"
    className="border-surface-200 flex gap-6 border-b"
  >
    {TABS.map((tab) => {
      const selected = tab.key === active;
      return (
        <button
          key={tab.key}
          type="button"
          role="tab"
          aria-selected={selected}
          onClick={() => onChange(tab.key)}
          className={`-mb-px border-b-2 px-1 pb-3 text-xs font-medium transition ${
            selected
              ? "text-primary-600 border-emerald-400"
              : "text-surface-600 hover:text-surface-600 border-transparent"
          }`}
        >
          {tab.label}
        </button>
      );
    })}
  </div>
);

export default ShiftscheduleTabs;
