import { KpiTile } from "@hotelos/ui/components";

/**
 * Adapter from kitchen's legacy StatusCard props to the shared KpiTile.
 * `icon` may be a ReactNode (legacy) or a component type.
 */
function StatCard({
  icon,
  title,
  value,
  subtitle,
  iconClassName = "bg-brand-50 text-brand-700",
  subtitleColor,
  active = false,
  onClick,
  className,
}) {
  const IconComponent =
    typeof icon === "function"
      ? icon
      : () => (
          <span className="inline-flex items-center justify-center">
            {icon}
          </span>
        );

  let deltaTone = "neutral";
  if (subtitleColor) {
    if (/(emerald|green|success)/.test(subtitleColor)) deltaTone = "up";
    else if (/(red|rose|danger)/.test(subtitleColor)) deltaTone = "down";
  }

  return (
    <KpiTile
      icon={IconComponent}
      iconClassName={iconClassName}
      value={value}
      label={title}
      delta={subtitle}
      deltaTone={deltaTone}
      active={active}
      onClick={onClick}
      className={className}
    />
  );
}

export default StatCard;
