import {
  ChevronDown as FiChevronDown,
  Download as FiDownload,
  Pencil as FiEdit2,
  MoreVertical as FiMoreVertical,
  Plus as FiPlus,
  Printer as FiPrinter,
  Search as FiSearch,
  Trash2 as FiTrash2,
  Users as FiUsers,
  X as FiX,
} from "lucide-react";
import {
  Children,
  cloneElement,
  isValidElement,
  useEffect,
  useMemo,
  useState,
} from "react";
import Navbar from "@/components/ui/Navbar.jsx";
import Sidebar from "@/components/hamburger/SideBar.jsx";
import StatusCard from "@/components/ui/StatusCard.jsx";
import {
  createTable,
  deleteTable,
  downloadTableQr,
  getTables,
  updateTable,
} from "../services/tables.js";

const initialForm = {
  tableNumber: "",
  seats: "2",
  section: "Main Hall",
  status: "AVAILABLE",
};
const statuses = ["AVAILABLE", "OCCUPIED", "RESERVED"];
const statusStyles = {
  AVAILABLE: "border-emerald-500/30 bg-primary-500/10 text-primary-600",
  OCCUPIED: "border-red-500/30 bg-rose-600/10 text-rose-600",
  RESERVED: "border-amber-500/30 bg-primary-500/10 text-primary-600",
};
const displayStatus = (status) =>
  status?.toLowerCase().replace(/^./, (letter) => letter.toUpperCase());

