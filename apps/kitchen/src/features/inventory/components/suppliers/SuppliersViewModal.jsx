import { X as FiX } from "lucide-react";
const SuppliersViewModal = ({ supplier, onClose }) => {
  if (!supplier) return null;

  return (
    <div className="bg-background-100/60 fixed inset-0 z-50 flex items-center justify-center px-4">
      <div className="border-surface-200 bg-background-100 w-full max-w-2xl rounded-xl border shadow-xl">
        <div className="border-surface-200 flex items-center justify-between border-b px-5 py-4">
          <div>
            <h2 className="text-brand-900 text-base font-semibold">
              Supplier Details
            </h2>

            <p className="text-surface-600 mt-1 text-xs">
              View supplier information
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="text-surface-600 hover:bg-background-100 hover:text-brand-900 rounded-md p-2 transition"
          >
            <FiX size={18} />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 px-5 py-5 sm:grid-cols-2">
          <DetailItem label="Supplier Name" value={supplier.supplierName} />

          <DetailItem label="Supplier Code" value={supplier.supplierCode} />

          <DetailItem label="Contact Person" value={supplier.contactPerson} />

          <DetailItem label="Phone" value={supplier.phone} />

          <DetailItem label="Email" value={supplier.email} />

          <DetailItem label="GST Number" value={supplier.gstNumber} />

          <DetailItem label="Payment Terms" value={supplier.paymentTerms} />

          <DetailItem label="Status" value={supplier.status} />

          <div className="sm:col-span-2">
            <p className="text-surface-600 mb-1 text-[11px]">
              Categories Supplied
            </p>

            <div className="flex flex-wrap gap-2">
              {supplier.categories?.length > 0 ? (
                supplier.categories.map((category) => (
                  <span
                    key={category}
                    className="bg-background-100 text-surface-600 rounded-md px-2.5 py-1 text-xs"
                  >
                    {category}
                  </span>
                ))
              ) : (
                <span className="text-surface-600 text-xs">-</span>
              )}
            </div>
          </div>

          <div className="sm:col-span-2">
            <p className="text-surface-600 mb-1 text-[11px]">Address</p>

            <p className="text-surface-600 text-sm">
              {[
                supplier.address,
                supplier.city,
                supplier.state,
                supplier.pincode,
              ]
                .filter(Boolean)
                .join(", ") || "-"}
            </p>
          </div>

          <DetailItem
            label="Total Purchase Value"
            value={`₹${Number(supplier.totalPurchaseValue || 0).toLocaleString(
              "en-IN",
            )}`}
          />
        </div>

        <div className="border-surface-200 flex justify-end border-t px-5 py-4">
          <button
            type="button"
            onClick={onClose}
            className="border-surface-200 text-surface-600 hover:bg-background-100 hover:text-brand-900 rounded-md border px-4 py-2 text-xs font-medium transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

const DetailItem = ({ label, value }) => {
  return (
    <div>
      <p className="text-surface-600 mb-1 text-[11px]">{label}</p>

      <p className="text-surface-600 text-sm">{value || "-"}</p>
    </div>
  );
};

export default SuppliersViewModal;
