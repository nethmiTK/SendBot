import React, { useState, useEffect } from "react";
import axios from "axios";
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faTimes } from '@fortawesome/free-solid-svg-icons';
import axiosClient from "../axioClient";
import { toast } from "react-toastify";

const EditMaskModal = ({ isOpen, onClose, maskData, onUpdate }) => {
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setStatus(""); // Reset selection when modal opens
    setError("");
  }, [maskData, isOpen]);

  if (!isOpen) return null;

  const getAllowedStatusOptions = (currentStatus) => {
    switch (currentStatus) {
      case "accepted":
        return ["active", "inactive"];
      case "active":
        return ["inactive"];
      case "inactive":
        return ["active"];
      default:
        return []; // 'pending', 'rejected' or anything else not editable
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Check if a status is selected
    if (!status) {
      setError("Please select a status");
      return;
    }
    
    // Check if status is different from current
    if (status === maskData.status) {
      setError(`Status is already "${maskData.status}". Please select a different status.`);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await axiosClient.put(
        `/masks/${maskData.id}`,
        { status },
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        }
      );
      
      toast.success("Mask status updated successfully");
      onUpdate();
      onClose();
    } catch (error) {
      console.error("Update failed", error);
      const errorMessage = error?.response?.data?.error || "Failed to update mask status";
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const allowedOptions = getAllowedStatusOptions(maskData.status);
  const canEditStatus = allowedOptions.length > 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-40 p-4">
      <div className="bg-white rounded-lg shadow-lg p-6 w-full max-w-md relative">
        <div className="flex justify-between items-center">
          <h2 className="text-xl font-bold mb-4">Edit Mask Status</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <FontAwesomeIcon icon={faTimes} />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block font-medium mb-1">SMS Mask</label>
            <input
              type="text"
              value={maskData.sms_mask}
              disabled
              className="w-full border px-3 py-2 rounded bg-gray-100 cursor-not-allowed"
            />
          </div>
          <div>
            <label className="block font-medium mb-1">Company Name</label>
            <input
              type="text"
              value={maskData.company_name}
              disabled
              className="w-full border px-3 py-2 rounded bg-gray-100 cursor-not-allowed"
            />
          </div>
          <div>
            <label className="block font-medium mb-1">Business Reg No</label>
            <input
              type="text"
              value={maskData.business_reg_no}
              disabled
              className="w-full border px-3 py-2 rounded bg-gray-100 cursor-not-allowed"
            />
          </div>
          <div>
            <label className="block font-medium mb-1">Current Status</label>
            <input
              type="text"
              value={maskData.status}
              disabled
              className="w-full border px-3 py-2 rounded bg-gray-100 cursor-not-allowed"
            />
          </div>
          
          {canEditStatus && (
            <div>
              <label className="block font-medium mb-1">Change Status To</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full border px-3 py-2 rounded"
                required
              >
                <option value="">Select new status</option>
                {allowedOptions.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt.charAt(0).toUpperCase() + opt.slice(1)}
                  </option>
                ))}
              </select>
              <p className="text-xs text-gray-500 mt-1">
                Allowed transitions: {allowedOptions.join(", ")}
              </p>
            </div>
          )}
          
          {error && (
            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
              <p className="text-sm">{error}</p>
            </div>
          )}
          
          <div className="flex justify-end gap-2 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-gray-300 text-gray-800 rounded hover:bg-gray-400 transition"
            >
              Cancel
            </button>
            {canEditStatus && (
              <button
                type="submit"
                disabled={loading}
                className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition disabled:opacity-50"
              >
                {loading ? "Updating..." : "Update Status"}
              </button>
            )}
          </div>
          
          {!canEditStatus && (
            <div className="bg-yellow-100 border border-yellow-400 text-yellow-700 px-4 py-3 rounded">
              <p className="text-sm">
                Status cannot be changed from "{maskData.status}". 
                Only approved masks can be activated or deactivated.
              </p>
            </div>
          )}
        </form>
      </div>
    </div>
  );
};

export default EditMaskModal;