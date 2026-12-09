# 🚀 VolunteerHub - Complete End-to-End System Flow

Welcome to **VolunteerHub**, an industry-style, premium Volunteer Management Platform designed to streamline volunteer engagement, event discovery, skill matching, applications auditing, and SaaS analytics.

---

# 🏗 System Architecture

```text
Frontend (React + Tailwind)
            │
            │ Axios API Calls
            ▼
Backend (Node.js + Express)
            │
            ▼
MongoDB Atlas
            │
            ▼
Cloudinary
            │
            ▼
Email Service (Nodemailer)
```

---

# 👤 User Roles

### 1. Volunteer
* **Permissions**: Browse events, search & filter categories/locations, view skill-matching recommendations, submit applications, track application status, manage personal profiles and skills dashboard.

### 2. Admin
* **Permissions**: Create and manage events, upload media to Cloudinary, audit all volunteer applications (Approve/Reject), view active participants directory, analyze SaaS analytics, and download reports (CSV / PDF).

---

# 🔐 Authentication Flow

```text
Register
   ↓
Enter Details
   ↓
POST /api/auth/register
   ↓
User Created
   ↓
JWT Generated
   ↓
Login
   ↓
Dashboard
```

### Database Schema (User)
* **Name** (String)
* **Email** (String, Unique)
* **Password** (String, Hashed with bcryptjs)
* **Role** (String: "volunteer" | "admin")
* **Skills** (Array of Strings)
* **City / Location** (String)
* **Profile Image** (String, Cloudinary URL)

---

# 👨‍💼 Admin Flow

## Create Event

```text
Admin Login
      ↓
Dashboard
      ↓
Create Event
      ↓
Upload Banner
      ↓
Cloudinary
      ↓
Image URL
      ↓
Save Event
      ↓
MongoDB
```

### Database Schema (Event)
* **Title** (String)
* **Description** (String)
* **Category** (String)
* **Location** (String)
* **Date** (Date)
* **Required Skills** (Array of Strings)
* **Banner Image** (String, Cloudinary URL)
* **Required Volunteers** (Number)
* **Registered Count** (Number)
* **Status** (String: "open" | "closed")

---

# 🙋 Volunteer Event Discovery Flow

```text
Volunteer Login
       ↓
Browse Events
       ↓
Search Events
       ↓
Filter Events
       ↓
Open Event Details
       ↓
See Skill Match %
       ↓
Apply Event
```

---

# 🧠 Skill Matching Flow

### Comparison Logic:
* **Volunteer Skills**: `["Photography", "Teaching", "React"]`
* **Event Required Skills**: `["Photography", "Management"]`
* **Matched Skills**: `1` ("Photography")
* **Total Required Skills**: `2`
* **Match Score**: `(1 / 2) * 100 = 50% Match`

```text
Volunteer Skills
      ↓
Compare Event Skills
      ↓
Calculate Match %
      ↓
Show Recommendation
```

---

# 📝 Event Application Flow

```text
Volunteer
     ↓
Apply Now
     ↓
POST /api/applications
     ↓
Validate Event
     ↓
Check Seats
     ↓
Check Duplicate Apply
     ↓
Create Application
     ↓
Increment Registered Count
     ↓
Status = Pending
```

---

# 📧 Email Notification Flow

```text
Application Created
      ↓
Send Email
      ↓
Volunteer Inbox

Status: Pending
```

---

# 🗄 Database Relationship Flow

```text
User
 │
 │ (One User to Many Applications)
 ▼
Application
 ▲
 │ (One Event to Many Applications)
 │
Event
```

### Bridge Collection (Application)
* **Volunteer** ↔ **Application** ↔ **Event**

---

# 📊 Application Status Flow

```text
Volunteer Apply
       ↓
    Pending
       ↓
  Admin Review
    ↙      ↘
Approved   Rejected
```

### Database Schema (Application)
* **VolunteerId** (Reference: User)
* **EventId** (Reference: Event)
* **Status** (String: "pending" | "approved" | "rejected")
* **CreatedAt** (Date)

---

# 👨‍💼 Admin Application Management Flow