const AddTables = () => {
  const [tables, setTables] = useState([]);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isPanelOpen, setIsPanelOpen] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [editingTable, setEditingTable] = useState(null);
  const [openMenu, setOpenMenu] = useState(null);
  const [section, setSection] = useState("ALL");
  const [search, setSearch] = useState("");
  const [qrPreview, setQrPreview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    getTables()
      .then(setTables)
      .catch((loadError) =>
        setError(loadError.message || "Unable to load tables"),
      )
      .finally(() => setLoading(false));
  }, []);
  useEffect(
    () => () => qrPreview && URL.revokeObjectURL(qrPreview.url),
    [qrPreview],
  );

  const sections = useMemo(
    () =>
      [
        ...new Set(tables.map((table) => table.section).filter(Boolean)),
      ].toSorted(),
    [tables],
  );
  const filteredTables = useMemo(() => {
    const query = search.trim().toLowerCase();
    return tables.filter(
      (table) =>
        (section === "ALL" || table.section === section) &&
        (!query || String(table.tableNumber).toLowerCase().includes(query)),
    );
  }, [tables, section, search]);
  const counts = statuses.map(
    (status) => tables.filter((table) => table.status === status).length,
  );

  const showQr = async (table) => {
    try {
      const blob = await downloadTableQr(table.id);
      setQrPreview((current) => {
        if (current) URL.revokeObjectURL(current.url);
        return { table, url: URL.createObjectURL(blob) };
      });
      setOpenMenu(null);
    } catch (qrError) {
      setError(qrError.message || "Unable to load QR code");
    }
  };
  const openEditPanel = (table) => {
    setEditingTable(table);
    setForm({
      tableNumber: table.tableNumber,
      seats: String(table.seats),
      section: table.section || "Main Hall",
      status: table.status,
    });
    setOpenMenu(null);
    setIsPanelOpen(true);
  };
  const handleSubmit = async (event) => {
    event.preventDefault();
    try {
      setSaving(true);
      const payload = { ...form, seats: Number(form.seats) };
      const savedTable = editingTable
        ? await updateTable(editingTable.id, payload)
        : await createTable(payload);
      setTables((current) =>
        editingTable
          ? current.map((table) =>
              table.id === editingTable.id ? savedTable : table,
            )
          : [...current, savedTable],
      );
      setIsPanelOpen(false);
      setEditingTable(null);
      if (!editingTable) await showQr(savedTable);
    } catch (saveError) {
      setError(saveError.message || "Unable to save table");
    } finally {
      setSaving(false);
    }
  };
  const removeTable = async (table, action) => {
    if (!window.confirm(`${action} table ${table.tableNumber}?`)) return;
    try {
      await deleteTable(table.id);
      setTables((current) => current.filter((item) => item.id !== table.id));
      setOpenMenu(null);
    } catch (deleteError) {
      setError(deleteError.message || "Unable to delete table");
    }
  };

  return (
    <div className="bg-background-50 text-brand-900 relative min-h-screen">
      <Sidebar isMenuOpen={isMenuOpen} setIsMenuOpen={setIsMenuOpen} />
      <div className="min-h-screen transition-transform duration-300">
        <Navbar
          title="Add Tables"
          subtitle="Manage seating, sections and table QR codes."
          isMenuOpen={isMenuOpen}
          setIsMenuOpen={setIsMenuOpen}
        />
        <main className="space-y-5 p-3 sm:p-4 lg:p-6">
          {error && (
            <div className="flex items-center justify-between rounded-lg border border-red-500/30 bg-rose-600/10 px-4 py-3 text-xs text-rose-600">
              <span>{error}</span>
              <button onClick={() => setError("")} title="Dismiss">
                <FiX />
              </button>
            </div>
          )}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatusCard
              title="Total Tables"
              value={tables.length}
              icon={<FiUsers />}
              iconColor="text-brand-700"
              iconBg="bg-brand-50"
            />
            <StatusCard
              title="Available"
              value={counts[0]}
              icon={
                <span className="bg-primary-500 h-2.5 w-2.5 rounded-full" />
              }
              iconColor="text-primary-600"
              iconBg="bg-emerald-50"
            />
            <StatusCard
              title="Occupied"
              value={counts[1]}
              icon={<span className="h-2.5 w-2.5 rounded-full bg-rose-600" />}
              iconColor="text-rose-600"
              iconBg="bg-rose-50"
            />
            <StatusCard
              title="Reserved"
              value={counts[2]}
              icon={<span className="h-2.5 w-2.5 rounded-full bg-amber-400" />}
              iconColor="text-primary-600"
              iconBg="bg-amber-950"
            />
          </div>
          <section className="border-surface-200 rounded-lg border bg-white p-4 md:p-5">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
              <div>
                <h2 className="text-lg font-semibold">Restaurant Tables</h2>
                <p className="text-surface-600 mt-1 text-xs">
                  {filteredTables.length} table
                  {filteredTables.length === 1 ? "" : "s"} shown
                </p>
              </div>
              <button
                onClick={() => {
                  setEditingTable(null);
                  setForm(initialForm);
                  setIsPanelOpen(true);
                }}
                className="bg-primary-500 hover:bg-primary-500 flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-xs font-semibold text-white"
              >
                <FiPlus /> Add Table
              </button>
            </div>
            <div className="border-surface-200 mt-5 flex flex-col gap-3 border-b pb-5 sm:flex-row">
              <label className="relative flex-1">
                <FiSearch className="text-surface-600 absolute top-1/2 left-3 -translate-y-1/2" />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search by table number"
                  className="border-surface-200 bg-background-50 text-brand-900 w-full rounded-lg border py-2.5 pr-3 pl-9 text-xs outline-none focus:border-emerald-500"
                />
              </label>
              <label className="relative sm:w-48">
                <select
                  value={section}
                  onChange={(event) => setSection(event.target.value)}
                  className="border-surface-200 bg-background-50 text-surface-600 w-full appearance-none rounded-lg border px-3 py-2.5 text-xs outline-none focus:border-emerald-500"
                >
                  <option value="ALL">All Sections</option>
                  {sections.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
                <FiChevronDown className="text-surface-600 pointer-events-none absolute top-1/2 right-3 -translate-y-1/2" />
              </label>
            </div>
            {loading ? (
              <p className="text-surface-600 py-12 text-center text-xs">
                Loading tables...
              </p>
            ) : filteredTables.length === 0 ? (
              <p className="text-surface-600 py-12 text-center text-xs">
                No tables found.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-3 pt-5 sm:grid-cols-2 xl:grid-cols-3">
                {filteredTables.map((table) => (
                  <TableCard
                    key={table.id}
                    table={table}
                    openMenu={openMenu}
                    setOpenMenu={setOpenMenu}
                    onEdit={openEditPanel}
                    onQr={showQr}
                    onDelete={removeTable}
                  />
                ))}
              </div>
            )}
          </section>
        </main>
      </div>
      {qrPreview && (
        <QrPreview preview={qrPreview} onClose={() => setQrPreview(null)} />
      )}
      <TablePanel
        isOpen={isPanelOpen}
        editingTable={editingTable}
        form={form}
        setForm={setForm}
        onClose={() => setIsPanelOpen(false)}
        onSubmit={handleSubmit}
        saving={saving}
      />
    </div>
  );
};

