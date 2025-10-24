import React from "react";

const ViewTemplateModal = ({ template, onClose }) => {
  if (!template) return null;

  return (
    <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50">
      {/* Modal content */}
      <div className="relative z-10 bg-white max-w-lg w-full rounded-lg shadow-xl p-6 border border-purple-300">
        <button
          onClick={onClose}
          className="absolute top-2 right-2 text-purple-700 hover:text-red-500 text-xl"
        >
          &times;
        </button>

        <h2 className="text-xl font-bold text-purple-700 mb-4">
          View SMS Template
        </h2>

        <div className="space-y-2 text-purple-900 text-sm">
          <p><strong>ID:</strong> {template.id}</p>
          <p><strong>Name:</strong> {template.template_name}</p>
          <p><strong>Message:</strong></p>
          <div className="bg-purple-50 border border-purple-200 rounded p-3 whitespace-pre-line">
            {template.template_content}
          </div>
          <p><strong>Created At:</strong> {template.created_at || "N/A"}</p>
          <p><strong>Updated At:</strong> {template.updated_at || "N/A"}</p>
        </div>

        <div className="mt-4 text-right">
          <button
            onClick={onClose}
            className="bg-purple-600 text-white px-4 py-2 rounded hover:bg-purple-700"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default ViewTemplateModal;
