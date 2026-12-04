const VARIANTS = {
  primary: "bg-primary-500 text-white hover:bg-primary-500",
  outline:
    "border border-surface-200 text-surface-600 hover:bg-background-100 hover:text-brand-900",
  danger: "bg-rose-600 text-white hover:bg-rose-600",
  ghost: "text-surface-600 hover:bg-background-100 hover:text-brand-900",
};

const ActionButton = ({
  children,
  icon,
  onClick,
  variant = "primary",
  type = "button",
  disabled = false,
  className = "",
}) => {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-xs font-medium whitespace-nowrap transition disabled:cursor-not-allowed disabled:opacity-50 ${
        VARIANTS[variant] || VARIANTS.primary
      } ${className}`}
    >
      {icon}
      {children}
    </button>
  );
};

export default ActionButton;
