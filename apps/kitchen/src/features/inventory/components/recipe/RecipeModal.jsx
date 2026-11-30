import { X as FiX } from "lucide-react";
const RecipeModal = ({ recipe, onClose }) => {
  if (!recipe) return null;

  return (
    <div
      className="bg-background-100/30 fixed inset-0 z-[100] flex items-center justify-center px-4"
      onClick={onClose}
    >
      <div
        className="border-surface-200 bg-background-100 w-full max-w-sm overflow-hidden rounded-xl border shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative">
          {recipe.imageUrl ? (
            <img
              src={recipe.imageUrl}
              alt={recipe.menuItemName}
              className="h-48 w-full object-cover"
            />
          ) : (
            <div className="bg-background-100 text-surface-600 flex h-48 w-full items-center justify-center">
              No image
            </div>
          )}
          <button
            type="button"
            onClick={onClose}
            className="bg-background-100/60 text-brand-900 hover:bg-background-100/80 absolute top-3 right-3 flex h-8 w-8 items-center justify-center rounded-full"
          >
            <FiX size={16} />
          </button>
        </div>

        <div className="p-5">
          <div className="flex items-start justify-between">
            <h2 className="text-brand-900 text-lg font-semibold">
              {recipe.menuItemName}
            </h2>
            <span className="text-primary-600 text-lg font-bold">
              ₹{recipe.sellingPrice}
            </span>
          </div>

          <p className="text-surface-600 mt-1 text-xs">
            {recipe.category} · {recipe.cuisineType} · {recipe.servingSize}{" "}
            {recipe.servingUnit}
          </p>

          {recipe.description && (
            <p className="text-surface-600 mt-3 text-sm">
              {recipe.description}
            </p>
          )}

          <div className="text-surface-600 mt-4 flex items-center gap-3 text-xs">
            <span>
              ⏱ {recipe.preparationTime} {recipe.preparationTimeUnit}
            </span>
            <span>📊 {recipe.difficultyLevel}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RecipeModal;
