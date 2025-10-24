// MasksPage.jsx (updated)
import React, { useState, useEffect } from "react";
import axios from "axios";
import { FaEdit, FaEye, FaTrash } from "react-icons/fa";
import ViewMaskModal from "./ViewMaskModal";
import DeleteConfirmationModal from "./DeleteConfirmationModal";
import RequestNewMaskForm from "./RequestNewMaskForm";
import EditMaskModal from "./EditMaskPage";
import { usePageTitle } from "../../context/PageTitleContext";
import CustomTable from "../../component/common/CustomTable";
import Pagination from "../../component/common/Pagination";
import axiosClient from "../axioClient";
import MessageHistoryTable from "./MessageHistoryTable";

const MasksPage = () => {
  const [masks, setMasks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(5);
  const [viewMask, setViewMask] = useState(null);
  const [maskToDelete, setMaskToDelete] = useState(null);
  const [maskToEdit, setMaskToEdit] = useState(null);
  const [selectedMask, setSelectedMask] = useState(""); // New state for selected mask
  const [pdfModalUrl, setPdfModalUrl] = useState(null); // New state for PDF modal
  const { setTitle } = usePageTitle();
  const token = localStorage.getItem("token");

  useEffect(() => {
    setTitle("Request Masks");
    fetchMasks();
  }, []);

  const fetchMasks = async () => {
    try {
      setLoading(true);
      const res = await axiosClient.get("/masks", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setMasks(res.data);
    } catch (error) {
      console.error("Failed to fetch masks:", error);
    } finally {
      setLoading(false);
    }
  };

  const deleteMask = async (id) => {
    try {
      await axiosClient.delete(`/masks/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setMasks((prev) => prev.filter((m) => m.id !== id));
      setMaskToDelete(null);
    } catch (err) {
      console.error("Delete failed", err);
    }
  };

  const totalItems = masks.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedMasks = masks.slice(startIndex, startIndex + itemsPerPage);

  const columns = [
    { header: "No", render: (_row, index) => startIndex + index + 1 },
    { header: "Mask", accessor: "sms_mask" },
    { header: "Company", accessor: "company_name" },
    {
      header: "Status",
      render: (row) => (
        <span
          className={`capitalize font-semibold ${
            row.status === "accepted"
              ? "text-blue-600"
              : row.status === "pending"
              ? "text-yellow-500"
              : row.status === "active"
              ? "text-green-500"
              : row.status === "inactive"
              ? "text-red-500"
              : "text-gray-500"
          }`}
        >
          {row.status}
        </span>
      ),
    },
    {
      header: "Actions",
      render: (row) => (
        <div className="space-x-3 text-lg">
          <button
            onClick={() => setViewMask(row)}
            className="text-purple-600 hover:scale-110"
          >
            <FaEye size={15} />
          </button>
          <button
            onClick={() => setMaskToEdit(row)}
            className="text-blue-600 hover:scale-110"
          >
            <FaEdit size={15} />
          </button>
          <button
            onClick={() => setMaskToDelete(row)}
            className="text-red-600 hover:scale-110"
          >
            <FaTrash size={15} />
          </button>
        </div>
      ),
    },
  ];

  // PDF Modal component
  const PdfModal = ({ url, onClose }) => (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-40">
      <div className="bg-white rounded-lg shadow-lg max-w-2xl w-full p-4 flex flex-col">
        <div className="flex justify-between items-center mb-2">
          <h3 className="text-lg font-semibold">Mask PDF Preview</h3>
          <button
            className="text-gray-500 hover:text-gray-700"
            onClick={onClose}
          >
            &times;
          </button>
        </div>
        <div className="flex-1 overflow-auto" style={{ minHeight: "400px" }}>
          <iframe
            src={url}
            title="Mask PDF"
            width="100%"
            height="400px"
            style={{ border: "none" }}
          />
        </div>
        <div className="mt-4 flex justify-end">
          <a
            href={url}
            download
            className="bg-purple-500 text-white px-4 py-2 rounded hover:bg-purple-600 transition"
          >
            Download PDF
          </a>
        </div>
      </div>
    </div>
  );

  return (
    <div
      className="max-w-8xl mx-auto px-4 text-black m-6"
      style={{ paddingTop: "0rem" }}
    >
      <h1 className="text-2xl font-semibold text-purple-700 pb-4"></h1>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Left: Table */}
        <div className="bg-white rounded-lg shadow-md p-3 border border-purple-200 h-fit md:h-[500px] flex flex-col">
          <h2 className="text-lg font-semibold text-gray-700 mb-4">
            Your Requested Masks
          </h2>

          <div className="flex-grow">
            {loading ? (
              <p>Loading...</p>
            ) : (
              <CustomTable columns={columns} data={paginatedMasks} />
            )}
          </div>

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
        </div>

        {/* Right: Form */}
        <div className="bg-white rounded-lg shadow-md p-4 border border-purple-200 h-fit md:h-[500px] overflow-y-auto">
          <h2 className="text-lg font-semibold text-gray-700 mb-4">
            Request New Mask
          </h2>
          {/* pass fetchMasks as onRequestSuccess */}
          <RequestNewMaskForm onRequestSuccess={fetchMasks} />
        </div>
      </div>

      {/* Mask Selection and Message History Table */}
      <div className="bg-white rounded-lg shadow-md p-3 border border-purple-200 mt-6">
        <h2 className="text-lg font-semibold text-gray-700 mb-4">Masks Report</h2>

        {/* Mask Selection Dropdown */}
        <div className="mb-4">
          <label
            htmlFor="mask-select"
            className="block text-sm font-medium text-gray-700 mb-2"
          >
            Select a mask to view message history:
          </label>
          <select
            id="mask-select"
            value={selectedMask}
            onChange={(e) => setSelectedMask(e.target.value)}
            className="block w-80 p-2 border border-gray-300 rounded-md shadow-sm focus:ring-purple-500 focus:border-purple-500 sm:text-sm"
          >
            <option value="">-- Select a Mask --</option>
            {masks.map((mask) => (
              <option key={mask.id} value={mask.sms_mask}>
                {mask.sms_mask} ({mask.status})
              </option>
            ))}
          </select>
        </div>

        {/* Message History Table */}
        {selectedMask && <MessageHistoryTable selectedMask={selectedMask} />}
      </div>

      {/* Modals */}
      <ViewMaskModal mask={viewMask} onClose={() => setViewMask(null)} />
      <DeleteConfirmationModal
        mask={maskToDelete}
        onCancel={() => setMaskToDelete(null)}
        onConfirm={() => deleteMask(maskToDelete.id)}
      />
      {maskToEdit && (
        <EditMaskModal
          isOpen={true}
          onClose={() => setMaskToEdit(null)}
          maskData={maskToEdit}
          onUpdate={fetchMasks} // important callback
        />
      )}

      {/* PDF Modal */}
      {pdfModalUrl && (
        <PdfModal url={pdfModalUrl} onClose={() => setPdfModalUrl(null)} />
      )}
    </div>
  );
};

export default MasksPage;