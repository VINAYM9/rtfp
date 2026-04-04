const nodemailer = require('nodemailer');

// ── Transporter setup ─────────────────────────────
const createTransporter = () => nodemailer.createTransport({
  host: process.env.MAIL_HOST || 'smtp.gmail.com',
  port: parseInt(process.env.MAIL_PORT) || 587,
  secure: false,
  auth: {
    user: process.env.MAIL_USER,
    pass: process.env.MAIL_PASS
  }
});

// ── Shared email wrapper ──────────────────────────
const sendMail = async (to, subject, html) => {
  if (!process.env.MAIL_USER) {
    console.log(`[MAIL SKIPPED] To: ${to} | Subject: ${subject}`);
    return;
  }
  const transporter = createTransporter();
  await transporter.sendMail({
    from: process.env.MAIL_FROM || 'HackBridge <no-reply@hackbridge.cvr.ac.in>',
    to, subject, html
  });
  console.log(`[MAIL SENT] To: ${to} | Subject: ${subject}`);
};

// ── Email Templates ───────────────────────────────

const baseTemplate = (content) => `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    body { font-family: 'Segoe UI', sans-serif; background: #0A0A0F; color: #F0EEF8; margin: 0; padding: 0; }
    .container { max-width: 600px; margin: 0 auto; }
    .header { background: linear-gradient(135deg, #FF5C00, #FFD000); padding: 32px; text-align: center; border-radius: 16px 16px 0 0; }
    .header h1 { margin: 0; color: #0A0A0F; font-size: 28px; font-weight: 800; letter-spacing: -0.02em; }
    .header p { margin: 6px 0 0; color: #0A0A0F; opacity: 0.7; font-size: 14px; }
    .body { background: #16161F; padding: 32px; border-radius: 0 0 16px 16px; border: 1px solid rgba(255,255,255,0.07); }
    .btn { display: inline-block; padding: 14px 28px; background: linear-gradient(135deg, #FF5C00, #FF8C00); color: #fff; text-decoration: none; border-radius: 12px; font-weight: 700; font-size: 14px; margin-top: 20px; }
    .footer { text-align: center; padding: 20px; font-size: 12px; color: rgba(240,238,248,0.3); }
    .badge-green { background: rgba(0,255,148,0.15); color: #00FF94; padding: 4px 12px; border-radius: 100px; font-size: 12px; font-weight: 700; }
    .badge-red { background: rgba(255,45,120,0.15); color: #FF2D78; padding: 4px 12px; border-radius: 100px; font-size: 12px; font-weight: 700; }
    .info-row { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid rgba(255,255,255,0.06); font-size: 13px; }
    .info-label { color: rgba(240,238,248,0.45); }
  </style>
</head>
<body>
  <div class="container">
    <div class="header"><h1>⚡ HackBridge</h1><p>CVR College of Engineering</p></div>
    <div class="body">${content}</div>
    <div class="footer">© 2025 HackBridge · CVR College of Engineering · Department of IT<br>This is an automated email. Do not reply.</div>
  </div>
</body>
</html>`;

// 1. Welcome email
const sendWelcomeEmail = async (user) => {
  const html = baseTemplate(`
    <h2 style="margin-top:0">Welcome to HackBridge, ${user.firstName}! 🚀</h2>
    <p style="color:rgba(240,238,248,0.7);line-height:1.7">
      Your account has been created. You can now discover hackathons, build your verified portfolio,
      find teammates and track your technical journey throughout your 4 years at CVR.
    </p>
    <div style="background:rgba(255,255,255,0.04);border-radius:12px;padding:16px;margin:20px 0">
      <div class="info-row"><span class="info-label">Name</span><span>${user.firstName} ${user.lastName}</span></div>
      <div class="info-row"><span class="info-label">Role</span><span style="text-transform:capitalize">${user.role}</span></div>
      ${user.rollNumber ? `<div class="info-row"><span class="info-label">Roll Number</span><span>${user.rollNumber}</span></div>` : ''}
      ${user.department ? `<div class="info-row"><span class="info-label">Department</span><span>${user.department}</span></div>` : ''}
    </div>
    <a href="${process.env.CLIENT_URL || 'http://localhost:3000'}/dashboard" class="btn">Go to Dashboard →</a>
  `);
  await sendMail(user.email, 'Welcome to HackBridge ⚡', html);
};

