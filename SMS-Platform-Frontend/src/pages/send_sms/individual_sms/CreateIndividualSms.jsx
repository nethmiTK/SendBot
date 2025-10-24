import React, { useState, useEffect } from "react";
import axios from "axios";
import toast, { Toaster } from "react-hot-toast";
import axiosClient from "../../axioClient";

const CreateIndividualSms = ({ receiver }) => {
  const [message, setMessage] = useState("");
  const [templates, setTemplates] = useState([]);
  const [selectedTemplate, setSelectedTemplate] = useState("");
  const [isCustom, setIsCustom] = useState(false);

  const [masks, setMasks] = useState([]);
  const [selectedMask, setSelectedMask] = useState("");

  const token = localStorage.getItem("token");

  // SMS part size
  const SMS_PART_LENGTH = 160;

  // Fetch templates
  useEffect(() => {
    const fetchTemplates = async () => {
      try {
        const res = await axiosClient.get(
          "api/templates/names",
          { headers: { Authorization: `Bearer ${token}` } }
        );
        setTemplates(res.data);
      } catch (err) {
        console.error("Error fetching templates:", err);
      }
    };
    fetchTemplates();
  }, [token]);

  // Fetch masks
  useEffect(() => {
    const fetchMasks = async () => {
      try {
        const res = await axiosClient.get("masks/names", {
          headers: { Authorization: `Bearer ${token}` },
        });
        setMasks(res.data);
      } catch (err) {
        console.error("Error fetching masks:", err);
      }
    };
    fetchMasks();
  }, [token]);

  // Handle template selection
  const handleTemplateChange = (e) => {
    const templateId = e.target.value;
    if (templateId === "other") {
      setIsCustom(true);
      setSelectedTemplate("other");
      setMessage("");
    } else {
      setIsCustom(false);
      setSelectedTemplate(templateId);
      const template = templates.find((t) => t.id.toString() === templateId);
      setMessage(template ? template.template_content : "");
    }
  };

  // Handle mask selection
  const handleMaskChange = (e) => setSelectedMask(e.target.value);

  // Variables available for insertion
  const availableVariables = [
    { display: "First Name", value: "{{first_name}}" },
    { display: "Last Name", value: "{{last_name}}" },
    { display: "Field 1", value: "{{other_field_1}}" },
    { display: "Field 2", value: "{{other_field_2}}" },
    { display: "Field 3", value: "{{other_field_3}}" },
  ];

  // Function to insert variable into the textarea
const insertVariable = (variable) => {
  const textarea = document.querySelector('textarea[name="message"]');
  if (!textarea) return;

  const startPos = textarea.selectionStart;
  const endPos = textarea.selectionEnd;

  const before = message.substring(0, startPos);
  const after = message.substring(endPos);

  const newMessage = before + variable + after;
  setMessage(newMessage);

  // Put cursor right after the inserted variable
  setTimeout(() => {
    textarea.focus();
    textarea.setSelectionRange(startPos + variable.length, startPos + variable.length);
  }, 0);
};

  // Live preview replacement
  const renderPreview = () => {
    if (!message || !receiver) return "";

    let preview = message;
    const data = {
      first_name: receiver.first_name || "",
      last_name: receiver.last_name || "",
      status: receiver.status || "",
    };

    Object.entries(data).forEach(([key, value]) => {
      const regex = new RegExp(`{{\\s*${key}\\s*}}`, "gi");
      preview = preview.replace(regex, value);
    });

    return preview;
  };

  // Calculate SMS parts
  const smsParts = Math.ceil(message.length / SMS_PART_LENGTH) || 0;

  // Submit SMS
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!receiver?.id) {
      toast.error("Cannot send SMS: Invalid receiver.");
      return;
    }

    if (!selectedMask) {
      toast.error("Please select an SMS mask.");
      return;
    }

    try {
      const response = await axiosClient.post(
        "api/messages/individual",
        {
          receiver_id: receiver.id,
          mask_id: selectedMask,
          template_id: selectedTemplate !== "other" ? selectedTemplate : null,
          custom_message: isCustom ? message : null,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      console.log("SMS sent successfully:", response.data);
      toast.success(`SMS sent to ${receiver.first_name} ${receiver.last_name}`);
      // Reset form
      setMessage("");
      setSelectedTemplate("");
      setSelectedMask("");
      setIsCustom(false);
    } catch (err) {
      console.error("Error sending SMS:", err.response?.data || err.message);
      toast.error(`Failed to send SMS: ${err.response?.data?.error || err.message}`);
    }
  };

  // If receiver is undefined, render nothing
  if (!receiver) return null;

  return (
    <div>
      <Toaster position="top-right" reverseOrder={false} />
      <h2 className="text-lg font-bold mb-4">Send SMS</h2>
      <p className="text-sm text-gray-600 mb-2">
        To: <strong>{receiver.first_name || ""} {receiver.last_name || ""}</strong> <br />
        Contact: <strong>{receiver.contact_number || ""}</strong>
      </p>

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Mask Dropdown */}
<select
  value={selectedMask}
  onChange={handleMaskChange}
  className="w-full border p-2 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
>
  <option value="">-- Select SMS Mask --</option>
  {masks
    .filter(mask => !["pending", "approved", "rejected"].includes(mask.status.toLowerCase()))
    .map((mask) => (
      <option key={mask.id} value={mask.id}>
        {mask.sms_mask} ({mask.status})
      </option>
    ))}
</select>

        {/* Template Dropdown */}
        {!isCustom && (
          <select
            value={selectedTemplate}
            onChange={handleTemplateChange}
            className="w-full border p-2 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">-- Select a Template --</option>
            {templates.map((t) => (
              <option key={t.id} value={t.id}>
                {t.template_name}
              </option>
            ))}
            <option value="other">Other</option>
          </select>
        )}

        {/* Message Textarea */}
        {(isCustom || selectedTemplate) && (
          <>
            <textarea
              name="message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows="4"
              className="w-full border p-2 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Type your SMS message..."
              required
            />
            {/* Character Counter */}
            <p
              className={`text-xs ${
                message.length > SMS_PART_LENGTH * 3
                  ? "text-red-600"
                  : "text-gray-600"
              }`}
            >
              {message.length} characters 160 | {smsParts} SMS part
              {smsParts > 1 ? "s" : ""}
            </p>
          </>
        )}

        {/* Variable Buttons */}
{(isCustom || selectedTemplate) && (
  <div className="mt-2">
    <p className="text-sm text-gray-600 mb-2">Insert Variables:</p>
    <div className="flex flex-wrap gap-2">
      {availableVariables.map((v) => (
        <button
          key={v.value}
          type="button"
          onClick={() => insertVariable(v.value)}
          className="bg-blue-200 hover:bg-blue-300 text-blue-900 px-3 py-1 rounded text-xs"
        >
          {v.display}
        </button>
      ))}
    </div>
  </div>
)}


        {/* Live Preview Section */}
{(isCustom || selectedTemplate) && message && (
  <div className="mt-6 bg-purple-50 border border-purple-300 text-purple-800 p-4 rounded">
    <h3 className="font-semibold mb-2">Live Preview:</h3>
    {receiver ? (
      <p className="whitespace-pre-line break-words">{renderPreview()}</p>
    ) : (
      <p className="text-gray-500">Loading preview data...</p>
    )}
  </div>
)}


        {(isCustom || selectedTemplate) && (
          <button
            type="submit"
            className="w-full bg-green-600 text-white py-2 rounded hover:bg-green-700 transition"
          >
            Send SMS
          </button>
        )}
      </form>
    </div>
  );
};

export default CreateIndividualSms;
