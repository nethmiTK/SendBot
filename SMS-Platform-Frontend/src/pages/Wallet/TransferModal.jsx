import React, { useState, useEffect } from "react";
import toast from "react-hot-toast";

const TransferModal = ({ open, onClose, onTransfer, currentBalance }) => {
  const [amount, setAmount] = useState("");
  const [recipient, setRecipient] = useState("");
  const [isValid, setIsValid] = useState(false);

  useEffect(() => {
    const num = parseFloat(amount);
    setIsValid(recipient.trim() !== "" && num > 0 && num <= currentBalance);
  }, [amount, recipient, currentBalance]);

  const handleTransfer = () => {
    if (!isValid) {
      toast.error("Fill all fields with valid data");
      return;
    }
    const num = parseFloat(amount);
    onTransfer(num, recipient.trim());
    toast.success(`Transferred LKR ${num.toFixed(2)} to ${recipient.trim()}`);
    onClose();
    setAmount("");
    setRecipient("");
  };

  const handleClose = () => {
    onClose();
    setAmount("");
    setRecipient("");
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="transfer-modal-title"
    >
      <div className="bg-white rounded-lg p-6 w-full max-w-sm shadow-lg border border-purple-300">
        <h2 id="transfer-modal-title" className="text-lg font-bold text-purple-700 mb-4">
          Transfer Funds
        </h2>
        <input
          type="text"
          placeholder="Recipient name or ID"
          value={recipient}
          onChange={(e) => setRecipient(e.target.value)}
          className="w-full mb-3 border border-purple-300 p-2 rounded focus:outline-none focus:ring-2 focus:ring-purple-500"
        />
        <input
          type="number"
          min="0"
          step="0.01"
          placeholder="Enter amount"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          className="w-full border border-purple-300 p-2 rounded focus:outline-none focus:ring-2 focus:ring-purple-500"
        />
        <div className="flex justify-end gap-2 mt-4">
          <button onClick={handleClose} className="px-4 py-2 rounded bg-gray-200 hover:bg-gray-300">
            Cancel
          </button>
          <button
            onClick={handleTransfer}
            disabled={!isValid}
            className={`px-4 py-2 text-white rounded ${
              isValid ? "bg-purple-600 hover:bg-purple-700" : "bg-purple-300 cursor-not-allowed"
            }`}
          >
            Transfer
          </button>
        </div>
      </div>
    </div>
  );
};

export default TransferModal;
