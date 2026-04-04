const express = require('express');
const router = express.Router();
const { getEvents, getRecommended, getEvent, createEvent, updateEvent, deleteEvent, reviewEvent } = require('../controllers/eventController');
const { protect, authorize } = require('../middleware/auth');

router.get('/',              getEvents);
router.get('/recommended',   protect, getRecommended);
router.get('/:id',           protect, getEvent);
router.post('/',             protect, authorize('organizer','admin'), createEvent);
router.put('/:id',           protect, authorize('organizer','admin'), updateEvent);
router.delete('/:id',        protect, authorize('organizer','admin'), deleteEvent);
router.post('/:id/review',   protect, authorize('student'), reviewEvent);

module.exports = router;
