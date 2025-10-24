import React, { useEffect, useState } from "react";
import { usePageTitle } from "../../context/PageTitleContext";
import CustomTable from "../../component/common/CustomTable";
import Pagination from "../../component/common/Pagination";
import axiosClient from "../axioClient";
import { PieChart, Pie, Cell, Tooltip, Legend } from "recharts";
import { motion } from "framer-motion";
import { FaEye, FaEdit, FaTrash } from "react-icons/fa";
import ViewMaskModal from "../Masks/ViewMaskModal";

function Dashboard() {
  const [masks, setMasks] = useState([]);
  const [loadingMasks, setLoadingMasks] = useState(false);
  const [balance, setBalance] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [loadingWallet, setLoadingWallet] = useState(false);
  const [activeWalletTab, setActiveWalletTab] = useState("masks");
  const [isTopUpModalOpen, setIsTopUpModalOpen] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState({
    text: "",
    type: "",
  });
  const [viewMask, setViewMask] = useState(null);

  // Wallet pagination
  const [transactionCurrentPage, setTransactionCurrentPage] = useState(1);
  const [transactionItemsPerPage, setTransactionItemsPerPage] = useState(5);

  // Mask pagination
  const [maskCurrentPage, setMaskCurrentPage] = useState(1);
  const [maskItemsPerPage, setMaskItemsPerPage] = useState(5);

  const { setTitle } = usePageTitle();
  const token = localStorage.getItem("token");

  useEffect(() => setTitle("Dashboard"), [setTitle]);

  useEffect(() => {
    fetchMasks();
    fetchBalance();
    fetchTransactions();
  }, []);

  useEffect(() => {
    if (feedbackMessage.text) {
      const timer = setTimeout(
        () => setFeedbackMessage({ text: "", type: "" }),
        5000
      );
      return () => clearTimeout(timer);
    }
  }, [feedbackMessage]);

  const fetchMasks = async () => {
    try {
      setLoadingMasks(true);
      const res = await axiosClient.get("/masks", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setMasks(res.data);
    } catch (error) {
      console.error("Failed to fetch masks:", error);
    } finally {
      setLoadingMasks(false);
    }
  };

  const fetchBalance = async () => {
    try {
      const res = await axiosClient.get("/api/wallet/balance", {
        headers: { Authorization: `Bearer ${token}` },
      });
      // Ensure balance is a number, default to 0 if not
      setBalance(parseFloat(res.data.balance) || 0);
    } catch (error) {
      console.error("Failed to fetch balance:", error);
      setBalance(0); // Set to 0 on error
    }
  };

  const fetchTransactions = async () => {
    try {
      setLoadingWallet(true);
      const res = await axiosClient.get("/api/wallet/history", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setTransactions(res.data);
    } catch (error) {
      console.error("Failed to fetch transactions:", error);
      setTransactions([]);
    } finally {
      setLoadingWallet(false);
    }
  };

  const handleTopUpSubmit = async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    try {
      await axiosClient.post("/api/wallet/topup", formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "multipart/form-data",
        },
      });
      setFeedbackMessage({
        text: "Top-up request submitted successfully!",
        type: "success",
      });
      setIsTopUpModalOpen(false);
      fetchBalance();
      fetchTransactions();
    } catch (error) {
      console.error("Top-up failed:", error);
      setFeedbackMessage({
        text: "Failed to submit top-up request.",
        type: "error",
      });
    }
  };

  // Mask counts for chart
  const maskStatusCounts = masks.reduce(
    (acc, mask) => {
      acc[mask.status] = (acc[mask.status] || 0) + 1;
      return acc;
    },
    { pending: 0, accepted: 0, active: 0, inactive: 0 }
  );

  const maskPieData = Object.keys(maskStatusCounts).map((status) => ({
    name: status,
    value: maskStatusCounts[status],
  }));
  const maskColors = {
    pending: "#facc15",
    accepted: "#3b82f6",
    active: "#22c55e",
    inactive: "#ef4444",
  };

  // Top-up counts for chart
  const topUpStatusCounts = transactions.reduce(
    (acc, t) => {
      acc[t.status] = (acc[t.status] || 0) + 1;
      return acc;
    },
    { pending: 0, completed: 0, rejected: 0 }
  );
  const topUpPieData = Object.keys(topUpStatusCounts).map((status) => ({
    name: status,
    value: topUpStatusCounts[status],
  }));
  const topUpColors = {
    pending: "#facc15",
    completed: "#22c55e",
    rejected: "#ef4444",
  };

  // Wallet pagination logic
  const transactionIndexOfLast =
    transactionCurrentPage * transactionItemsPerPage;
  const transactionIndexOfFirst =
    transactionIndexOfLast - transactionItemsPerPage;
  const currentTransactions = transactions.slice(
    transactionIndexOfFirst,
    transactionIndexOfLast
  );
  const totalTransactionPages = Math.ceil(
    transactions.length / transactionItemsPerPage
  );

  // Mask pagination logic
  const maskIndexOfLast = maskCurrentPage * maskItemsPerPage;
  const maskIndexOfFirst = maskIndexOfLast - maskItemsPerPage;
  const currentMasks = masks.slice(maskIndexOfFirst, maskIndexOfLast);
  const totalMaskPages = Math.ceil(masks.length / maskItemsPerPage);

  // Wallet columns
  const transactionColumns = [
    { header: "Date", accessor: "date" },
    {
      header: "Amount",
      render: (row) => (
        <span
          className={`font-semibold ${
            row.amount > 0 ? "text-green-600" : "text-red-600"
          }`}
        >
          {row.amount > 0
            ? `+Rs. ${row.amount}`
            : `-Rs. ${Math.abs(row.amount)}`}
        </span>
      ),
    },
    {
      header: "Status",
      render: (row) => (
        <span
          className={`capitalize font-semibold ${
            row.status === "completed"
              ? "text-green-600"
              : row.status === "pending"
              ? "text-yellow-500"
              : "text-red-500"
          }`}
        >
          {row.status}
        </span>
      ),
    },
    { header: "Description", accessor: "description" },
  ];

  // Mask columns
  const maskColumns = [
    { header: "No", render: (_row, index) => maskIndexOfFirst + index + 1 },
    { header: "Mask", accessor: "sms_mask" },
    { header: "Company", accessor: "company_name" },
    {
      header: "Status",
      render: (row) => (
        <span
          className={`capitalize font-semibold ${
            row.status === "accepted"
              ? "text-blue-600"
              : row.status === "pending"
              ? "text-yellow-500"
              : row.status === "active"
              ? "text-green-500"
              : row.status === "inactive"
              ? "text-red-500"
              : "text-gray-500"
          }`}
        >
          {row.status}
        </span>
      ),
    },
    {
      header: "Actions",
      render: (row) => (
        <div className="space-x-3 text-lg">
          <button
            onClick={() => setViewMask(row)}
            className="text-purple-600 hover:scale-110"
          >
            <FaEye size={15} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="bg-gray-100 min-h-screen p-4">
      {feedbackMessage.text && (
        <div
          className={`fixed top-4 right-4 p-4 rounded-lg shadow-md z-50 ${
            feedbackMessage.type === "success"
              ? "bg-green-100 text-green-700"
              : "bg-red-100 text-red-700"
          }`}
        >
          {feedbackMessage.text}
        </div>
      )}

      {/* Top Mask Status Cards */}
      <div className="font-semibold text-xl pb-4">Mask Status</div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {Object.keys(maskStatusCounts).map((status) => (
          <motion.div
            key={status}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="bg-white rounded-lg shadow p-4 flex flex-col items-center justify-center"
            style={{ borderTop: `4px solid ${maskColors[status]}` }}
          >
            <p className="capitalize text-gray-500">{status}</p>
            <p className="text-2xl font-bold">{maskStatusCounts[status]}</p>
          </motion.div>
        ))}
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Mask Chart */}
        <div className="bg-white rounded-lg shadow p-6 flex flex-col items-center">
          <h2 className="text-xl font-semibold mb-4 text-gray-700">
            Mask Status Distribution
          </h2>
          <PieChart width={300} height={300}>
            <Pie
              data={maskPieData}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              outerRadius={80}
              innerRadius={40}
              label
            >
              {maskPieData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={maskColors[entry.name]} />
              ))}
            </Pie>
            <Tooltip />
            <Legend />
          </PieChart>
        </div>

        {/* Top-up Chart */}
        <div className="bg-white rounded-lg shadow p-6 flex flex-col items-center gap-6">
          <h2 className="text-xl font-semibold mb-4 mt-4 text-gray-700">
            Top-up Status Distribution
          </h2>
          <PieChart width={300} height={300}>
            <Pie
              data={topUpPieData}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              outerRadius={80}
              innerRadius={40}
              label
            >
              {topUpPieData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={topUpColors[entry.name]} />
              ))}
            </Pie>
            <Tooltip />
            <Legend />
          </PieChart>
        </div>
      </div>

      {/* Bottom Section Tabs */}
      <div className="bg-white rounded-lg shadow p-6 flex flex-col mt-6">
        <div className="flex justify-between pb-4">
          <div>
  <h2 className="text-xl font-semibold mb-2 text-gray-700">
    Wallet Balance
  </h2>
  <p className="text-3xl font-bold text-green-600">
    {balance !== null && balance !== undefined && !isNaN(balance)
      ? `Rs. ${Number(balance).toFixed(2)}`
      : "Loading..."}
  </p>
