import { useState } from "react";
import Tabs from "@/components/ui/Tabs";
import SingleItem from "./SingleItem";
import MultipleItems from "./MultipleItems";

const StockOutUsageForm = ({
  inventoryItems,
  formData,
  setFormData,
  handleAddToList,
  handleMultipleAddToList,
  editingId,
  handleClear,
  setSelectedStockItemId,
}) => {
  const [mode, setMode] = useState("single");

  return (
    <div className="border-surface-200 bg-background-100 rounded-xl border p-4">
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h2 className="text-brand-900 text-sm font-semibold">
            Add Usage Item
          </h2>
        </div>

        <Tabs
          tabs={[
            {
              value: "single",
              label: "Single Item",
            },
            {
              value: "multiple",
              label: "Multiple Items",
            },
          ]}
          activeTab={mode}
          onChange={setMode}
        />
      </div>

      {mode === "single" ? (
        <SingleItem
          inventoryItems={inventoryItems}
          formData={formData}
          setFormData={setFormData}
          handleAddToList={handleAddToList}
          editingId={editingId}
          handleClear={handleClear}
          setSelectedStockItemId={setSelectedStockItemId}
        />
      ) : (
        <MultipleItems
          inventoryItems={inventoryItems}
          formData={formData}
          setFormData={setFormData}
          handleMultipleAddToList={handleMultipleAddToList}
          handleClear={handleClear}
          setSelectedStockItemId={setSelectedStockItemId}
        />
      )}
    </div>
  );
};

export default StockOutUsageForm;
