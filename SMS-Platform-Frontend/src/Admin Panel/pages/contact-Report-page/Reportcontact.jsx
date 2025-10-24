import React, { useEffect, useState } from "react";
import axios from "axios";
import CustomTable from "../../../component/common/CustomTable";
import SearchBar from "../../../component/common/Searchbar";
import Pagination from "../../../component/common/Pagination";
import { FaEye, FaFileExcel } from "react-icons/fa";
import Modal from "../../../component/common/Modal";
import HistoryPage from "./HistroyPages";
import * as XLSX from "xlsx";
import axiosClient from "../../../../src/pages/axioClient";

const Reports = () => {
  const [messages, setMessages] = useState([]);
  const [filteredData, setFilteredData] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedTemplate, setSelectedTemplate] = useState("");
  const [selectedMask, setSelectedMask] = useState("");
  const [viewMode, setViewMode] = useState("summary"); // summary | detail
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [selectedType, setSelectedType] = useState("");
  const [selectedUser, setSelectedUser] = useState("");

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // Modal state
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [selectedReceiver, setSelectedReceiver] = useState(null);
  const [selectedMessage, setSelectedMessage] = useState(null);

  // Fetch SMS history
  const fetchMessages = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await axiosClient.get("/api/admin/contact-reports", {
        params: {
          searchTerm,
          template: selectedTemplate,
          mask: selectedMask,
          startDate,
          endDate,
          messageType: selectedType,
          userId: selectedUser,
          viewMode,
        },
      });
      setMessages(res.data);
    } catch (err) {
      console.error("Failed to fetch SMS history:", err);
    }
  };

  useEffect(() => {
    fetchMessages();
    fetchTemplateOptions();
    fetchMaskOptions();
    fetchUserOptions();
  }, [searchTerm, selectedTemplate, selectedMask, startDate, endDate, selectedType, viewMode, selectedUser]);

  const [templateOptions, setTemplateOptions] = useState([]);
  const fetchTemplateOptions = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await axiosClient.get("/api/admin/template-options", {});
      setTemplateOptions(res.data);
    } catch (err) {
      console.error("Failed to fetch template options:", err);
    }
  };

  const [maskOptions, setMaskOptions] = useState([]);
  const fetchMaskOptions = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await axiosClient.get("/api/admin/mask-options", {});
      setMaskOptions(res.data);
    } catch (err) {
      console.error("Failed to fetch mask options:", err);
    }
  };

  const [userOptions, setUserOptions] = useState([]);
  const fetchUserOptions = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await axiosClient.get("/api/admin/user-options");
      console.log("User options API response:", res.data);
      setUserOptions(res.data);
    } catch (err) {
      console.error("Failed to fetch user options:", err);
    }
  };

  useEffect(() => {
    fetchMessages();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchTerm, selectedTemplate, selectedMask, startDate, endDate, selectedType, viewMode, selectedUser]);

  useEffect(() => {
    setFilteredData(messages);
    setCurrentPage(1);
  }, [messages]);

  // Deduplicate for summary mode
  const getSummaryData = (allMessages) => {
    const latestMap = new Map();
    for (const msg of allMessages) {
      const key = msg.receiver_id || msg.contact_number;
      if (!latestMap.has(key)) {
        latestMap.set(key, msg);
      } else {
        const existing = latestMap.get(key);
        if (new Date(msg.sent_at) > new Date(existing.sent_at)) {
          latestMap.set(key, msg);
        }
      }
    }
    return Array.from(latestMap.values());
  };

  // Filtering
  useEffect(() => {
    let data = [...messages];

    // Summary or detail
    if (viewMode === "summary") {
      data = getSummaryData(data);
    }

    // Search
    if (searchTerm) {
      data = data.filter((msg) =>
        Object.values(msg).some((val) =>
          String(val || "").toLowerCase().includes(searchTerm.toLowerCase())
        )
      );
    }

    // Template filter
    if (selectedTemplate) {
      data = data.filter((msg) => msg.template_name === selectedTemplate);
    }

    // Mask filter
    if (selectedMask) {
      data = data.filter((msg) => msg.sms_mask === selectedMask);
    }

     if (startDate || endDate) {
      data = data.filter((msg) => {
        const msgDate = new Date(msg.sent_at).toISOString().split("T")[0];
        return (
          (!startDate || msgDate >= startDate) &&
          (!endDate || msgDate <= endDate)
        );
      });
    }

     if (selectedType) {
      data = data.filter((msg) => msg.source === selectedType);
    }
    if (selectedUser) {
      data = data.filter((msg) => String(msg.user_id) === selectedUser);
    }

     data.sort((a, b) => new Date(b.sent_at) - new Date(a.sent_at));

    setFilteredData(data);
    setCurrentPage(1);
  }, [
    searchTerm,
    selectedTemplate,
    selectedMask,
    startDate,
    endDate,
    selectedType,
    viewMode,
    messages,
    selectedUser,
  ]);

  // Export to Excel (only filtered data)
  const exportToExcel = () => {
    const dataToExport = filteredData.map((item) => ({
      "First Name": item.first_name || "",
      "Last Name": item.last_name || "",
      "Contact Number": item.contact_number || "",
      Mask: item.sms_mask || "",
      Template: item.template_name || "",
      Message: item.message_content || "",
      "Sent At": new Date(item.sent_at).toLocaleString(),
      Status: item.status || "",
      Source: item.source ? item.source.replace("_", " ") : "",
      ...(selectedUser && { 
        "Filtered User": userOptions.find(user => String(user.id) === selectedUser)?.username || 
                        (userOptions.find(user => String(user.id) === selectedUser)?.first_name + " " + 
                        userOptions.find(user => String(user.id) === selectedUser)?.last_name) ||
                        "N/A" 
      }),
    }));

    const ws = XLSX.utils.json_to_sheet(dataToExport);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "SMS Reports");
    XLSX.writeFile(wb, "sms_reports.xlsx");
  };

  // Pagination
  const totalItems = filteredData.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const currentData = filteredData.slice(
    startIndex,
    startIndex + itemsPerPage
  );

  // Table columns
  const columns = [
    { header: "First Name", accessor: "first_name" },
    { header: "Last Name", accessor: "last_name" },
    { header: "Contact Number", accessor: "contact_number" },
    { header: "Mask", accessor: "sms_mask" },
    { header: "Template", accessor: "template_name" },
    {
      header: "Message",
      accessor: "message_content",
      render: (row) => (
        <span>
          {row.message_content?.length > 50
            ? row.message_content.substring(0, 50) + "..."
            : row.message_content}
        </span>
      ),
    },
    {
      header: "Sent At",
      accessor: "sent_at",
      render: (row) => new Date(row.sent_at).toLocaleString(),
    },
    {
      header: "Status",
      accessor: "status",
      render: (row) => (
        <span
          className={`font-semibold ${
            row.status === "sent" ? "text-green-600" : "text-red-600"
          }`}
        >
          {row.status}
        </span>
      ),
    },
    {
      header: "Action",
      accessor: "action",
      render: (row) => (
        <button
          className="text-purple-600 hover:text-purple-800"
          onClick={() => {
            if (row.source === "individual" || row.source === "bulk_message") {
              setSelectedReceiver(row.receiver_id);
              setSelectedMessage(row);
              setShowHistoryModal(true);
            } else if (row.source === "bulk_summary") {
              setSelectedMessage(row);
              setShowHistoryModal(true);
            }
          }}
        >
          <FaEye />
        </button>
      ),
    },
  ];

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-3xl font-bold text-gray-800 mb-6">SMS Reports</h2>
      </div>

      {/* Search bar at the top */}
      <div className="mb-4">
        <SearchBar searchTerm={searchTerm} onSearchChange={setSearchTerm} />
      </div>

      {/* Second row: Date filters, Template dropdown, Summary/Detail, Export button */}
      <div className="flex flex-wrap gap-4 mb-4 items-center">
        <div className="flex flex-col md:flex-row gap-2">
          {/* Start Date */}
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="p-2 border rounded focus:outline-none focus:ring-2 focus:ring-purple-500 h-11"
            placeholder="Start Date"
          />

          {/* End Date */}
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="p-2 border rounded focus:outline-none focus:ring-2 focus:ring-purple-500 h-11"
            placeholder="End Date"
          />
        </div>

        {/* User Filter - Moved up */}
        <select
          value={selectedUser}
          onChange={(e) => setSelectedUser(e.target.value)}
          className="p-2 border rounded focus:outline-none focus:ring-2 focus:ring-purple-500 h-11"
        >
          <option value="">All Users</option>
          {userOptions && userOptions.map((user) => (
            <option key={user.id} value={user.id}>
              {user.username || (user.first_name && user.last_name ? `${user.first_name} ${user.last_name}` : "N/A")}
            </option>
          ))}
        </select>

        {/* Summary/Detail */}
        <select
          value={viewMode}
          onChange={(e) => setViewMode(e.target.value)}
          className="p-2 border rounded focus:outline-none focus:ring-2 focus:ring-purple-500 h-11"
        >
          <option value="summary">Summary</option>
          <option value="detail">Detail</option>
        </select>
        
        {/* Export Button */}
        <button
          onClick={exportToExcel}
          className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-md flex items-center ml-auto"
        >
          <FaFileExcel className="mr-2" />
          Export to Excel
        </button>
      </div>

      {/* Third row: Other filters */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
        {/* Mask */}
        <select
          value={selectedMask}
          onChange={(e) => setSelectedMask(e.target.value)}
          className="p-2 border rounded focus:outline-none focus:ring-2 focus:ring-purple-500 h-11"
        >
          <option value="">All Masks</option>
          {maskOptions.map((mask, idx) => (
            <option key={idx} value={mask}>
              {mask}
            </option>
          ))}
        </select>

        {/* Template - Moved down */}
        <select
          value={selectedTemplate}
          onChange={(e) => setSelectedTemplate(e.target.value)}
          className="p-2 border rounded focus:outline-none focus:ring-2 focus:ring-purple-500 h-11"
        >
          <option value="">All Templates</option>
          {templateOptions.map((tpl, idx) => (
            <option key={idx} value={tpl}>
              {tpl}
            </option>
          ))}
        </select>

        {/* Message Type */}
        <select
          value={selectedType}
          onChange={(e) => setSelectedType(e.target.value)}
          className="p-2 border rounded focus:outline-none focus:ring-2 focus:ring-purple-500 h-11"
        >
          <option value="">All Types</option>
          <option value="individual">Individual</option>
          <option value="bulk_message">Bulk Message</option>
        </select>
      </div>

      {/* Table */}
      <CustomTable columns={columns} data={currentData} />

      {/* Pagination */}
      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={setCurrentPage}
        itemsPerPage={itemsPerPage}
        onItemsPerPageChange={setItemsPerPage}
        totalItems={totalItems}
      />

      {/* Modal */}
      {showHistoryModal && (
        <Modal
          onClose={() => {
            setShowHistoryModal(false);
            setSelectedReceiver(null);
            setSelectedMessage(null);
          }}
          size="large"
        >
          {selectedReceiver ? (
            <HistoryPage
              receiverId={selectedReceiver}
              title="Receiver Message History"
            />
          ) : (
            selectedMessage && (
              <div className="p-6 max-w-2xl mx-auto">
                <h2 className="text-xl font-bold mb-4">
                  {selectedMessage.source === "bulk_summary"
                    ? "Bulk SMS Details"
                    : "Message Details"}
                </h2>

                <div className="bg-white shadow-md rounded-lg p-6 border border-gray-200">
                  {selectedMessage.source === "bulk_summary" ? (
                    <>
                      <div className="mb-4">
                        <h3 className="text-lg font-semibold mb-2">
                          Bulk SMS Summary
                        </h3>
                        <p className="text-gray-700">
                          {selectedMessage.message_content}
                        </p>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <p className="text-sm text-gray-600">Mask:</p>
                          <p className="font-medium">
                            {selectedMessage.sms_mask || "N/A"}
                          </p>
                        </div>
                        <div>
                          <p className="text-sm text-gray-600">Template:</p>
                          <p className="font-medium">
                            {selectedMessage.template_name || "N/A"}
                          </p>
                        </div>
                        <div>
                          <p className="text-sm text-gray-600">Sent At:</p>
                          <p className="font-medium">
                            {new Date(selectedMessage.sent_at).toLocaleString()}
                          </p>
                        </div>
                        <div>
                          <p className="text-sm text-gray-600">Status:</p>
                          <p
                            className={`font-medium ${
                              selectedMessage.status === "sent"
                                ? "text-green-600"
                                : "text-red-600"
                            }`}
                          >
                            {selectedMessage.status}
                          </p>
                        </div>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="mb-4">
                        <h3 className="text-lg font-semibold mb-2">
                          Message Content
                        </h3>
                        <p className="text-gray-700 whitespace-pre-line">
                          {selectedMessage.message_content}
                        </p>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <p className="text-sm text-gray-600">Recipient:</p>
                          <p className="font-medium">{`${
                            selectedMessage.first_name || ""
                          } ${selectedMessage.last_name || ""}`}</p>
                        </div>
                        <div>
                          <p className="text-sm text-gray-600">
                            Contact Number:
                          </p>
                          <p className="font-medium">
                            {selectedMessage.contact_number || "N/A"}
                          </p>
                        </div>
                        <div>
                          <p className="text-sm text-gray-600">Mask:</p>
                          <p className="font-medium">
                            {selectedMessage.sms_mask || "N/A"}
                          </p>
                        </div>
                        <div>
                          <p className="text-sm text-gray-600">Template:</p>
                          <p className="font-medium">
                            {selectedMessage.template_name || "N/A"}
                          </p>
                        </div>
                        <div>
                          <p className="text-sm text-gray-600">Sent At:</p>
                          <p className="font-medium">
                            {new Date(selectedMessage.sent_at).toLocaleString()}
                          </p>
                        </div>
                        <div>
                          <p className="text-sm text-gray-600">Status:</p>
                          <p
                            className={`font-medium ${
                              selectedMessage.status === "sent"
                                ? "text-green-600"
                                : "text-red-600"
                            }`}
                          >
                            {selectedMessage.status}
                          </p>
                        </div>
                        <div>
                          <p className="text-sm text-gray-600">Source:</p>
                          <p className="font-medium capitalize">
                            {selectedMessage.source.replace("_", " ")}
                          </p>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </div>
            )
          )}
        </Modal>
      )}
    </div>
  );
};

export default Reports;