```text
Admin Dashboard
       ↓
Applications
       ↓
View All Applications
       ↓
Approve / Reject (Confirm Dialog)
       ↓
Update Status
       ↓
Send Email
```

---

# 📈 Volunteer Dashboard Flow

```text
Dashboard
    ↓
Metrics Counters (Applied, Approved, Pending, Rejected)
    ↓
Recommended Events (Sorted by Skill Match %)
```

* **API**: `GET /api/applications/stats`

---

# 📈 Admin Dashboard Flow

```text
Dashboard
     ↓
Counters: Total Events, Total Volunteers, Total Applications, Approval Rate
     ↓
Analytics: Top Events, Top Categories, Most Active Volunteers, Monthly Trends
```

---

# 📊 Analytics Flow

### MongoDB Aggregation:
* **Group By Status**: Approved vs Rejected vs Pending
* **Monthly Trends**: Applications grouped by calendar month
* **Growth Analytics**: Comparing current month performance against previous month

---

# 📑 Reports System Flow

```text
Admin Dashboard
      ↓
Reports
      ↓
Generate Report
      ↓
Reports API
      ↓
Analytics Data
```

---

# 📄 CSV Export Flow

```text
Applications
      ↓
Transform Data
      ↓
json2csv
      ↓
CSV File
      ↓
Download
```

---

# 📕 PDF Export Flow

```text
Analytics Data
      ↓
PDFKit
      ↓
Generate PDF
      ↓
Download Report
```

---

# 🖼 Cloudinary Upload Flow

```text
Choose Image
      ↓
Multer
      ↓
Cloudinary
      ↓
URL Generated
      ↓
Store MongoDB
      ↓
Display Banner
```

---

# 🔍 Search & Filter Flow

```text
Events Page
      ↓
Search Query
      ↓
Category Filter
      ↓
Location Filter
      ↓
Filtered Events List
```

* **API**: `GET /api/events?search=&category=&location=`

---

# 🔒 Authorization Flow

### Volunteer
* **Allowed**: Browse Events, Apply for Events, View My Applications, Personal Dashboard, Profile Settings.
* **Denied**: Create/Update/Delete Event, Manage Applications, Access Analytics & Reports.

### Admin
* **Allowed**: Create/Update/Delete Event, Review Applications (Approve/Reject), Access Analytics & Reports, Export CSV/PDF.
* **Middleware**: `JWT Protect` ➔ `Role Check` ➔ `Admin Only`

---

# 🚀 Deployment Flow

* **Frontend**: React SPA bundled using Vite and deployed on Vercel.
* **Backend**: Node.js & Express REST API hosted on Render.
* **Database**: Managed cloud-native MongoDB Atlas.

---

# 🌟 Complete User Journey

```text
Register
   ↓
Login
   ↓
Dashboard
   ↓
Browse Events
   ↓
Search Events
   ↓
Open Event Details
   ↓
See Skill Match %
   ↓
Apply for Event (Confirm Modal)
   ↓
Application Status: Pending
   ↓
Email Notification Sent
   ↓
Admin Reviews Application
   ↓
Application Status: Approved
   ↓
Email Notification Sent
   ↓
Volunteer Dashboard Updated
```

---

# 🏆 Complete Admin Journey

```text
Admin Login
     ↓
Dashboard Summary
     ↓
Create Event (Drag & Drop Banner)
     ↓
Publish Event
     ↓
Manage Applications (Confirm Updates)
     ↓
Approve / Reject Submissions
     ↓
View Analytics Charts
     ↓
Generate Reports & Export CSV / PDF
```

---

# 🎯 Final Project Modules

* **Module 1**: Authentication ✅
* **Module 2**: Role-Based Access ✅
* **Module 3**: Event Management ✅
* **Module 4**: Search & Filters ✅
* **Module 5**: Event Details ✅
* **Module 6**: Volunteer Applications ✅
* **Module 7**: Approval Workflow ✅
* **Module 8**: Skill Matching ✅
* **Module 9**: Volunteer Dashboard ✅
* **Module 10**: Admin Dashboard ✅
* **Module 11**: Reports System ✅
* **Module 12**: CSV Export ✅
* **Module 13**: PDF Export ✅
* **Module 14**: Email Notifications ✅
* **Module 15**: Cloudinary Upload ✅
* **Module 16**: Advanced Analytics ✅
* **Module 17**: Deployment Ready ✅


