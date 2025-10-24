import React, { useState, useEffect } from "react";
import { FaEye, FaEdit, FaTrash } from "react-icons/fa";
import { usePageTitle } from "../../context/PageTitleContext";

const Campaigns = () => {
  const { setTitle } = usePageTitle();

  useEffect(() => {
    setTitle("Campaigns");
  }, [setTitle]);

  const campaigns = [
    {
      id: 103654941,
      name: "173288833370+user-13400-55781",
      type: "API",
      gender: "D&M",
      created: "2025-07-18 08:30",
      scheduled: "2025-07-18 08:30",
      status: "Completed",
    },
    {
      id: 103650423,
      name: "173287804357+user-13400-57135",
      type: "API",
      gender: "GREEN.LAMNA",
      created: "2025-07-18 08:33",
      scheduled: "2025-07-18 08:33",
      status: "Completed",
    },
    {
      id: 103650422,
      name: "173287802999+user-13400-272888",
      type: "API",
      gender: "GREEN.LAMNA",
      created: "2025-07-18 08:33",
      scheduled: "2025-07-18 08:33",
      status: "Pending",
    },
    {
      id: 103650420,
      name: "173287801667+user-13400-398020",
      type: "API",
      gender: "GREEN.LAMNA",
      created: "2025-07-18 08:33",
      scheduled: "2025-07-18 08:33",
      status: "Completed",
    },
    {
      id: 103650245,
      name: "173287738340+user-13400-652310",
      type: "API",
      gender: "GREEN.LAMNA",
      created: "2025-07-18 08:32",
      scheduled: "2025-07-18 08:32",
      status: "Draft",
    },
    {
      id: 1036502454,
      name: "173287738340+user-13400-652310",
      type: "API",
      gender: "GREEN.LAMNA",
      created: "2025-07-18 08:32",
      scheduled: "2025-07-18 08:32",
      status: "Completed",
    },
  ];

  const statusFilters = [
    "ALL",
    "Pending",
    "Running",
    "Completed",
    "Draft",
    "Pause Blackout",
    "Stop Blackout",
  ];

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState("ALL");

  // Filter campaigns by status (case insensitive)
  const filteredCampaigns =
    selectedStatus === "ALL"
      ? campaigns
      : campaigns.filter(
          (c) => c.status.toLowerCase() === selectedStatus.toLowerCase()
        );

  const [viewCampaign, setViewCampaign] = useState(null);

  const CreateCampaignModal = ({ onClose }) => {
    const [campaignName, setCampaignName] = useState("");
    const [selectedOption, setSelectedOption] = useState("phoneNumbers");
    const [scheduleDate, setScheduleDate] = useState("");
    const [scheduleTime, setScheduleTime] = useState("");
    const [message, setMessage] = useState("");
    const [optOutRequired, setOptOutRequired] = useState(false);

    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto text-black">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-bold">Create campaign</h2>
            <button onClick={onClose} className="hover:text-gray-700">
              ✕
            </button>
          </div>
          <div className="space-y-6">
            <div>
              <h3 className="font-semibold mb-2">Mask</h3>
              <input
                type="text"
                placeholder="Campaign name"
                className="w-full p-2 border border-gray-300 rounded-md"
                value={campaignName}
                onChange={(e) => setCampaignName(e.target.value)}
              />
            </div>

            <div>
              <h3 className="font-semibold mb-2">Phone numbers</h3>
              <div className="flex items-center space-x-4 mb-2">
                <label className="flex items-center">
                  <input
                    type="radio"
                    checked={selectedOption === "phoneNumbers"}
                    onChange={() => setSelectedOption("phoneNumbers")}
                    className="mr-2"
                  />
                  Send only to Phone numbers
                </label>
                <a
                  href="#"
                  className="text-purple-500 hover:text-purple-700 text-sm underline"
                >
                  Upload Number File
                </a>
              </div>
              <div className="flex items-center">
                <input
                  type="radio"
                  checked={selectedOption === "contactList"}
                  onChange={() => setSelectedOption("contactList")}
                  className="mr-2"
                />
                <span>Select Contact List</span>
              </div>
              <p className="text-xs mt-2">Ex: 70000000X, 70000000X</p>
              <p className="text-xs">
                Number file - Only supports CSV and Excel
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <h3 className="font-semibold mb-2">Schedule Date</h3>
                <input
                  type="date"
                  className="w-full p-2 border border-gray-300 rounded-md"
                  value={scheduleDate}
                  onChange={(e) => setScheduleDate(e.target.value)}
                />
              </div>
              <div>
                <h3 className="font-semibold mb-2">Schedule Time</h3>
                <input
                  type="time"
                  className="w-full p-2 border border-gray-300 rounded-md"
                  value={scheduleTime}
                  onChange={(e) => setScheduleTime(e.target.value)}
                />
              </div>
            </div>

            <div>
              <h3 className="font-semibold mb-2">Schedule Novi</h3>
              <input
                type="text"
                className="w-full p-2 border border-gray-300 rounded-md"
                placeholder="Enter schedule details"
              />
            </div>

            <div>
              <h3 className="font-semibold mb-2">Template List</h3>
              <select className="w-full p-2 border border-gray-300 rounded-md">
                <option>Select a template</option>
                <option>Template 1</option>
                <option>Template 2</option>
              </select>
            </div>

            <div>
              <h3 className="font-semibold mb-2">Message</h3>
              <textarea
                className="w-full p-2 border border-gray-300 rounded-md h-24"
                placeholder="Type your message here"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
              ></textarea>
            </div>

            <div className="flex items-center">
              <input
                type="checkbox"
                id="optOut"
                checked={optOutRequired}
                onChange={(e) => setOptOutRequired(e.target.checked)}
                className="mr-2"
              />
              <label htmlFor="optOut" className="font-semibold">
                Is OPT OUT required?
              </label>
            </div>

            <div className="flex justify-end space-x-4 pt-4">
              <button
                onClick={onClose}
                className="px-4 py-2 border border-gray-300 rounded-md hover:bg-gray-100"
              >
                Cancel
              </button>
              <button className="px-4 py-2 bg-purple-500 text-white rounded-md hover:bg-purple-600">
                Create Campaign
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div
      className="container mx-auto px-4 py-6 text-black"
      style={{ paddingTop: "4.5rem" }}
    >
      <div className="flex flex-wrap gap-2 mb-6">
        {statusFilters.map((filter) => (
          <button
            key={filter}
            onClick={() => setSelectedStatus(filter)}
            className={`px-4 py-2 rounded-md text-sm font-medium capitalize ${
              selectedStatus === filter
                ? "bg-purple-500 text-white"
                : "bg-gray-200 hover:bg-gray-300"
            }`}
          >
            {filter}
          </button>
        ))}
      </div>

      <div className="bg-white shadow border border-purple-300 overflow-x-auto">
        <table className="w-full text-sm text-center border border-purple-300">
          <thead className="bg-purple-600 text-white">
            <tr>
              <th className="px-3 py-2">No.</th>
              <th className="px-3 py-2">Name</th>
              <th className="px-3 py-2">Type</th>
              <th className="px-3 py-2">Gender</th>
              <th className="px-3 py-2">Created</th>
              <th className="px-3 py-2">Scheduled</th>
              <th className="px-3 py-2">Status</th>
              <th className="px-3 py-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredCampaigns.length > 0 ? (
              filteredCampaigns.map((campaign, index) => (
                <tr key={campaign.id} className="even:bg-purple-50">
                  <td className="px-3 py-2">{index + 1}</td>
                  <td className="px-3 py-2">{campaign.name}</td>
                  <td className="px-3 py-2">{campaign.type}</td>
                  <td className="px-3 py-2">{campaign.gender}</td>
                  <td className="px-3 py-2">{campaign.created}</td>
                  <td className="px-3 py-2">{campaign.scheduled}</td>
                  <td className="px-3 py-2">
                    <span
                      className={`font-semibold ${
                        campaign.status === "Completed"
                          ? "text-green-600"
                          : campaign.status === "Pending"
                          ? "text-yellow-600"
                          : campaign.status === "Draft"
                          ? "text-gray-600"
                          : "text-red-600"
                      }`}
                    >
                      {campaign.status}
                    </span>
                  </td>
                  <td className="px-3 py-2 space-x-4 flex justify-center">
                    <button
                      onClick={() => setViewCampaign(campaign)}
                      className="text-purple-600 hover:underline"
                      title="View"
                    >
                      <FaEye />
                    </button>
                    {/* Example Edit and Delete buttons - replace or remove if not needed */}
                    <button
                      onClick={() => alert(`Edit campaign ${campaign.id}`)}
                      className="text-blue-600 hover:underline"
                      title="Edit"
                    >
                      <FaEdit />
                    </button>
                    <button
                      onClick={() => alert(`Delete campaign ${campaign.id}`)}
                      className="text-red-600 hover:underline"
                      title="Delete"
                    >
                      <FaTrash />
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="8" className="p-6 text-center text-black">
                  No campaigns found for selected status.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="mt-6 flex justify-between items-center text-black">
        <div className="flex items-center space-x-4">
          <span className="text-sm">Items Per page</span>
          <select className="border border-gray-300 rounded-md px-2 py-1 text-sm">
            <option>10</option>
            <option>25</option>
            <option>50</option>
          </select>
          <span className="text-sm">
            1-{filteredCampaigns.length} of {filteredCampaigns.length}
          </span>
          <div className="flex space-x-2">
            <button className="px-3 py-1 border border-gray-300 rounded-md text-sm">
              &lt;
            </button>
            <button className="px-3 py-1 border border-gray-300 rounded-md text-sm">
              &gt;
            </button>
          </div>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="bg-purple-500 hover:bg-purple-600 text-white px-4 py-2 rounded-md text-sm font-medium"
        >
          CREATE A CAMPAIGN
        </button>
      </div>

      <div className="mt-8 pt-4 border-t border-gray-200 text-black">
        <p className="text-sm">E-mail: evms@dialog.lk</p>
        <p className="text-sm">Hotline: 0117 100 200</p>
      </div>

      {showCreateModal && (
        <CreateCampaignModal onClose={() => setShowCreateModal(false)} />
      )}
    </div>
  );
};

export default Campaigns;
