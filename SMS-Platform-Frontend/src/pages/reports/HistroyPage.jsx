import React, { useEffect, useState } from "react";
import axios from "axios";
import axiosClient from "../axioClient";

const HistoryPage = ({
  messages = [],
  title = "Message History",
  compact = false,
  loading = false,
  fetchMessages,
  receiverId = null,
  dateFormatOptions = {},
  renderHeader,
  renderMessageExtra,
  lineClamp = 3,
}) => {
  const [history, setHistory] = useState(messages);
  const [isLoading, setIsLoading] = useState(loading);
  const [expandedMessages, setExpandedMessages] = useState({});
  const [receiverMessages, setReceiverMessages] = useState([]);
  const [isReceiverLoading, setIsReceiverLoading] = useState(false);

  const fetchReceiverMessages = async () => {
    if (receiverId) {
      setIsLoading(true);
      try {
        const token = localStorage.getItem("token");
        const res = await axiosClient.get(
          `api/history/${receiverId}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        setHistory(res.data);
      } catch (err) {
        console.error("Failed to fetch receiver messages:", err);
        setHistory([]);
      } finally {
        setIsLoading(false);
      }
    } else if (fetchMessages) {
      setIsLoading(true);
      fetchMessages()
        .then((msgs) => setHistory(msgs || []))
        .finally(() => setIsLoading(false));
    } else if (messages !== history) {
      setHistory(messages);
    }
  };

  useEffect(() => {
    fetchReceiverMessages();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [receiverId, fetchMessages]);

  const toggleExpanded = (id) => {
    setExpandedMessages((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  // This function is no longer needed as we're using the receiverId prop directly
  // and fetching messages in the fetchReceiverMessages function

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-40">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-purple-500"></div>
      </div>
    );
  }

  if (!history || history.length === 0) {
    return (
      <div className="flex items-center justify-center h-40">
        <div className="bg-white shadow-md rounded-lg px-6 py-4 text-center border border-gray-200">
          <h2 className="text-lg font-semibold text-gray-700 mb-1">
            No Messages
          </h2>
          <p className="text-gray-500 text-sm">No messages found.</p>
        </div>
      </div>
    );
  }

  // If receiverId is provided, we're in conversation view
  if (receiverId) {
    return (
      <div className="max-w-3xl mx-auto p-6">
        <h2 className="text-2xl font-bold mb-4 text-purple-700">
          Message History
        </h2>

        <div className="space-y-3">
          {history.map((msg) =>
            msg.source === "bulk" ? (
              <div
                key={msg.id}
                className="p-3 rounded-lg border bg-purple-50 shadow"
              >
                <div className="flex justify-between text-xs text-gray-600 mb-1">
                  <span>{new Date(msg.sent_at).toLocaleString()}</span>
                  <span>Bulk SMS • {msg.sms_mask || msg.template_name}</span>
                </div>
                <div className="text-gray-900 whitespace-pre-line">
                  {msg.message_content}
                </div>
                <div className="mt-2 text-sm text-gray-600">
                  Recipient: {msg.first_name} {msg.last_name} (
                  {msg.contact_number})
                </div>
              </div>
            ) : (
              <div
                key={msg.id}
                className="p-3 rounded-lg border bg-purple-200 shadow"
              >
                <div className="flex justify-between text-xs text-gray-600 mb-1">
                  <span>{new Date(msg.sent_at).toLocaleString()}</span>
                  <span>
                    Individual SMS • {msg.sms_mask || msg.template_name}
                  </span>
                </div>
                <div className="text-gray-900 whitespace-pre-line">
                  {msg.message_content}
                </div>
              </div>
            )
          )}
        </div>
      </div>
    );
  }

  //default: show summary preview
  return (
    <div className={`w-full ${compact ? "" : "max-w-3xl mx-auto p-6"}`}>
      {!compact && (
        <div className="mb-6">
          {renderHeader ? (
            renderHeader()
          ) : (
            <h2 className="text-2xl font-bold text-purple-700">{title}</h2>
          )}
        </div>
      )}

      <div className="space-y-4">
        {history.map((msg) =>
          msg.source === "bulk" ? (
            <div
              key={msg.id}
              className="p-3 rounded-lg border bg-yellow-50 shadow"
            >
              <div className="flex justify-between text-xs text-gray-600 mb-1">
                <span>{new Date(msg.sent_at).toLocaleString()}</span>
                <span>Bulk SMS • {msg.sms_mask || msg.template_name}</span>
              </div>
              <div className="text-gray-900 whitespace-pre-line">
                {msg.message_content}
              </div>
              <div className="mt-2 text-sm text-gray-600">
                Recipient: {msg.first_name} {msg.last_name} (
                {msg.contact_number})
              </div>
            </div>
          ) : (
            <div
              key={msg.id}
              className="p-3 rounded-lg border bg-purple-50 shadow"
            >
              <div className="flex justify-between text-xs text-gray-600 mb-1">
                <span>{new Date(msg.sent_at).toLocaleString()}</span>
                <span>
                  Individual SMS • {msg.sms_mask || msg.template_name}
                </span>
              </div>
              <div className="text-gray-900 whitespace-pre-line">
                {msg.message_content}
              </div>
            </div>
          )
        )}
      </div>
    </div>
  );
};

export default HistoryPage;
