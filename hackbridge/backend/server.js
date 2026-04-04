const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const cron = require('node-cron');
require('dotenv').config();

const app = express();

// ── SECURITY MIDDLEWARE ──────────────────────────────
app.use(helmet());
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:3000',
  credentials: true,
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Rate limiting: 100 requests per 15 minutes per IP
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: { success: false, message: 'Too many requests, please try again later.' }
});
app.use('/api', limiter);

// Logging in development
if (process.env.NODE_ENV === 'development') app.use(morgan('dev'));

// ── ROUTES ───────────────────────────────────────────
app.use('/api/auth',         require('./routes/auth'));
app.use('/api/events',       require('./routes/events'));
app.use('/api/registrations',require('./routes/registrations'));
app.use('/api/certificates', require('./routes/certificates'));
app.use('/api/teams',        require('./routes/teams'));
app.use('/api/resources',    require('./routes/resources'));
app.use('/api/admin',        require('./routes/admin'));
app.use('/api/notifications',require('./routes/notifications'));
app.use('/api/portfolio',    require('./routes/portfolio'));

// ── HEALTH CHECK ─────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'HackBridge API is running 🚀', env: process.env.NODE_ENV });
});

// ── 404 HANDLER ──────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ success: false, message: `Route ${req.originalUrl} not found` });
});

// ── GLOBAL ERROR HANDLER ─────────────────────────────
app.use((err, req, res, next) => {
  console.error('❌ Error:', err.stack);
  res.status(err.statusCode || 500).json({
    success: false,
    message: err.message || 'Internal Server Error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
});

// ── DATABASE CONNECTION ───────────────────────────────
mongoose.connect(process.env.MONGO_URI)
  .then(() => {
    console.log('✅ MongoDB connected:', process.env.MONGO_URI);

    // ── CRON JOBS ───────────────────────────────────────
    // Run every day at 8:00 AM — check certificate deadlines
    cron.schedule('0 8 * * *', async () => {
      console.log('⏰ Running daily deadline check cron...');
      const { checkDeadlines } = require('./utils/mailer');
      await checkDeadlines();
    });

    // Run every hour — mark incomplete if deadline passed
    cron.schedule('0 * * * *', async () => {
      const Registration = require('./models/Registration');
      const now = new Date();
      await Registration.updateMany(
        { certificateDeadline: { $lt: now }, certificateStatus: 'not_uploaded', attendance: 'attended' },
        { attendance: 'incomplete' }
      );
    });

    const PORT = process.env.PORT || 5000;
    app.listen(PORT, () => {
      console.log(`🚀 HackBridge server running on port ${PORT}`);
      console.log(`📡 API: http://localhost:${PORT}/api/health`);
    });
  })
  .catch(err => {
    console.error('❌ MongoDB connection failed:', err.message);
    process.exit(1);
  });

module.exports = app;
