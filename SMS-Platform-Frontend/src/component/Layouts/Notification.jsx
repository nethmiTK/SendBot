import React, { useEffect, useRef } from "react";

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
      className="absolute right-9 top-6 w-80 bg-white shadow-xl rounded-md border border-gray-200 z-50"
    >
      <div className="bg-gray-100 p-4 border-b font-bold">Notifications</div>
      <ul className="max-h-64 overflow-y-auto">
        {notifications.length > 0 ? (
          notifications.map((n) => (
            <li
              key={n.id}
              onClick={() => onNotificationClick(n.id)}
              className={`p-4 border-b last:border-none cursor-pointer hover:bg-gray-100 transition ${
                n.seen ? "text-gray-400 bg-purple-100" : "text-black"
              }`}
            >
              <div className="text-sm">{n.message}</div>
              <div className="text-xs text-gray-500">{n.date}</div>
            </li>
          ))
        ) : (
          <li className="p-4 text-center text-gray-500">No notifications</li>
        )}
      </ul>
    </div>
  );
};

export default Notification;
