import React, { useState, useEffect } from "react";
import { Tab } from "@headlessui/react";
import { useAuth } from "../../../context/AuthContext";
import { useNavigate } from "react-router-dom";
import axiosClient from "../../../pages/axioClient";
import { usePageTitle } from "../../../context/PageTitleContext";

function classNames(...classes) {
  return classes.filter(Boolean).join(" ");
}

const AdminProfilePage = () => {
  const { user, token, login, logout } = useAuth();
  const navigate = useNavigate();
  const { setTitle } = usePageTitle();
  const [profileData, setProfileData] = useState({
    first_name: user?.first_name || "",
    last_name: user?.last_name || "",
    email: user?.email || "",
    contact_number: user?.contact_number || ""
  });

  useEffect(() => {
    setTitle("Admin Profile");
  }, [setTitle]);

  useEffect(() => {
    console.log('Current token in AdminProfilePage:', token);
    if (!token) {
      console.error('No token available - redirecting to login');
      navigate('/signin');
      return;
    }

    // Fetch admin profile data
    const fetchAdminProfile = async () => {
      try {
        const response = await fetch(`${axiosClient.defaults.baseURL}/api/admin/profile`, {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });

        if (!response.ok) {
          throw new Error('Failed to fetch admin profile');
        }

        const result = await response.json();
        if (result.success && result.data.user) {
          setProfileData({
            first_name: result.data.user.first_name || "",
            last_name: result.data.user.last_name || "",
            email: result.data.user.email || "",
            contact_number: result.data.user.contact_number || ""
          });
        }
      } catch (error) {
        console.error('Error fetching admin profile:', error);
      }
    };

    fetchAdminProfile();
  }, [token, navigate]);

  const [passwordData, setPasswordData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmNewPassword: "",
  });

  const [errors, setErrors] = useState({});
  const [profileErrors, setProfileErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");

  const handleProfileChange = (e) => {
    const { name, value } = e.target;
    setProfileData((prev) => ({ ...prev, [name]: value }));
    if (profileErrors[name]) {
      setProfileErrors(prev => ({ ...prev, [name]: "" }));
    }
  };

  const handlePasswordChange = (e) => {
    const { name, value } = e.target;
    setPasswordData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: "" }));
    }
  };

  const validateProfile = () => {
    let errs = {};
    if (!profileData.first_name) errs.first_name = "First name is required";
    if (!profileData.last_name) errs.last_name = "Last name is required";
    if (!profileData.email) errs.email = "Email is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profileData.email)) {
      errs.email = "Invalid email format";
    }
    if (!profileData.contact_number) errs.contact_number = "Contact number is required";
    
    setProfileErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const validatePassword = () => {
    let errs = {};
    if (!passwordData.currentPassword) errs.currentPassword = "Current password required";
    if (!passwordData.newPassword) errs.newPassword = "New password required";
    else if (passwordData.newPassword.length < 6) errs.newPassword = "Password must be at least 6 characters";
    if (passwordData.newPassword !== passwordData.confirmNewPassword)
      errs.confirmNewPassword = "Passwords do not match";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setSuccessMessage("");
  
    try {
      if (!validateProfile()) {
        throw new Error("Please fix the form errors");
      }
  
      const updateData = {
        first_name: profileData.first_name || null,
        last_name: profileData.last_name || null,
        contact_number: profileData.contact_number || null,
        email: profileData.email || null
      };
  
      console.log('Sending admin profile update:', updateData);
  
      const response = await fetch(`${axiosClient.defaults.baseURL}/api/admin/profile/update`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(updateData)
      });
  
      const result = await response.json();
      console.log('Server response:', result);
  
      if (!response.ok) {
        if (response.status === 400 && result.details) {
          const validationErrors = {};
          result.details.forEach(error => {
            validationErrors[error.path] = error.msg;
          });
          setProfileErrors(validationErrors);
          throw new Error("Validation errors occurred");
        }
        throw new Error(result.message || 'Profile update failed');
      }
  
      if (result.data?.user) {
        const updatedUser = { ...user, ...result.data.user };
        login({ 
          token: token,
          user: updatedUser 
        });
      }
  
      setSuccessMessage(result.message || "Admin profile updated successfully!");
      setTimeout(() => setSuccessMessage(""), 5000);
  
    } catch (err) {
      console.error('Update error:', {
        error: err,
        message: err.message,
        stack: err.stack
      });
      setSuccessMessage(err.message.includes('Validation') ? 
        "Please fix the highlighted errors" : 
        "Failed to update admin profile. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };
  
  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setSuccessMessage("");
  
    try {
      if (!validatePassword()) {
        throw new Error("Please fix the form errors");
      }
  
      const response = await fetch(`${axiosClient.defaults.baseURL}/api/admin/profile/change-password`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          currentPassword: passwordData.currentPassword,
          newPassword: passwordData.newPassword
        })
      });
  
      const contentType = response.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        const text = await response.text();
        throw new Error(`Server returned ${response.status}: ${text.substring(0, 100)}`);
      }
  
      const result = await response.json();
  
      if (!response.ok) {
        throw new Error(result.message || result.error || 'Password change failed');
      }
  
      setPasswordData({
        currentPassword: "",
        newPassword: "",
        confirmNewPassword: ""
      });
      setErrors({});
      setSuccessMessage("Admin password updated successfully!");
  
    } catch (err) {
      console.error('Password change error:', err);
      setSuccessMessage(
        err.message.includes('DOCTYPE') ? 
          'Server error occurred. Please try again later.' :
          err.message
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetProfileForm = () => {
    if (user) {
      setProfileData({
        first_name: user.first_name || "",
        last_name: user.last_name || "",
        email: user.email || "",
        contact_number: user.contact_number || ""
      });
    }
    setProfileErrors({});
  };

  if (!user || user.role !== 'admin') {
    return (
      <div className="max-w-3xl mx-auto mt-6 p-4 text-center">
        <p className="text-sm">You must be logged in as an admin to view this page</p>
        <button 
          onClick={() => navigate('/signin')}
          className="mt-3 bg-purple-600 text-white px-4 py-1.5 rounded text-sm hover:bg-purple-700"
        >
          Go to Login
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto mt-3 sm:mt-6 p-3 sm:p-4 bg-white rounded-lg shadow-md border border-gray-200">
      <h1 className="text-xl sm:text-2xl font-bold text-gray-800 mb-3 sm:mb-4">Admin Profile</h1>

      {successMessage && (
        <div className={`mb-3 sm:mb-4 p-2 sm:p-3 rounded-lg text-xs sm:text-sm ${
          successMessage.toLowerCase().includes("success") ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
        }`}>
          {successMessage}
        </div>
      )}

      <Tab.Group>
        <Tab.List className="flex space-x-1 border-b border-gray-200 mb-3 sm:mb-4">
          {["Profile Info", "Change Password"].map((tab) => (
            <Tab
              key={tab}
              className={({ selected }) =>
                classNames(
                  "py-1 sm:py-1.5 px-2 sm:px-4 text-xs font-semibold rounded-t-lg cursor-pointer",
                  selected
                    ? "bg-purple-600 text-white shadow"
                    : "text-gray-700 hover:bg-gray-100"
                )
              }
            >
              {tab}
            </Tab>
          ))}
        </Tab.List>

        <Tab.Panels>
          <Tab.Panel>
            <form className="space-y-3 sm:space-y-4 max-w-xl" onSubmit={handleProfileSubmit}>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                <div>
                  <label className="block text-gray-700 font-medium mb-1 text-xs sm:text-sm">First Name</label>
                  <input
                    type="text"
                    name="first_name"
                    value={profileData.first_name}
                    onChange={handleProfileChange}
                    className={`w-full border rounded px-2 py-2 sm:py-1.5 text-sm focus:outline-none focus:ring-1 ${
                      profileErrors.first_name ? "border-red-500 focus:ring-red-500" : "border-gray-300 focus:ring-purple-500"
                    }`}
                  />
                  {profileErrors.first_name && (
                    <p className="text-red-600 text-xs mt-1">{profileErrors.first_name}</p>
                  )}
                </div>

                <div>
                  <label className="block text-gray-700 font-medium mb-1 text-xs sm:text-sm">Last Name</label>
                  <input
                    type="text"
                    name="last_name"
                    value={profileData.last_name}
                    onChange={handleProfileChange}
                    className={`w-full border rounded px-2 py-2 sm:py-1.5 text-sm focus:outline-none focus:ring-1 ${
                      profileErrors.last_name ? "border-red-500 focus:ring-red-500" : "border-gray-300 focus:ring-purple-500"
                    }`}
                  />
                  {profileErrors.last_name && (
                    <p className="text-red-600 text-xs mt-1">{profileErrors.last_name}</p>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-gray-700 font-medium mb-1 text-xs sm:text-sm">Email</label>
                <input
                  type="email"
                  name="email"
                  value={profileData.email}
                  onChange={handleProfileChange}
                  className={`w-full border rounded px-2 py-2 sm:py-1.5 text-sm focus:outline-none focus:ring-1 ${
                    profileErrors.email ? "border-red-500 focus:ring-red-500" : "border-gray-300 focus:ring-purple-500"
                  }`}
                />
                {profileErrors.email && (
                  <p className="text-red-600 text-xs mt-1">{profileErrors.email}</p>
                )}
              </div>

              <div>
                <label className="block text-gray-700 font-medium mb-1 text-xs sm:text-sm">Phone Number</label>
                <input
                  type="tel"
                  name="contact_number"
                  value={profileData.contact_number}
                  onChange={handleProfileChange}
                  className={`w-full border rounded px-2 py-2 sm:py-1.5 text-sm focus:outline-none focus:ring-1 ${
                    profileErrors.contact_number ? "border-red-500 focus:ring-red-500" : "border-gray-300 focus:ring-purple-500"
                  }`}
                />
                {profileErrors.contact_number && (
                  <p className="text-red-600 text-xs mt-1">{profileErrors.contact_number}</p>
                )}
              </div>

              <div className="flex space-x-3 pt-2 sm:pt-3">
                <button
                  type="submit"
                  className="bg-purple-600 text-white px-3 sm:px-4 py-2 sm:py-1.5 rounded text-xs sm:text-sm hover:bg-purple-700 transition disabled:opacity-50"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <span className="flex items-center">
                      <svg className="animate-spin -ml-1 mr-1 h-3 w-3 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Saving...
                    </span>
                  ) : "Save Profile"}
                </button>
                <button
                  type="button"
                  onClick={resetProfileForm}
                  className="border border-gray-300 text-gray-700 px-3 sm:px-4 py-2 sm:py-1.5 rounded text-xs sm:text-sm hover:bg-gray-100 transition"
                >
                  Reset
                </button>
              </div>
            </form>
          </Tab.Panel>

          <Tab.Panel>
            <form className="max-w-md space-y-3 sm:space-y-4" onSubmit={handlePasswordSubmit}>
              <div>
                <label className="block text-gray-700 font-medium mb-1 text-xs sm:text-sm">Current Password</label>
                <input
                  type="password"
                  name="currentPassword"
                  value={passwordData.currentPassword}
                  onChange={handlePasswordChange}
                  className={`w-full border rounded px-2 py-2 sm:py-1.5 text-sm focus:outline-none focus:ring-1 ${
                    errors.currentPassword ? "border-red-500 focus:ring-red-500" : "border-gray-300 focus:ring-purple-500"
                  }`}
                />
                {errors.currentPassword && (
                  <p className="text-red-600 text-xs mt-1">{errors.currentPassword}</p>
                )}
              </div>

              <div>
                <label className="block text-gray-700 font-medium mb-1 text-xs sm:text-sm">New Password</label>
                <input
                  type="password"
                  name="newPassword"
                  value={passwordData.newPassword}
                  onChange={handlePasswordChange}
                  className={`w-full border rounded px-2 py-2 sm:py-1.5 text-sm focus:outline-none focus:ring-1 ${
                    errors.newPassword ? "border-red-500 focus:ring-red-500" : "border-gray-300 focus:ring-purple-500"
                  }`}
                />
                {errors.newPassword && (
                  <p className="text-red-600 text-xs mt-1">{errors.newPassword}</p>
                )}
              </div>

              <div>
                <label className="block text-gray-700 font-medium mb-1 text-xs sm:text-sm">Confirm New Password</label>
                <input
                  type="password"
                  name="confirmNewPassword"
                  value={passwordData.confirmNewPassword}
                  onChange={handlePasswordChange}
                  className={`w-full border rounded px-2 py-2 sm:py-1.5 text-sm focus:outline-none focus:ring-1 ${
                    errors.confirmNewPassword ? "border-red-500 focus:ring-red-500" : "border-gray-300 focus:ring-purple-500"
                  }`}
                />
                {errors.confirmNewPassword && (
                  <p className="text-red-600 text-xs mt-1">{errors.confirmNewPassword}</p>
                )}
              </div>

              <button
                type="submit"
                className="bg-purple-600 text-white px-3 sm:px-4 py-1.5 rounded text-xs sm:text-sm hover:bg-purple-700 transition disabled:opacity-50"
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <span className="flex items-center">
                    <svg className="animate-spin -ml-1 mr-1 h-3 w-3 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Updating...
                  </span>
                ) : "Update Password"}
              </button>
            </form>
          </Tab.Panel>
        </Tab.Panels>
      </Tab.Group>
    </div>
  );
};

export default AdminProfilePage;
