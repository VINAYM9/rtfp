# ⚡ HackBridge — Backend API
**Bridging the Gap Between Ambition and Authentication**
CVR College of Engineering · Department of IT

---

## 🏗️ Tech Stack
| Layer | Technology |
|---|---|
| Runtime | Node.js v18+ |
| Framework | Express.js |
| Database | MongoDB + Mongoose ODM |
| Auth | JWT (JSON Web Tokens) |
| File Upload | Multer + Cloudinary |
| Email | Nodemailer (Gmail SMTP) |
| Cron Jobs | node-cron |
| Security | Helmet, CORS, Rate Limiting |

---

## 📁 Project Structure
```
backend/
├── server.js              # Entry point, cron jobs
├── .env.example           # Environment variable template
├── config/
│   └── db.js              # MongoDB connection
├── models/
│   ├── User.js            # Student / Organizer / Admin schema
│   ├── Event.js           # Hackathon/Event schema
│   ├── Registration.js    # Registration + Certificate schema
│   └── Other.js           # TeamRequest, Resource, Notification, HallOfFame
├── controllers/
│   ├── authController.js          # Register, Login, Profile
│   ├── eventController.js         # CRUD + Recommendations
│   ├── registrationController.js  # Register + Certificate upload/review
│   └── adminController.js         # Dashboard, Analytics, Alerts
├── routes/
│   ├── auth.js            # /api/auth/*
│   ├── events.js          # /api/events/*
│   ├── registrations.js   # /api/registrations/*
│   ├── certificates.js    # /api/certificates/*
│   ├── teams.js           # /api/teams/*
│   ├── resources.js       # /api/resources/*
│   ├── portfolio.js       # /api/portfolio/*
│   ├── notifications.js   # /api/notifications/*
│   └── admin.js           # /api/admin/*
├── middleware/
│   ├── auth.js            # protect (JWT) + authorize (RBAC)
│   └── upload.js          # Multer + Cloudinary helper
└── utils/
    ├── mailer.js          # Nodemailer + deadline cron logic
    └── seed.js            # Database seeder
```

---

## 🚀 Quick Start (Local Development)

### 1. Prerequisites
- Node.js v18+
- MongoDB running locally **or** a MongoDB Atlas URI
- (Optional) Cloudinary account for file uploads
- (Optional) Gmail account with App Password for emails

### 2. Install dependencies
```bash
cd backend
npm install
```

### 3. Set up environment variables
```bash
cp .env.example .env
# Edit .env with your values
```

### 4. Seed the database
```bash
npm run seed
```
This creates:
- Admin: `admin@cvr.ac.in` / `Admin@1234`
- Organizer: `organizer@cvr.ac.in` / `Org@1234`
- Student: `24b81a1210@cvr.ac.in` / `Student@1234`

### 5. Start the server
```bash
npm run dev    # development (nodemon)
npm start      # production
```

API runs at: `http://localhost:5000`
Health check: `http://localhost:5000/api/health`

---

## 📡 API Reference

### Auth
| Method | Route | Access | Description |
|--------|-------|--------|-------------|
| POST | `/api/auth/register` | Public | Register new user |
| POST | `/api/auth/login` | Public | Login, get JWT |
| GET | `/api/auth/me` | Private | Get current user |
| PUT | `/api/auth/me` | Private | Update profile |
| PUT | `/api/auth/change-password` | Private | Change password |

### Events
| Method | Route | Access | Description |
|--------|-------|--------|-------------|
| GET | `/api/events` | Public | Get all events (filterable) |
| GET | `/api/events/recommended` | Student | Smart recommendations |
| GET | `/api/events/:id` | Private | Get single event |
| POST | `/api/events` | Organizer/Admin | Create event |
| PUT | `/api/events/:id` | Organizer/Admin | Update event |
| DELETE | `/api/events/:id` | Organizer/Admin | Delete event |
| POST | `/api/events/:id/review` | Student | Submit event review |

### Registrations
| Method | Route | Access | Description |
|--------|-------|--------|-------------|
| POST | `/api/registrations/:eventId` | Student | Register for event |
| GET | `/api/registrations/my` | Student | My registrations |
| DELETE | `/api/registrations/:eventId` | Student | Cancel registration |

### Certificates
| Method | Route | Access | Description |
|--------|-------|--------|-------------|
| POST | `/api/certificates/upload/:regId` | Student | Upload certificate (PDF/PNG) |
| GET | `/api/certificates/pending` | Admin | View pending audit queue |
| PUT | `/api/certificates/review/:regId` | Admin | Approve or reject |

### Teams
| Method | Route | Access | Description |
|--------|-------|--------|-------------|
| GET | `/api/teams` | Private | Browse team requests |
| POST | `/api/teams` | Student | Post a request |
| POST | `/api/teams/:id/apply` | Student | Apply to join |
| DELETE | `/api/teams/:id` | Admin/Owner | Remove request |

### Portfolio
| Method | Route | Access | Description |
|--------|-------|--------|-------------|
| GET | `/api/portfolio/me` | Student | Own full portfolio |
| GET | `/api/portfolio/:studentId` | Admin/Self | Any student's portfolio |

### Notifications
| Method | Route | Access | Description |
|--------|-------|--------|-------------|
| GET | `/api/notifications` | Private | Get my notifications |
| PUT | `/api/notifications/:id/read` | Private | Mark one read |
| PUT | `/api/notifications/mark-all-read` | Private | Mark all read |

### Admin
| Method | Route | Access | Description |
|--------|-------|--------|-------------|
| GET | `/api/admin/dashboard` | Admin | Stats overview |
| GET | `/api/admin/analytics` | Admin | Skill/dept analytics |
| GET | `/api/admin/students` | Admin | All students list |
| GET | `/api/admin/students/:id` | Admin | Student detail |
| GET | `/api/admin/hall-of-fame` | Admin | Hall of Fame list |
| POST | `/api/admin/hall-of-fame` | Admin | Add to Hall of Fame |
| GET | `/api/admin/review-analysis` | Admin | Event review analysis |
| POST | `/api/admin/send-alert` | Admin | Bulk email/notification |

---

## 🔐 Authentication
All protected routes require:
```
Authorization: Bearer <JWT_TOKEN>
```

Roles: `student` · `organizer` · `admin`

---

## ⚙️ Automated Cron Jobs
| Job | Schedule | Action |
|-----|----------|--------|
| Deadline Check | Daily 8:00 AM | Send reminder emails for certificates due in 48h |
| Incomplete Mark | Every Hour | Mark attendance as Incomplete if deadline passed |

---

## 🚀 Deployment

### Render (Recommended for free tier)
1. Create a Web Service on [render.com](https://render.com)
2. Connect your GitHub repo
3. Build command: `npm install`
4. Start command: `npm start`
5. Add all `.env` variables in Render dashboard
6. Use MongoDB Atlas for database

### Environment for Production
```env
NODE_ENV=production
MONGO_URI=mongodb+srv://...
JWT_SECRET=<strong-random-secret>
CLIENT_URL=https://your-frontend.vercel.app
```

---

## 🔗 Connect Frontend
Update your React frontend API base URL:
```javascript
// src/utils/api.js
const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
```

---

*Built by Dara Balaji (24B81A1210), Muraharishetti Eshwar (24B81A1215), Manchana Vinay (24B81A1263)*
*Under guidance of Dr. Bipin Bihari Jayasingh · CVR College of Engineering*
