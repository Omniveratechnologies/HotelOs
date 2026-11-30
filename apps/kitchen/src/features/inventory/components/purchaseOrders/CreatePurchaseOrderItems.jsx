import { Plus as FiPlus, Trash2 as FiTrash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import API_BASE_URL from "@/config/api.js";
import { createRowKey } from "@/utils/rowKey.js";

const CreatePurchaseOrderItems = ({
  items,
  setItems,
  taxPercentage = 0,
  setTaxPercentage,
}) => {
  const [inventoryItems, setInventoryItems] = useState([]);
  const [loadingItems, setLoadingItems] = useState(false);

  useEffect(() => {
    const fetchInventoryItems = async () => {
      try {
        setLoadingItems(true);

        const response = await fetch(`${API_BASE_URL}/inventory/items`);

        const result = await response.json();

        if (result.success) {
          setInventoryItems(result.data);
        }
      } catch (error) {
        console.error("Failed to fetch inventory items:", error);
      } finally {
        setLoadingItems(false);
      }
    };

    fetchInventoryItems();
  }, []);

  const handleAddItem = () => {
    setItems((prev) => [
      ...prev,
      {
        inventoryItem: "",
        itemName: "",
        category: "",
        quantity: 1,
        unit: "",
        unitCost: 0,
        totalCost: 0,
        currentStock: 0,
        clientKey: createRowKey("po-item"),
      },
    ]);
  };

  const handleRemoveItem = (index) => {
    setItems((prev) => prev.filter((_, itemIndex) => itemIndex !== index));
  };

  const handleItemChange = (index, inventoryId) => {
    const selectedItem = inventoryItems.find(
      (item) => item._id === inventoryId,
    );

    if (!selectedItem) return;

    setItems((prev) =>
      prev.map((item, itemIndex) => {
        if (itemIndex !== index) return item;

        const unitCost = Number(
          selectedItem.unitCost ?? selectedItem.price ?? 0,
        );

        return {
          ...item,
          inventoryItem: selectedItem._id,
          itemName: selectedItem.name,
          category: selectedItem.category,
          unit: selectedItem.unit,
          currentStock: selectedItem.currentStock ?? 0,
          quantity: item.quantity || 1,
          unitCost,
          totalCost: (item.quantity || 1) * unitCost,
        };
      }),
    );
  };

  const handleQuantityChange = (index, value) => {
    const quantity = Number(value);

    setItems((prev) =>
      prev.map((item, itemIndex) => {
        if (itemIndex !== index) return item;

        return {
          ...item,
          quantity,
          totalCost: quantity * Number(item.unitCost || 0),
        };
      }),
    );
  };

  const handleUnitCostChange = (index, value) => {
    const unitCost = Number(value);

    setItems((prev) =>
      prev.map((item, itemIndex) => {
        if (itemIndex !== index) return item;

        return {
          ...item,
          unitCost,
          totalCost: Number(item.quantity || 0) * unitCost,
        };
      }),
    );
  };

  const subtotal = useMemo(() => {
    return items.reduce(
      (total, item) => total + Number(item.totalCost || 0),
      0,
    );
  }, [items]);

  const taxAmount = useMemo(() => {
    return (subtotal * Number(taxPercentage || 0)) / 100;
  }, [subtotal, taxPercentage]);

  const totalAmount = subtotal + taxAmount;

  return (
    <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-4">
      <div className="border-surface-200 bg-background-100 overflow-hidden rounded-xl border xl:col-span-3">
        <div className="border-surface-200 flex items-center justify-between border-b px-5 py-4">
          <div>
            <h2 className="text-brand-900 text-sm font-semibold">Items</h2>
            <p className="text-surface-600 mt-1 text-[11px]">
              Add the items and quantities required for this purchase order.
            </p>
          </div>

          <button
            type="button"
            onClick={handleAddItem}
            className="hover:bg-white-500/10 border-surface-200 text-surface-600 hover:text-primary-600 flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition hover:border-emerald-500"
          >
            <FiPlus size={14} />
            Add Item
          </button>
        </div>

        <div className="w-full overflow-x-auto">
          <table className="w-full min-w-[900px] text-left">
            <thead>
              <tr className="border-surface-200 bg-background-50 border-b">
                <th className="text-surface-600 px-4 py-3 text-center text-[11px] tracking-wide uppercase">
                  #
                </th>

                <th className="text-surface-600 px-4 py-3 text-left text-[11px] tracking-wide uppercase">
                  Item
                </th>

                <th className="text-surface-600 px-4 py-3 text-center text-[11px] tracking-wide uppercase">
                  Current Stock
                </th>

                <th className="text-surface-600 px-4 py-3 text-center text-[11px] tracking-wide uppercase">
                  Quantity
                </th>

                <th className="text-surface-600 px-4 py-3 text-center text-[11px] tracking-wide uppercase">
                  Unit
                </th>

                <th className="text-surface-600 px-4 py-3 text-center text-[11px] tracking-wide uppercase">
                  Unit Price (₹)
                </th>

                <th className="text-surface-600 px-4 py-3 text-center text-[11px] tracking-wide uppercase">
                  Total (₹)
                </th>

                <th className="text-surface-600 px-4 py-3 text-center text-[11px] tracking-wide uppercase">
                  Action
                </th>
              </tr>
            </thead>

            <tbody>
              {items.length === 0 ? (
                <tr>
                  <td
                    colSpan="8"
                    className="text-surface-600 px-4 py-12 text-center text-xs"
                  >
                    No items added. Click "Add Item" to add an item.
                  </td>
                </tr>
              ) : (
                items.map((item, index) => (
                  <tr
                    key={item.clientKey || index}
                    className="border-surface-200/70 border-b"
                  >
                    <td className="text-surface-600 px-4 py-3 text-center text-xs">
                      {index + 1}
                    </td>

                    <td className="px-4 py-3">
                      <select
                        value={item.inventoryItem}
                        onChange={(e) =>
                          handleItemChange(index, e.target.value)
                        }
                        disabled={loadingItems}
                        className="border-surface-200 bg-background-50 text-brand-900 w-44 rounded-lg border px-3 py-2 text-xs outline-none focus:border-emerald-500"
                      >
                        <option value="">
                          {loadingItems ? "Loading..." : "Select item"}
                        </option>

                        {inventoryItems.map((inventoryItem) => (
                          <option
                            key={inventoryItem._id}
                            value={inventoryItem._id}
                          >
                            {inventoryItem.name}
                          </option>
                        ))}
                      </select>
                    </td>

                    <td className="text-surface-600 px-4 py-3 text-center text-xs">
                      {item.inventoryItem
                        ? `${item.currentStock} ${item.unit}`
                        : "-"}
                    </td>

                    <td className="px-4 py-3">
                      <input
                        type="number"
                        min="0.01"
                        step="0.01"
                        value={item.quantity}
                        onChange={(e) =>
                          handleQuantityChange(index, e.target.value)
                        }
                        className="border-surface-200 bg-background-50 text-brand-900 w-24 rounded-lg border px-3 py-2 text-center text-xs outline-none focus:border-emerald-500"
                      />
                    </td>

                    <td className="text-surface-600 px-4 py-3 text-center text-xs">
                      {item.unit || "-"}
                    </td>

                    <td className="px-4 py-3">
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={item.unitCost}
                        onChange={(e) =>
                          handleUnitCostChange(index, e.target.value)
                        }
                        className="border-surface-200 bg-background-50 text-brand-900 w-28 rounded-lg border px-3 py-2 text-center text-xs outline-none focus:border-emerald-500"
                      />
                    </td>

                    <td className="text-brand-900 px-4 py-3 text-center text-xs font-medium">
                      ₹
                      {Number(item.totalCost || 0).toLocaleString("en-IN", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </td>

                    <td className="px-4 py-3 text-center">
                      <button
                        type="button"
                        onClick={() => handleRemoveItem(index)}
                        className="rounded-md p-2 text-rose-600 transition hover:bg-rose-600/10 hover:text-rose-600"
                        title="Remove item"
                      >
                        <FiTrash2 size={15} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="border-surface-200 bg-background-100 h-fit rounded-xl border p-5">
        <h2 className="text-brand-900 text-sm font-semibold">Order Summary</h2>

        <div className="mt-5 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-surface-600 text-xs">Subtotal</span>

            <span className="text-surface-600 text-sm font-medium">
              ₹
              {subtotal.toLocaleString("en-IN", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </span>
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="text-surface-600 text-xs">Tax</span>

            <div className="flex items-center gap-2">
              <input
                type="number"
                min="0"
                step="0.01"
                value={taxPercentage}
                onChange={(e) => setTaxPercentage(Number(e.target.value))}
                className="border-surface-200 bg-background-50 text-brand-900 w-16 rounded-md border px-2 py-1.5 text-right text-xs outline-none focus:border-emerald-500"
              />

              <span className="text-surface-600 text-xs">%</span>

              <span className="text-surface-600 w-24 text-right text-xs">
                ₹
                {taxAmount.toLocaleString("en-IN", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </span>
            </div>
          </div>

          <div className="border-surface-200 border-t" />

          <div className="bg-primary-500/10 rounded-lg px-4 py-3">
            <div className="flex items-center justify-between">
              <span className="text-surface-600 text-xs font-semibold">
                Total Amount
              </span>

              <span className="text-primary-600 text-lg font-bold">
                ₹
                {totalAmount.toLocaleString("en-IN", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CreatePurchaseOrderItems;
