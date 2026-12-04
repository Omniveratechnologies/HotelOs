const variants = {
  primary: "bg-primary-500 text-white hover:bg-primary-500 disabled:opacity-50",
  secondary:
    "border border-surface-200 bg-background-100 text-surface-600 hover:bg-background-100",
  danger:
    "border border-red-500/30 bg-rose-600/10 text-rose-600 hover:bg-rose-600/20",
};

const Button = ({
  children,
  type = "button",
  variant = "primary",
  disabled = false,
  onClick,
  className = "",
}) => (
  <button
    type={type}
    disabled={disabled}
    onClick={onClick}
    className={`focus-visible:ring-primary-400 inline-flex min-h-10 items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-white focus-visible:outline-none ${variants[variant] || variants.primary} ${className}`}
  >
    {children}
  </button>
);

export default Button;
