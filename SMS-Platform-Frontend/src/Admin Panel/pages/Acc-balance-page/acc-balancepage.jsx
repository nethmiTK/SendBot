import React, { useEffect, useState } from "react";
import { usePageTitle } from "../../../context/PageTitleContext";
import axiosClient from "../../../pages/axioClient";
import { FaCheck, FaTimes, FaEye, FaEdit, FaDownload } from "react-icons/fa";
import Pagination from "../../../component/common/Pagination";
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import * as XLSX from "xlsx";

const AccBalancePage = () => {
  const { setTitle } = usePageTitle();
  const [accountBalances, setAccountBalances] = useState([]);
  const [users, setUsers] = useState([]);
  const [selectedUserId, setSelectedUserId] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [selectedTransaction, setSelectedTransaction] = useState(null);
  const [showEditForm, setShowEditForm] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState(null);
  const [showProofModal, setShowProofModal] = useState(false);
  const [proofFile, setProofFile] = useState({ url: "", type: "" });
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const [paginatedBalances, setPaginatedBalances] = useState([]);

  useEffect(() => {
    setTitle("Account Balance");
    fetchUsers();
    fetchWalletTransactions();
  }, [setTitle, selectedUserId, searchTerm, startDate, endDate, selectedStatus, currentPage, itemsPerPage]);

  const fetchUsers = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await axiosClient.get("/api/admin/users", {
        headers: { Authorization: `Bearer ${token}` },
      });
       if (Array.isArray(response.data)) {
        setUsers(response.data);
      } else if (response.data && Array.isArray(response.data.data)) {
        setUsers(response.data.data);
      } else {
        console.error("Unexpected response format for users:", response.data);
        setUsers([]); // Ensure users is always an array
      }
    } catch (err) {
      console.error("Failed to fetch users:", err);
    }
  };

  const fetchWalletTransactions = async () => {
    setLoading(true);
    setError(null);
    try {
      const token = localStorage.getItem("token");
      const response = await axiosClient.get("/api/admin/wallet-transactions", {
        headers: { Authorization: `Bearer ${token}` },
      });
      
      let transactions = Array.isArray(response.data) ? response.data : [];
      
       if (selectedUserId !== "all") {
        transactions = transactions.filter(t => t.user_id.toString() === selectedUserId);
      }
      
      if (selectedStatus !== "all") {
        transactions = transactions.filter(t => t.status === selectedStatus);
      }
      
      if (searchTerm) {
        const search = searchTerm.toLowerCase();
        transactions = transactions.filter(t => 
          (t.user?.first_name?.toLowerCase().includes(search)) ||
          (t.user?.last_name?.toLowerCase().includes(search)) ||
          (t.user?.email?.toLowerCase().includes(search)) ||
          (t.description?.toLowerCase().includes(search))
        );
      }
      
      if (startDate) {
        const start = new Date(startDate);
        start.setHours(0, 0, 0, 0);
        transactions = transactions.filter(t => new Date(t.created_at) >= start);
      }
      
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        transactions = transactions.filter(t => new Date(t.created_at) <= end);
      }
      
      setAccountBalances(transactions);
      setTotalItems(transactions.length);
      
       const indexOfLastItem = currentPage * itemsPerPage;
      const indexOfFirstItem = indexOfLastItem - itemsPerPage;
      setPaginatedBalances(transactions.slice(indexOfFirstItem, indexOfLastItem));
      
      setLoading(false);
      
     } catch (err) {
      console.error("Failed to fetch wallet transactions:", err);
      setError("Failed to fetch wallet transactions. Please try again later.");
      setLoading(false);
      toast.error("Failed to load transactions. Please try again.");
    }
  };
  
  const handleStatusUpdate = async (id, newStatus, description = null) => {
    try {
      const token = localStorage.getItem("token");
      
       const payload = { status: newStatus };
      if (description !== null) {
        payload.description = description;
      }
      
      await axiosClient.put(`/api/admin/wallet-transactions/${id}`, 
        payload,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
       setAccountBalances(prevBalances => 
        prevBalances.map(transaction => 
          transaction.id === id 
            ? { ...transaction, status: newStatus, ...(description !== null && { description }) }
            : transaction
        )
      );
      
       if (showEditForm) {
        setShowEditForm(false);
        
         const indexOfLastItem = currentPage * itemsPerPage;
        const indexOfFirstItem = indexOfLastItem - itemsPerPage;
        setPaginatedBalances(
          accountBalances.map(transaction => 
            transaction.id === id 
              ? { ...transaction, status: newStatus, ...(description !== null && { description }) }
              : transaction
          ).slice(indexOfFirstItem, indexOfLastItem)
        );
        
         toast.success("Transaction updated successfully");
      } else {
         const statusMessages = {
          'completed': 'Transaction has been approved successfully',
          'rejected': 'Transaction has been rejected',
          'pending': 'Transaction status set to pending'
        };
        
        toast.success(statusMessages[newStatus] || "Status updated successfully");
      }
    } catch (err) {
      console.error("Error updating transaction status:", err);
      toast.error("Failed to update transaction status. Please try again.");
    }
  };
  
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString();
  };

  const exportToExcel = () => {
    try {
      // Format data for Excel
      const dataForExport = accountBalances.map(transaction => ({
        'User ID': transaction.user_id,
        'Name': transaction.user ? `${transaction.user.first_name} ${transaction.user.last_name}` : 'N/A',
        'Email': transaction.user ? transaction.user.email : 'N/A',
        'Contact': transaction.user ? transaction.user.contact_number : 'N/A',
        'Amount': `Rs${parseFloat(transaction.amount).toFixed(2)}`,
        'Status': transaction.status,
        'Description': transaction.description || 'N/A',
        'Created At': formatDate(transaction.created_at)
      }));

      const ws = XLSX.utils.json_to_sheet(dataForExport);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Wallet Transactions");
      XLSX.writeFile(wb, `wallet-transactions-${new Date().toISOString().split('T')[0]}.xlsx`);
      
      toast.success("Export successful! File downloaded.");
    } catch (error) {
      console.error("Export error:", error);
      toast.error("Failed to export data. Please try again.");
    }
  };

  const handleViewDetails = (transaction) => {
    setSelectedTransaction(transaction);
    setShowModal(true);
  };

  const handleEdit = (transaction) => {
    setEditingTransaction(transaction);
    setShowEditForm(true);
  };
  
  const handleViewProofFile = (proofFile) => {
     const fileExtension = proofFile.split('.').pop().toLowerCase();
    const isImage = ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp'].includes(fileExtension);
    const isPdf = fileExtension === 'pdf';
    
    if (isImage) {
       setProofFile({
        url: `${axiosClient.defaults.baseURL}/uploads/br_certificates/${proofFile}`,
        type: 'image'
      });
      setShowProofModal(true);
    } else if (isPdf) {
       window.open(`${axiosClient.defaults.baseURL}/uploads/br_certificates/${proofFile}`, '_blank');
    } else {
      // For other files, just try to open
      window.open(`${axiosClient.defaults.baseURL}/uploads/br_certificates/${proofFile}`, '_blank');
    }
  };
  
  const handleDownloadProofFile = (proofFile) => {
    try {
      // Get file from server and trigger download
      fetch(`${axiosClient.defaults.baseURL}/uploads/br_certificates/${proofFile}`)
        .then(response => response.blob())
        .then(blob => {
          // Create a blob URL
          const url = window.URL.createObjectURL(blob);
          
          // Extract original filename from the path
          const originalFilename = proofFile.split('/').pop();
          
          // Create a temporary anchor element to trigger download
          const link = document.createElement('a');
          link.href = url;
          link.setAttribute('download', originalFilename); // Set the file name for download
          link.style.display = 'none';
          document.body.appendChild(link);
          link.click();
          
          // Clean up
          setTimeout(() => {
            document.body.removeChild(link);
            window.URL.revokeObjectURL(url);
          }, 100);
          
          toast.success("File download started");
        })
        .catch(err => {
          console.error("Error downloading file:", err);
          toast.error("Failed to download file. Please try again.");
        });
    } catch (error) {
      console.error("Error downloading file:", error);
      toast.error("Failed to download file. Please try again.");
    }
  };
  
  const handlePageChange = (pageNumber) => {
    setCurrentPage(pageNumber);
  };
  
  const handleItemsPerPageChange = (newItemsPerPage) => {
    setItemsPerPage(newItemsPerPage);
    setCurrentPage(1);
  };

  return (
    <main className="p-6 bg-gray-100 min-h-screen text-gray-800 h-[calc(100vh-6rem)] flex flex-col">
      <ToastContainer
        position="top-right"
        autoClose={3000}
        hideProgressBar={false}
        newestOnTop
        closeOnClick
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
        theme="light"
      />
      <h1 className="text-3xl font-bold text-gray-800 mb-6">Account Balance Requests</h1>

      {/* Search, Filter, and Export Section */}
      <div className="flex flex-wrap gap-4 mb-4 items-center">
        <div className="flex-grow w-full md:w-auto">
          <input
            type="text"
            placeholder="Search..."
            className="w-full p-2 border border-gray-300 rounded-md focus:ring-purple-500 focus:border-purple-500 h-11"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <select
          className="p-2 border rounded focus:outline-none focus:ring-2 focus:ring-purple-500 h-11"
          value={selectedUserId}
          onChange={(e) => setSelectedUserId(e.target.value)}
        >
          <option value="all">All Users</option>
          {users.map((user) => (
            <option key={user.id} value={user.id}>
              {user.username}
            </option>
          ))}
        </select>

        <select
          className="p-2 border rounded focus:outline-none focus:ring-2 focus:ring-purple-500 h-11"
          value={selectedStatus}
          onChange={(e) => setSelectedStatus(e.target.value)}
        >
          <option value="all">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="completed">Completed</option>
          <option value="rejected">Rejected</option>
        </select>

        <div className="flex flex-col md:flex-row gap-2">
          <input
            type="date"
            placeholder="Start Date"
            className="p-2 border rounded focus:outline-none focus:ring-2 focus:ring-purple-500 h-11"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
          <input
            type="date"
            placeholder="End Date"
            className="p-2 border rounded focus:outline-none focus:ring-2 focus:ring-purple-500 h-11"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
          />
        </div>

        <button
          onClick={exportToExcel}
          className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-md flex items-center ml-auto"
        >
          <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path></svg>
          Export to Excel
        </button>
      </div>

      {/* Account Balance Table */}
      <div className="flex-grow bg-white rounded-lg shadow-md overflow-x-auto">
        {loading ? (
          <div className="flex justify-center items-center p-4">Loading transaction data...</div>
        ) : error ? (
          <div className="text-red-500 p-4">{error}</div>
        ) : (
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th scope="col" className="px-6 py-3 text-left text-sm font-semibold text-gray-600">Name</th>
                <th scope="col" className="px-6 py-3 text-left text-sm font-semibold text-gray-600">Amount</th>
                <th scope="col" className="px-6 py-3 text-left text-sm font-semibold text-gray-600">Status</th>
                <th scope="col" className="px-6 py-3 text-left text-sm font-semibold text-gray-600">Created At</th>
                <th scope="col" className="px-6 py-3 text-left text-sm font-semibold text-gray-600">Proof File</th>
                <th scope="col" className="px-6 py-3 text-left text-sm font-semibold text-gray-600">Action</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-100">
              {paginatedBalances.length > 0 ? (
                paginatedBalances.map((transaction) => (
                  <tr key={transaction.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                      {transaction.user ? `${transaction.user.first_name} ${transaction.user.last_name}` : 'N/A'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                      Rs{parseFloat(transaction.amount).toFixed(2)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full 
                        ${transaction.status === 'completed' ? 'bg-green-100 text-green-800' : 
                         transaction.status === 'rejected' ? 'bg-red-100 text-red-800' : 
                         'bg-yellow-100 text-yellow-800'}`}>
                        {transaction.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {formatDate(transaction.created_at)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                      {transaction.proof_file ? (
                        <div className="flex items-center space-x-3">
                          <button 
                            onClick={() => handleViewProofFile(transaction.proof_file)}
                            className=" text-blue-500 px-2 py-1 rounded-md flex items-center hover:text-blue-700"
                            title="View Proof"
                          >
                            <FaEye /> 
                          </button>
                          <button 
                            onClick={() => handleDownloadProofFile(transaction.proof_file)}
                            className=" text-green-500 px-2 py-1 rounded-md flex items-center hover:text-green-700"
                            title="Download Proof"
                          >
                            <FaDownload /> 
                          </button>
                        </div>
                      ) : 'No file uploaded'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <div className="flex space-x-2">
                        {transaction.status !== 'pending' && (
                          <button
                            onClick={() => handleViewDetails(transaction)}
                            className="text-blue-600 hover:text-blue-900 mr-2"
                            title="View Details"
                          >
                            <FaEye className="inline" />
                          </button>
                        )}
                        {transaction.status === 'pending' && (
                          <>
                            <button
                              onClick={() => handleEdit(transaction)}
                              className="text-blue-600 hover:text-blue-900 mr-2"
                              title="Edit Transaction"
                            >
                              <FaEdit className="inline" />
                            </button>
                            
                            
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="7" className="px-6 py-4 text-center text-sm text-gray-500">No account balance requests found.</td>
                </tr>
              )}
            </tbody>
          </table>
        )}
        
        {/* Add Pagination Component */}
        <Pagination
          currentPage={currentPage}
          totalPages={Math.ceil(totalItems / itemsPerPage)}
          onPageChange={handlePageChange}
          itemsPerPage={itemsPerPage}
          onItemsPerPageChange={handleItemsPerPageChange}
          totalItems={totalItems}
        />
      </div>

      {/* Details Modal */}
      {showModal && selectedTransaction && (
        <div className="fixed inset-0 z-50 overflow-auto bg-black bg-opacity-50 flex items-center justify-center">
          <div className="bg-white rounded-lg shadow-xl p-6 m-4 max-w-xl w-full">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-semibold text-gray-900">Transaction Details</h3>
              <button
                onClick={() => setShowModal(false)}
                className="text-gray-500 hover:text-gray-800"
              >
                <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path>
                </svg>
              </button>
            </div>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm font-medium text-gray-500">User ID</p>
                  <p className="text-sm text-gray-900">{selectedTransaction.user_id}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-500">Name</p>
                  <p className="text-sm text-gray-900">
                    {selectedTransaction.user ? `${selectedTransaction.user.first_name} ${selectedTransaction.user.last_name}` : 'N/A'}
                  </p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-500">Email</p>
                  <p className="text-sm text-gray-900">{selectedTransaction.user ? selectedTransaction.user.email : 'N/A'}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-500">Contact Number</p>
                  <p className="text-sm text-gray-900">{selectedTransaction.user ? selectedTransaction.user.contact_number : 'N/A'}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-500">Amount</p>
                  <p className="text-sm text-gray-900">Rs{parseFloat(selectedTransaction.amount).toFixed(2)}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-500">Status</p>
                  <p className="text-sm">
                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full 
                      ${selectedTransaction.status === 'completed' ? 'bg-green-100 text-green-800' : 
                       selectedTransaction.status === 'rejected' ? 'bg-red-100 text-red-800' : 
                       'bg-yellow-100 text-yellow-800'}`}>
                      {selectedTransaction.status}
                    </span>
                  </p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-500">Created At</p>
                  <p className="text-sm text-gray-900">{formatDate(selectedTransaction.created_at)}</p>
                </div>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500">Description</p>
                <p className="text-sm text-gray-900">{selectedTransaction.description || 'No description'}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500">Proof File</p>
                <div className="text-sm text-gray-900">
                  {selectedTransaction.proof_file ? (
                    <div className="flex items-center space-x-3">
                      <button 
                        onClick={() => handleViewProofFile(selectedTransaction.proof_file)}
                        className="bg-blue-100 text-blue-700 px-2 py-1 rounded-md flex items-center hover:bg-blue-200"
                      >
                        <FaEye className="mr-1" /> View
                      </button>
                      <button 
                        onClick={() => handleDownloadProofFile(selectedTransaction.proof_file)}
                        className="bg-green-100 text-green-700 px-2 py-1 rounded-md flex items-center hover:bg-green-200"
                      >
                        <FaDownload className="mr-1" /> Download
                      </button>
                    </div>
                  ) : 'No file uploaded'}
                </div>
              </div>
            </div>
            <div className="mt-6 flex justify-end">
              <button
                onClick={() => setShowModal(false)}
                className="bg-gray-200 text-gray-800 py-2 px-4 rounded-md hover:bg-gray-300 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
      
      {/* Edit Form Modal */}
      {showEditForm && editingTransaction && (
        <div className="fixed inset-0 z-50 overflow-auto bg-black bg-opacity-50 flex items-center justify-center">
          <div className="bg-white rounded-lg shadow-xl p-6 m-4 max-w-xl w-full">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-semibold text-gray-900">Edit Transaction</h3>
              <button
                onClick={() => setShowEditForm(false)}
                className="text-gray-500 hover:text-gray-800"
              >
                <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path>
                </svg>
              </button>
            </div>
            
            <form className="space-y-4">
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">User ID</label>
                  <input 
                    type="text" 
                    value={editingTransaction.user_id} 
                    disabled 
                    className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-100"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                  <input 
                    type="text" 
                    value={editingTransaction.user ? `${editingTransaction.user.first_name} ${editingTransaction.user.last_name}` : 'N/A'} 
                    disabled 
                    className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-100"
                  />
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                  <input 
                    type="text" 
                    value={editingTransaction.user ? editingTransaction.user.email : 'N/A'} 
                    disabled 
                    className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-100"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Contact Number</label>
                  <input 
                    type="text" 
                    value={editingTransaction.user ? editingTransaction.user.contact_number : 'N/A'} 
                    disabled 
                    className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-100"
                  />
                </div>
              </div>
              
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">Amount</label>
                <input 
                  type="text" 
                  value={`Rs${parseFloat(editingTransaction.amount).toFixed(2)}`} 
                  disabled 
                  className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-100"
                />
              </div>
              
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                <select 
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                  value={editingTransaction.status}
                  onChange={(e) => setEditingTransaction({...editingTransaction, status: e.target.value})}
                  style={{
                    color:
                      editingTransaction.status === 'completed' ? '#047857' : 
                      editingTransaction.status === 'rejected' ? '#b91c1c' : 
                      '#b45309'
                  }}
                >
                  <option value="pending" style={{color: '#b45309'}}>Pending</option>
                  <option value="completed" style={{color: '#047857'}}>Completed</option>
                  <option value="rejected" style={{color: '#b91c1c'}}>Rejected</option>
                </select>
              </div>
              
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <textarea 
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500" 
                  rows="3"
                  value={editingTransaction.description || ''}
                  onChange={(e) => setEditingTransaction({...editingTransaction, description: e.target.value})}
                ></textarea>
              </div>
              
              
              <div className="mt-6 flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setShowEditForm(false)}
                  className="bg-gray-200 text-gray-800 py-2 px-4 rounded-md hover:bg-gray-300 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => handleStatusUpdate(editingTransaction.id, editingTransaction.status, editingTransaction.description)}
                  className="bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Proof File Modal for Images */}
      {showProofModal && proofFile.type === 'image' && (
        <div 
          className="fixed inset-0 z-50 overflow-auto bg-black bg-opacity-75 flex items-center justify-center"
          onClick={() => setShowProofModal(false)}
        >
          <div 
            className="relative max-w-4xl max-h-[90vh] overflow-auto"
            onClick={(e) => e.stopPropagation()} // Prevent closing when clicking on the image
          >
            <img 
              src={proofFile.url} 
              alt="Proof Document" 
              className="max-w-full max-h-[85vh] object-contain bg-white p-1 rounded"
            />
            <button
              onClick={() => setShowProofModal(false)}
              className="absolute top-2 right-2 bg-white rounded-full p-1 text-gray-800 hover:text-gray-600"
              title="Close"
            >
              <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path>
              </svg>
            </button>
          </div>
        </div>
      )}
    </main>
  );
};

export default AccBalancePage;
