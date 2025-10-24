// MessageHistoryTable.jsx
import React, { useState, useEffect } from "react";
import axiosClient from "../axioClient";
import CustomTable from "../../component/common/CustomTable";
import Pagination from "../../component/common/Pagination";
import { RiExportFill } from "react-icons/ri";
import * as XLSX from "xlsx";

const MessageHistoryTable = ({ selectedMask }) => {
  const [messages, setMessages] = useState([]);
  const [filteredMessages, setFilteredMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(5);
  const [expandedMessage, setExpandedMessage] = useState(null);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [exporting, setExporting] = useState(false);
  const token = localStorage.getItem("token");

  useEffect(() => {
    if (selectedMask) {
      fetchMessages();
    } else {
      setMessages([]);
      setFilteredMessages([]);
    }
  }, [selectedMask]);

  useEffect(() => {
    applyDateFilter();
  }, [startDate, endDate, messages]);

  const fetchMessages = async () => {
    try {
      setLoading(true);
      const res = await axiosClient.get("/api/history", {
        headers: { Authorization: `Bearer ${token}` },
      });

      // Filter messages by the selected mask
      const filteredMessages = res.data.filter(
        (message) => message.sms_mask === selectedMask
      );

      setMessages(filteredMessages);
    } catch (error) {
      console.error("Failed to fetch message history:", error);
    } finally {
      setLoading(false);
    }
  };

  const applyDateFilter = () => {
    if (messages.length === 0) {
      setFilteredMessages([]);
      return;
    }

    // If no dates selected, show all messages
    if (!startDate && !endDate) {
      setFilteredMessages(messages);
      return;
    }

    let filtered = [...messages];

    // Apply start date filter
    if (startDate) {
      const startDateFilter = new Date(startDate);
      filtered = filtered.filter((message) => {
        const messageDate = new Date(message.sent_at);
        return messageDate >= startDateFilter;
      });
    }

    // Apply end date filter
    if (endDate) {
      const endDateFilter = new Date(endDate);
      endDateFilter.setHours(23, 59, 59, 999); // End of the day
      filtered = filtered.filter((message) => {
        const messageDate = new Date(message.sent_at);
        return messageDate <= endDateFilter;
      });
    }

    setFilteredMessages(filtered);
    setCurrentPage(1); // Reset to first page when filter changes
  };

  const toggleExpandMessage = (id) => {
    if (expandedMessage === id) {
      setExpandedMessage(null);
    } else {
      setExpandedMessage(id);
    }
  };

  const clearDateFilter = () => {
    setStartDate("");
    setEndDate("");
  };

  const exportToExcel = () => {
    setExporting(true);

    try {
      // Prepare data for export
      const dataToExport = filteredMessages.map((message, index) => ({
        No: index + 1,
        Receiver: `${message.first_name} ${message.last_name}`,
        "Contact Number": message.contact_number,
        Mask: message.sms_mask,
        Template: message.template_name,
        "Message Content": message.message_content || message.sms_content,
        Status: message.status,
        "Sent At": new Date(message.sent_at).toLocaleString(),
      }));

      // Create worksheet
      const ws = XLSX.utils.json_to_sheet(dataToExport);

      // Create workbook
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Message History");

      // Generate file name with date and mask
      const date = new Date().toISOString().split("T")[0];
      const fileName = `MessageHistory_${selectedMask}_${date}.xlsx`;

      // Export to Excel
      XLSX.writeFile(wb, fileName);
    } catch (error) {
      console.error("Error exporting to Excel:", error);
      alert("Failed to export data. Please try again.");
    } finally {
      setExporting(false);
    }
  };

  const totalItems = filteredMessages.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedMessages = filteredMessages.slice(
    startIndex,
    startIndex + itemsPerPage
  );

  const columns = [
    { header: "No", render: (_row, index) => startIndex + index + 1 },
    {
      header: "Receiver",
      render: (row) => `${row.first_name} ${row.last_name}`,
    },
    { header: "Contact Number", accessor: "contact_number" },
    { header: "Mask", accessor: "sms_mask" },
    { header: "Template", accessor: "template_name" },
    {
      header: "Message Content",
      render: (row) => {
        const content = row.message_content || row.sms_content;
        const isExpanded = expandedMessage === row.id;
        const displayContent = isExpanded
          ? content
          : content?.length > 50
          ? `${content.substring(0, 50)}...`
          : content;

        return (
          <div>
            <div className="mb-1">{displayContent}</div>
            {content && content.length > 50 && (
              <button
                onClick={() => toggleExpandMessage(row.id)}
                className="text-blue-600 text-xs hover:underline"
              >
                {isExpanded ? "Show less" : "Show more"}
              </button>
            )}
          </div>
        );
      },
    },
    {
      header: "Status",
      render: (row) => (
        <span
          className={`capitalize font-semibold ${
            row.status === "delivered"
              ? "text-green-600"
              : row.status === "sent"
              ? "text-blue-500"
              : row.status === "failed"
              ? "text-red-500"
              : "text-gray-500"
          }`}
        >
          {row.status}
        </span>
      ),
    },
    {
      header: "Sent At",
      render: (row) => {
        const date = new Date(row.sent_at);
        return date.toLocaleString();
      },
    },
  ];

  return (
    <div className="bg-white rounded-lg shadow-md p-3 border border-purple-200 mt-6">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-lg font-semibold text-gray-700">
          Message History for: {selectedMask}
        </h2>

        {/* Export Button */}
      </div>

      {/* Date Filter Controls */}
      <div className="flex flex-wrap items-center gap-4 mb-4 p-3 bg-gray-50 rounded-md">
        <div className="flex items-center gap-2">
          <label
            htmlFor="startDate"
            className="text-sm font-medium text-gray-700"
          >
            From:
          </label>
          <input
            type="date"
            id="startDate"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="border border-gray-300 rounded-md px-3 py-1.5 text-sm"
          />
        </div>

        <div className="flex items-center gap-2">
          <label
            htmlFor="endDate"
            className="text-sm font-medium text-gray-700"
          >
            To:
          </label>
          <input
            type="date"
            id="endDate"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="border border-gray-300 rounded-md px-3 py-1.5 text-sm"
          />
        </div>

        {(startDate || endDate) && (
          <button
            onClick={clearDateFilter}
            className="text-sm text-blue-600 hover:underline ml-2"
          >
            Clear Filter
          </button>
        )}
      </div>

      {loading ? (
        <p>Loading message history...</p>
      ) : messages.length === 0 ? (
        <p>
          {selectedMask
            ? "No messages found for this mask"
            : "Select a mask to view message history"}
        </p>
      ) : (
        <>
          {filteredMessages.length === 0 && (startDate || endDate) ? (
            <p className="p-3 text-center text-gray-500">
              No messages found for the selected date range
            </p>
          ) : (
            <>
              <CustomTable columns={columns} data={paginatedMessages} />
              <div className="mt-4">
                <Pagination
                  currentPage={currentPage}
                  totalPages={totalPages}
                  totalItems={totalItems}
                  itemsPerPage={itemsPerPage}
                  onItemsPerPageChange={(num) => {
                    setItemsPerPage(num);
                    setCurrentPage(1);
                  }}
                  onPageChange={setCurrentPage}
                />
              </div>
              <div className="flex justify-end mb-4">
                <button
                  onClick={exportToExcel}
                  disabled={filteredMessages.length === 0 || exporting}
                  className="flex items-center px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {exporting ? (
                    <>
                      <svg
                        className="animate-spin -ml-1 mr-2 h-4 w-4 text-white"
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                      >
                        <circle
                          className="opacity-25"
                          cx="12"
                          cy="12"
                          r="10"
                          stroke="currentColor"
                          strokeWidth="4"
                        ></circle>
                        <path
                          className="opacity-75"
                          fill="currentColor"
                          d="M4 12a8 8 0 018-8V0C5.373 0 
             0 5.373 0 12h4zm2 5.291A7.962 
             7.962 0 014 12H0c0 3.042 1.135 
             5.824 3 7.938l3-2.647z"
                        ></path>
                      </svg>
                      Exporting...
                    </>
                  ) : (
                    <>
                      <RiExportFill className="w-4 h-4 mr-2" />
                      Export to Excel
                    </>
                  )}
                </button>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
};

export default MessageHistoryTable;
