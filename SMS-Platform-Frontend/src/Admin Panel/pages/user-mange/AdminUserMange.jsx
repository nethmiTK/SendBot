import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { MdSearch } from 'react-icons/md';
import axiosClient from '../../../pages/axioClient';
import Pagination from '../../../component/common/Pagination';
import { usePageTitle } from "../../../context/PageTitleContext";

const AdminUserMange = () => {
  const { setTitle } = usePageTitle();
  const [searchTerm, setSearchTerm] = useState('');
  const [users, setUsers] = useState([]);
  const navigate = useNavigate();
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  useEffect(() => {
    setTitle("User Management");
    const fetchUsers = async () => {
      try {
        const response = await axiosClient.get('/api/admin/user-mange/users');
        setUsers(response.data);
        setTotalItems(response.data.length);
        setTotalPages(Math.ceil(response.data.length / itemsPerPage));
      } catch (error) {
        console.error("Error fetching users:", error);
      }
    };

    fetchUsers();
  }, [itemsPerPage, setTitle]);

  const filteredUsers = users.filter(user =>
    `${user.firstName} ${user.lastName}`.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Calculate pagination
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentUsers = filteredUsers.slice(indexOfFirstItem, indexOfLastItem);

  // Handle page change
  const handlePageChange = (pageNumber) => {
    setCurrentPage(pageNumber);
  };

  // Handle items per page change
  const handleItemsPerPageChange = (newItemsPerPage) => {
    setItemsPerPage(newItemsPerPage);
    setTotalPages(Math.ceil(filteredUsers.length / newItemsPerPage));
  };

  useEffect(() => {
    setTotalItems(filteredUsers.length);
    setTotalPages(Math.ceil(filteredUsers.length / itemsPerPage));
  }, [filteredUsers, itemsPerPage]);

  return (
    <main className="p-6 bg-gray-100 min-h-screen text-gray-800 h-[calc(100vh-6rem)] flex flex-col">
      <h1 className="text-3xl font-bold text-gray-800 mb-6">User Management</h1>

      <div className="mb-8 flex items-center bg-white rounded-lg shadow-md border border-gray-200 focus-within:ring-2 focus-within:ring-purple-400 transition-all duration-300">
        <MdSearch size={24} className="text-gray-400 ml-5" />
        <input
          type="text"
          placeholder="Search by user name..."
          className="w-full p-4 pl-3 outline-none rounded-r-lg text-gray-700 placeholder-gray-400 bg-transparent text-lg"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      {/* Table View */}
      <div className="flex-grow overflow-y-auto bg-white rounded-lg">
        <table className="min-w-full text-sm text-left border-collapse">
          <thead>
            <tr className="bg-gray-200 sticky top-0 z-10">
              <th className="px-4 py-3 font-semibold text-gray-700 border-b border-gray-300 bg-gray-200">User Name</th>
              <th className="px-4 py-3 font-semibold text-gray-700 border-b border-gray-300 bg-gray-200">Groups</th>
              <th className="px-4 py-3 font-semibold text-gray-700 border-b border-gray-300 bg-gray-200">Templates</th>
              <th className="px-4 py-3 font-semibold text-gray-700 border-b border-gray-300 bg-gray-200">Masks</th>
              <th className="px-4 py-3 font-semibold text-gray-700 border-b border-gray-300 bg-gray-200">Sent</th>
              <th className="px-4 py-3 font-semibold text-gray-700 border-b border-gray-300 bg-gray-200">Failed</th>
              <th className="px-4 py-3 font-semibold text-gray-700 border-b border-gray-300 bg-gray-200">Customers</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {currentUsers.map((user) => (
              <tr key={user.id} className="hover:bg-gray-50 transition-colors">
                <td className="px-4 py-3 border-b border-gray-100 text-gray-700">
                  {user.profileImage ? (
                    <div className="flex items-center">
                      <img 
                        src={`${axiosClient.defaults.baseURL}/uploads/profiles/${user.profileImage}`} 
                        alt={`${user.firstName} ${user.lastName}`}
                        className="w-8 h-8 rounded-full mr-2" 
                      />
                      {user.firstName} {user.lastName}
                    </div>
                  ) : (
                    <>{user.firstName} {user.lastName}</>
                  )}
                </td>
                <td className="px-4 py-3 border-b border-gray-100 text-gray-700 text-center">{user.groupCount}</td>
                <td className="px-4 py-3 border-b border-gray-100 text-gray-700 text-center">{user.templateCount}</td>
                <td className="px-4 py-3 border-b border-gray-100 text-gray-700 text-center">{user.maskCount}</td>
                <td className="px-4 py-3 border-b border-gray-100 text-gray-700 text-center">{user.sentCount}</td>
                <td className="px-4 py-3 border-b border-gray-100 text-gray-700 text-center">{user.failedCount}</td>
                <td className="px-4 py-3 border-b border-gray-100 text-gray-700 text-center">{user.customerCount}</td>
              </tr>
            ))}
            {filteredUsers.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-gray-500 text-lg">
                  No users found matching your search criteria.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={handlePageChange}
        itemsPerPage={itemsPerPage}
        onItemsPerPageChange={handleItemsPerPageChange}
        totalItems={totalItems}
      />
    </main>
  );
};

export default AdminUserMange;
