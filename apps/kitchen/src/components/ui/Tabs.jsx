const EMPTY_ARRAY = [];

const Tabs = ({ tabs = EMPTY_ARRAY, activeTab, onChange }) => {
  return (
    <div className="border-surface-200 bg-background-50 flex rounded-lg border p-1">
      {tabs.map((tab) => {
        const isActive = activeTab === tab.value;

        return (
          <button
            key={tab.value}
            type="button"
            onClick={() => onChange(tab.value)}
            className={`rounded-md px-4 py-1.5 text-xs font-semibold transition ${
              isActive
                ? "bg-emerald-300 text-white"
                : "text-surface-600 hover:text-brand-900"
            }`}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
};

export default Tabs;