// 2. Registration confirmation
const sendRegistrationConfirmEmail = async (user, event) => {
  const deadline = new Date(event.registrationDeadline).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
  const html = baseTemplate(`
    <h2 style="margin-top:0">Registration Confirmed! ⚡</h2>
    <p style="color:rgba(240,238,248,0.7)">You are officially registered for the following event:</p>
    <div style="background:rgba(255,92,0,0.08);border:1px solid rgba(255,92,0,0.2);border-radius:14px;padding:20px;margin:20px 0">
      <div style="font-size:24px;margin-bottom:8px">${event.bannerEmoji || '⚡'}</div>
      <h3 style="margin:0 0 4px;font-size:18px">${event.title}</h3>
      <p style="margin:0;color:rgba(240,238,248,0.5);font-size:13px">${event.organizer}</p>
    </div>
    <div style="background:rgba(255,255,255,0.04);border-radius:12px;padding:16px;margin:16px 0">
      <div class="info-row"><span class="info-label">Category</span><span>${event.category}</span></div>
      <div class="info-row"><span class="info-label">Mode</span><span>${event.mode}</span></div>
      <div class="info-row"><span class="info-label">Registration Deadline</span><span>${deadline}</span></div>
      <div class="info-row"><span class="info-label">Prize</span><span style="color:#FFD000;font-weight:700">${event.prize || 'N/A'}</span></div>
    </div>
    <p style="color:rgba(240,238,248,0.6);font-size:13px">
      ⚠️ <strong>Important:</strong> After the event, upload your participation certificate within the deadline to get attendance and credit. Failure to do so will mark your status as <em>Incomplete</em>.
    </p>
    <a href="${process.env.CLIENT_URL || 'http://localhost:3000'}/portfolio" class="btn">Upload Certificate →</a>
  `);
  await sendMail(user.email, `Registered: ${event.title} ✅`, html);
};

// 3. Certificate status update
const sendCertStatusEmail = async (user, cert, status) => {
  const isVerified = status === 'verified';
  const html = baseTemplate(`
    <h2 style="margin-top:0">Certificate ${isVerified ? 'Verified ✅' : 'Rejected ❌'}</h2>
    <p style="color:rgba(240,238,248,0.7)">
      Your certificate for <strong>${cert.eventName}</strong> has been reviewed by Admin.
    </p>
    <div style="background:${isVerified ? 'rgba(0,255,148,0.06)' : 'rgba(255,45,120,0.06)'};
      border:1px solid ${isVerified ? 'rgba(0,255,148,0.2)' : 'rgba(255,45,120,0.2)'};
      border-radius:12px;padding:20px;margin:20px 0;text-align:center">
      <span class="${isVerified ? 'badge-green' : 'badge-red'}">${isVerified ? '✓ VERIFIED & LOCKED' : '✗ REJECTED'}</span>
      <p style="margin-top:12px;font-size:13px;color:rgba(240,238,248,0.6)">
        ${isVerified
          ? 'This achievement is now locked in your verified portfolio and cannot be altered.'
          : `Reason: ${cert.rejectionReason || 'Certificate could not be verified. Please resubmit the original.'}`
        }
      </p>
    </div>
    <a href="${process.env.CLIENT_URL || 'http://localhost:3000'}/portfolio" class="btn">View Portfolio →</a>
  `);
  await sendMail(user.email, `Certificate ${isVerified ? 'Verified' : 'Rejected'}: ${cert.eventName}`, html);
};

// 4. Deadline reminder
const sendDeadlineReminderEmail = async (user, cert, hoursLeft) => {
  const html = baseTemplate(`
    <h2 style="margin-top:0">⚠️ Certificate Deadline — ${hoursLeft}h Remaining</h2>
    <p style="color:rgba(240,238,248,0.7);line-height:1.7">
      You have <strong style="color:#FF5C00">${hoursLeft} hours</strong> left to upload your certificate for 
      <strong>${cert.eventName || 'your recent event'}</strong>.
    </p>
    <p style="color:rgba(240,238,248,0.6);font-size:13px">
      If you miss this deadline, your attendance will be automatically marked as <strong>Incomplete</strong>.
    </p>
    <a href="${process.env.CLIENT_URL || 'http://localhost:3000'}/portfolio" class="btn">Upload Now →</a>
  `);
  await sendMail(user.email, `⚠️ Upload Certificate Before Deadline — ${hoursLeft}h Left`, html);
};

// 5. Bulk admin alert
const sendBulkAlert = async (students, subject, message) => {
  const batchSize = 10;
  for (let i = 0; i < students.length; i += batchSize) {
    const batch = students.slice(i, i + batchSize);
    await Promise.all(batch.map(student => {
      const html = baseTemplate(`
        <h2 style="margin-top:0">📣 ${subject}</h2>
        <p style="color:rgba(240,238,248,0.7);line-height:1.8">Dear ${student.firstName},</p>
        <p style="color:rgba(240,238,248,0.7);line-height:1.8">${message}</p>
        <a href="${process.env.CLIENT_URL || 'http://localhost:3000'}/dashboard" class="btn">Go to HackBridge →</a>
      `);
      return sendMail(student.email, `[HackBridge] ${subject}`, html);
    }));
    // Small delay between batches to avoid rate limits
    if (i + batchSize < students.length) await new Promise(r => setTimeout(r, 500));
  }
};

module.exports = {
  sendWelcomeEmail, sendRegistrationConfirmEmail,
  sendCertStatusEmail, sendDeadlineReminderEmail, sendBulkAlert
};
