import React, { useEffect, useState } from "react";
import axios from "axios";
import axiosClient from "../../../../src/pages/axioClient";
import { FaEnvelope, FaRegEnvelope, FaClock, FaCheckCircle, FaTimesCircle, FaUser } from "react-icons/fa";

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
  const [receiverInfo, setReceiverInfo] = useState(null);
  const [stats, setStats] = useState({
    total: 0,
    sent: 0,
    failed: 0,
    individual: 0,
    bulk: 0,
  });

  const fetchReceiverMessages = async () => {
    if (receiverId) {
      setIsLoading(true);
      try {
        const token = localStorage.getItem("token");
        const res = await axiosClient.get(
          `/api/admin/history/${receiverId}`
        );
        setHistory(res.data);
        
        // Extract receiver info from the first message
        if (res.data && res.data.length > 0) {
          const firstMsg = res.data[0];
          setReceiverInfo({
            firstName: firstMsg.first_name || "",
            lastName: firstMsg.last_name || "",
            contactNumber: firstMsg.contact_number || "",
          });
          
          // Calculate stats
          const total = res.data.length;
          const sent = res.data.filter(msg => msg.status === "sent").length;
          const individual = res.data.filter(msg => msg.source === "individual").length;
          const bulk = res.data.filter(msg => msg.source === "bulk").length;
          
          setStats({
            total,
            sent,
            failed: total - sent,
            individual,
            bulk,
          });
        }
      } catch (err) {
        console.error("Failed to fetch receiver messages:", err);
        setHistory([]);
      } finally {
        setIsLoading(false);
      }
    } else if (fetchMessages) {
      setIsLoading(true);
      fetchMessages()
        .then((msgs) => {
          setHistory(msgs || []);
          // Calculate stats
          if (msgs && msgs.length > 0) {
            const total = msgs.length;
            const sent = msgs.filter(msg => msg.status === "sent").length;
            const individual = msgs.filter(msg => msg.source === "individual").length;
            const bulk = msgs.filter(msg => msg.source === "bulk" || msg.source === "bulk_message").length;
            
            setStats({
              total,
              sent,
              failed: total - sent,
              individual,
              bulk,
            });
          }
        })
        .finally(() => setIsLoading(false));
    } else if (messages !== history) {
      setHistory(messages);
      
      // Calculate stats for provided messages
      const total = messages.length;
      const sent = messages.filter(msg => msg.status === "sent").length;
      const individual = messages.filter(msg => msg.source === "individual").length;
      const bulk = messages.filter(msg => msg.source === "bulk" || msg.source === "bulk_message").length;
      
      setStats({
        total,
        sent,
        failed: total - sent,
        individual,
        bulk,
      });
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

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    
    const formattedDate = new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(date);
    
    const formattedTime = new Intl.DateTimeFormat('en-US', {
      hour: 'numeric',
      minute: 'numeric',
      hour12: true
    }).format(date);
    
    return { date: formattedDate, time: formattedTime };
  };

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
      <div className="bg-white rounded-lg">
        {/* Header with recipient info */}
        <div className="border-b border-gray-200 p-4">
          <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-3">
            <div>
              <h2 className="text-xl font-bold text-gray-800">
                Message History
              </h2>
              {receiverInfo && (
                <div className="flex items-center mt-2 text-gray-600">
                  <FaUser className="mr-2" />
                  <span className="font-medium">
                    {receiverInfo.firstName} {receiverInfo.lastName}
                  </span>
                  <span className="mx-2">•</span>
                  <span>{receiverInfo.contactNumber}</span>
                </div>
              )}
            </div>
            
            {/* Stats */}
            <div className="flex space-x-4">
              <div className="text-center">
                <div className="text-sm text-gray-500">Total</div>
                <div className="text-lg font-semibold">{stats.total}</div>
              </div>
              <div className="text-center">
                <div className="text-sm text-gray-500">Sent</div>
                <div className="text-lg font-semibold text-green-600">{stats.sent}</div>
              </div>
              <div className="text-center">
                <div className="text-sm text-gray-500">Failed</div>
                <div className="text-lg font-semibold text-red-600">{stats.failed}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Messages */}
        <div className="p-4 max-h-[60vh] overflow-y-auto">
          <div className="space-y-4">
            {history.map((msg, index) => {
              const { date, time } = formatDate(msg.sent_at);
              const isBulk = msg.source === "bulk" || msg.source === "bulk_message";
              const isSuccess = msg.status === "sent";
              
              return (
                <div
                  key={msg.id || index}
                  className={`p-3 rounded-lg shadow-sm border-l-4 ${
                    isBulk 
                      ? "border-l-blue-500 bg-blue-50" 
                      : "border-l-purple-500 bg-purple-50"
                  } transition-all hover:shadow-md`}
                >
                  {/* Header */}
                  <div className="flex justify-between items-center mb-2">
                    <div className="flex items-center">
                      {isBulk ? (
                        <FaEnvelope className="text-blue-600 mr-2" />
                      ) : (
                        <FaRegEnvelope className="text-purple-600 mr-2" />
                      )}
                      <span className="font-medium text-gray-800">
                        {isBulk ? "Bulk SMS" : "Individual SMS"}
                      </span>
                      {msg.template_name && (
                        <span className="ml-2 px-2 py-0.5 bg-gray-200 text-gray-700 rounded-full text-xs">
                          {msg.template_name}
                        </span>
                      )}
                      {msg.sms_mask && (
                        <span className="ml-2 px-2 py-0.5 bg-gray-200 text-gray-700 rounded-full text-xs">
                          {msg.sms_mask}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center">
                      {isSuccess ? (
                        <FaCheckCircle className="text-green-500 mr-1" />
                      ) : (
                        <FaTimesCircle className="text-red-500 mr-1" />
                      )}
                      <span className={`text-sm ${isSuccess ? "text-green-600" : "text-red-600"}`}>
                        {msg.status}
                      </span>
                    </div>
                  </div>
                  
                  {/* Message content */}
                  <div className="bg-white p-3 rounded border border-gray-200 my-2">
                    <p className="text-gray-800 whitespace-pre-line">
                      {msg.message_content}
                    </p>
                  </div>
                  
                  {/* Footer */}
                  <div className="flex justify-between items-center text-xs text-gray-500 mt-2">
                    <div className="flex items-center">
                      <FaClock className="mr-1" />
                      <span>{date}</span>
                      <span className="mx-1">•</span>
                      <span>{time}</span>
                    </div>
                    {msg.contact_number && (
                      <div>
                        To: {msg.contact_number}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // Default: show summary preview
  return (
    <div className="p-2">
      {!compact && (
        <div className="mb-4">
          {renderHeader ? (
            renderHeader()
          ) : (
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-bold text-gray-800">{title}</h2>
              <div className="flex space-x-3">
                <div className="text-center">
                  <div className="text-xs text-gray-500">Total</div>
                  <div className="text-sm font-semibold">{stats.total}</div>
                </div>
                <div className="text-center">
                  <div className="text-xs text-gray-500">Success</div>
                  <div className="text-sm font-semibold text-green-600">{stats.sent}</div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      <div className="space-y-3">
        {history.map((msg, index) => {
          const { date, time } = formatDate(msg.sent_at);
          const isBulk = msg.source === "bulk" || msg.source === "bulk_message";
          const isSuccess = msg.status === "sent";
          
          return (
            <div
              key={msg.id || index}
              className={`p-3 rounded-lg shadow-sm border-l-4 ${
                isBulk 
                  ? "border-l-blue-500 bg-white" 
                  : "border-l-purple-500 bg-white"
              }`}
            >
              <div className="flex justify-between items-center mb-1">
                <div className="flex items-center">
                  {isBulk ? (
                    <FaEnvelope className="text-blue-500 mr-1" />
                  ) : (
                    <FaRegEnvelope className="text-purple-500 mr-1" />
                  )}
                  <span className="text-sm font-medium text-gray-700">
                    {isBulk ? "Bulk" : "Individual"}
                  </span>
                </div>
                <span className="text-xs text-gray-500">{date} • {time}</span>
              </div>
              
              <div className="text-gray-800 text-sm my-1 line-clamp-2">
                {msg.message_content}
              </div>
              
              <div className="flex justify-between items-center text-xs mt-1">
                <span className="text-gray-600">
                  {msg.first_name} {msg.last_name} • {msg.contact_number}
                </span>
                <span className={`${isSuccess ? "text-green-600" : "text-red-600"}`}>
                  {msg.status}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default HistoryPage;
