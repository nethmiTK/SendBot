import React, { useEffect, useRef } from "react";
import { MdClose } from "react-icons/md";

const Notification = ({ notifications, onNotificationClick, onClose }) => {
  const panelRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (panelRef.current && !panelRef.current.contains(e.target)) {
        onClose();
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [onClose]);

  return (
    <div
      ref={panelRef}
      className="absolute right-0 top-10 w-80 bg-white border-gray-200 shadow-xl rounded-md border z-50"
    >
      <div className="bg-gray-50 border-gray-200 p-3 border-b flex justify-between">
        <span className="font-medium text-gray-800">Notifications</span>
        <button onClick={onClose} className="text-gray-500 hover:text-gray-800">
          <MdClose size={18} />
        </button>
      </div>
      <ul className="max-h-80 overflow-y-auto">
        {notifications.length > 0 ? (
          notifications.map((n) => (
            <li
              key={n.id}
              onClick={() => onNotificationClick(n.id)}
              className={`p-3 border-b border-gray-200 cursor-pointer 
                ${!n.seen ? "bg-blue-50" : ""} 
                hover:bg-gray-100 transition-colors`}
            >
              <div className={`text-sm ${!n.seen ? "text-blue-800 font-medium" : "text-gray-700"}`}>
                {n.message}
              </div>
              <div className="text-xs text-gray-500 mt-1">{n.date}</div>
            </li>
          ))
        ) : (
          <li className="p-4 text-center text-gray-500">No notifications</li>
        )}
      </ul>
      <div className="p-2 text-center border-t border-gray-200">
        <button className="text-sm text-blue-600 hover:text-blue-800">
          View all notifications
        </button>
      </div>
    </div>
  );
};

export default Notification;
