const express = require('express');
const router = express.Router();
const { protect, adminOnly } = require('../middleware/authMiddleware');
const {
  getDashboardStats, getAllStudents, sendAlert,
  getHallOfFame, approveHallOfFame, getReviewAnalysis
} = require('../controllers/adminController');

router.use(protect, adminOnly);  // All admin routes require admin role

router.get('/dashboard',                getDashboardStats);
router.get('/students',                 getAllStudents);
router.post('/send-alert',              sendAlert);
router.get('/hall-of-fame',             getHallOfFame);
router.put('/hall-of-fame/:id/approve', approveHallOfFame);
router.get('/review-analysis',          getReviewAnalysis);

module.exports = router;
