const express = require('express');
const router = express.Router();
const {
  getEvents, getRecommended, getEventById,
  createEvent, updateEvent, deleteEvent, addReview
} = require('../controllers/eventController');
const { protect, staffOnly, adminOnly } = require('../middleware/authMiddleware');

router.get('/',               getEvents);
router.get('/recommended',    protect, getRecommended);
router.get('/:id',            getEventById);
router.post('/',              protect, staffOnly, createEvent);
router.put('/:id',            protect, staffOnly, updateEvent);
router.delete('/:id',         protect, adminOnly, deleteEvent);
router.post('/:id/review',    protect, addReview);

module.exports = router;
