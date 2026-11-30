/**
 * Light menu section wrapper. Navigation and page header are supplied by the
 * global KitchenLayout and by each page, so this only provides spacing.
 */
export default function MenuWorkspace({ children }) {
  return <div className="min-h-screen">{children}</div>;
}
