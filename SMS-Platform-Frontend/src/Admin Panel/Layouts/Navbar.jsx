import React, { useState } from "react";
import { FiBell, FiUser, FiMenu } from "react-icons/fi";
import { useAuth } from "../../context/AuthContext";
import { Link } from "react-router-dom";
import Notification from "./Notification";

const Navbar = ({ sidebarOpen, toggleSidebar, isMobile }) => {
  const [showNotification, setShowNotification] = useState(false);
  const { user } = useAuth();

  const [notifications, setNotifications] = useState([
    { id: 1, message: "New message request", date: "2025-09-02", seen: false },
    { id: 2, message: "User account created", date: "2025-09-01", seen: false },
    { id: 3, message: "System update completed", date: "2025-08-30", seen: true },
    { id: 4, message: "Low account balance alert", date: "2025-08-28", seen: true },
    { id: 5, message: "New message pending approval", date: "2025-08-25", seen: false },
  ]);

  const toggleNotification = () => setShowNotification((prev) => !prev);
  const handleCloseNotification = () => setShowNotification(false);

  const handleNotificationClick = (id) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, seen: true } : n))
    );
  };

  const unreadCount = notifications.filter((n) => !n.seen).length;

  return (
    <header
      className={`fixed top-0 z-40 h-14 
        bg-white border-gray-200
        shadow-md px-4 md:px-6 flex items-center justify-between transition-all duration-300 border-b ${
        sidebarOpen && !isMobile
          ? "left-64 w-[calc(100%-16rem)]"
          : isMobile
          ? "left-0 w-full"
          : "left-20 w-[calc(100%-5rem)]"
      }`}
    >
      <div className="flex items-center gap-4">
        {/* Mobile menu button */}
        {isMobile && (
          <button
            onClick={toggleSidebar}
            className="text-gray-600 hover:text-gray-800"
          >
            <FiMenu size={24} />
          </button>
        )}
        {/* Page Title */}
        <h1 className="text-lg sm:text-xl font-semibold text-gray-800 truncate">
          Admin Dashboard
        </h1>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-4 md:gap-6 relative">
        

        {/* Notifications */}
        <button
          onClick={toggleNotification}
          className="relative focus:outline-none hover:scale-110 transition-transform"
          aria-label="Notifications"
        >
          <FiBell size={20} className="text-gray-700" />
          {unreadCount > 0 && (
            <span className="absolute -top-1.5 -right-2 bg-red-500 text-white text-xs font-bold px-[6px] py-[1px] rounded-full">
              {unreadCount}
            </span>
          )}
        </button>

        {/* Profile Link */}
        <Link to="/admin/profile" className="text-gray-700 hover:text-gray-900 hover:scale-110 transition-transform">
          <FiUser size={22} aria-label="Profile" />
        </Link>

        {/* Notification Dropdown */}
        {showNotification && (
          <div className="absolute top-10 right-0 w-72 md:w-80">
            <Notification
              notifications={notifications}
              onNotificationClick={handleNotificationClick}
              onClose={handleCloseNotification}
            />
          </div>
        )}
      </div>
    </header>
  );
};

export default Navbar;