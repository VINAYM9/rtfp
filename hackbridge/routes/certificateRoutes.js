const express = require('express');
const router = express.Router();
const {
  uploadCertificate, getMyCertificates,
  getAuditQueue, approveCertificate, rejectCertificate
} = require('../controllers/certificateController');
const { protect, adminOnly } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');

router.post('/upload',        protect, upload.single('certificate'), uploadCertificate);
router.get('/my',             protect, getMyCertificates);
router.get('/audit',          protect, adminOnly, getAuditQueue);
router.put('/:id/approve',    protect, adminOnly, approveCertificate);
router.put('/:id/reject',     protect, adminOnly, rejectCertificate);

module.exports = router;
