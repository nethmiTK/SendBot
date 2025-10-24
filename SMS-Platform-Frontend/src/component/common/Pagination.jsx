import React, { useEffect } from 'react';

const Pagination = ({ 
  currentPage, 
  totalPages, 
  onPageChange, 
  itemsPerPage, 
  onItemsPerPageChange,
  totalItems 
}) => {
  const startItem = totalItems === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1;
  const endItem = Math.min(currentPage * itemsPerPage, totalItems);

  useEffect(() => {
    if (currentPage > totalPages) {
      onPageChange(totalPages || 1);
    }
  }, [totalPages, currentPage, onPageChange]);

  const handleItemsPerPageChange = (e) => {
    const newPerPage = Number(e.target.value);
    onItemsPerPageChange(newPerPage);
    onPageChange(1);
  };

  return (
    <div className="flex flex-col md:flex-row justify-between items-center mt-4 p-2 md:p-4 gap-2">
      <div className="flex flex-col md:flex-row items-start md:items-center md:space-x-4 w-full md:w-auto mb-2 md:mb-0">
        {/* Entries per page selector */}
        <div className="flex items-center mb-2 md:mb-0">
          <span className="text-gray-700 text-xs md:text-sm mr-2">Entries per page:</span>
          <select
            value={itemsPerPage}
            onChange={handleItemsPerPageChange}
            className="p-1 md:p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500 text-xs md:text-sm"
          >
            <option value={5}>5</option>
            <option value={10}>10</option>
            <option value={20}>20</option>
            <option value={50}>50</option>
          </select>
        </div>

        {/* Items range display */}
        <span className="text-gray-700 text-xs md:text-sm whitespace-nowrap">
          {totalItems === 0 
            ? 'No items found'
            : `Showing ${startItem} to ${endItem} of ${totalItems} entries`
          }
        </span>
      </div>

      {/* Navigation buttons */}
      <div className="flex items-center space-x-1 md:space-x-2">
        <button
          onClick={() => onPageChange(1)}
          disabled={currentPage === 1 || totalItems === 0}
          className="px-2 md:px-3 py-1 rounded-md bg-gray-200 text-gray-700 hover:bg-gray-300 disabled:opacity-50 disabled:cursor-not-allowed text-xs md:text-sm"
          title="First Page"
        >
          &lt;&lt;
        </button>
        <button
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage === 1 || totalItems === 0}
          className="px-2 md:px-3 py-1 rounded-md bg-gray-200 text-gray-700 hover:bg-gray-300 disabled:opacity-50 disabled:cursor-not-allowed text-xs md:text-sm"
          title="Previous Page"
        >
          &lt;
        </button>
        <span className="text-gray-700 text-xs md:text-sm font-medium px-1 md:px-2">
          Page {totalItems === 0 ? 0 : currentPage} of {totalPages || 1}
        </span>
        <button
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage === totalPages || totalItems === 0}
          className="px-2 md:px-3 py-1 rounded-md bg-gray-200 text-gray-700 hover:bg-gray-300 disabled:opacity-50 disabled:cursor-not-allowed text-xs md:text-sm"
          title="Next Page"
        >
          &gt;
        </button>
        <button
          onClick={() => onPageChange(totalPages)}
          disabled={currentPage === totalPages || totalItems === 0}
          className="px-2 md:px-3 py-1 rounded-md bg-gray-200 text-gray-700 hover:bg-gray-300 disabled:opacity-50 disabled:cursor-not-allowed text-xs md:text-sm"
          title="Last Page"
        >
          &gt;&gt;
        </button>
      </div>
    </div>
  );
};

export default Pagination;
