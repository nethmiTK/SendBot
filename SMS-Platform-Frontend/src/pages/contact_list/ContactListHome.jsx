import React, { useState, useEffect } from "react";
import axios from "axios";
import CustomTable from "../../component/common/CustomTable";
import SearchBar from "../../component/common/Searchbar";
import Pagination from "../../component/common/Pagination";
import Modal from "../../component/common/Modal";
import {
  FaEdit,
  FaTrash,
  FaEye,
  FaDownload,
  FaUpload,
  FaFileExport,
} from "react-icons/fa";
import { ImInsertTemplate } from "react-icons/im";
import { RiImportFill, RiExportFill } from "react-icons/ri";

import { usePageTitle } from "../../context/PageTitleContext";
import NewContact from "./NewContact";
import GroupManage from "./GroupManage";
import HistoryPage from "./HistoryPage";
import { toast, ToastContainer } from "react-toastify";
import * as XLSX from "xlsx";
import axiosClient from "../axioClient";

const ContactListHome = () => {
  const [contacts, setContacts] = useState([]);
  const [groups, setGroups] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(5);
  const [showNewContactModal, setShowNewContactModal] = useState(false);
  const [showContactManageModal, setShowContactManageModal] = useState(false);
  const [selectedContact, setSelectedContact] = useState(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [selectedReceiverId, setSelectedReceiverId] = useState(null);
  const [showImportModal, setShowImportModal] = useState(false);
  const [importFile, setImportFile] = useState(null);
  const [isImporting, setIsImporting] = useState(false);

  const { setTitle } = usePageTitle();

  useEffect(() => {
    setTitle("Contact List");
    fetchContacts();
    fetchGroups();
  }, []);

  const fetchContacts = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await axiosClient.get("/api/receivers", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setContacts(response.data);
    } catch (error) {
      toast.error("Failed to fetch contacts");
    }
  };

  const fetchGroups = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await axiosClient.get("/api/groups/all-without-user", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setGroups(response.data);
    } catch (error) {
      console.error("Failed to fetch groups:", error);
      toast.error("Failed to load groups");
      setGroups([]);
    }
  };

  const downloadExcelTemplate = () => {
    const groupNames = groups.map((group) => group.group_name).join(", ");

    const headers = [
      "First Name",
      "Last Name",
      "Contact Number",
      "Other Field 1",
      "Other Field 2",
      "Other Field 3",
      "Group Names",
      "Status",
    ];

    const instructions = [
      "*Required",
      "",
      "*Required",
      "",
      "",
      "",
      `*Required (comma-separated names. Available groups: ${
        groupNames || "Family, Friends, Work"
      })`,
    ];

    const ws = XLSX.utils.aoa_to_sheet([headers, instructions]);

    if (!ws["!cols"]) ws["!cols"] = [];
    const columnWidths = [20, 20, 20, 20, 20, 20, 30];
    columnWidths.forEach((width, i) => {
      ws["!cols"][i] = { width };
    });

    for (let i = 0; i < headers.length; i++) {
      const cellAddress = XLSX.utils.encode_cell({ r: 0, c: i });
      if (!ws[cellAddress]) ws[cellAddress] = {};
      ws[cellAddress].s = {
        font: { bold: true, color: { rgb: "FFFFFF" } },
        fill: { fgColor: { rgb: "4F81BD" } },
      };
    }

    for (let i = 0; i < instructions.length; i++) {
      const cellAddress = XLSX.utils.encode_cell({ r: 1, c: i });
      if (!ws[cellAddress]) ws[cellAddress] = {};
      ws[cellAddress].s = {
        font: { italic: true, color: { rgb: "FF0000" } },
      };
    }

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Contacts Template");
    XLSX.writeFile(wb, "Contact_Import_Template.xlsx");
  };

  const exportContactsToExcel = async () => {
    try {
      // Fetch message counts for all contacts
      const token = localStorage.getItem("token");
      const messageCountsResponse = await axiosClient.get(
        "/api/receivers/message-counts",
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      const messageCounts = messageCountsResponse.data;

      const dataToExport = contacts.map((contact) => {
        // Get message count for this contact
        const messageCount =
          messageCounts.find((mc) => mc.receiver_id === contact.id)
            ?.message_count || 0;

        return {
          "First Name": contact.first_name,
          "Last Name": contact.last_name,
          "Contact Number": contact.contact_number,
          "Other Field 1": contact.other_field_1,
          "Other Field 2": contact.other_field_2,
          "Other Field 3": contact.other_field_3,
          "Group Names": contact.receiver_groups || "No groups", // Use receiver_groups instead of group_ids
          "Message Count": messageCount,
          Status: contact.status,
          "Created At": new Date(contact.created_at).toLocaleString(),
        };
      });

      const ws = XLSX.utils.json_to_sheet(dataToExport);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Contacts");
      XLSX.writeFile(
        wb,
        `Contacts_Export_${new Date().toISOString().split("T")[0]}.xlsx`
      );
    } catch (error) {
      console.error("Export failed:", error);
      toast.error("Failed to export contacts");
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast.error(
          "File size too large. Please select a file smaller than 5MB."
        );
        return;
      }
      setImportFile(file);
    }
  };

  const readExcelFile = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const data = new Uint8Array(e.target.result);
          const workbook = XLSX.read(data, { type: "array" });
          const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
          const jsonData = XLSX.utils.sheet_to_json(firstSheet);
          resolve(jsonData);
        } catch (error) {
          reject(error);
        }
      };
      reader.onerror = (error) => reject(error);
      reader.readAsArrayBuffer(file);
    });
  };

  const processImport = async () => {
    if (!importFile) {
      toast.error("Please select a file first");
      return;
    }

    setIsImporting(true);
    try {
      if (groups.length === 0) {
        await fetchGroups();
      }

      const groupNameToId = {};
      groups.forEach((group) => {
        groupNameToId[group.group_name.toLowerCase()] = group.id;
      });

      const data = await readExcelFile(importFile);
      if (!data || data.length === 0) {
        toast.error("No valid data found in the file");
        return;
      }

      const contactsToImport = data
        .map((row) => {
          const groupNames = (row["Group Names"] || "")
            .toString()
            .split(",")
            .map((name) => name.trim());
          const groupIds = groupNames
            .map((name) => groupNameToId[name.toLowerCase()])
            .filter((id) => id);

          return {
            first_name: row["First Name"] || row["first_name"],
            last_name: row["Last Name"] || row["last_name"],
            contact_number: row["Contact Number"] || row["contact_number"],
            other_field_1: row["Other Field 1"] || row["other_field_1"],
            other_field_2: row["Other Field 2"] || row["other_field_2"],
            other_field_3: row["Other Field 3"] || row["other_field_3"],
            group_ids: groupIds,
          };
        })
        .filter(
          (contact) =>
            contact.first_name &&
            contact.contact_number &&
            contact.group_ids.length > 0
        );

      if (contactsToImport.length === 0) {
        toast.error(
          "No valid contacts found in the file. Please check the format."
        );
        return;
      }

      const token = localStorage.getItem("token");
      const response = await axiosClient.post(
        "/api/receivers/import",
        { contacts: contactsToImport },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (response.data.addedCount > 0) {
        toast.success(
          `Successfully imported ${response.data.addedCount} contacts`
        );
        if (response.data.errorCount > 0) {
          toast.warning(
            `${response.data.errorCount} contacts failed to import`
          );
        }
      } else {
        toast.error("No contacts were imported. Please check the file format.");
      }

      setShowImportModal(false);
      setImportFile(null);
      fetchContacts();
    } catch (error) {
      console.error("Import failed:", error);
      toast.error("Failed to import contacts. Please check the file format.");
    } finally {
      setIsImporting(false);
    }
  };

  const filteredContacts = contacts.filter((contact) =>
    [
      contact.first_name,
      contact.last_name,
      contact.username,
      contact.contact_number,
    ]
      .filter(Boolean)
      .some((field) => field.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const totalItems = filteredContacts.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const currentItems = filteredContacts.slice(
    startIndex,
    startIndex + itemsPerPage
  );

  const handlePageChange = (page) => {
    setCurrentPage(page);
  };

  useEffect(() => {
    setCurrentPage(1);
  }, [itemsPerPage, searchTerm]);

  const confirmDialog = (message) => {
    return new Promise((resolve) => {
      const ConfirmToast = () => (
        <div>
          <div className="mb-2">{message}</div>
          <div className="flex justify-end gap-2">
            <button
              onClick={() => {
                resolve(true);
                toast.dismiss();
              }}
              className="bg-blue-500 text-white px-3 py-1 rounded hover:bg-blue-600"
            >
              OK
            </button>
            <button
              onClick={() => {
                resolve(false);
                toast.dismiss();
              }}
              className="bg-gray-300 text-gray-800 px-3 py-1 rounded hover:bg-gray-400"
            >
              Cancel
            </button>
          </div>
        </div>
      );
      toast.info(<ConfirmToast />, {
        autoClose: false,
        closeOnClick: false,
        draggable: false,
      });
    });
  };

  const columns = [
    { header: "First Name", accessor: "first_name" },
    { header: "Last Name", accessor: "last_name" },
    { header: "Contact Number", accessor: "contact_number" },
    { header: "Other Field 1", accessor: "other_field_1" },
    { header: "Other Field 2", accessor: "other_field_2" },
    { header: "Other Field 3", accessor: "other_field_3" },
    // {
    //   header: "Groups",
    //   accessor: "groups",
    //   render: (row) => {
    //     if (!row.groups) return "-";
    //     return row.groups;
    //   },
    // },
    {
      header: "Status",
      accessor: "status",
      render: (row) => (
        <span
          className={`px-2 py-1 rounded-full text-xs font-semibold ${
            row.status === "active"
              ? "bg-green-100 text-green-800"
              : "bg-red-100 text-red-800"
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
      header: "Actions",
      render: (row) => (
        <div className="flex space-x-2">
          {/* <button
            onClick={() => setSelectedReceiverId(row.id)}
            className="text-purple-600 hover:text-purple-800"
          >
            <FaEye />
          </button> */}
          <button
            onClick={() => {
              setSelectedContact(row);
              setShowEditModal(true);
            }}
            className="text-blue-600 hover:text-blue-800"
          >
            <FaEdit />
          </button>
          <button
            onClick={async () => {
              if (row.status !== "inactive") {
                toast.error("Only inactive contacts can be deleted.");
                return;
              }

              const confirmDelete = await confirmDialog(
                "Are you sure you want to delete this contact?"
              );
              if (!confirmDelete) return;

              try {
                const token = localStorage.getItem("token");
                await axiosClient.delete(`/api/receivers/${row.id}`, {
                  headers: { Authorization: `Bearer ${token}` },
                });

                toast.success("Contact deleted successfully.");
                fetchContacts();
              } catch (error) {
                console.error("Delete failed", error);
                toast.error("Failed to delete contact.");
              }
            }}
            className="text-red-600 hover:text-red-800"
          >
            <FaTrash />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="p-4" style={{ paddingTop: "4.5rem" }}>
      <ToastContainer
        position="top-right"
        autoClose={5000}
        hideProgressBar={false}
        newestOnTop
        closeOnClick
        pauseOnFocusLoss
        draggable
        pauseOnHover
      />
      <div className="flex justify-between items-center mb-4">
        <div className="flex space-x-2">
          <button
            onClick={downloadExcelTemplate}
            className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded flex items-center"
            title="Download Excel Template"
          >
            <ImInsertTemplate className="mr-2" />
            Template
          </button>
          <button
            onClick={() => setShowImportModal(true)}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded flex items-center"
            title="Import Contacts from Excel"
          >
            <RiImportFill className="mr-2" />
            Import Contact
          </button>
        </div>

        <div className="flex space-x-2">
          <button
            onClick={() => setShowNewContactModal(true)}
            className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded"
            title="Add New Contact"
          >
            Add Contact
          </button>
          <button
            onClick={() => setShowContactManageModal(true)}
            className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded"
            title="Manage Groups"
          >
            Groups
          </button>
        </div>
      </div>

      <SearchBar searchTerm={searchTerm} onSearchChange={setSearchTerm} />
      <CustomTable columns={columns} data={currentItems} />
      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        itemsPerPage={itemsPerPage}
        onItemsPerPageChange={setItemsPerPage}
        totalItems={totalItems}
        onPageChange={handlePageChange}
      />

      <div className="flex justify-end mb-4">
        <button
          onClick={exportContactsToExcel}
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded flex items-center"
          title="Export Contacts to Excel"
        >
          <RiExportFill className="mr-2" />
          Export Contact
        </button>
      </div>

      {showEditModal && selectedContact && (
        <Modal onClose={() => setShowEditModal(false)}>
          <NewContact
            initialData={selectedContact}
            isEdit={true}
            onClose={() => setShowEditModal(false)}
            onSubmitSuccess={() => {
              setShowEditModal(false);
              fetchContacts();
            }}
          />
        </Modal>
      )}

      {showNewContactModal && (
        <Modal onClose={() => setShowNewContactModal(false)}>
          <NewContact
            isEdit={false}
            onClose={() => setShowNewContactModal(false)}
            onSubmitSuccess={() => {
              setShowNewContactModal(false);
              fetchContacts();
            }}
          />
        </Modal>
      )}

      {showContactManageModal && (
        <Modal onClose={() => setShowContactManageModal(false)}>
          <GroupManage />
        </Modal>
      )}

      {selectedReceiverId && (
        <Modal onClose={() => setSelectedReceiverId(null)}>
          <HistoryPage receiverId={selectedReceiverId} />
        </Modal>
      )}

      {showImportModal && (
        <Modal
          onClose={() => {
            setShowImportModal(false);
            setImportFile(null);
          }}
        >
          <div className="p-4 w-full max-w-md">
            <h2 className="text-xl font-bold mb-4">Import Contacts</h2>
            <div className="mb-6">
              <p className="text-sm text-gray-600 mb-3">
                Upload an Excel file (.xlsx, .xls, .csv) with contact
                information. The file should match the template format.
              </p>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Select File (Max 5MB)
              </label>
              <input
                type="file"
                accept=".xlsx, .xls, .csv"
                onChange={handleFileChange}
                className="block w-full text-sm text-gray-500
                  file:mr-4 file:py-2 file:px-4
                  file:rounded-md file:border-0
                  file:text-sm file:font-semibold
                  file:bg-blue-50 file:text-blue-700
                  hover:file:bg-blue-100"
              />
              {importFile && (
                <p className="mt-2 text-sm text-green-600">
                  Selected file: {importFile.name}
                </p>
              )}
            </div>
            <div className="flex justify-end space-x-3">
              <button
                onClick={() => {
                  setShowImportModal(false);
                  setImportFile(null);
                }}
                className="px-4 py-2 bg-gray-300 text-gray-800 rounded hover:bg-gray-400"
              >
                Cancel
              </button>
              <button
                onClick={processImport}
                disabled={!importFile || isImporting}
                className={`px-4 py-2 rounded text-white flex items-center ${
                  !importFile || isImporting
                    ? "bg-blue-300 cursor-not-allowed"
                    : "bg-blue-600 hover:bg-blue-700"
                }`}
              >
                {isImporting ? (
                  <>
                    <svg
                      className="animate-spin -ml-1 mr-2 h-4 w-4 text-white"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      ></circle>
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      ></path>
                    </svg>
                    Importing...
                  </>
                ) : (
                  "Import"
                )}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default ContactListHome;
