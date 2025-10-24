import React, { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  MdDashboard,
  MdAccountBalanceWallet,
  MdPerson,
  MdChevronLeft,
  MdChevronRight,
  MdClose,
  MdExpandMore,
  MdExpandLess,
  MdHistory,
  MdAnalytics,
  MdGroup,  
  MdPayment, 
} from "react-icons/md";
import { TbReport } from "react-icons/tb";
import { BiMessageDetail, BiChat } from "react-icons/bi";
import { FiLogOut } from "react-icons/fi";
import { LiaSmsSolid } from "react-icons/lia";

import logo from "../../assets/Logo/logo.png";
import logoWhite from "../../assets/Logo/logoWhite.png";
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
    { label: "Admin Dashboard", icon: <MdAnalytics size={20} />, to: "/admin/dashboard-new" },
    { label: "Mask Approval", icon: <BiMessageDetail size={20} />, to: "/admin/mask-requests" },
    { label: "Customer Report", icon: <TbReport size={20} />, to: "/admin/customer-report" },
    { label: "User Management", icon: <MdGroup size={20} />, to: "/admin/user-mange" },
    { label: "Account Balance", icon: <MdAccountBalanceWallet size={20} />, to: "/admin/account-balance" },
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
          <div className="flex items-center">
            <img 
              src={logo} 
              alt="Company Logo" 
              className="h-8 mr-2"
            />
            {sidebarOpen && (
              <div className="text-gray-900 text-xl font-bold">
               </div>
            )}
          </div>
          <button
            onClick={toggleSidebar}
            className="text-gray-500 hover:text-gray-900 transition"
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
                    onClick={() => setOpenSubMenu(isSubMenuOpen ? null : index)}
                    className={`flex w-full ${
                      sidebarOpen
                        ? "flex-row items-center gap-3 justify-between"
                        : "flex-col items-center justify-center"
                    } p-3 rounded-lg transition-all ${
                      isSubMenuOpen
                        ? "bg-purple-600 text-white font-medium"
                        : "text-gray-700 hover:bg-purple-100 hover:text-purple-700"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span>{item.icon}</span>
                      {sidebarOpen && <span className="text-sm">{item.label}</span>}
                    </div>
                    {sidebarOpen &&
                      (isSubMenuOpen ? <MdExpandLess size={18} /> : <MdExpandMore size={18} />)
                    }
                  </button>

                  {/* Sub items */}
                  {isSubMenuOpen && sidebarOpen && (
                    <div className="ml-8 mt-1 space-y-1">
                      {item.subItem && item.subItem.map((sub, subIndex) => {
                        const isSubActive = location.pathname === sub.to;
                        return (
                          <Link
                            key={subIndex}
                            to={sub.to}
                            onClick={() => isMobile && toggleSidebar()}
                            className={`block p-2 rounded-md text-sm ${
                              isSubActive
                                ? "bg-purple-500 text-white font-medium"
                                : "text-gray-600 hover:bg-purple-100 hover:text-purple-700"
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
                    ? "bg-purple-600 text-white font-semibold"
                    : "text-gray-700 hover:bg-purple-100 hover:text-purple-700"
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