---

# 🛠 Developer Quick-Start

## Prerequisites

| Tool | Minimum version |
|------|----------------|
| Node.js | 18 LTS |
| npm | 9+ |
| MongoDB | Atlas cluster **or** local 6+ |
| Cloudinary account | (for image uploads) |
| Gmail / SMTP account | (for email notifications) |

---

## 1 — Clone & Install

```bash
# Install server dependencies
cd server
npm install

# Install client dependencies
cd ../client
npm install
```

---

## 2 — Configure environment

Copy the example file and fill in your real credentials.

```bash
cp server/.env.example server/.env
```

**Required variables:**

| Variable | Description |
|----------|-------------|
| `PORT` | Express server port (default `5000`) |
| `NODE_ENV` | `development` \| `production` \| `test` |
| `MONGO_URI` | Full MongoDB connection URI |
| `JWT_SECRET` | At least 32-character random string |
| `CLIENT_URL` | Frontend origin for CORS (e.g. `http://localhost:5173`) |
| `EMAIL_USER` | Gmail address (or SMTP user) used by Nodemailer |
| `EMAIL_PASS` | Gmail App Password (not your account password) |
| `CLOUDINARY_CLOUD_NAME` | From your Cloudinary dashboard |
| `CLOUDINARY_API_KEY` | From your Cloudinary dashboard |
| `CLOUDINARY_API_SECRET` | From your Cloudinary dashboard |

**Optional — Initial admin provisioning (one-time, safe):**

| Variable | Description |
|----------|-------------|
| `INITIAL_ADMIN_EMAIL` | Email for the first admin account |
| `INITIAL_ADMIN_PASSWORD` | Password (will be hashed — change immediately) |
| `INITIAL_ADMIN_NAME` | Display name for the first admin |

> **Security:** The provisioning check is idempotent. It creates the admin only if no user with that email already exists. It will never overwrite an existing admin's role or password. Remove or clear these variables after first run.

---

## 3 — Start in development mode

```bash
# Terminal 1 – backend (auto-restarts with nodemon)
cd server
npm run dev

# Terminal 2 – frontend (Vite HMR)
cd client
npm run dev
```

Open **http://localhost:5173** in your browser.

---

## 4 — Run tests

```bash
# Server unit + integration tests (Node test runner)
cd server
npm test

# Client unit tests (Vitest)
cd client
npm test

# Client lint check
cd client
npm run lint

# Client production build check
cd client
npm run build
```

Expected results:
- Server: **9 tests pass, 0 fail**
- Client tests: **2 tests pass, 0 fail**
- Lint: **exit 0, 0 errors**
- Build: **exit 0** (chunk-size advisory is a warning, not an error)

---

## 5 — Demo data seeding (development only)

> ⚠️ Seeding is **completely disabled in production** (`NODE_ENV=production`) and requires an explicit opt-in.

```bash
# Option A – CLI flag
cd server
node seed.js --force

# Option B – environment variable
ALLOW_DEMO_SEED=true node seed.js
```

The seed script is **idempotent** — it skips records that already exist and will never delete real data.

---

## 6 — Admin request workflow

New admin accounts go through a request/approval flow:

1. User registers with `role: "admin"` → request saved as **pending**
2. Existing admin visits **Admin Requests** page and approves
3. Approved user receives their account and can log in

To bootstrap the very first admin without a pre-existing admin, set `INITIAL_ADMIN_*` environment variables before starting the server.

---

## 7 — Security notes

- JWT tokens are stored in **HttpOnly cookies** (not localStorage)
- Passwords are hashed with **bcryptjs** (10 salt rounds)
- MFA OTPs are hashed before storage and expire in 5 minutes
- Security question answers are hashed before storage
- API responses never expose `password`, `mfaSecret`, or `answerHash` fields
- Admin-only endpoints are protected by both `protect` (JWT) and `adminOnly` (role check) middleware
- Rate limiting and Helmet headers are applied at startup
