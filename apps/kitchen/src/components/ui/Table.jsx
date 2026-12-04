const EMPTY_ARRAY = [];

const Table = ({
  columns = EMPTY_ARRAY,
  data = EMPTY_ARRAY,
  emptyMessage = "No data available",
  onRowClick,
}) => {
  return (
    <div className="w-full max-w-full scrollbar-thin overflow-x-auto">
      <table className="w-full min-w-[800px] text-left">
        <thead>
          <tr className="border-surface-200 bg-background-50 border-b">
            {columns.map((column) => (
              <th
                key={column.key}
                className="text-surface-600 px-4 py-3 text-center text-[15px] tracking-wide uppercase"
              >
                {column.label}
              </th>
            ))}
          </tr>
        </thead>

        <tbody>
          {data.length > 0 ? (
            data.map((row, rowIndex) => (
              <tr
                key={row._id || row.id || rowIndex}
                onClick={() => onRowClick?.(row)}
                className={`border-surface-200/70 border-b text-center text-[13px] transition hover:bg-white ${
                  onRowClick ? "cursor-pointer" : ""
                }`}
              >
                {columns.map((column) => (
                  <td
                    key={column.key}
                    className="text-surface-600 px-4 py-3"

                    onClick={
                      column.key === "actions"
                        ? (e) => e.stopPropagation()
                        : undefined
                    }
                  >
                    {column.render
                      ? column.render(row, rowIndex)
                      : (row[column.key] ?? "-")}
                  </td>
                ))}
              </tr>
            ))
          ) : (
            <tr>
              <td
                colSpan={columns.length}
                className="text-surface-600 px-4 py-10 text-center text-xs"
              >
                {emptyMessage}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
};

export default Table;
