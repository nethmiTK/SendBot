// backend/routes/maskRoutes.js (example)

const express = require('express');
const router = express.Router();
const multer = require('multer');
const upload = multer({ dest: 'uploads/' });
const Mask = require('../models/Mask'); // Assuming you have a Mask model
const { generatePdf } = require('../utils/pdfGenerator'); // Utility to generate PDF

// Create mask request
router.post('/masks', upload.single('br_certificate'), async (req, res) => {
  try {
    const { sms_mask, company_name, business_reg_no } = req.body;
    const br_certificate = req.file.path; // Path to the uploaded file

    // 2. Generate PDF using a library (e.g., pdfkit, jspdf in Node)
    const pdfBuffer = await generatePdf({ sms_mask, company_name, business_reg_no });

    // 3. Save PDF to disk/cloud, get its URL
    // For this example, let's assume we save it locally
    const pdfPath = `uploads/mask_requests/${Date.now()}_mask_request.pdf`;
    fs.writeFileSync(pdfPath, pdfBuffer);

    // 4. Save mask record with mask_pdf_url
    const newMask = await Mask.create({
      sms_mask,
      company_name,
      business_reg_no,
      br_certificate,
      mask_pdf_url: pdfPath, // Save the PDF path/URL
    });

    res.status(201).json({
      message: 'Mask request created successfully',
      mask: newMask,
    });
  } catch (error) {
    console.error('Error creating mask request:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Get all masks (for admin or user dashboard)
router.get('/masks', async (req, res) => {
  try {
    const masks = await Mask.find(); // Fetch masks from the database
    res.json(masks);
  } catch (error) {
    console.error('Error fetching masks:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

module.exports = router;