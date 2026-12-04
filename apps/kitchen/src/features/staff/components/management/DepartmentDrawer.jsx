import DepartmentDetails from "./DepartmentDetails.jsx";

const DepartmentDrawer = (props) => (
  <aside
    aria-label="Department details"
    className="border-surface-200 bg-background-100 sticky top-4 overflow-hidden rounded-xl border"
  >
    <DepartmentDetails {...props} />
  </aside>
);

export default DepartmentDrawer;
