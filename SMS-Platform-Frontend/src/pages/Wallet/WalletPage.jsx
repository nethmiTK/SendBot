import React, { useState } from "react";
import { FaWallet } from "react-icons/fa";
import { MdHistory } from "react-icons/md";
import CustomTable from "../../component/common/CustomTable";
import Pagination from "../../component/common/Pagination";

const WalletPage = () => {
  const [activeTab, setActiveTab] = useState("balance");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(5);

  const walletBalance = 7500;

  const dummyTransactions = [
    { id: 1, date: "2023-08-01", amount: 500 },
    { id: 2, date: "2023-08-02", amount: 1000 },
    { id: 3, date: "2023-08-03", amount: 1500 },
    { id: 4, date: "2023-08-04", amount: 2000 },
    { id: 5, date: "2023-08-05", amount: 2500 },
    { id: 6, date: "2023-08-06", amount: 3000 },
    { id: 7, date: "2023-08-07", amount: 3500 },
    { id: 8, date: "2023-08-08", amount: 4000 },
    { id: 9, date: "2023-08-09", amount: 4500 },
    { id: 10, date: "2023-08-10", amount: 5000 },
  ];

  const totalItems = dummyTransactions.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage);
  const paginatedTransactions = dummyTransactions.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const columns = [
    { header: "Date", accessor: "date" },
    {
      header: "Description",
      accessor: "description",
      render: () => "Wallet Top-up",
    },
    {
      header: "Amount",
      accessor: "amount",
      render: (row) => (
        <span className="text-green-600 font-semibold">+ LKR {row.amount}</span>
      ),
      align: "right",
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 py-8" style={{ paddingTop: "12.5rem" }}>
      <h2 className="text-2xl font-bold mb-6"></h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Left Card: Wallet Info or Transactions */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-md p-6">
          {/* Tabs */}
          <div className="flex space-x-4 mb-4">
            <button
              className={`flex items-center space-x-2 px-4 py-2 rounded-lg font-medium transition ${
                activeTab === "balance"
                  ? "bg-purple-600 text-white"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              }`}
              onClick={() => setActiveTab("balance")}
            >
              <FaWallet />
              <span>Wallet Balance</span>
            </button>
            <button
              className={`flex items-center space-x-2 px-4 py-2 rounded-lg font-medium transition ${
                activeTab === "history"
                  ? "bg-purple-600 text-white"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              }`}
              onClick={() => setActiveTab("history")}
            >
              <MdHistory />
              <span>Transaction History</span>
            </button>
          </div>

          {/* Wallet Balance */}
          {activeTab === "balance" && (
            <div className="text-center mt-4">
              <h3 className="text-lg font-semibold text-gray-700 mb-2">
                Available Balance
              </h3>
              <p className="text-4xl font-bold text-purple-600">
                LKR {walletBalance}
              </p>
            </div>
          )}

          {/* Transaction Table */}
          {activeTab === "history" && (
            <>
              <div className="overflow-x-auto">
                <CustomTable columns={columns} data={paginatedTransactions} />
              </div>
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={(page) => setCurrentPage(page)}
                itemsPerPage={itemsPerPage}
                onItemsPerPageChange={(count) => {
                  setItemsPerPage(count);
                  setCurrentPage(1);
                }}
                totalItems={totalItems}
              />
            </>
          )}
        </div>

        {/* Right Card: Request Form */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-md p-6">
          <h3 className="text-lg font-semibold mb-4">Request Wallet Top-up</h3>
          <form className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">Amount *</label>
              <input
                type="number"
                placeholder="Enter amount"
                className="w-full border border-purple-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-purple-400"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Reason *</label>
              <textarea
                rows="3"
                placeholder="Top-up reason..."
                className="w-full border border-purple-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-purple-400"
              ></textarea>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">
                Proof of Payment (PDF/Image) *
              </label>
              <input
                type="file"
                accept=".pdf,image/*"
                className="w-full border border-purple-300 rounded-md px-3 py-2"
              />
            </div>

            <button
              type="submit"
              className="w-full bg-purple-600 hover:bg-purple-700 text-white font-medium py-2 px-4 rounded-md transition"
            >
              Submit Request
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default WalletPage;
