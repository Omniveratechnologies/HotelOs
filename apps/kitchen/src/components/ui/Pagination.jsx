import {
  ChevronLeft as FiChevronLeft,
  ChevronRight as FiChevronRight,
} from "lucide-react";
const Pagination = ({ currentPage, totalPages, onPageChange }) => {
  if (totalPages <= 1) {
    return null;
  }

  return (
    <div className="flex items-center justify-between px-2 py-3">
      <p className="text-surface-600 mx-2 text-xs">
        Page {currentPage} of {totalPages}
      </p>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage === 1}
          className="border-surface-200 text-surface-600 hover:bg-background-100 hover:text-brand-900 flex h-8 w-8 items-center justify-center rounded-md border transition disabled:cursor-not-allowed disabled:opacity-40"
        >
          <FiChevronLeft size={15} />
        </button>

        {Array.from({ length: totalPages }, (_, index) => {
          const page = index + 1;

          return (
            <button
              key={page}
              type="button"
              onClick={() => onPageChange(page)}
              className={`h-8 min-w-8 rounded-md px-2 text-xs transition ${
                currentPage === page
                  ? "bg-primary-500 text-white"
                  : "border-surface-200 text-surface-600 hover:bg-background-100 hover:text-brand-900 border"
              }`}
            >
              {page}
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage === totalPages}
          className="border-surface-200 text-surface-600 hover:bg-background-100 hover:text-brand-900 flex h-8 w-8 items-center justify-center rounded-md border transition disabled:cursor-not-allowed disabled:opacity-40"
        >
          <FiChevronRight size={15} />
        </button>
      </div>
    </div>
  );
};

export default Pagination;
