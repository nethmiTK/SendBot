import React, { useEffect, useState } from "react";
import axios from "axios";
import toast, { Toaster } from "react-hot-toast";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTimes } from "@fortawesome/free-solid-svg-icons";
import axiosClient from "../axioClient";

const AddTemplate = ({ isOpen, onClose, onSuccess }) => {
  // State to manage the form data for the new template
  const [formData, setFormData] = useState({
    name: "",
    message: "",
  });
  // State for displaying form validation errors
  const [error, setError] = useState(null);
  // State to hold sample receiver data for the live preview feature
  const [receiverData, setReceiverData] = useState(null);
  // State to handle the loading state when fetching data
  const [isLoading, setIsLoading] = useState(false);

  // UseEffect hook to fetch receiver data when the modal opens
  useEffect(() => {
    if (isOpen) {
      fetchReceiverData();
    }
  }, [isOpen]);

  // Async function to fetch sample receiver data from the API
  const fetchReceiverData = async () => {
    try {
      setIsLoading(true);
      const token = localStorage.getItem("token");
      const response = await axiosClient.get("/api/receivers", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      // Use the first receiver from the response or a default sample if none exist
      const firstReceiver =
        response.data.length > 0
          ? response.data[0]
          : {
              first_name: "John",
              last_name: "Doe",
              other_field_1: "Value 1",
              other_field_2: "Value 2",
              other_field_3: "Value 3",
            };

      setReceiverData(firstReceiver);
    } catch (err) {
      console.error("Failed to fetch receiver data:", err);
      // Fallback to a default sample on error
      setReceiverData({
        first_name: "John",
        last_name: "Doe",
        other_field_1: "Value 1",
        other_field_2: "Value 2",
        other_field_3: "Value 3",
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Handler for form input changes
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // Function to render the message preview by replacing variables with sample data
  const renderPreview = () => {
    if (!receiverData || !formData.message) return "";

    let preview = formData.message;
    // Iterate over the sample data and replace all matching variables in the message
    Object.entries(receiverData).forEach(([key, value]) => {
      const regex = new RegExp(`{{\\s*${key}\\s*}}`, "gi");
      preview = preview.replace(regex, value || "");
    });
    return preview;
  };

  // Handler for form submission
  const handleSubmit = async (e) => {
    e.preventDefault();

    // Basic validation to ensure fields are not empty
    if (!formData.name.trim() || !formData.message.trim()) {
      setError("Template name and message are required.");
      return;
    }
    setError(null);

    if (formData.name.length > 11) {
      setError("Template name cannot exceed 11 characters.");
      return;
    }

    if (formData.message.length > 150) {
      setError("Template message cannot exceed 150 characters.");
      return;
    }

    try {
      const token = localStorage.getItem("token");
      const response = await axiosClient.post("/api/templates", formData, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      toast.success("Template saved successfully!");
      onSuccess?.();
      onClose();
    } catch (err) {
      console.error(err);
      toast.error("Failed to save template.");
    }
  };

  // Handler to clear the form fields
  const handleClear = () => {
    setFormData({
      name: "",
      message: "",
    });
    setError(null);
  };

  // Don't render the component if the modal is not open
  if (!isOpen) return null;

  // Array of available variables to display as buttons for easy insertion
  const availableVariables = [
    { display: "First Name", value: "{{first_name}}" },
    { display: "Last Name", value: "{{last_name}}" },
    { display: "Field 1", value: "{{other_field_1}}" },
    { display: "Field 2", value: "{{other_field_2}}" },
    { display: "Field 3", value: "{{other_field_3}}" },
  ];

  return (
    // Outer modal container with overlay
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
      <Toaster position="bottom-right" />
      {/* Inner modal content, responsive and scrollable */}
      <div className="bg-white w-full max-w-2xl p-6 rounded-lg shadow-lg relative overflow-y-auto max-h-[90vh]">
        {/* Close button with Font Awesome icon */}
        <button
          className="absolute top-3 right-3 text-gray-500 hover:text-gray-700 text-xl"
          onClick={onClose}
        >
          <FontAwesomeIcon icon={faTimes} />
        </button>

        <h2 className="text-2xl font-bold text-purple-700 mb-4">
          Add New SMS Template
        </h2>

        {error && <div className="text-red-600 mb-3">{error}</div>}

        {isLoading ? (
          <div className="text-center py-4 text-gray-500">
            Loading receiver data...
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Template Name Input */}
            <div>
              <label className="block text-sm font-medium text-purple-800">
                Template Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="name"
                maxLength={11}
                value={formData.name}
                onChange={handleChange}
                className="w-full mt-1 px-3 py-2 border border-purple-300 rounded focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
              <p className="text-xs text-gray-500">
                {formData.name.length}/11 characters
              </p>
            </div>

            {/* Message Textarea */}
            <div>
              <label className="block text-sm font-medium text-purple-800">
                Message <span className="text-red-500">*</span>
              </label>
              <textarea
                name="message"
                value={formData.message}
                onChange={handleChange}
                rows="4"
                maxLength={160}
                className="w-full mt-1 px-3 py-2 border border-purple-300 rounded focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none"
                placeholder="Dear {{first_name}}, your status is {{status}}."
              />
              <p className="text-xs text-gray-500">
                {formData.message.length}/160 characters
              </p>

              {/* Variable Buttons */}
              <div className="mt-2">
                <p className="text-sm text-gray-600 mb-2">
                  Available variables:
                </p>
                <div className="flex flex-wrap gap-2">
                  {availableVariables.map((variable) => (
                    <button
                      key={variable.value}
                      type="button"
                      onClick={() => {
                        const textarea = document.querySelector(
                          'textarea[name="message"]'
                        );
                        if (!textarea) return;
                        const startPos = textarea.selectionStart;
                        const endPos = textarea.selectionEnd;
                        const before = formData.message.substring(0, startPos);
                        const after = formData.message.substring(
                          endPos,
                          formData.message.length
                        );
                        const newMessage = before + variable.value + after;
                        setFormData((prev) => ({
                          ...prev,
                          message: newMessage,
                        }));
                        // Set focus and cursor position after state update
                        setTimeout(() => {
                          textarea.focus();
                          const cursorPos = startPos + variable.value.length;
                          textarea.setSelectionRange(cursorPos, cursorPos);
                        }, 0);
                      }}
                      className="bg-purple-200 hover:bg-purple-300 text-purple-900 px-3 py-1 rounded text-xs"
                    >
                      {variable.display}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Live Preview Section */}
            {formData.message && (
              <div className="mt-6 bg-purple-50 border border-purple-300 text-purple-800 p-4 rounded">
                <h3 className="font-semibold mb-2">Live Preview:</h3>
                {receiverData ? (
                 <p className="whitespace-pre-line break-words">{renderPreview()}</p>
                ) : (
                  <p className="text-gray-500">Loading preview data...</p>
                )}
              </div>
            )}

            {/* Form Action Buttons */}
            <div className="flex gap-3 mt-6">
              <button
                type="submit"
                className="bg-purple-600 hover:bg-purple-700 text-white px-5 py-2 rounded shadow transition"
              >
                Save Template
              </button>
              <button
                type="button"
                onClick={handleClear}
                className="bg-gray-200 hover:bg-gray-300 text-gray-800 px-5 py-2 rounded transition"
              >
                Clear
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default AddTemplate;