const TableCard = ({
  table,
  openMenu,
  setOpenMenu,
  onEdit,
  onQr,
  onDelete,
}) => (
  <article className="border-surface-200 bg-background-100 hover:border-surface-200 relative rounded-lg border p-4">
    <div className="flex items-start justify-between">
      <div>
        <p className="text-surface-600 text-[10px] tracking-[2px] uppercase">
          Table
        </p>
        <h3 className="mt-1 text-2xl font-bold">{table.tableNumber}</h3>
      </div>
      <div className="relative">
        <button
          onClick={() => setOpenMenu(openMenu === table.id ? null : table.id)}
          className="text-surface-600 hover:bg-background-100 hover:text-brand-900 rounded-md p-1"
          title="Table actions"
        >
          <FiMoreVertical />
        </button>
        {openMenu === table.id && (
          <div className="border-surface-200 bg-background-100 absolute right-0 z-20 mt-1 w-44 rounded-lg border py-1 shadow-xl">
            <button
              onClick={() => onEdit(table)}
              className="text-surface-600 hover:bg-background-100 hover:text-brand-900 flex w-full items-center gap-2 px-3 py-2 text-left text-xs"
            >
              <FiEdit2 /> Edit
            </button>
            <button
              onClick={() => onQr(table)}
              className="text-surface-600 hover:bg-background-100 hover:text-brand-900 flex w-full items-center gap-2 px-3 py-2 text-left text-xs"
            >
              <FiDownload /> View/Download QR
            </button>
            <button
              onClick={() => onDelete(table, "Deactivate")}
              className="text-surface-600 hover:bg-background-100 hover:text-brand-900 flex w-full items-center gap-2 px-3 py-2 text-left text-xs"
            >
              <FiTrash2 /> Deactivate
            </button>
            <button
              onClick={() => onDelete(table, "Delete")}
              className="hover:bg-background-100 flex w-full items-center gap-2 px-3 py-2 text-left text-xs text-rose-600"
            >
              <FiTrash2 /> Delete
            </button>
          </div>
        )}
      </div>
    </div>
    <div className="border-surface-200 mt-5 flex items-center justify-between border-t pt-4">
      <div className="text-surface-600 space-y-1 text-xs">
        <p>{table.seats} seats</p>
        <p>{table.section || "Main Hall"}</p>
      </div>
      <span
        className={`rounded-full border px-2.5 py-1 text-[10px] font-medium ${statusStyles[table.status] || "border-surface-200 text-surface-600"}`}
      >
        {displayStatus(table.status)}
      </span>
    </div>
  </article>
);

