// src/pages/IndividualSms.jsx
import React, { useEffect, useState } from "react";
import CustomTable from "../../../component/common/CustomTable";
import SearchBar from "../../../component/common/Searchbar";
import Pagination from "../../../component/common/Pagination";
import { usePageTitle } from "../../../context/PageTitleContext";
import Modal from "../../../component/common/Modal";
import NewContact from "../../contact_list/NewContact";
import CreateIndividualSms from "./CreateIndividualSms";
import { FaCommentSms } from "react-icons/fa6";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import axiosClient from "../../axioClient";

const IndividualSms = () => {
  const navigate = useNavigate();
  const { setTitle } = usePageTitle();
  const [users, setUsers] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [filteredData, setFilteredData] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(5);
  const [showAddCustomerModal, setShowAddCustomerModal] = useState(false);
  const [showSmsModal, setShowSmsModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);

  // Fetch users from backend
  const fetchUsers = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await axiosClient.get("api/messages/users", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      setUsers(res.data);
    } catch (err) {
      console.error("Failed to fetch users:", err);
    }
  };

  useEffect(() => {
    setTitle("Send Individual SMS");
    fetchUsers();
  }, []);

  useEffect(() => {
    const filtered = users.filter((user) =>
      Object.values(user).some((val) =>
        String(val).toLowerCase().includes(searchTerm.toLowerCase())
      )
    );
    setFilteredData(filtered);
    setCurrentPage(1);
  }, [searchTerm, users]);

  // Pagination logic
  const totalItems = filteredData.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const currentData = filteredData.slice(startIndex, startIndex + itemsPerPage);

  // Table columns
  const columns = [
    { header: "First Name", accessor: "first_name" },
    { header: "Last Name", accessor: "last_name" },
    { header: "Contact Number", accessor: "contact_number" },
    {
      header: "Status",
      accessor: "status",
      render: (row) => (
        <span
          className={`font-semibold ${
            row.status === "active" ? "text-green-600" : "text-gray-500"
          }`}
        >
          {row.status}
        </span>
      ),
    },
    {
      header: "Created Date",
      accessor: "created_at",
      render: (row) => new Date(row.created_at).toLocaleString(),
    },
    {
      header: "Action",
      accessor: "action",
      render: (row) => (
        <button
          onClick={() => {
            setSelectedUser(row);
            setShowSmsModal(true);
          }}
          className="bg-green-600 text-white px-3 py-1 rounded hover:bg-green-700"
        >
          <FaCommentSms />
        </button>
      ),
    },
  ];

  return (
    <div className="p-4" style={{ paddingTop: "0.5rem" }}>
      {/* Header */}
      <div className="flex justify-between items-center p-4">
        <h2 className="text-xl font-semibold">Individual SMS</h2>
        <div className="flex justify-end items-center mb-4 space-x-2">
          <button
            onClick={() => setShowAddCustomerModal(true)}
            className="bg-purple-500 hover:bg-purple-600 text-white px-4 py-2 rounded"
            title="Add Customer"
          >
            Add New Customer
          </button>
        </div>
      </div>

      {/* Content area */}
      <div className="flex flex-col flex-grow p-4 overflow-hidden">
        <SearchBar searchTerm={searchTerm} onSearchChange={setSearchTerm} />

        {/* Table */}
        <div className="flex-grow overflow-y-auto mt-4">
          <CustomTable columns={columns} data={currentData} />
        </div>

        {/* Pagination */}
        <div className="mt-2">
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
            itemsPerPage={itemsPerPage}
            onItemsPerPageChange={setItemsPerPage}
            totalItems={totalItems}
          />
        </div>
      </div>

      {/* Add Customer Modal */}
      {showAddCustomerModal && (
        <Modal onClose={() => setShowAddCustomerModal(false)}>
          <NewContact refreshUsers={fetchUsers} />
        </Modal>
      )}

      {/* Create SMS Modal */}
      {showSmsModal && selectedUser && (
        <Modal onClose={() => setShowSmsModal(false)}>
          <CreateIndividualSms receiver={selectedUser} />
        </Modal>
      )}
    </div>
  );
};

export default IndividualSms;
