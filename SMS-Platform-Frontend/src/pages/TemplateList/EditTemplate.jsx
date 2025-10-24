import React, { useState, useEffect } from "react";
import { X } from "lucide-react";
import axios from "axios";
import toast from "react-hot-toast";
import axiosClient from "../axioClient";

const EditTemplateModal = ({ templateId, onClose, onUpdateSuccess }) => {
  const [formData, setFormData] = useState({
    name: "",
    message: "",
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [receiverData, setReceiverData] = useState(null);
  const [isFetchingReceiver, setIsFetchingReceiver] = useState(false);
  const maxLength = 160;

  // Variables that match your receivers table fields
  const availableVariables = [
    { display: "First Name", value: "{{first_name}}" },
    { display: "Last Name", value: "{{last_name}}" },
    { display: "Field 1", value: "{{other_field_1}}" },
    { display: "Field 2", value: "{{other_field_2}}" },
    { display: "Field 3", value: "{{other_field_3}}" },
  ];

  useEffect(() => {
    if (!templateId) return;

    const fetchData = async () => {
      setLoading(true);
      setIsFetchingReceiver(true);
      try {
        const token = localStorage.getItem("token");
        
        // Fetch template data
        const templateRes = await axiosClient.get(
          `/api/templates/${templateId}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        const templateData = templateRes.data;
        
        // Fetch receiver data
        const receiverRes = await axiosClient.get(
          "/api/receivers",
          { headers: { Authorization: `Bearer ${token}` } }
        );
        
        // Get the first receiver with data or use default values
        const firstReceiver = receiverRes.data.length > 0 ? receiverRes.data[0] : {
          first_name: "John",
          last_name: "Doe",
          other_field_1: "Value 1",
          other_field_2: "Value 2",
          other_field_3: "Value 3",
        };

        setFormData({
          name: templateData.template_name || "",
          message: templateData.template_content || "",
        });
        setReceiverData(firstReceiver);
        setErrors({});
      } catch (error) {
        console.error("Failed to fetch data:", error);
        toast.error("Failed to load template data.");
        // Set fallback receiver data if API fails
        setReceiverData({
          first_name: "John",
          last_name: "Doe",
          other_field_1: "Value 1",
          other_field_2: "Value 2",
          other_field_3: "Value 3",
        });
      } finally {
        setLoading(false);
        setIsFetchingReceiver(false);
      }
    };

    fetchData();
  }, [templateId]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === "message" && value.length > maxLength) return;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const validate = () => {
    const errs = {};
    if (!formData.name.trim()) errs.name = "Template name is required";
    if (!formData.message.trim()) errs.message = "Message content is required";
    return errs;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      await axiosClient.put(
        `/api/templates/${templateId}`,
        {
          name: formData.name,
          message: formData.message,
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      toast.success("Template updated successfully!");
      onUpdateSuccess?.();
      onClose();
    } catch (error) {
      console.error("Update failed:", error);
      toast.error("Failed to update template.");
    } finally {
      setLoading(false);
    }
  };

  const insertVariable = (variable) => {
    const textarea = document.querySelector('textarea[name="message"]');
    if (!textarea) return;

    const variableWithBrackets = `{${variable}}`;
    const startPos = textarea.selectionStart;
    const endPos = textarea.selectionEnd;
    const before = formData.message.substring(0, startPos);
    const after = formData.message.substring(endPos, formData.message.length);

    const newMessage = before + variableWithBrackets + after;

    setFormData((prev) => ({
      ...prev,
      message: newMessage,
    }));

    setTimeout(() => {
      textarea.focus();
      const cursorPos = startPos + variableWithBrackets.length;
      textarea.setSelectionRange(cursorPos, cursorPos);
    }, 0);
  };

  const renderPreview = () => {
    if (!receiverData || !formData.message) return "";
    
    let preview = formData.message;
    Object.entries(receiverData).forEach(([key, value]) => {
      const regex = new RegExp(`{\\s*${key}\\s*}`, "gi");
      preview = preview.replace(regex, value || '');
    });
    return preview;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm">
      <div className="bg-white rounded-lg shadow-lg w-full max-w-2xl p-6 relative border border-purple-300">
        <button
          onClick={onClose}
          className="absolute top-3 right-3 text-purple-600 hover:text-purple-800"
          disabled={loading}
          aria-label="Close modal"
        >
          <X size={20} />
        </button>

        <h2 className="text-2xl font-bold text-purple-700 mb-4">
          Edit SMS Template
        </h2>

        {loading ? (
          <p className="text-center text-purple-700">Loading template data...</p>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Template Name */}
            <div>
              <label className="block text-sm font-medium text-purple-800">
                Template Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                maxLength={11}
                className="w-full mt-1 px-3 py-2 border border-purple-300 rounded focus:outline-none focus:ring-2 focus:ring-purple-500"
                disabled={loading}
              />
              {errors.name && (
                <p className="text-sm text-red-600 mt-1">{errors.name}</p>
              )}
              <p className="text-xs text-gray-500">
                {formData.name.length}/150 characters
              </p>
            </div>

            {/* Message Content */}
            <div>
              <label className="block text-sm font-medium text-purple-800">
                Message Content <span className="text-red-500">*</span>
              </label>
              <textarea
                name="message"
                value={formData.message}
                onChange={handleChange}
                rows="5"
                maxLength={maxLength}
                className="w-full mt-1 px-3 py-2 border border-purple-300 rounded focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none"
                disabled={loading}
                placeholder="Example: Hello {first_name}, your status is {status}"
              />
              <p className="text-xs text-gray-500">
                {formData.message.length}/160 characters
              </p>
              
              {/* <div className="flex justify-between items-center mt-2">
                <div className="text-sm text-purple-700">
                  <span>Characters: {formData.message.length}/{maxLength}</span>
                </div>
              </div> */}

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

              {errors.message && (
                <p className="text-sm text-red-600 mt-1">{errors.message}</p>
              )}
            </div>

            {/* Preview Section */}
            <div className="mt-4 p-4 bg-gray-50 rounded-lg border border-gray-200">
              <h3 className="text-sm font-medium text-gray-700 mb-2">
                Message Preview:
              </h3>
              {isFetchingReceiver ? (
                <p className="text-gray-500">Loading preview data...</p>
              ) : (
                <>
                  <div className="p-3 bg-white rounded border border-gray-300">
                    <p className="whitespace-pre-line break-words text-gray-800">
                      {renderPreview() || "Your message will appear here"}
                    </p>
                  </div>
                  <p className="mt-2 text-xs text-gray-500">
                    Note: This preview shows actual data from your first receiver.
                  </p>
                </>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex justify-end gap-3 pt-4">
              <button
                type="button"
                onClick={onClose}
                disabled={loading}
                className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-4 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700 transition-colors disabled:opacity-70"
              >
                {loading ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default EditTemplateModal;