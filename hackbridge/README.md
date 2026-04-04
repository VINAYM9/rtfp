# ⚡ HackBridge — Backend API

**Bridging the Gap Between Ambition and Authentication**  
CVR College of Engineering · Department of IT

---

## 🗂️ Project Structure

```
hackbridge-backend/
├── server.js                  ← Entry point
├── .env.example               ← Copy to .env and fill values
├── package.json
│
├── config/                    ← (add DB config here if needed)
│
├── models/
│   ├── User.js                ← Student / Organizer / Admin
│   ├── Event.js               ← Hackathon events
│   ├── Registration.js        ← Event registrations
│   ├── Certificate.js         ← THE TRUST LAYER
│   ├── TeamRequest.js         ← Team Finder
│   ├── Notification.js        ← In-app + email alerts
│   └── Resource.js            ← Resource library / Hall of Fame
│
├── middleware/
│   ├── authMiddleware.js      ← JWT verify + RBAC (protect, adminOnly…)
│   └── uploadMiddleware.js    ← Multer file handling
│
├── controllers/
│   ├── authController.js      ← register, login, getMe
│   ├── eventController.js     ← CRUD + smart recommendations
│   ├── certificateController.js ← upload, approve, reject
│   ├── registrationController.js ← register, cancel, list
│   └── adminController.js     ← dashboard stats, analytics
│
├── routes/
│   ├── authRoutes.js
│   ├── eventRoutes.js
│   ├── certificateRoutes.js
│   ├── registrationRoutes.js
│   ├── teamRoutes.js
│   ├── notificationRoutes.js
│   ├── resourceRoutes.js
│   ├── userRoutes.js
│   └── adminRoutes.js
│
└── utils/
    ├── mailer.js              ← Nodemailer (5 email templates)
    ├── notificationHelper.js  ← Smart notifier + deadline checker
    └── seeder.js              ← Sample data seeder
```

---

## 🚀 Quick Start

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment
```bash
cp .env.example .env
# Edit .env with your MongoDB URI and Gmail credentials
```

### 3. Seed sample data
```bash
npm run seed
```

### 4. Start server
```bash
npm run dev     # development (nodemon)
npm start       # production
```

Server runs on: `http://localhost:5000`

---

## 🔑 Login Credentials (after seeding)

| Role      | Email                       | Password     |
|-----------|-----------------------------|--------------|
| Admin     | admin@cvr.ac.in             | Admin@123    |
| Student 1 | 24b81a1210@cvr.ac.in        | Student@123  |
| Student 2 | 24b81a1215@cvr.ac.in        | Student@123  |
| Organizer | organizer@iith.ac.in        | Organizer@123|

---

## 📡 API Reference

### Auth
| Method | Endpoint            | Access  | Description          |
|--------|---------------------|---------|----------------------|
| POST   | /api/auth/register  | Public  | Create account       |
| POST   | /api/auth/login     | Public  | Login + get JWT      |
| GET    | /api/auth/me        | Private | Get current user     |
| POST   | /api/auth/logout    | Private | Logout               |

### Events
| Method | Endpoint                    | Access         | Description              |
|--------|-----------------------------|----------------|--------------------------|
| GET    | /api/events                 | Public         | List all events          |
| GET    | /api/events/recommended     | Student        | Smart recommendations    |
| GET    | /api/events/:id             | Public         | Get single event         |
| POST   | /api/events                 | Admin/Organizer| Create event             |
| PUT    | /api/events/:id             | Admin/Organizer| Update event             |
| DELETE | /api/events/:id             | Admin          | Delete event             |
| POST   | /api/events/:id/review      | Student        | Add review (attended only)|

### Registrations
| Method | Endpoint                          | Access         | Description             |
|--------|-----------------------------------|----------------|-------------------------|
| POST   | /api/registrations                | Student        | Register for event      |
| GET    | /api/registrations/my             | Student        | My registrations        |
| DELETE | /api/registrations/:id            | Student        | Cancel registration     |
| GET    | /api/registrations/event/:eventId | Admin/Organizer| All registrants         |

### Certificates (THE TRUST LAYER)
| Method | Endpoint                        | Access  | Description              |
|--------|---------------------------------|---------|--------------------------|
| POST   | /api/certificates/upload        | Student | Upload certificate file  |
| GET    | /api/certificates/my            | Student | My certificates          |
| GET    | /api/certificates/audit         | Admin   | Audit queue              |
| PUT    | /api/certificates/:id/approve   | Admin   | Verify + lock cert       |
| PUT    | /api/certificates/:id/reject    | Admin   | Reject with reason       |

### Teams
| Method | Endpoint                             | Access  | Description              |
|--------|--------------------------------------|---------|--------------------------|
| GET    | /api/teams                           | Private | List team requests       |
| POST   | /api/teams                           | Private | Post team request        |
| POST   | /api/teams/:id/apply                 | Private | Apply to join            |
| PUT    | /api/teams/:id/applicants/:userId    | Private | Accept/reject applicant  |

### Admin
| Method | Endpoint                              | Access | Description           |
|--------|---------------------------------------|--------|-----------------------|
| GET    | /api/admin/dashboard                  | Admin  | Stats + analytics     |
| GET    | /api/admin/students                   | Admin  | All students          |
| POST   | /api/admin/send-alert                 | Admin  | Bulk Nodemailer alert |
| GET    | /api/admin/hall-of-fame               | Admin  | HoF projects          |
| PUT    | /api/admin/hall-of-fame/:id/approve   | Admin  | Approve project       |
| GET    | /api/admin/review-analysis            | Admin  | Sentiment analysis    |

### Notifications
| Method | Endpoint                    | Access  | Description          |
|--------|-----------------------------|---------|----------------------|
| GET    | /api/notifications          | Private | Get notifications    |
| PUT    | /api/notifications/read-all | Private | Mark all read        |
| PUT    | /api/notifications/:id/read | Private | Mark one read        |

---

## 🔐 Authentication

All protected routes require a JWT in the Authorization header:
```
Authorization: Bearer <your_jwt_token>
```

---

## 📧 Email Setup (Gmail)

1. Enable 2FA on your Gmail account
2. Go to Google Account → Security → App Passwords
3. Generate an App Password for "Mail"
4. Set `MAIL_USER` and `MAIL_PASS` in `.env`

---

## 🔮 Next Steps (Frontend Integration)

Connect your React frontend to these APIs:
1. Store JWT in `localStorage` or `httpOnly` cookie
2. Add JWT to all API calls with Axios interceptor
3. Use `/api/events/recommended` for personalized dashboard
4. Poll `/api/notifications` every 30s for real-time alerts
5. Implement certificate upload with `multipart/form-data`

---

## 🛠️ Tech Stack

- **Runtime**: Node.js v22
- **Framework**: Express.js
- **Database**: MongoDB + Mongoose
- **Auth**: JWT + bcryptjs
- **Email**: Nodemailer (SMTP)
- **Files**: Multer
- **RBAC**: Custom middleware (student / organizer / admin)