const Field = ({ label, children }) => (
  <label className="block">
    <span className="text-surface-600 mb-1.5 block text-xs font-medium">
      {label}
    </span>
    {Children.map(children, (child) =>
      isValidElement(child)
        ? cloneElement(child, {
            className:
              "w-full rounded-lg border border-surface-200 bg-background-50 px-3 py-2.5 text-sm text-brand-900 outline-none focus:border-emerald-500",
          })
        : child,
    )}
  </label>
);
const TablePanel = ({
  isOpen,
  editingTable,
  form,
  setForm,
  onClose,
  onSubmit,
  saving,
}) =>
  !isOpen ? null : (
    <div className="bg-background-100/60 fixed inset-0 z-40" onClick={onClose}>
      <aside
        className="border-surface-200 bg-background-100 absolute inset-y-0 right-0 w-full max-w-md overflow-y-auto border-l shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="border-surface-200 flex items-center justify-between border-b px-5 py-4">
          <div>
            <h2 className="font-semibold">
              {editingTable ? "Edit Table" : "Add Table"}
            </h2>
            <p className="text-surface-600 mt-1 text-xs">
              Configure the table details.
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-surface-600 hover:bg-background-100 hover:text-brand-900 rounded-md p-2"
            title="Close"
          >
            <FiX />
          </button>
        </div>
        <form onSubmit={onSubmit} className="space-y-5 p-5">
          <Field label="Table Number">
            <input
              required
              value={form.tableNumber}
              onChange={(event) =>
                setForm({ ...form, tableNumber: event.target.value })
              }
              placeholder="e.g. T-01"
            />
          </Field>
          <Field label="Seats">
            <select
              value={form.seats}
              onChange={(event) =>
                setForm({ ...form, seats: event.target.value })
              }
            >
              <option value="2">2 seats</option>
              <option value="4">4 seats</option>
              <option value="6">6 seats</option>
              <option value="8">8 seats</option>
            </select>
          </Field>
          <Field label="Section">
            <input
              list="table-sections"
              required
              value={form.section}
              onChange={(event) =>
                setForm({ ...form, section: event.target.value })
              }
            />
            <datalist id="table-sections">
              <option value="Main Hall" />
              <option value="Garden Area" />
              <option value="VIP Section" />
            </datalist>
          </Field>
          <Field label="Status">
            <select
              value={form.status}
              onChange={(event) =>
                setForm({ ...form, status: event.target.value })
              }
            >
              {statuses.map((status) => (
                <option key={status} value={status}>
                  {displayStatus(status)}
                </option>
              ))}
            </select>
          </Field>
          <div className="border-surface-200 flex gap-3 border-t pt-5">
            <button
              type="button"
              onClick={onClose}
              className="border-surface-200 text-surface-600 hover:bg-background-100 flex-1 rounded-lg border px-4 py-2.5 text-xs"
            >
              Cancel
            </button>
            <button
              disabled={saving}
              className="bg-primary-500 hover:bg-primary-500 flex-1 rounded-lg px-4 py-2.5 text-xs font-semibold text-white disabled:opacity-50"
            >
              {saving
                ? "Saving..."
                : editingTable
                  ? "Save Changes"
                  : "Add Table"}
            </button>
          </div>
        </form>
      </aside>
    </div>
  );
const QrPreview = ({ preview, onClose }) => (
  <div
    className="bg-background-100/30 fixed inset-0 z-50 flex items-center justify-center p-4"
    onClick={onClose}
  >
    <div
      className="border-surface-200 bg-background-100 w-full max-w-sm rounded-lg border p-5 text-center"
      onClick={(event) => event.stopPropagation()}
    >
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">Table {preview.table.tableNumber} QR</h2>
        <button
          onClick={onClose}
          title="Close"
          className="text-surface-600 hover:text-brand-900"
        >
          <FiX />
        </button>
      </div>
      <img
        src={preview.url}
        alt={`QR code for table ${preview.table.tableNumber}`}
        className="mx-auto my-5 h-64 w-64 bg-white p-3"
      />
      <div className="flex flex-wrap justify-center gap-3">
        <a
          href={preview.table.qrUrl}
          target="_blank"
          rel="noreferrer"
          className="bg-primary-500 hover:bg-primary-500 rounded-lg px-4 py-2 text-xs font-semibold text-white"
        >
          Open guest ordering page
        </a>
        <a
          href={preview.url}
          download={`table-${preview.table.tableNumber}-qr.png`}
          className="border-surface-200 text-surface-600 hover:bg-background-100 flex items-center gap-2 rounded-lg border px-4 py-2 text-xs"
        >
          <FiDownload /> Download
        </a>
        <button
          onClick={() => window.print()}
          className="border-surface-200 text-surface-600 hover:bg-background-100 flex items-center gap-2 rounded-lg border px-4 py-2 text-xs"
        >
          <FiPrinter /> Print
        </button>
      </div>
    </div>
  </div>
);

export default AddTables;
