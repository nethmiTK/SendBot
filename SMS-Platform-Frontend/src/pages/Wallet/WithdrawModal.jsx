import React, { useState, useEffect } from "react";
import toast from "react-hot-toast";

const WithdrawModal = ({ open, onClose, onSuccess, currentBalance }) => {
  const [amount, setAmount] = useState("");
  const [isValid, setIsValid] = useState(false);

  useEffect(() => {
    const num = parseFloat(amount);
    setIsValid(num > 0 && num <= currentBalance);
  }, [amount, currentBalance]);

  const handleWithdraw = () => {
    const num = parseFloat(amount);
    if (!isValid) {
      if (num > currentBalance) {
        toast.error("Insufficient balance");
      } else {
        toast.error("Please enter a valid amount");
      }
      return;
    }
    onSuccess(num);
    toast.success(`Withdrawn LKR ${num.toFixed(2)} successfully`);
    onClose();
    setAmount("");
  };

  const handleClose = () => {
    onClose();
    setAmount("");
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="withdraw-modal-title"
    >
      <div className="bg-white rounded-lg p-6 w-full max-w-sm shadow-lg border border-purple-300">
        <h2 id="withdraw-modal-title" className="text-lg font-bold text-purple-700 mb-4">
          Withdraw Funds
        </h2>
        <input
          type="number"
          min="0"
          step="0.01"
          placeholder={`Enter amount (Max: LKR ${currentBalance.toLocaleString()})`}
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          className="w-full mb-3 border border-purple-300 p-2 rounded focus:outline-none focus:ring-2 focus:ring-purple-500"
        />
        <div className="flex justify-end gap-2 mt-4">
          <button onClick={handleClose} className="px-4 py-2 rounded bg-gray-200 hover:bg-gray-300">
            Cancel
          </button>
          <button
            onClick={handleWithdraw}
            disabled={!isValid}
            className={`px-4 py-2 text-white rounded ${
              isValid ? "bg-purple-600 hover:bg-purple-700" : "bg-purple-300 cursor-not-allowed"
            }`}
          >
            Withdraw
          </button>
        </div>
      </div>
    </div>
  );
};

export default WithdrawModal;
