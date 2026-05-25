# 🛡️ Data Redundancy Removal System (DRRS)

> A cloud-ready full-stack application that detects, classifies, and prevents duplicate data from being stored in a MongoDB database — built with Node.js, Express.js, and a modern dark-themed frontend.

![Node.js](https://img.shields.io/badge/Node.js-18+-339933?style=flat-square&logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express.js-4.x-000000?style=flat-square&logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?style=flat-square&logo=mongodb&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-blue?style=flat-square)
![Status](https://img.shields.io/badge/Status-Production--Ready-success?style=flat-square)

---

## 📌 Overview

The **Data Redundancy Removal System (DRRS)** is a cloud-based web application designed to prevent duplicate data entries from corrupting a database. It validates incoming records using **SHA-256 hashing**, compares them against existing records in real-time, logs all duplicate attempts with timestamps, and provides an admin dashboard with live analytics.

This project was built as a cloud computing internship submission demonstrating full-stack development, REST API design, database schema engineering, and cloud deployment readiness.

---

## 🎯 Problem Statement

Data redundancy is a critical issue in enterprise systems. Duplicate records waste storage, corrupt analytics, cause billing errors, and reduce overall data integrity. Traditional systems rely on basic email uniqueness checks, which can be bypassed. DRRS solves this with a **dual-layer detection engine** using both email uniqueness and cryptographic hash comparison.

---

## ✨ Features

| Feature | Description |
|---|---|
| 📋 **Submission Form** | Responsive form with real-time input validation |
| 🔐 **SHA-256 Hashing** | HMAC-based fingerprint generated per record |
| 🚫 **Duplicate Detection** | Checks email AND hash before any insert |
| 📝 **Duplicate Logging** | Every rejected attempt is logged with reason + timestamp |
| 📊 **Admin Dashboard** | Live analytics, tables, and breakdown charts |
| ⚡ **Real-Time Check** | Email duplicate check fires on input blur |
| 🔒 **Rate Limiting** | 100 requests per 15 min per IP |
| 🌐 **Cloud Ready** | Configured for Render, Railway, or Heroku |
| 📱 **Responsive UI** | Works on mobile, tablet, and desktop |

---

## 🏗️ System Architecture

```
┌─────────────────────────────────────────────────────┐
│                   FRONTEND (Browser)                 │
│   index.html  ──  dashboard.html  ──  app.js         │
└────────────────────────┬────────────────────────────┘
                         │ HTTP / REST API
                         ▼
┌─────────────────────────────────────────────────────┐
│              EXPRESS.JS BACKEND SERVER               │
│                                                     │
│  ┌──────────────┐    ┌──────────────────────────┐   │
│  │  Rate Limiter│    │  Input Validation Layer  │   │
│  │  (Security)  │    │  (express-validator)     │   │
│  └──────────────┘    └──────────────────────────┘   │
│                                                     │
│  ┌─────────────────────────────────────────────┐    │
│  │          userController.js                  │    │
│  │  1. Sanitize Input                          │    │
│  │  2. Generate SHA-256 Hash                   │    │
│  │  3. Query MongoDB (email + hash)            │    │
│  │  4. Reject + Log  OR  Insert Unique         │    │
│  └─────────────────────────────────────────────┘    │
└──────────────────────────┬──────────────────────────┘
                           │ Mongoose ODM
                           ▼
┌─────────────────────────────────────────────────────┐
│                   MONGODB DATABASE                   │
│                                                     │
│   ┌──────────────────┐  ┌──────────────────────┐   │
│   │   users           │  │   duplicatelogs      │   │
│   │   ─ name          │  │   ─ email            │   │
│   │   ─ email (unique)│  │   ─ reason           │   │
│   │   ─ dataHash      │  │   ─ reasonDetail     │   │
│   │   ─ department    │  │   ─ ipAddress        │   │
│   │   ─ timestamps    │  │   ─ timestamps       │   │
│   └──────────────────┘  └──────────────────────┘   │
└─────────────────────────────────────────────────────┘
                           │
                           ▼
               ☁️  Cloud Deployment
               (Render / Railway / Heroku)
               (MongoDB Atlas)
```

---

## 📁 Project Structure

```
data-redundancy-system/
│
├── backend/
│   ├── config/
│   │   └── db.js                  # MongoDB connection
│   ├── controllers/
│   │   └── userController.js      # Core business logic
│   ├── middleware/
│   │   └── validate.js            # Input validation middleware
│   ├── models/
│   │   ├── User.js                # User Mongoose schema
│   │   └── DuplicateLog.js        # Duplicate log schema
│   ├── routes/
│   │   └── userRoutes.js          # API route definitions
│   └── server.js                  # Express server entry point
│
├── frontend/
│   ├── css/
│   │   └── styles.css             # Responsive stylesheet
│   ├── js/
│   │   ├── app.js                 # Submission form logic
│   │   └── dashboard.js           # Dashboard analytics logic
│   ├── index.html                 # Main submission page
│   └── dashboard.html             # Admin dashboard page
│
├── tests/
│   └── test.js                    # API test suite
│
├── .env.example                   # Environment variable template
├── .gitignore
├── package.json
└── README.md
```

---

## 🚀 Installation & Setup

### Prerequisites
- Node.js 18+
- MongoDB (local) or [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) (cloud)
- npm

### 1. Clone the repository
```bash
git clone https://github.com/your-username/data-redundancy-system.git
cd data-redundancy-system
```

### 2. Install dependencies
```bash
npm install
```

### 3. Configure environment variables
```bash
cp .env.example .env
```
Edit `.env` and set:
```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/data_redundancy_db
HASH_SECRET=your_secure_secret_key
NODE_ENV=development
```

### 4. Start the server
```bash
# Development (with auto-reload)
npm run dev

# Production
npm start
```

### 5. Open in browser
```
http://localhost:5000          → Submission Form
http://localhost:5000/dashboard.html → Admin Dashboard
```

---

## 📡 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/users/submit` | Submit a new user record |
| `GET` | `/api/users` | Get all stored users (paginated) |
| `GET` | `/api/users/check-duplicate?email=` | Real-time duplicate check |
| `GET` | `/api/users/logs` | Get all duplicate attempt logs |
| `GET` | `/api/users/analytics` | Dashboard analytics summary |
| `GET` | `/api/health` | Server health check |

### Example: Submit User
```http
POST /api/users/submit
Content-Type: application/json

{
  "name": "Jane Dlamini",
  "email": "jane@example.com",
  "phone": "+27 81 234 5678",
  "department": "Engineering"
}
```

**Success Response (201):**
```json
{
  "success": true,
  "message": "✅ User record submitted and stored successfully.",
  "data": {
    "id": "64abc...",
    "name": "Jane Dlamini",
    "email": "jane@example.com",
    "createdAt": "2025-01-15T10:30:00.000Z"
  }
}
```

**Duplicate Response (409):**
```json
{
  "success": false,
  "duplicate": true,
  "code": "DUPLICATE_EMAIL",
  "message": "⚠️ Duplicate entry detected. This record already exists in the database."
}
```

---

## ☁️ Cloud Deployment

### Deploy to Render

1. Push code to GitHub
2. Create a new **Web Service** on [Render](https://render.com)
3. Set **Build Command**: `npm install`
4. Set **Start Command**: `npm start`
5. Add environment variables:
   - `MONGO_URI` → your MongoDB Atlas connection string
   - `HASH_SECRET` → your secret key
   - `NODE_ENV` → `production`

### MongoDB Atlas Setup
1. Create a free cluster at [mongodb.com/cloud/atlas](https://www.mongodb.com/cloud/atlas)
2. Create a database user
3. Whitelist `0.0.0.0/0` (all IPs) for cloud access
4. Copy the connection string to your `MONGO_URI` env variable

---

## 🧪 Running Tests

```bash
# Ensure server is running first
npm start

# In a separate terminal
npm test
```

Test suite covers:
- ✅ Server health check
- ✅ Valid user submission
- ✅ Duplicate detection (email + hash)
- ✅ Missing required fields rejection
- ✅ Invalid email format rejection
- ✅ Real-time duplicate check endpoint
- ✅ Analytics endpoint
- ✅ Paginated users list
- ✅ Duplicate logs retrieval

---

## 🔒 Security Features

- **SHA-256 HMAC hashing** — records fingerprinted before storage
- **Input sanitization** — HTML tags stripped, fields normalized
- **express-validator** — server-side field validation
- **Rate limiting** — 100 req / 15 min per IP
- **MongoDB injection protection** — via Mongoose ODM
- **CORS configuration** — origin whitelist support
- **Environment variables** — no secrets in source code

---

## 🔮 Future Improvements

- [ ] JWT authentication for admin dashboard
- [ ] Bulk CSV import with duplicate scanning
- [ ] Email notification on duplicate detection
- [ ] Export logs to CSV/PDF
- [ ] Fuzzy matching (detect near-duplicate names)
- [ ] Multi-tenant support
- [ ] Webhook notifications for integrations

---

## 👨‍💻 Tech Stack

| Layer | Technology |
|-------|-----------|
| Runtime | Node.js 18+ |
| Framework | Express.js 4.x |
| Database | MongoDB + Mongoose |
| Hashing | SHA-256 (Node.js `crypto`) |
| Frontend | HTML5, CSS3, Vanilla JS |
| Validation | express-validator |
| Security | express-rate-limit, CORS |
| Cloud DB | MongoDB Atlas |
| Deployment | Render / Railway |

---

## 📄 License

MIT License — free to use for educational and internship purposes.

---

*Built as a cloud computing internship project demonstrating full-stack development, REST API design, database engineering, and cloud deployment readiness.*
