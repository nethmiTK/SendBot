import React, { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  MdDashboard,
  MdAccountBalanceWallet,
  MdContactPage,
  MdChevronLeft,
  MdChevronRight,
  MdClose,
  MdExpandMore,
  MdExpandLess,
} from "react-icons/md";
import { CgTemplate } from "react-icons/cg";
import { TbReportAnalytics } from "react-icons/tb";
import { PiGitPullRequestBold } from "react-icons/pi";
import { FiLogOut } from "react-icons/fi";
import { LiaSmsSolid } from "react-icons/lia";
import { HiOutlineDocumentReport } from "react-icons/hi";

import logo from "../../assets/Logo/logo.png";
import { useAuth } from "../../context/AuthContext";

const Sidebar = ({ sidebarOpen, toggleSidebar, isMobile }) => {
  const { logout } = useAuth();
  const location = useLocation();
  const [openSubMenu, setOpenSubMenu] = useState(null);

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  const menuItems = [
    { label: "Dashboard", icon: <MdDashboard size={20} />, to: "/" },
    { label: "Manage Mask", icon: <PiGitPullRequestBold size={20} />, to: "/masks" },
    { label: "Contact List", icon: <MdContactPage size={20} />, to: "/contact_list" },
    { label: "Template List", icon: <CgTemplate size={20} />, to: "/template_list" },
    {
      label: "Send SMS",
      icon: <LiaSmsSolid size={20} />,
      subMenu: true,
      subItem: [
        { label: "Individual SMS", to: "/send_sms/individual" },
        { label: "Bulk SMS", to: "/send_sms/bulk" },
      ],
    },
    { label: "SMS Report", icon: <HiOutlineDocumentReport size={20} />, to: "/reports" },
   ];

  useEffect(() => {
    if (isMobile && sidebarOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "auto";
    }
  }, [isMobile, sidebarOpen]);

  return (
    <>
      {/* Mobile overlay */}
      {isMobile && sidebarOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-40"
          onClick={toggleSidebar}
        />
      )}

      <aside
        className={`fixed top-0 left-0 h-screen z-50 bg-white border-r border-gray-200 shadow-sm transition-all duration-300 ${
          sidebarOpen
            ? isMobile
              ? "w-64 translate-x-0"
              : "w-64"
            : isMobile
            ? "-translate-x-full"
            : "w-20"
        }`}
      >
        {/* Logo & Toggle */}
        <div
          className={`flex ${
            sidebarOpen ? "justify-between" : "flex-col items-center"
          } px-4 py-3 border-b border-gray-200`}
        >
          <img
            src={logo}
            alt="SmartReach Logo"
            className={`${sidebarOpen ? "h-8" : "h-6"} transition-all`}
          />
          <button
            onClick={toggleSidebar}
            className="text-gray-600 hover:text-gray-800 transition"
          >
            {sidebarOpen ? (
              isMobile ? (
                <MdClose size={22} />
              ) : (
                <MdChevronLeft size={22} />
              )
            ) : (
              <MdChevronRight size={22} />
            )}
          </button>
        </div>

        {/* Navigation */}
        <nav className="mt-6 px-2 space-y-1">
          {menuItems.map((item, index) => {
            const isActive = location.pathname === item.to;
            const isSubMenuOpen = openSubMenu === index;

            if (item.subMenu) {
              return (
                <div key={index}>
                  <button
                    onClick={() =>
                      setOpenSubMenu(isSubMenuOpen ? null : index)
                    }
                    className={`flex w-full ${
                      sidebarOpen
                        ? "flex-row items-center gap-3 justify-between"
                        : "flex-col items-center justify-center"
                    } p-3 rounded-lg transition-all ${
                      isSubMenuOpen
                       ? "bg-blue-600 text-white font-medium"
                        : "text-gray-700 hover:bg-gray-100"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span>{item.icon}</span>
                      {sidebarOpen && <span className="text-sm">{item.label}</span>}
                    </div>
                    {sidebarOpen &&
                      (isSubMenuOpen ? (
                        <MdExpandLess size={18} />
                      ) : (
                        <MdExpandMore size={18} />
                      ))}
                  </button>

                  {/* Sub items */}
                  {isSubMenuOpen && sidebarOpen && (
                    <div className="ml-8 mt-1 space-y-1">
                      {item.subItem.map((sub, subIndex) => {
                        const isSubActive = location.pathname === sub.to;
                        return (
                          <Link
                            key={subIndex}
                            to={sub.to}
                            onClick={() => isMobile && toggleSidebar()}
                            className={`block p-2 rounded-md text-sm ${
                              isSubActive
                               ? "bg-blue-500 text-white font-medium"
                                : "text-gray-600 hover:bg-gray-100"
                            }`}
                          >
                            {sub.label}
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            }

            return (
              <Link
                key={index}
                to={item.to}
                onClick={() => isMobile && toggleSidebar()}
                className={`flex ${
                  sidebarOpen
                    ? "flex-row items-center gap-3 justify-start"
                    : "flex-col items-center justify-center"
                } p-3 rounded-lg transition-all ${
                  isActive
                    ? "bg-blue-600 text-white font-medium"
                    : "text-gray-700 hover:bg-gray-100"
                }`}
              >
                <span className="flex-shrink-0">{item.icon}</span>
                {sidebarOpen && (
                  <span className="text-sm whitespace-nowrap">{item.label}</span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Logout */}
        <div className="absolute bottom-4 left-0 right-0 px-2">
          <button
            onClick={handleLogout}
            className={`flex items-center gap-3 p-3 rounded-lg w-full text-gray-700 hover:bg-red-50 hover:text-red-600 transition-all ${
              sidebarOpen ? "justify-start" : "justify-center"
            }`}
          >
            <FiLogOut size={20} />
            {sidebarOpen && <span className="text-sm">Logout</span>}
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
