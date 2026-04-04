// ─── routes/registrationRoutes.js ────────────────
const express = require('express');
const router = express.Router();
const { registerForEvent, getMyRegistrations, cancelRegistration, getEventRegistrations }
  = require('../controllers/registrationController');
const { protect, staffOnly } = require('../middleware/authMiddleware');

router.post('/',                      protect, registerForEvent);
router.get('/my',                     protect, getMyRegistrations);
router.delete('/:id',                 protect, cancelRegistration);
router.get('/event/:eventId',         protect, staffOnly, getEventRegistrations);

module.exports = router;
