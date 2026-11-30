const AddStaffCard = ({ title, subtitle, icon: Icon, children }) => (
  <section className="border-surface-200 min-w-0 rounded-xl border bg-white p-4 sm:p-6">
    <div className="mb-5 flex items-start gap-3">
      {Icon && (
        <div className="bg-primary-500/10 text-primary-600 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg">
          <Icon size={19} aria-hidden="true" />
        </div>
      )}

      <div>
        <h2 className="text-brand-900 text-base font-semibold">{title}</h2>
        {subtitle && (
          <p className="text-surface-600 mt-1 text-xs">{subtitle}</p>
        )}
      </div>
    </div>

    {children}
  </section>
);

export default AddStaffCard;
