
import React, { useEffect, useState } from "react";
import axios from "axios";
import axiosClient from "../axioClient";

const HistoryPage = ({ receiverId }) => {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    axiosClient
      .get(`/api/history/${receiverId}`)
      .then((res) => {
        setHistory(res.data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [receiverId]);

  if (loading)
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-purple-500"></div>
      </div>
    );

  if (history.length === 0) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="bg-white shadow-lg rounded-lg px-8 py-6 text-center border border-gray-200">
          <h2 className="text-xl font-semibold text-gray-700 mb-2">No Messages</h2>
          <p className="text-gray-500">No messages found for this customer.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 w-full max-w-3xl mx-auto">
      <h2 className="text-3xl font-extrabold mb-8 text-center text-purple-700 drop-shadow">Message History</h2>
      <div className="grid gap-6">
        {history.map((msg, idx) => {
          const date = msg.sent_at ? new Date(msg.sent_at) : new Date();
          return (
            <div
              key={idx}
              className="bg-gradient-to-r from-purple-50 to-blue-50 shadow-lg rounded-xl p-6 border border-gray-200 hover:scale-[1.02] transition-transform duration-200"
            >
              <div className="flex flex-col md:flex-row md:justify-between md:items-center mb-3 gap-2">
                <div className="flex items-center gap-2">
                  <span className="inline-block bg-purple-100 text-purple-700 px-3 py-1 rounded-full text-xs font-bold">
                    {date.toLocaleDateString()} • {date.toLocaleTimeString()}
                  </span>
                </div>
                <div className="text-base font-semibold text-gray-800">
                  {msg.customer_name}
                </div>
              </div>
              <div className="flex flex-col md:flex-row md:justify-between md:items-center mb-2 gap-2">
                <div className="text-sm text-gray-600">
                  <span className="font-medium">Contact:</span> {msg.contact_number}
                </div>
                {msg.status && (
                  <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold ${msg.status === "sent" ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>
                    {msg.status}
                  </span>
                )}
              </div>
              <div className="mt-2 text-gray-900 text-lg font-medium whitespace-pre-line">
                {msg.sms_content}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default HistoryPage;
