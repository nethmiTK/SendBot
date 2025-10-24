import React, { useState, useEffect } from "react";
import toast, { Toaster } from "react-hot-toast";
import {
  Send,
  CheckCircle,
  Eye,
  Users,
  Group,
  MessageSquare,
  X,
  BarChart3,
} from "lucide-react";
import Select from "react-select";
import axiosClient from "../../axioClient";
import { usePageTitle } from "../../../context/PageTitleContext";

const BulkSms = () => {
  const { setTitle } = usePageTitle();
  const token = localStorage.getItem("token");

  const [groups, setGroups] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [masks, setMasks] = useState([]);
  const [members, setMembers] = useState([]);
  const [search, setSearch] = useState("");
  const [selectedMaskId, setSelectedMaskId] = useState(null);
  const [selectedGroupIds, setSelectedGroupIds] = useState([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState(null);
  const [selectedMemberIds, setSelectedMemberIds] = useState([]);

  // New states for modal
  const [viewMember, setViewMember] = useState(null);
  
  // New state for report modal
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportData, setReportData] = useState([]);
  const [allReportData, setAllReportData] = useState([]); // Store all data for filtering
  const [reportLoading, setReportLoading] = useState(false);
  const [reportPage, setReportPage] = useState(1);
  const [reportLimit, setReportLimit] = useState(10);
  const [reportTotalPages, setReportTotalPages] = useState(1);
  
  // New states for report filters
  const [reportSearchTerm, setReportSearchTerm] = useState("");
  const [reportSelectedTemplate, setReportSelectedTemplate] = useState("");
  const [reportSelectedMask, setReportSelectedMask] = useState("");
  const [reportSelectedDate, setReportSelectedDate] = useState("");

  useEffect(() => {
    setTitle("Send Bulk SMS");
    fetchInitialData();
  }, []);

  const fetchInitialData = async () => {
    try {
      const [groupRes, templateRes, maskRes] = await Promise.all([
        axiosClient.get("/api/groups/all", {
          headers: { Authorization: `Bearer ${token}` },
        }),
        axiosClient.get("/api/templates/names", {
          headers: { Authorization: `Bearer ${token}` },
        }),
        axiosClient.get("/masks/names", {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);
      setGroups(groupRes.data);
      setTemplates(templateRes.data);
      setMasks(maskRes.data);
    } catch (err) {
      console.error("Error fetching data:", err);
      toast.error("Failed to load initial data.");
    }
  };

  // Apply filters to report data
  const applyReportFilters = () => {
    let filtered = [...allReportData];
    
    // Apply search filter
    if (reportSearchTerm) {
      filtered = filtered.filter(item => 
        Object.values(item).some(val => 
          String(val || "").toLowerCase().includes(reportSearchTerm.toLowerCase())
        )
      );
    }
    
    // Apply template filter
    if (reportSelectedTemplate) {
      filtered = filtered.filter(item => 
        item.template_name === reportSelectedTemplate
      );
    }
    
    // Apply mask filter
    if (reportSelectedMask) {
      filtered = filtered.filter(item => 
        item.sms_mask === reportSelectedMask
      );
    }
    
    // Apply date filter
    if (reportSelectedDate) {
      filtered = filtered.filter(item => 
        new Date(item.sent_at).toISOString().split("T")[0] === reportSelectedDate
      );
    }
    
    setReportData(filtered);
  };

  // Reset all report filters
  const resetReportFilters = () => {
    setReportSearchTerm("");
    setReportSelectedTemplate("");
    setReportSelectedMask("");
    setReportSelectedDate("");
    setReportData(allReportData); // Reset to all data
  };

  const filteredMembers = members.filter(
    (m) =>
      `${m.first_name} ${m.last_name}`
        .toLowerCase()
        .includes(search.toLowerCase()) || m.contact_number.includes(search)
  );

  const handleGenerateMembers = async () => {
    if (!selectedGroupIds.length) {
      toast.error("Select at least one group");
      return;
    }
    try {
      const res = await axiosClient.post(
        "/api/messages/group-members",
        { group_ids: selectedGroupIds },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setMembers(res.data);
      setSelectedMemberIds(res.data.map((m) => m.id));
    } catch (err) {
      console.error("Error fetching members:", err);
      toast.error("Failed to fetch group members");
    }
  };

  const toggleMember = (memberId) => {
    setSelectedMemberIds((prev) =>
      prev.includes(memberId)
        ? prev.filter((id) => id !== memberId)
        : [...prev, memberId]
    );
  };

  const handleSend = async () => {
    if (!selectedMaskId || !selectedTemplateId || !selectedMemberIds.length) {
      toast.error("Mask, template, and at least one recipient required");
      return;
    }
    try {
      const payload = {
        group_ids: selectedGroupIds,
        member_ids: selectedMemberIds,
        mask_id: selectedMaskId,
        template_id: selectedTemplateId,
      };
      const res = await axiosClient.post("/api/messages/group", payload, {
        headers: { Authorization: `Bearer ${token}` },
      });
      toast.success(res.data?.message || "Bulk SMS sent successfully");

      // ✅ Clear everything after sending
      setSelectedMaskId(null);
      setSelectedGroupIds([]);
      setSelectedTemplateId(null);
      setMembers([]);
      setSelectedMemberIds([]);
    } catch (err) {
      console.error(err);
      toast.error("Failed to send messages");
    }
  };

  // Get template content
  const selectedTemplate = templates.find((t) => t.id === selectedTemplateId);

  // Replace variables in template with member details
  const getPreviewMessage = (templateContent, member) => {
    if (!templateContent) return "";
    let msg = templateContent;
    const replacements = {
      first_name: member.first_name || "",
      last_name: member.last_name || "",
      other_field_1: member.other_field_1 || "",
      other_field_2: member.other_field_2 || "",
      other_field_3: member.other_field_3 || "",
    };
    Object.keys(replacements).forEach((key) => {
      msg = msg.replaceAll(`{{${key}}}`, replacements[key]);
    });
    return msg;
  };

  // Format date for display
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleString();
  };

  // Get unique template and mask options from all report data
  const reportTemplateOptions = [...new Set(allReportData.map(item => item.template_name).filter(Boolean))];
  const reportMaskOptions = [...new Set(allReportData.map(item => item.sms_mask).filter(Boolean))];

  return (
    <div className=" p-6 font-sans ">
      <Toaster position="bottom-right" />
      <div className="max-w-7xl mx-auto space-y-8">
        <div className="flex justify-between items-center">
          <h1 className="text-xl font-semibold text-gray-800">
            Bulk SMS Sender
          </h1>
        </div>

        {/* Step 1: Mask */}
<div className="bg-white p-6 rounded-xl shadow">
  <div className="flex items-center space-x-2 mb-4 text-purple-700">
    <Eye size={24} />{" "}
    <h2 className="text-xl font-semibold">1. Select Mask</h2>
  </div>
  <Select
    value={
      selectedMaskId
        ? {
            value: selectedMaskId,
            label: `${
              masks.find((m) => m.id === selectedMaskId)?.sms_mask || ""
            } (${
              masks.find((m) => m.id === selectedMaskId)?.status || ""
            })`,
          }
        : null
    }
    options={masks
      .filter(mask => !["pending", "approved", "rejected"].includes(mask.status.toLowerCase()))
      .map((m) => ({
        value: m.id,
        label: `${m.sms_mask} (${m.status})`,
      }))}
    onChange={(opt) => setSelectedMaskId(opt?.value || null)}
    placeholder="Choose a mask..."
    isClearable
  />
</div>

        {/* Step 2: Groups */}
        <div className="bg-white p-6 rounded-xl shadow">
          <div className="flex items-center space-x-2 mb-4 text-purple-700">
            <Group size={24} />{" "}
            <h2 className="text-lg font-semibold">2. Select Groups</h2>
          </div>
          <Select
            isMulti
            value={groups
              .filter((g) => selectedGroupIds.includes(g.id))
              .map((g) => ({
                value: g.id,
                label: g.group_name || g.name,
              }))}
            options={groups.map((g) => ({
              value: g.id,
              label: g.group_name || g.name,
            }))}
            onChange={(opts) =>
              setSelectedGroupIds(opts ? opts.map((o) => o.value) : [])
            }
            placeholder="Search and select groups..."
          />
        </div>

        {/* Step 3: Template */}
        <div className="bg-white p-6 rounded-xl shadow">
          <div className="flex items-center space-x-2 mb-4 text-purple-700">
            <MessageSquare size={24} />{" "}
            <h2 className="text-lg font-semibold">3. Select Template</h2>
          </div>
          <Select
            value={
              templates
                .map((t) => ({ value: t.id, label: t.template_name }))
                .find((opt) => opt.value === selectedTemplateId) || null
            }
            options={templates.map((t) => ({
              value: t.id,
              label: t.template_name,
            }))}
            onChange={(opt) => setSelectedTemplateId(opt ? opt.value : null)}
            placeholder="Choose a template..."
            isClearable
          />
        </div>

        {/* Generate Members Button */}
        <div className="text-center">
          <button
            onClick={handleGenerateMembers}
            className="bg-purple-500 text-white px-6 py-2 rounded hover:bg-purple-600"
          >
            Generate Members
          </button>
        </div>

        {/* Members Table */}
        {members.length > 0 && (
          <div className="bg-white p-6 rounded-xl shadow">
            <div className="flex items-center space-x-2 mb-4 text-purple-700">
              <Users size={24} />{" "}
              <h2 className="text-lg font-semibold">4. Recipients</h2>
            </div>
            <input
              type="text"
              placeholder="Search members..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="mb-3 p-2 border rounded w-full"
            />
            <p className="mb-4 text-sm text-gray-500">
              {selectedMemberIds.length} of {members.length} selected
            </p>
            <div className="overflow-y-auto max-h-64 border rounded">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-100">
                    <th className="p-2">Select</th>
                    <th className="p-2">Name</th>
                    <th className="p-2">Phone</th>
                    <th className="p-2">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredMembers.map((m) => (
                    <tr key={m.id} className="border-b">
                      <td className="p-2">
                        <input
                          type="checkbox"
                          checked={selectedMemberIds.includes(m.id)}
                          onChange={() => toggleMember(m.id)}
                        />
                      </td>
                      <td className="p-2">
                        {m.first_name} {m.last_name}
                      </td>
                      <td className="p-2">{m.contact_number}</td>
                      <td
                        className="p-2 text-blue-600 cursor-pointer"
                        onClick={() => setViewMember(m)}
                      >
                        View
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Send Button */}
        {members.length > 0 && (
          <div className="text-center">
            <button
              onClick={handleSend}
              disabled={
                !selectedMaskId ||
                !selectedTemplateId ||
                !selectedMemberIds.length
              }
              className="bg-green-600 text-white px-8 py-3 rounded-full hover:bg-green-700 disabled:bg-gray-400"
            >
              <Send size={20} /> Send Messages
            </button>
          </div>
        )}
      </div>

      {/* View Modal */}
      {viewMember && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-lg p-6 max-w-md w-full relative">
            <button
              onClick={() => setViewMember(null)}
              className="absolute top-3 right-3 text-gray-500 hover:text-gray-800"
            >
              <X size={20} />
            </button>
            <h2 className="text-xl font-semibold mb-4">Recipient Details</h2>
            <p>
              <strong>Name:</strong> {viewMember.first_name}{" "}
              {viewMember.last_name}
            </p>
            <p>
              <strong>Phone:</strong> {viewMember.contact_number}
            </p>
            <div className="mt-4">
              <h3 className="font-semibold mb-2">Message Preview:</h3>
              <p className="bg-gray-100 p-3 rounded">
                {getPreviewMessage(
                  selectedTemplate?.template_content,
                  viewMember
                )}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Report Modal */}
      {showReportModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-lg p-6 max-w-4xl w-full max-h-[90vh] overflow-y-auto relative">
            <button
              onClick={() => setShowReportModal(false)}
              className="absolute top-3 right-3 text-gray-500 hover:text-gray-800"
            >
              <X size={20} />
            </button>
            <h2 className="text-xl font-semibold mb-4">Bulk SMS Report</h2>
            
            {/* Report Filters */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
              <input
                type="text"
                placeholder="Search..."
                value={reportSearchTerm}
                onChange={(e) => setReportSearchTerm(e.target.value)}
                className="p-2 border rounded focus:outline-none focus:ring-2 focus:ring-purple-500 h-11"
              />

              <select
                value={reportSelectedTemplate}
                onChange={(e) => setReportSelectedTemplate(e.target.value)}
                className="p-2 border rounded focus:outline-none focus:ring-2 focus:ring-purple-500 h-11"
              >
                <option value="">All Templates</option>
                {reportTemplateOptions.map((tpl, idx) => (
                  <option key={idx} value={tpl}>
                    {tpl}
                  </option>
                ))}
              </select>

              <select
                value={reportSelectedMask}
                onChange={(e) => setReportSelectedMask(e.target.value)}
                className="p-2 border rounded focus:outline-none focus:ring-2 focus:ring-purple-500 h-11"
              >
                <option value="">All Masks</option>
                {reportMaskOptions.map((mask, idx) => (
                  <option key={idx} value={mask}>
                    {mask}
                  </option>
                ))}
              </select>

              {/* <input
                type="date"
                value={reportSelectedDate}
                onChange={(e) => setReportSelectedDate(e.target.value)}
                className="p-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500 h-11"
              /> */}

              <div className="flex justify-end space-x-2 mb-4">
              <button
                onClick={resetReportFilters}
                className="px-4 py-2 border border-gray-300 rounded hover:bg-gray-100"
              >
                Reset
              </button>
              <button
                onClick={applyReportFilters}
                className="px-4 py-2 bg-purple-500 text-white rounded hover:bg-purple-600"
              >
                Apply Filters
              </button>
            </div>

              
            </div>
            
            {/* Filter Buttons */}
            
            
            {reportLoading ? (
              <div className="text-center py-8">Loading report data...</div>
            ) : (
              <>
                {reportData.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    No bulk SMS history found.
                  </div>
                ) : (
                  <>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-gray-100">
                            <th className="p-2 border">Sent At</th>
                            <th className="p-2 border">Mask</th>
                            <th className="p-2 border">Template</th>
                            <th className="p-2 border">Total Recipients</th>
                            <th className="p-2 border">Successful</th>
                            <th className="p-2 border">Failed</th>
                          </tr>
                        </thead>
                        <tbody>
                          {reportData.map((item) => (
                            <tr key={item.id} className="border-b">
                              <td className="p-2 border">{formatDate(item.sent_at)}</td>
                              <td className="p-2 border">{item.sms_mask}</td>
                              <td className="p-2 border">{item.template_name || 'Custom Message'}</td>
                              <td className="p-2 border">{item.customer_count}</td>
                              <td className="p-2 border text-green-600">{item.successful_count}</td>
                              <td className="p-2 border text-red-600">{item.failed_count}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    
                    {/* Pagination - Note: This is for client-side pagination if needed */}
                    {/* <div className="flex justify-between items-center mt-4">
                      <div>
                        <span className="text-sm text-gray-600">
                          Page {reportPage} of {reportTotalPages}
                        </span>
                      </div>
                      <div className="flex space-x-2">
                        <button
                          onClick={() => fetchGroupMessageHistory(reportPage - 1, reportLimit)}
                          disabled={reportPage === 1}
                          className="px-3 py-1 border rounded disabled:opacity-50"
                        >
                          Previous
                        </button>
                        <button
                          onClick={() => fetchGroupMessageHistory(reportPage + 1, reportLimit)}
                          disabled={reportPage === reportTotalPages}
                          className="px-3 py-1 border rounded disabled:opacity-50"
                        >
                          Next
                        </button>
                      </div>
                    </div> */}
                  </>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default BulkSms;