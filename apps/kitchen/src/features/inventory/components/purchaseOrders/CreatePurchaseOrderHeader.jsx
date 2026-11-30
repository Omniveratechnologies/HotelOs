import {
  Mail as FiMail,
  MapPin as FiMapPin,
  Phone as FiPhone,
  User as FiUser,
} from "lucide-react";
import { useEffect, useState } from "react";
import API_BASE_URL from "@/config/api.js";

const CreatePurchaseOrderHeader = ({ formData, setFormData }) => {
  const [suppliers, setSuppliers] = useState([]);
  const [loadingSuppliers, setLoadingSuppliers] = useState(false);

  useEffect(() => {
    const fetchSuppliers = async () => {
      try {
        setLoadingSuppliers(true);

        const response = await fetch(`${API_BASE_URL}/inventory/suppliers`);

        const result = await response.json();

        if (result.success) {
          setSuppliers(result.data);
        }
      } catch (error) {
        console.error("Failed to fetch suppliers:", error);
      } finally {
        setLoadingSuppliers(false);
      }
    };

    fetchSuppliers();
  }, []);

  const selectedSupplier = suppliers.find(
    (supplier) => supplier._id === formData.supplier,
  );

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      <div className="border-surface-200 bg-background-100 rounded-xl border p-5 lg:col-span-2">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="text-surface-600 mb-2 block text-xs font-medium">
              Supplier <span className="text-rose-600">*</span>
            </label>

            <select
              name="supplier"
              value={formData.supplier}
              onChange={handleChange}
              disabled={loadingSuppliers}
              className="border-surface-200 bg-background-50 text-brand-900 w-full rounded-lg border px-3 py-2.5 text-sm transition outline-none disabled:cursor-not-allowed disabled:opacity-50"
            >
              <option value="">
                {loadingSuppliers ? "Loading suppliers..." : "Select supplier"}
              </option>

              {suppliers.map((supplier) => (
                <option key={supplier._id} value={supplier._id}>
                  {supplier.supplierName}
                  {supplier.companyName ? ` (${supplier.companyName})` : ""}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-surface-600 mb-2 block text-xs font-medium">
              Expected Delivery Date <span className="text-rose-600">*</span>
            </label>

            <div className="relative">
              <input
                type="date"
                name="expectedDeliveryDate"
                value={formData.expectedDeliveryDate}
                onChange={handleChange}
                className="border-surface-200 bg-background-50 text-brand-900 w-full rounded-lg border px-3 py-2.5 text-sm transition outline-none"
              />
            </div>
          </div>

          <div>
            <label className="text-surface-600 mb-2 block text-xs font-medium">
              Order Notes
            </label>

            <input
              type="text"
              name="notes"
              value={formData.notes}
              onChange={handleChange}
              placeholder="Enter order notes"
              className="border-surface-200 bg-background-50 text-brand-900 placeholder:text-surface-600 w-full rounded-lg border px-3 py-2.5 text-sm transition outline-none"
            />
          </div>
        </div>
      </div>

      <div className="border-surface-200 bg-background-100 rounded-xl border p-5">
        <h3 className="text-brand-900 mb-4 text-sm font-semibold">
          Supplier Info
        </h3>

        {!selectedSupplier ? (
          <div className="flex min-h-[150px] items-center justify-center text-center">
            <p className="text-surface-600 text-xs">
              Select a supplier to view supplier information
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="text-brand-700 flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-blue-500/20">
                <FiUser size={20} />
              </div>

              <div className="min-w-0">
                <p className="text-brand-900 truncate text-sm font-semibold">
                  {selectedSupplier.supplierName}
                </p>

                {selectedSupplier.companyName && (
                  <p className="text-surface-600 truncate text-xs">
                    {selectedSupplier.companyName}
                  </p>
                )}
              </div>
            </div>

            {selectedSupplier.contactPerson && (
              <div className="text-surface-600 flex items-center gap-3 text-xs">
                <FiUser size={14} className="shrink-0" />
                <span>{selectedSupplier.contactPerson}</span>
              </div>
            )}

            {selectedSupplier.phone && (
              <div className="text-surface-600 flex items-center gap-3 text-xs">
                <FiPhone size={14} className="shrink-0" />
                <span>{selectedSupplier.phone}</span>
              </div>
            )}

            {selectedSupplier.email && (
              <div className="text-surface-600 flex items-center gap-3 text-xs">
                <FiMail size={14} className="shrink-0" />
                <span className="truncate">{selectedSupplier.email}</span>
              </div>
            )}

            {(selectedSupplier.address ||
              selectedSupplier.city ||
              selectedSupplier.state) && (
              <div className="text-surface-600 flex items-start gap-3 text-xs">
                <FiMapPin size={14} className="mt-0.5 shrink-0" />

                <span>
                  {[
                    selectedSupplier.address,
                    selectedSupplier.city,
                    selectedSupplier.state,
                    selectedSupplier.pincode,
                  ]
                    .filter(Boolean)
                    .join(", ")}
                </span>
              </div>
            )}

            <div>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-medium ${
                  selectedSupplier.status === "ACTIVE"
                    ? "bg-primary-500/10 text-primary-600"
                    : "bg-rose-600/10 text-rose-600"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    selectedSupplier.status === "ACTIVE"
                      ? "bg-primary-500"
                      : "bg-rose-600"
                  }`}
                />

                {selectedSupplier.status}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CreatePurchaseOrderHeader;
