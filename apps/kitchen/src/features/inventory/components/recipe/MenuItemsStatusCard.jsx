const MenuItemStatusCard = ({ form, onChange }) => {
  const toggleActive = () => {
    onChange({ target: { name: "isActive", value: !form.isActive } });
  };

  const handleTextChange = (e) => {
    onChange(e);
  };

  return (
    <div className="bg-slate border-surface-200/70 rounded-xl border p-4">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-surface-600 text-sm font-semibold">
          Menu Item Status
        </h3>

        <button
          type="button"
          onClick={toggleActive}
          className={`relative h-6 w-11 rounded-full transition ${
            form.isActive ? "bg-primary-500" : "bg-background-100"
          }`}
        >
          <span
            className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-transform ${
              form.isActive ? "translate-x-5" : "translate-x-0.5"
            }`}
          />
        </button>
      </div>

      <div className="space-y-4">
        <div>
          <label className="text-surface-600 mb-1.5 block text-xs font-medium">
            Selling Price (₹) <span className="text-red-500">*</span>
          </label>
          <input
            type="number"
            name="sellingPrice"
            value={form.sellingPrice}
            onChange={handleTextChange}
            className="border-surface-200 bg-background-50 text-brand-900 w-full rounded-lg border px-3 py-2.5 text-sm outline-none"
          />
        </div>

        <div>
          <label className="text-surface-600 mb-1.5 flex items-center justify-between text-xs font-medium">
            Description
            <span className="text-surface-600 text-[10px]">
              {(form.description || "").length}/500
            </span>
          </label>
          <textarea
            name="description"
            value={form.description}
            onChange={handleTextChange}
            maxLength={500}
            rows={4}
            className="border-surface-200 bg-background-50 text-brand-900 w-full resize-none rounded-lg border px-3 py-2.5 text-sm outline-none"
          />
        </div>
      </div>
    </div>
  );
};

export default MenuItemStatusCard;
