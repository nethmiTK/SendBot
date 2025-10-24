// src/component/common/CustomTable.jsx
import React from 'react';

const CustomTable = ({ columns, data }) => {
  return (
    <div className="bg-white shadow border border-gray-200 overflow-y-auto max-h-[500px] rounded-lg">
      <table className="min-w-full text-sm text-left border-collapse">
        <thead className="bg-gray-200 sticky top-0 z-10">
          <tr>
            {columns.map((col, idx) => (
              <th
                key={idx}
                style={{ width: col.width || 'auto' }}
                className={`px-4 py-3 font-semibold text-gray-700 border-b border-gray-300 bg-gray-200 ${
                  col.align ? `text-${col.align}` : 'text-left'
                }`}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data?.length > 0 ? (
            data.map((row, rowIdx) => (
              <tr key={rowIdx} className="hover:bg-gray-50 transition">
                {columns.map((col, colIdx) => (
                  <td
                    key={colIdx}
                    className={`px-4 py-3 border-b border-gray-100 text-gray-700 ${
                      col.align ? `text-${col.align}` : 'text-left'
                    }`}
                  >
                    {col.render ? col.render(row, rowIdx) : row[col.accessor]}
                  </td>
                ))}
              </tr>
            ))
          ) : (
            <tr>
              <td
                colSpan={columns.length}
                className="text-center text-gray-500 py-6"
              >
                No data available.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
};

export default CustomTable;