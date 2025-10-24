import React, { useRef, useState } from "react";
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faTimes } from '@fortawesome/free-solid-svg-icons';

const ViewMaskModal = ({ mask, onClose }) => {
  if (!mask) return null;

  return (
    // Outer container for the modal, centered with a semi-transparent overlay
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      {/* Inner modal content container */}
      <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-lg relative border border-purple-300">
        {/* Close button using a Font Awesome icon for consistent styling */}
        <button
          onClick={onClose}
          className="absolute top-3 right-3 text-2xl text-purple-700 hover:text-red-600 transition"
        >
          <FontAwesomeIcon icon={faTimes} />
        </button>

        {/* Modal title */}
        <h2 className="text-xl font-bold text-purple-700 mb-4">Mask Details</h2>

        {/* Grid layout for displaying mask details */}
        <div className="grid grid-cols-1 gap-3 text-sm text-gray-700">
          <div><strong>ID:</strong> {mask.id}</div>
          <div><strong>SMS Mask:</strong> {mask.sms_mask}</div>
          <div><strong>Status:</strong> <span className="capitalize">{mask.status}</span></div>
          <div><strong>Company:</strong> {mask.company_name}</div>
        </div>
      </div>
    </div>
  );
};

export default ViewMaskModal;
