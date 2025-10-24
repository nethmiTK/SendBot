import React, { useState, useEffect } from "react";
import { FaEye, FaEdit, FaTrash, FaPlus } from "react-icons/fa";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import toast from "react-hot-toast";

import CustomTable from "../../component/common/CustomTable";
import Pagination from "../../component/common/Pagination";
import AddTemplate from "./AddTemplate";
import ViewTemplateModal from "./ViewTemplate";
import EditTemplateModal from "./EditTemplate"; // expects templateId prop
import { usePageTitle } from "../../context/PageTitleContext";
import axiosClient from "../axioClient";

const TemplateListTable = () => {
  const navigate = useNavigate();
  const { setTitle } = usePageTitle();

  const [templates, setTemplates] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  const [viewTemplate, setViewTemplate] = useState(null);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editTemplateId, setEditTemplateId] = useState(null); // store just templateId here
  const [deleteId, setDeleteId] = useState(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  const token = localStorage.getItem("token");

  useEffect(() => {
    setTitle("Template List");
    fetchTemplates();
  }, []);

  const fetchTemplates = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await axiosClient.get("/api/templates", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      setTemplates(res.data); // Set with API response
    } catch (error) {
      console.error("Failed to fetch templates:", error);
      toast.error("Failed to fetch templates.");
    }
  };

  const handleDelete = async () => {
    try {
      await axiosClient.delete(`/api/templates/${deleteId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      toast.success("Template deleted");
      fetchTemplates();
      closeDeleteModal();
    } catch (error) {
      toast.error("Delete failed");
    }
  };

  const totalItems = templates.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage);
  const indexOfLast = currentPage * itemsPerPage;
  const indexOfFirst = indexOfLast - itemsPerPage;
  const currentTemplates = templates.slice(indexOfFirst, indexOfLast);

  const openDeleteModal = (id) => {
    setDeleteId(id);
    setIsDeleteModalOpen(true);
  };

  const closeDeleteModal = () => {
    setDeleteId(null);
    setIsDeleteModalOpen(false);
  };

  const handleEdit = (templateId) => {
    setEditTemplateId(templateId);
  };

  const columns = [
    { header: "Name", accessor: "template_name" },
    { header: "Message", accessor: "template_content" },
    { header: "Created", accessor: "created_at" },
    { header: "Updated", accessor: "updated_at" },
    {
      header: "Actions",
      render: (template) => (
        <div className="flex justify-center space-x-4">
          <button
            onClick={() => setViewTemplate(template)}
            className="text-purple-600 hover:underline"
            title="View"
          >
            <FaEye />
          </button>
          <button
            onClick={() => handleEdit(template.id)} // pass id here
            className="text-purple-600 hover:underline"
            title="Edit"
          >
            <FaEdit />
          </button>
          <button
            onClick={() => openDeleteModal(template.id)}
            className="text-red-600 hover:underline"
            title="Delete"
          >
            <FaTrash />
          </button>
        </div>
      ),
    },
  ];

  return (
    <main className="max-w-8xl mx-auto px-4 py-6 text-black h-[calc(100vh-6rem)] flex flex-col">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-semibold text-purple-700">Templates</h1>
        <button
          onClick={() => setIsAddOpen(true)}
          className="flex items-center gap-2 bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded shadow"
        >
          <FaPlus />
          <span>Add New Template</span>
        </button>
      </div>

      {/* Table */}
      <div className="flex-grow overflow-y-auto border border-purple-200 rounded shadow">
        <CustomTable columns={columns} data={currentTemplates} />
      </div>

      {/* Pagination */}
      <div className="mt-4">
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={totalItems}
          itemsPerPage={itemsPerPage}
          onItemsPerPageChange={(num) => {
            setItemsPerPage(num);
            setCurrentPage(1);
          }}
          onPageChange={setCurrentPage}
        />
      </div>

      {/* Modals */}
      {isAddOpen && (
        <AddTemplate
          isOpen={isAddOpen}
          onClose={() => setIsAddOpen(false)}
          onSuccess={fetchTemplates} // call onSuccess() after add success
        />
      )}

      {editTemplateId && (
        <EditTemplateModal
          templateId={editTemplateId} // pass templateId to modal
          onClose={() => setEditTemplateId(null)}
          onUpdateSuccess={fetchTemplates} // refresh list on successful update
        />
      )}

      {viewTemplate && (
        <ViewTemplateModal
          template={viewTemplate}
          onClose={() => setViewTemplate(null)}
        />
      )}

      {/* Delete Modal */}
      {isDeleteModalOpen && (
        <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-30 z-50">
          <div className="bg-white rounded-lg shadow-lg p-6 max-w-sm w-full">
            <h3 className="text-lg font-semibold mb-4">Confirm Delete</h3>
            <p>Are you sure you want to delete this template?</p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={closeDeleteModal}
                className="px-4 py-2 rounded border border-gray-300 hover:bg-gray-100"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                className="px-4 py-2 rounded bg-red-600 text-white hover:bg-red-700"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};

export default TemplateListTable;
