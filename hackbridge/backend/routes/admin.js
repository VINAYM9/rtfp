const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const {
  getDashboard, getAnalytics, getAllStudents, getStudentDetail,
  addToHallOfFame, getHallOfFame, getReviewAnalysis, sendBulkAlert
} = require('../controllers/adminController');

// All admin routes require admin role
router.use(protect, authorize('admin'));

router.get('/dashboard',         getDashboard);
router.get('/analytics',         getAnalytics);
router.get('/students',          getAllStudents);
router.get('/students/:id',      getStudentDetail);
router.get('/hall-of-fame',      getHallOfFame);
router.post('/hall-of-fame',     addToHallOfFame);
router.get('/review-analysis',   getReviewAnalysis);
router.post('/send-alert',       sendBulkAlert);

module.exports = router;
