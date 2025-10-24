import React from "react";

const Modal = ({ children, onClose, size = "medium" }) => {
  // Size variants
  const sizeClasses = {
    small: "max-w-md",
    medium: "max-w-2xl",
    large: "max-w-4xl",
    xlarge: "max-w-6xl",
    fullscreen: "max-w-full w-full h-full m-0 rounded-none"
  };

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50 p-4 md:p-6"
      onClick={onClose} 
    >
      <div
        className={`bg-white rounded-lg p-4 md:p-6 lg:p-8 w-full ${sizeClasses[size]} max-h-[90vh] md:max-h-[80vh] overflow-auto relative shadow-lg transition-all`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-2 right-2 text-gray-500 hover:text-gray-700 text-xl font-bold z-10"
          aria-label="Close modal"
        >
          &times;
        </button>
        {children}
      </div>
    </div>
  );
};

export default Modal;
