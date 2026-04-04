// ── registrations.js ─────────────────────────────────
const express = require('express');
const regRouter = express.Router();
const { registerForEvent, getMyRegistrations, cancelRegistration } = require('../controllers/registrationController');
const { protect, authorize } = require('../middleware/auth');

regRouter.post('/:eventId',     protect, authorize('student'), registerForEvent);
regRouter.get('/my',            protect, authorize('student'), getMyRegistrations);
regRouter.delete('/:eventId',   protect, authorize('student'), cancelRegistration);

module.exports = regRouter;
