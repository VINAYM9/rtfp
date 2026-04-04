const express = require('express');
const router = express.Router();
const { uploadCertificate, getPendingCertificates, reviewCertificate } = require('../controllers/registrationController');
const { protect, authorize } = require('../middleware/auth');
const { upload } = require('../middleware/upload');

// Student uploads certificate
router.post('/upload/:registrationId', protect, authorize('student'), upload.single('certificate'), uploadCertificate);

// Admin views pending certificates
router.get('/pending',               protect, authorize('admin'), getPendingCertificates);

// Admin approves or rejects
router.put('/review/:regId',         protect, authorize('admin'), reviewCertificate);

module.exports = router;
