import axios from "axios";
import { useState, useEffect, useRef } from "react";
import toast, { Toaster } from "react-hot-toast";
import axiosClient from "../axioClient";

const NewContact = ({
  initialData = {},
  onSubmitSuccess,
  onClose,
  isEdit = false,
}) => {
  const [formData, setFormData] = useState({
    first_name: "",
    last_name: "",
    other_field_1: "",
    other_field_2: "",
    other_field_3: "",
    contact_number: "",
    status: "active",
    group_ids: [],
    ...initialData,
  });

  const [groups, setGroups] = useState([]);
  const [openGroupDropdown, setOpenGroupDropdown] = useState(false);
  const groupDropdownRef = useRef(null);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        groupDropdownRef.current &&
        !groupDropdownRef.current.contains(event.target)
      ) {
        setOpenGroupDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  useEffect(() => {
    const fetchAssignedGroups = async () => {
      if (isEdit && initialData && initialData.id) {
        try {
          const token = localStorage.getItem("token");
          const res = await axiosClient.get(`/api/receivers/${initialData.id}`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          const data = res.data;
          const groupIds = Array.isArray(data.group_ids) ? data.group_ids.map((id) => String(id)) : [];
          setFormData((prev) => ({
            ...prev,
            ...data,
            group_ids: groupIds,
          }));
        } catch (err) {
          console.error("Error fetching receiver for edit:", err);
        }
      } else if (initialData && Object.keys(initialData).length > 0) {
        const groupIds = initialData.group_ids || [];
        const normalizedGroupIds = Array.isArray(groupIds)
          ? groupIds.map((id) => String(id))
          : [];
        setFormData((prev) => ({
          ...prev,
          ...initialData,
          group_ids: normalizedGroupIds,
        }));
      }
    };
    fetchAssignedGroups();
  }, [initialData, isEdit]);

  useEffect(() => {
    const token = localStorage.getItem("token");

    const fetchGroups = async () => {
      try {
        const response = await axiosClient.get(
          "/api/groups/all-without-user",
          { headers: { Authorization: `Bearer ${token}` } }
        );
        console.log("Fetched groups data:", response.data);
        setGroups(response.data);
      } catch (error) {
        console.error("Error fetching groups:", error);
      }
    };

    fetchGroups();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem("token");

    try {
      const payload = {
        ...formData,
        group_ids: formData.group_ids.map(id => parseInt(id)).filter(id => !isNaN(id)),
      };

      console.log("Submitting contact with data:", payload);

      if (isEdit) {
        await axiosClient.put(
          `/api/receivers/${initialData.id}`,
          payload,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        toast.success("Contact updated successfully!");
      } else {
        await axiosClient.post(
          "/api/receivers/add",
          payload,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        toast.success("Contact saved successfully!");
      }

      onSubmitSuccess?.();
      onClose?.();
    } catch (error) {
      console.error("Error saving/updating contact:", error);
      toast.error("Failed to save contact.");
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleGroupChange = (groupId) => {
    const groupIdStr = String(groupId);
    setFormData((prev) => ({
      ...prev,
      group_ids: prev.group_ids.includes(groupIdStr)
        ? prev.group_ids.filter((id) => id !== groupIdStr)
        : [...prev.group_ids, groupIdStr],
    }));
  };

  return (
    <div>
      <Toaster position="top-right" reverseOrder={false} />
      <h3 className="text-xl font-semibold mb-4">
        {isEdit ? "Edit Contact" : "Add New Contact"}
      </h3>
      <form className="space-y-4" onSubmit={handleSubmit}>
        {[
          { label: "First Name", name: "first_name", required: true },
          { label: "Last Name", name: "last_name" },
          { label: "Other Field 01", name: "other_field_1" },
          { label: "Other Field 02", name: "other_field_2" },
          { label: "Other Field 03", name: "other_field_3" },
          { label: "Contact Number", name: "contact_number", required: true },
        ].map(({ label, name, required }) => (
          <div key={name}>
            <label className="block text-sm font-medium">{label}</label>
            <input
              type="text"
              name={name}
              value={formData[name] || ""}
              onChange={handleChange}
              required={required}
              className="w-full border border-gray-300 rounded px-3 py-2"
              placeholder={`Enter ${label.toLowerCase()}`}
            />
          </div>
        ))}

        <div className="w-full relative" ref={groupDropdownRef}>
          <label className="block text-sm font-medium mb-1">Groups</label>
          <div
            onMouseDown={e => e.preventDefault()}
            onClick={() => setOpenGroupDropdown((open) => !open)}
            className="w-full px-4 py-2 border border-gray-300 rounded cursor-pointer bg-white"
            tabIndex={0}
          >
            {formData.group_ids.length > 0
              ? groups
                  .filter((g) => formData.group_ids.includes(String(g.id)))
                  .map((g) => g.group_name)
                  .join(", ")
              : "Select groups"}
          </div>

          {openGroupDropdown && (
            <div className="absolute left-0 right-0 z-50 mt-1 w-full bg-white border border-gray-300 rounded shadow max-h-40 overflow-y-auto">
              {groups.length === 0 && (
                <div className="px-4 py-2 text-gray-500">No groups available</div>
              )}
              {groups.map((group) => {
                const groupId = String(group.id);
                const isChecked = formData.group_ids.includes(groupId);
                return (
                  <label
                    key={group.id}
                    className="flex items-center px-4 py-2 hover:bg-gray-100 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      value={groupId}
                      checked={isChecked}
                      onChange={(e) => {
                        e.stopPropagation();
                        handleGroupChange(groupId);
                      }}
                      className="form-checkbox h-4 w-4 text-blue-600 mr-2"
                    />
                    <span className="ml-2">{group.group_name}</span>
                  </label>
                );
              })}
            </div>
          )}
        </div>

        {/* Status Dropdown (Edit Mode Only) */}
        {isEdit && (
          <div>
            <label className="block text-sm font-medium">Status</label>
            <select
              name="status"
              value={formData.status || "active"}
              onChange={handleChange}
              className="w-full border border-gray-300 rounded px-3 py-2"
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
        )}

        {/* Actions */}
        <div className="flex justify-between items-center">
          <button
            type="submit"
            className="bg-purple-600 text-white px-4 py-2 rounded hover:bg-purple-700"
          >
            {isEdit ? "Update Contact" : "Save Contact"}
          </button>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="text-sm text-gray-500 hover:text-red-500"
            >
              Cancel
            </button>
          )}
        </div>
      </form>
    </div>
  );
};

export default NewContact;
