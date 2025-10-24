import React, { useState, useEffect } from "react";
import { usePageTitle } from "../../../context/PageTitleContext";
import axiosClient from "../../../pages/axioClient";
import { useAuth } from "../../../context/AuthContext";
import { toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { ToastContainer } from "react-toastify";
import Pagination from "../../../component/common/Pagination";  
import Modal from "../../../component/common/Modal";  
import { FiEdit } from "react-icons/fi";  
import { FiEye } from "react-icons/fi";
import { FiDownload } from "react-icons/fi";

const MaskManagePage = () => {
  const { setTitle } = usePageTitle();
  const { token } = useAuth();
  const [maskRequests, setMaskRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [itemsPerPage, setItemsPerPage] = useState(10);  
  const [showEditModal, setShowEditModal] = useState(false);  
  const [selectedMask, setSelectedMask] = useState(null);  
  const [editStatus, setEditStatus] = useState("");  
  const [isSubmitting, setIsSubmitting] = useState(false);  
  const [searchParams, setSearchParams] = useState({
    companyName: "",
    smsMask: "",
  });
  const [companyNameSuggestions, setCompanyNameSuggestions] = useState([]);  
  const [smsMaskSuggestions, setSmsMaskSuggestions] = useState([]);  
  const [availableMasks, setAvailableMasks] = useState([]);  
  const [selectedMaskFilter, setSelectedMaskFilter] = useState("all");  
  const [availableCompanies, setAvailableCompanies] = useState([]); 
  const [selectedCompanyFilter, setSelectedCompanyFilter] = useState("all");  
  const [universalSearchTerm, setUniversalSearchTerm] = useState("");
  const [universalSearchSuggestions, setUniversalSearchSuggestions] = useState([]);
 
  useEffect(() => {
    setTitle("Mask Management");
 
     const fetchAvailableMasks = async () => {
      if (!token) return;
      
      try {
        const response = await axiosClient.get('/api/admin/all-masks', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        
        setAvailableMasks(response.data.masks || []);
      } catch (err) {
        console.error("Error fetching available masks:", err);
        // We don't show a toast error here to avoid overwhelming the user
      }
    };

    // Fetch all available companies for the dropdown filter
    const fetchAvailableCompanies = async () => {
      if (!token) return;
      
      try {
        const response = await axiosClient.get('/api/admin/all-companies', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        
        setAvailableCompanies(response.data.companies || []);
      } catch (err) {
        console.error("Error fetching available companies:", err);
       }
    };

    fetchAvailableMasks();
    fetchAvailableCompanies();

    const fetchMaskRequests = async () => {
      // console.log("fetchMaskRequests called. Using searchParams (from inner function):", JSON.stringify(searchParams, null, 2));
      if (!token) {
        setError("Authentication token not found.");
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);
      try {
        const query = new URLSearchParams({
          page: currentPage,
          limit: itemsPerPage, // Use itemsPerPage state for limit
          ...(searchParams.companyName && { companyName: searchParams.companyName }),
          ...(searchParams.smsMask && { smsMask: searchParams.smsMask }),
          ...(selectedMaskFilter !== "all" && { maskFilter: selectedMaskFilter }), // Add mask filter if not "all"
          ...(selectedCompanyFilter !== "all" && { companyFilter: selectedCompanyFilter }), // Add company filter if not "all"
          ...(universalSearchTerm && { universalSearch: universalSearchTerm }), // Add universal search term
          status: "pending", // Only display pending masks
        }).toString();

 
        const response = await axiosClient.get(`/api/admin/mask-requests?${query}`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        setMaskRequests(response.data.masks);
        setCurrentPage(response.data.currentPage);
        setTotalPages(response.data.totalPages);
        setTotalItems(response.data.totalItems);
      } catch (err) {
        console.error("Error fetching mask requests:", err);
        toast.error(err.response?.data?.message || "Failed to fetch mask requests.");
      } finally {
        setLoading(false);
      }
    };

    fetchMaskRequests();
  }, [setTitle, token, currentPage, itemsPerPage, searchParams, selectedMaskFilter, selectedCompanyFilter, universalSearchTerm]); // Dependencies for useEffect

  const handleSearchChange = async (e) => {
    const { name, value } = e.target;
    const newSearchParams = {
      ...searchParams,
      [name]: value,
    };
    setSearchParams(newSearchParams);

    // Clear universal search term if individual search is used
    if (value !== "" && universalSearchTerm !== "") {
      setUniversalSearchTerm("");
    }
    // console.log("handleSearchChange - newSearchParams set:", JSON.stringify(newSearchParams, null, 2));

    // The useEffect hook with searchParams dependencies will handle the re-fetch.
    // fetchMaskRequests(); // Removed this direct call

    // Always fetch suggestions, even if input is empty, to show all available options.
    try {
      const response = await axiosClient.get(`/api/admin/mask-suggestions?query=${value}&type=${name}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (name === "companyName") {
        setCompanyNameSuggestions(response.data);
      } else if (name === "smsMask") {
        setSmsMaskSuggestions(response.data);
      }
    } catch (err) {
      console.error(`Error fetching ${name} suggestions:`, err);
    }
  };

  const handleInputBlur = (name) => {
    // Delay clearing suggestions to allow click on suggestion
    setTimeout(() => {
      if (name === "companyName") {
        setCompanyNameSuggestions([]);
      } else if (name === "smsMask") {
        setSmsMaskSuggestions([]);
      }
    }, 100);
  };

  const handleSuggestionClick = (name, value) => {
    setSearchParams({
      ...searchParams,
      [name]: value,
    });
    // Clear suggestions after selection
    if (name === "companyName") {
      setCompanyNameSuggestions([]);
    } else if (name === "smsMask") {
      setSmsMaskSuggestions([]);
    }
  };

  const handleItemsPerPageChange = (newLimit) => {
    setItemsPerPage(newLimit);
    setCurrentPage(1);  
  };

  const handlePageChange = (pageNumber) => {
    if (pageNumber > 0 && pageNumber <= totalPages) {
      setCurrentPage(pageNumber);
    }
  };
  
  const handleMaskFilterChange = (e) => {
    setSelectedMaskFilter(e.target.value);
    setCurrentPage(1);  
  };
  
  const handleCompanyFilterChange = (e) => {
    setSelectedCompanyFilter(e.target.value);
    setCurrentPage(1);  
  };

  const handleAction = async (maskId, actionStatus) => {
    if (!window.confirm(`Are you sure you want to ${actionStatus} this mask request?`)) {
      return;
    }

    try {
      const response = await axiosClient.put(
        `/api/admin/mask-requests/${maskId}/status`,
        { status: actionStatus },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      toast.success(response.data.message || "Mask status updated successfully!");
       
    } catch (err) {
      console.error(`Error ${actionStatus} mask:`, err);
      toast.error(err.response?.data?.message || `Failed to ${actionStatus} mask.`);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case "pending":
        return <span className="px-2 py-1 text-xs font-semibold leading-tight text-yellow-700 bg-yellow-100 rounded-full">Pending</span>;
      case "accepted":
        return <span className="px-2 py-1 text-xs font-semibold leading-tight text-blue-700 bg-blue-100 rounded-full">Accepted</span>;
      case "rejected":
        return <span className="px-2 py-1 text-xs font-semibold leading-tight text-red-700 bg-red-100 rounded-full">Rejected</span>;
      case "active":
        return <span className="px-2 py-1 text-xs font-semibold leading-tight text-green-700 bg-green-100 rounded-full">Active</span>;
      case "inactive":
        return <span className="px-2 py-1 text-xs font-semibold leading-tight text-gray-700 bg-gray-100 rounded-full">Inactive</span>;
      default:
        return <span className="px-2 py-1 text-xs font-semibold leading-tight text-gray-700 bg-gray-100 rounded-full">Unknown</span>;
    }
  };

  const formatDateTime = (dateTimeString) => {
    if (!dateTimeString) return "N/A";
    const options = { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' };
    return new Date(dateTimeString).toLocaleDateString('en-US', options);
  };

  const handleEditClick = (mask) => {
    setSelectedMask(mask);
    setEditStatus(mask.status === "pending" ? "accepted" : mask.status);
    setShowEditModal(true);
  };

  const handleUpdateStatus = async (e) => {
    e.preventDefault();
    if (!selectedMask) return;

    setIsSubmitting(true);
    try {
      const response = await axiosClient.put(
        `/api/admin/mask-requests/${selectedMask.id}/status`,
        { status: editStatus },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      toast.success(response.data.message || "Mask status updated successfully!");
      setShowEditModal(false);
      
    } catch (err) {
      console.error("Error updating mask status:", err);
      toast.error(err.response?.data?.message || "Failed to update mask status.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDownloadBrCertificate = (brCertificatePath) => {
    try {
      fetch(`${axiosClient.defaults.baseURL}/uploads/br_certificates/${brCertificatePath}`)
        .then(response => response.blob())
        .then(blob => {
          const url = window.URL.createObjectURL(blob);
          const originalFilename = brCertificatePath.split('/').pop();
          const link = document.createElement('a');
          link.href = url;
          link.setAttribute('download', originalFilename);
          link.style.display = 'none';
          document.body.appendChild(link);
          link.click();
          setTimeout(() => {
            document.body.removeChild(link);
            window.URL.revokeObjectURL(url);
          }, 100);
          toast.success("File download started");
        })
        .catch(err => {
          console.error("Error downloading BR certificate:", err);
          toast.error("Failed to download file. Please try again.");
        });
    } catch (error) {
      console.error("Error downloading BR certificate:", error);
      toast.error("Failed to download file. Please try again.");
    }
  };

  const handleUniversalSearchChange = async (e) => {
    const { value } = e.target;
    setUniversalSearchTerm(value);
    // If universal search is used, clear individual search terms
    if (value !== "" && (searchParams.companyName !== "" || searchParams.smsMask !== "")) {
      setSearchParams({
        companyName: "",
        smsMask: "",
      });
    }
    // console.log("handleUniversalSearchChange - newUniversalSearchTerm set:", value);

    // Always fetch suggestions, even if input is empty, to show all available options.
    try {
      const response = await axiosClient.get(`/api/admin/mask-requests?universalSearch=${value}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      setUniversalSearchSuggestions(response.data);
    } catch (err) {
      console.error("Error fetching universal search suggestions:", err);
    }
  };

  const handleUniversalInputBlur = (name) => {
    // Delay clearing suggestions to allow click on suggestion
    setTimeout(() => {
      setUniversalSearchSuggestions([]);
    }, 100);
  };

  const handleUniversalSuggestionClick = (name, value) => {
    setUniversalSearchTerm(value);
    // Clear suggestions after selection
    setUniversalSearchSuggestions([]);
  };

  return (
    <main className="p-6 bg-gray-100 min-h-screen text-gray-800 h-[calc(100vh-6rem)] flex flex-col">
        <h1 className="text-3xl font-bold text-gray-800 mb-6">Pending Masks</h1>
        {/* Filter Section */}
        <div className="mb-6 p-4 rounded-lg">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
            
            {/* Mask Filter Dropdown */}
            <div className="relative">
              <select
                name="maskFilter"
                id="maskFilter"
                value={selectedMaskFilter}
                onChange={handleMaskFilterChange}
                className="w-full border border-purple-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-purple-400 appearance-none cursor-pointer"
              >
                <option value="all">All Masks</option>
                {availableMasks.map((mask, index) => (
                  <option key={index} value={mask}>
                    {mask}
                  </option>
                ))}
              </select>
              <div className="absolute inset-y-0 right-0 flex items-center px-2 pointer-events-none">
                <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path>
                </svg>
              </div>
            </div>

            {/* Company Filter Dropdown */}
            <div className="relative">
              <select
                name="companyFilter"
                id="companyFilter"
                value={selectedCompanyFilter}
                onChange={handleCompanyFilterChange}
                className="w-full border border-purple-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-purple-400 appearance-none cursor-pointer"
              >
                <option value="all">All Companies</option>
                {availableCompanies.map((company, index) => (
                  <option key={index} value={company}>
                    {company}
                  </option>
                ))}
              </select>
              <div className="absolute inset-y-0 right-0 flex items-center px-2 pointer-events-none">
                <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path>
                </svg>
              </div>
            </div>

            {/* Universal Search Input */}
            <div className="relative">
              <input
                type="text"
                name="universalSearch"
                id="universalSearch"
                placeholder="Search by company or mask..."
                value={universalSearchTerm}
                onChange={handleUniversalSearchChange}
                onBlur={() => handleUniversalInputBlur("universalSearch")}
                className="w-full border border-purple-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-purple-400"
              />
              {universalSearchSuggestions.length > 0 && (
                <ul className="absolute z-10 w-full bg-white border border-gray-300 rounded-md mt-1 max-h-48 overflow-y-auto shadow-lg">
                  {universalSearchSuggestions.map((suggestion, index) => (
                    <li
                      key={index}
                      onMouseDown={() => handleUniversalSuggestionClick("universalSearch", suggestion)}
                      className="px-3 py-2 cursor-pointer hover:bg-purple-100"
                    >
                      {suggestion}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {/* <div className="flex flex-col sm:flex-row items-center justify-between">
            <button
              onClick={() => setCurrentPage(1)} // Trigger re-fetch with new search params
              className="flex items-center gap-2 bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded shadow"
            >
              <span>Apply Filters</span>
            </button>
          </div> */}
        </div>

         {loading && <div className="text-center text-blue-600 py-8 text-lg"><div className="animate-spin inline-block w-6 h-6 border-[3px] border-current border-t-transparent text-blue-600 rounded-full" role="status" aria-label="loading"><span className="sr-only">Loading...</span></div> Loading mask requests...</div>}
        {error && <div className="text-center text-red-500 py-8 text-lg">Error: {error}</div>}

        {/* Mask Requests Table */}
        {!loading && !error && maskRequests.length === 0 && (
          <div className="text-center text-gray-500 py-8 text-lg">No mask requests found with the current filters.</div>
        )}
        
        {!loading && !error && maskRequests.length > 0 && (
          <div className="flex-grow overflow-y-auto bg-white rounded-lg">
            <table className="min-w-full text-sm text-left border-collapse">
              <thead>
                <tr className="bg-gray-200 sticky top-0 z-10">
                  <th className="px-4 py-3 font-semibold text-gray-700 border-b border-gray-300 bg-gray-200">Name</th>
                  <th className="px-4 py-3 font-semibold text-gray-700 border-b border-gray-300 bg-gray-200">SMS Mask</th>
                  <th className="px-4 py-3 font-semibold text-gray-700 border-b border-gray-300 bg-gray-200">Company</th>
                  <th className="px-4 py-3 font-semibold text-gray-700 border-b border-gray-300 bg-gray-200">Requested At</th>
                  <th className="px-4 py-3 font-semibold text-gray-700 border-b border-gray-300 bg-gray-200">BR Certificate</th>
                  <th className="px-4 py-3 font-semibold text-gray-700 border-b border-gray-300 bg-gray-200">Action</th>
                </tr>
              </thead>
              <tbody>
                {maskRequests.map((mask) => (
                  <tr key={mask.id} className="hover:bg-gray-50 transition">
                    <td className="px-4 py-3 border-b border-gray-100 text-gray-700">{mask.user_first_name} {mask.user_last_name}</td>
                    <td className="px-4 py-3 border-b border-gray-100 text-gray-700">{mask.sms_mask}</td>
                    <td className="px-4 py-3 border-b border-gray-100 text-gray-700">{mask.company_name}</td>
                    <td className="px-4 py-3 border-b border-gray-100 text-gray-700">{formatDateTime(mask.requested_at)}</td>
                    <td className="px-4 py-3 border-b border-gray-100 text-gray-700">
                      {mask.br_certificate_path ? (
                        <div className="flex items-center space-x-2">
                          <a 
                            href={`${axiosClient.defaults.baseURL}/uploads/br_certificates/${mask.br_certificate_path}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-600 hover:text-blue-800 hover:underline text-xs font-medium inline-flex items-center group relative p-1 rounded-md hover:bg-gray-200 transition-colors"
                            title="View BR Certificate"
                          >
                            <FiEye className="h-4 w-4" />
                            <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 bg-gray-700 text-white text-xs rounded opacity-0 group-hover:opacity-100 group-focus:opacity-0 transition-opacity duration-300 pointer-events-none whitespace-nowrap">View BR Certificate</span>
                          </a>
                          <button 
                            onClick={() => handleDownloadBrCertificate(mask.br_certificate_path)}
                            className="text-green-600 hover:text-green-800 hover:underline text-xs font-medium inline-flex items-center group relative p-1 rounded-md hover:bg-gray-200 transition-colors"
                            title="Download BR Certificate"
                          >
                            <FiDownload className="h-4 w-4" />
                            <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 bg-gray-700 text-white text-xs rounded opacity-0 group-hover:opacity-100 group-focus:opacity-0 transition-opacity duration-300 pointer-events-none whitespace-nowrap">Download BR Certificate</span>
                          </button>
                        </div>
                      ) : (
                        <span className="text-gray-500 text-xs">N/A</span>
                      )}
                    </td>
                    <td className="px-4 py-3 border-b border-gray-100 text-sm">
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => handleEditClick(mask)}
                          className="text-purple-600 hover:text-purple-800 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 rounded-md p-1 group relative"
                          aria-label="Edit request"
                        >
                          <FiEdit className="h-5 w-5" />
                          <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 bg-gray-700 text-white text-xs rounded opacity-0 group-hover:opacity-100 group-focus:opacity-0 transition-opacity duration-300 pointer-events-none whitespace-nowrap">Edit request</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Controls */}
        {!loading && !error && (
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={handlePageChange}
            itemsPerPage={itemsPerPage}
            onItemsPerPageChange={handleItemsPerPageChange}
            totalItems={totalItems}
          />
        )}

      {showEditModal && selectedMask && (
        <Modal onClose={() => setShowEditModal(false)} size="medium">
          <h2 className="text-xl font-bold text-gray-800 mb-4">Edit Mask Request</h2>
          <form onSubmit={handleUpdateStatus} className="space-y-4">
            <div>
              <label className="block text-purple-800 font-medium mb-1 text-sm">Name</label>
              <input
                type="text"
                value={`${selectedMask.user_first_name} ${selectedMask.user_last_name}`}
                disabled
                className="w-full border border-purple-300 rounded px-3 py-2 text-sm bg-gray-100"
              />
            </div>
            <div>
              <label className="block text-purple-800 font-medium mb-1 text-sm">SMS Mask</label>
              <input
                type="text"
                value={selectedMask.sms_mask}
                disabled
                className="w-full border border-purple-300 rounded px-3 py-2 text-sm bg-gray-100"
              />
            </div>
            <div>
              <label className="block text-purple-800 font-medium mb-1 text-sm">Company Name</label>
              <input
                type="text"
                value={selectedMask.company_name}
                disabled
                className="w-full border border-purple-300 rounded px-3 py-2 text-sm bg-gray-100"
              />
            </div>
            <div>
              <label htmlFor="editStatus" className="block text-purple-800 font-medium mb-1 text-sm">Status</label>
              <select
                id="editStatus"
                name="editStatus"
                value={editStatus}
                onChange={(e) => setEditStatus(e.target.value)}
                className={`w-full border border-purple-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-purple-400 ${editStatus === "accepted" ? "text-green-600" : editStatus === "rejected" ? "text-red-600" : "text-gray-700"}`}
              >
                <option value="accepted" className="text-green-600">Accepted</option>
                <option value="rejected" className="text-red-600">Rejected</option>
              </select>
            </div>
            <div className="flex justify-end space-x-3">
              <button
                type="button"
                onClick={() => setShowEditModal(false)}
                className="bg-gray-300 text-gray-800 px-4 py-2 rounded-md hover:bg-gray-400 transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="bg-purple-600 text-white px-4 py-2 rounded-md hover:bg-purple-700 transition disabled:opacity-50"
              >
                {isSubmitting ? (
                  <span className="flex items-center">
                    <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Updating...
                  </span>
                ) : "Update Status"}
              </button>
            </div>
          </form>
        </Modal>
      )}
      <ToastContainer position="bottom-right" autoClose={5000} hideProgressBar={false} newestOnTop={false} closeOnClick rtl={false} pauseOnFocusLoss draggable pauseOnHover />
    </main>
  );
};

export default MaskManagePage;
