import React, { useState, useEffect } from "react";
import axios from "axios";
import CustomTable from "../../component/common/CustomTable";
import Pagination from "../../component/common/Pagination";
import toast, { Toaster } from "react-hot-toast";
import axiosClient from "../axioClient";

const GroupManage = () => {
  const [groupName, setGroupName] = useState("");
  const [groups, setGroups] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(5);

  // Fetch groups
  const fetchGroups = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await axiosClient.get("/api/groups/all", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setGroups(res.data);
    } catch (error) {
      console.error("Failed to fetch groups", error);
      toast.error("Failed to fetch groups");
    }
  };

  useEffect(() => {
    fetchGroups();
  }, []);

  const handleAddGroup = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem("token");
      await axiosClient.post(
        "/api/groups",
        { name: groupName },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setGroupName("");
      toast.success("Group added successfully!");
      fetchGroups(); // Refresh list immediately
    } catch (error) {
      console.error("Failed to add group", error);
      toast.error("Failed to add group");
    }
  };

  const columns = [
    { header: "Group Name", accessor: "group_name" },
    { header: "Receivers Assigned", accessor: "receiver_count", align: "center" },
  ];

  // Pagination
  const totalPages = Math.ceil(groups.length / itemsPerPage);
  const paginatedGroups = groups.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  return (
    <div>
      <Toaster position="top-right" reverseOrder={false} />
      {/* Add Group Form */}
      <form className="space-y-4 mb-6" onSubmit={handleAddGroup}>
        <div>
          <label className="block text-base font-medium">Group Name</label>
          <input
            type="text"
            value={groupName}
            onChange={(e) => setGroupName(e.target.value)}
            className="p-2 border rounded w-full mt-3 mb-4 focus:outline-none focus:ring-2 focus:ring-purple-500"
            placeholder="Enter group name"
            required
          />
        </div>
        <button
          type="submit"
          className="w-full bg-purple-600 text-white px-4 py-2 rounded hover:bg-purple-700"
        >
          Save Group
        </button>
      </form>

      {/* Groups Table */}
      <CustomTable columns={columns} data={paginatedGroups} />
      {groups.length > itemsPerPage && (
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={(page) => setCurrentPage(page)}
        />
      )}
    </div>
  );
};

export default GroupManage;