</div>

          <div className="flex justify-end mb-4 space-x-2">
            <button
              onClick={() => setActiveWalletTab("masks")}
              className={`px-4 py-2 font-semibold rounded-t-md border-b-2 ${
                activeWalletTab === "masks"
                  ? "border-purple-500 bg-purple-50"
                  : "border-transparent bg-gray-100 hover:bg-gray-200"
              }`}
            >
              Masks
            </button>
            <button
              onClick={() => setActiveWalletTab("history")}
              className={`px-4 py-2 font-semibold rounded-t-md border-b-2 ${
                activeWalletTab === "history"
                  ? "border-purple-500 bg-purple-50"
                  : "border-transparent bg-gray-100 hover:bg-gray-200"
              }`}
            >
              History
            </button>

            <button
              onClick={() => setIsTopUpModalOpen(true)}
              className="px-4 py-2 font-semibold rounded-md bg-purple-600 text-white hover:bg-purple-700 transition"
            >
              Top-up
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-auto">
          {activeWalletTab === "history" ? (
            loadingWallet ? (
              <p>Loading transactions...</p>
            ) : (
              <>
                <CustomTable
                  columns={transactionColumns}
                  data={currentTransactions}
                />
                <div className="mt-4">
                  <Pagination
                    currentPage={transactionCurrentPage}
                    totalPages={totalTransactionPages}
                    totalItems={transactions.length}
                    itemsPerPage={transactionItemsPerPage}
                    onItemsPerPageChange={(count) => {
                      setTransactionItemsPerPage(count);
                      setTransactionCurrentPage(1);
                    }}
                    onPageChange={setTransactionCurrentPage}
                  />
                </div>
              </>
            )
          ) : activeWalletTab === "masks" ? (
            loadingMasks ? (
              <p>Loading masks...</p>
            ) : (
              <>
                <CustomTable columns={maskColumns} data={currentMasks} />
                <div className="mt-4">
                  <Pagination
                    currentPage={maskCurrentPage}
                    totalPages={totalMaskPages}
                    totalItems={masks.length}
                    itemsPerPage={maskItemsPerPage}
                    onItemsPerPageChange={(num) => {
                      setMaskItemsPerPage(num);
                      setMaskCurrentPage(1);
                    }}
                    onPageChange={setMaskCurrentPage}
                  />
                </div>
              </>
            )
          ) : null}
        </div>
      </div>

      <ViewMaskModal mask={viewMask} onClose={() => setViewMask(null)} />

      {/* Top-up Modal */}
      {isTopUpModalOpen && (
        <div
          className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50 z-50 p-4"
          onClick={() => setIsTopUpModalOpen(false)}
        >
          <div
            className="bg-white rounded-xl border border-gray-200 shadow-md p-6 relative w-full max-w-sm"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold">Request Wallet Top-up</h3>
              <button
                onClick={() => setIsTopUpModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                ✕
              </button>
            </div>

            <form className="space-y-4" onSubmit={handleTopUpSubmit}>
              <div>
                <label className="block text-sm font-medium mb-1">
                  Amount *
                </label>
                <input
                  type="number"
                  name="amount"
                  placeholder="Enter amount"
                  required
                  className="w-full border border-purple-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-purple-400"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">
                  Reason *
                </label>
                <textarea
                  name="reason"
                  rows="3"
                  placeholder="Top-up reason..."
                  required
                  className="w-full border border-purple-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-purple-400"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">
                  Proof of Payment (PDF/Image) *
                </label>
                <input
                  type="file"
                  name="proof"
                  accept=".pdf,image/*"
                  required
                  className="w-full border border-purple-300 rounded-md px-3 py-2"
                />
              </div>
              <button
                type="submit"
                className="w-full bg-purple-600 hover:bg-purple-700 text-white font-medium py-2 px-4 rounded-md transition"
              >
                Submit Top-up
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Dashboard;
