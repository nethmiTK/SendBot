import React, { useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import axiosClient from "../axioClient";
import jsPDF from "jspdf";

const RequestNewMaskForm = ({ onRequestSuccess }) => {
  const [formData, setFormData] = useState({
    sms_mask: "",
    company_name: "",
    business_reg_no: "",
    br_certificate: null,
  });

  const [loading, setLoading] = useState(false);
  const [pdfUrl, setPdfUrl] = useState(null);

  const handleChange = (e) => {
    const { name, value, files } = e.target;
    if (name === "br_certificate") {
      setFormData((prev) => ({
        ...prev,
        br_certificate: files[0],
      }));
    } else {
      setFormData((prev) => ({
        ...prev,
        [name]: value,
      }));
    }
  };

  // generatePdf function
  const generatePdf = (formData) => {
    const doc = new jsPDF();

    // Page 1 - Request Form
    doc.setFontSize(10);
    doc.text("This is a computer-generated document, and no signature is required.", 20, 15);
    doc.text(`Last updated on ${new Date().toLocaleDateString("en-GB")}`, 20, 22);

    doc.setFontSize(14);
    doc.setFont(undefined, "bold");
    doc.text("BULK SMS SENDER ID (NUMBER MASK) REQUEST FORM", 20, 35);

    // Company information
    doc.setFontSize(11);
    doc.setFont(undefined, "normal");

    // Company Name
    doc.rect(20, 45, 170, 8);
    doc.text("Name of the Company", 22, 51);

    doc.rect(20, 53, 170, 8);
    doc.setFont(undefined, "bold");
    doc.setTextColor(37, 99, 235); // blue-600
    doc.text(formData.company_name.toUpperCase(), 22, 59);

  
    doc.setFont(undefined, "normal");
    doc.setTextColor(0, 0, 0); 
    doc.rect(20, 65, 85, 8);
    doc.text("Account No./TK (If an existing Customer)", 22, 71);

    doc.rect(105, 65, 85, 8);
    doc.text("Sales Code / Virtual Number", 107, 71);

    doc.rect(20, 73, 85, 8);
    doc.text("", 22, 79);

    doc.rect(105, 73, 85, 8);
    doc.setTextColor(37, 99, 235); // blue-600
    doc.text(formData.business_reg_no, 107, 79);
    doc.setTextColor(0, 0, 0);

    // Table 
    const tableStartY = 95; 
    const rowHeight = 12;
    const numRows = 5;
    const headerHeight = 16; 

    // Outer border - increased width to accommodate wider declaration column
    doc.rect(20, tableStartY, 185, rowHeight * numRows + headerHeight);

    // Column lines 
    doc.line(30, tableStartY, 30, tableStartY + rowHeight * numRows + headerHeight); // No.
    doc.line(120, tableStartY, 120, tableStartY + rowHeight * numRows + headerHeight); // Required Sender ID
    doc.line(155, tableStartY, 155, tableStartY + rowHeight * numRows + headerHeight); // Billing
    doc.line(180, tableStartY + headerHeight, 180, tableStartY + rowHeight * numRows + headerHeight); // Declaration split

    // Header row
    doc.line(20, tableStartY + headerHeight, 205, tableStartY + headerHeight);
    doc.line(155, tableStartY + 8, 205, tableStartY + 8); // Sub-header in Declaration

    // Header text
    doc.setFontSize(9);
    doc.setFont(undefined, "bold");
    doc.text("No.", 22, tableStartY + 8);

    doc.text("Required Sender ID", 55, tableStartY + 5);
    doc.text("(Max. 11 characters)", 52, tableStartY + 10);

    doc.text("Billing Number", 128, tableStartY + 5);
    doc.text("(MSISDN)", 132, tableStartY + 10);

    // declaration header with proper spacing and positioning
    doc.text("Declaration of Sender ID used for:", 157, tableStartY + 5);
    doc.setFontSize(8); // Smaller font for sub-headers
    doc.text("Promotional", 160, tableStartY + 12);
    doc.text("SMS Only", 163, tableStartY + 15);
    doc.text("Transactional", 185, tableStartY + 12);
    doc.text("SMS Only", 188, tableStartY + 15);

    // Rows
    doc.setFontSize(9);
    doc.setFont(undefined, "normal");
    for (let i = 0; i < numRows; i++) {
      const rowY = tableStartY + headerHeight + i * rowHeight;

      // Row separator
      doc.line(20, rowY + rowHeight, 205, rowY + rowHeight);

      // Row number
      doc.text((i + 1).toString(), 24, rowY + 8);

      // Character boxes
      const charBoxStartX = 30;
      const charBoxWidth = (120 - 30) / 11;
      for (let j = 0; j < 11; j++) {
        doc.rect(charBoxStartX + j * charBoxWidth, rowY, charBoxWidth, rowHeight);
      }

      

      // Don't fill SMS mask automatically - leave boxes empty

      // Billing box
      doc.rect(120, rowY, 35, rowHeight);

      // Checkboxes 
      doc.rect(168, rowY + 4, 4, 4); // Promotional
      doc.rect(193, rowY + 4, 4, 4); // Transactional
    }

    // Important Notes 
    const importantY = tableStartY + rowHeight * numRows + headerHeight + 10;
    doc.setFontSize(10);
    doc.setFont(undefined, "bold");
    doc.text("Important:", 20, importantY);

    doc.setFont(undefined, "normal");
    doc.setFontSize(9);

    const notes = [
      "1. A sender ID/Number Mask can be used for either promotional SMS or Transactional SMS and cannot be used for",
      "   both types of messages.",
      "2. Levy will be charged for all messages originating from Sender IDs/ Number Mask(s) used for promotional SMS.",
      "3. Hutch shall not take any responsibility for any wrongful declaration under the abovementioned Bulk SMS Sender",
      "   ID (Number Mask) Request Form by the Company.",
      "4. This document should be read along with the enclosed Annexure I (General Terms).",
      "……………………………………………………………………",
      "Authorized Signatory",
      "Signature & Company Rubber Stamp",
    ];

    let noteY = importantY + 8;
    notes.forEach((note) => {
      doc.text(note, 20, noteY);
      noteY += 4;
    });

    // Page 2 - Annexure
    doc.addPage();
    doc.setFontSize(10);
    doc.text("This is a computer-generated document, and no signature is required.", 20, 15);
    doc.text(`Last updated on ${new Date().toLocaleDateString("en-GB")}`, 20, 22);

    doc.setFontSize(16);
    doc.setFont(undefined, "bold");
    doc.text("Annexure I", 20, 35);
    doc.text("General Terms", 20, 45);

    doc.setFontSize(11);
    doc.setFont(undefined, "normal");

    const generalTermsText = [
      "Bulk SMS provided by Hutchison Telecommunications Lanka (Private) Limited (Hutch).",
      "",
      "Hutch's Bulk SMS system is capable of configuring a sender ID/number mask for either Transactional SMS or",
      "Promotional SMS.",
      "",
      "You hereby agree and acknowledge that;",
      "",
      "(i) a levy on short message services (the levy) was imposed on the bulk advertisements sent through short",
      "    message (SMS) services with effect from 1 Jan 2019 under part XIII of the Finance Act No. 35 of 2018 and",
      "    regulations published in the Extraordinary Gazette No. 2104/16 dated 31 December 2018 to mobile",
      "    operators;",
      "",
      "(ii) the levy was imposed under the amendment of the Finance Act. No. 35 of 2018, certified on 13 December",
      "     2023 to fixed operators as well;",
      "",
      "(iii) the levy shall be paid by the advertiser who intends to advertise through SMS in respect of which the",
      "      levy is charged, to the respective mobile telephone operators who provide the SMS Service, currently at",
      "      the rate of 25 cents (Rs. 0.25) per SMS (subject to change);",
      "",
      "(iv) the levy paid to the mobile operators by the advertiser does not form part of the revenue of operators",
      "     and the operators shall remit the levy to the Telecommunication Regulatory Commission of Sri Lanka;",
      "",
      "(v) the same sender ID/ number mask cannot be used for both types of messages also each promotional",
      "    message should carry an opt-out option to enable the customers to conveniently discontinue receipt of",
      "    promotional messages and the opt-out facility should be free of cost to the customer;",
      "",
      "(vi) the said sender ID/number mask should relate to your business, or as authorized by a relevant business",
      "     entity that has granted permission to send the promotional/alert on its behalf by using the Bulk SMS",
      "     portal provided by Hutch;",
      "",
      "(vii) promotional messages will be blocked from 8.00 p.m. in the evening till 8.00 a.m. on the following day",
      "      as regulated by TRCSL;",
      "",
      "(viii) the advertiser shall be responsible for declaring/indicating the sender ID/number mask aligned with the",
      "       right category (either transactional or promotional SMS) on the Bulk SMS Sender ID (Number Mask)",
      "       Registration Form; and",
      "",
      "(ix) Hutch shall not take any responsibility for any wrongful declaration under the abovementioned Bulk",
      "     SMS Sender ID (Number Mask) Registration Form.",
    ];

    let yPos = 58;
    generalTermsText.forEach((line) => {
      doc.text(line, 20, yPos);
      yPos += 5;
    });

    return doc.output("blob");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.br_certificate) {
      toast.error("Please upload the BR certificate.");
      return;
    }

    try {
      setLoading(true);

      const payload = new FormData();
      payload.append("sms_mask", formData.sms_mask);
      payload.append("company_name", formData.company_name);
      payload.append("business_reg_no", formData.business_reg_no);
      payload.append("br_certificate", formData.br_certificate);

      await axiosClient.post("/masks", payload, {
        headers: {
          "Content-Type": "multipart/form-data",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });

      toast.success("Mask request submitted successfully");

      const pdfBlob = generatePdf(formData);
      setPdfUrl(URL.createObjectURL(pdfBlob));

      if (onRequestSuccess) onRequestSuccess();

      setFormData({
        sms_mask: "",
        company_name: "",
        business_reg_no: "",
        br_certificate: null,
      });
    } catch (error) {
      console.error(error);
      toast.error(error?.response?.data?.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block font-medium mb-1">SMS Mask</label>
        <input
          type="text"
          name="sms_mask"
          value={formData.sms_mask}
          onChange={handleChange}
          required
          className="w-full border px-3 py-2 rounded"
        />
      </div>

      <div>
        <label className="block font-medium mb-1">Company Name</label>
        <input
          type="text"
          name="company_name"
          value={formData.company_name}
          onChange={handleChange}
          required
          className="w-full border px-3 py-2 rounded"
        />
      </div>

      <div>
        <label className="block font-medium mb-1">Business Reg. No</label>
        <input
          type="text"
          name="business_reg_no"
          value={formData.business_reg_no}
          onChange={handleChange}
          required
          className="w-full border px-3 py-2 rounded"
        />
      </div>

      <div>
        <label className="block font-medium mb-1">BR Certificate</label>
        <input
          type="file"
          name="br_certificate"
          accept=".pdf,.jpg,.jpeg,.png"
          onChange={handleChange}
          required
          className="w-full border px-3 py-2 rounded"
        />
      </div>
      <div className="flex justify-end mb-4 space-x-4">
        {pdfUrl && (
        <a
          href={pdfUrl}
          download="mask_request.pdf"
          className="bg-purple-500 text-white px-4 py-2 rounded hover:bg-purple-600 transition inline-block"
        >
          Download Generated PDF
        </a>
      )}

      <button
        type="submit"
        disabled={loading}
        className="bg-purple-600 text-white px-6 py-2 rounded hover:bg-purple-700 transition"
      >
        {loading ? "Submitting..." : "Submit Request"}
      </button>
      </div>

      
    </form>
  );
};

export default RequestNewMaskForm;