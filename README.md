# Mach2 Teleservices — Recruitment & IT Department Platform

A full-stack recruitment and IT department platform built for **Mach2 Teleservices SARL**, a nearshore engineering and business-support company based in Sousse, Tunisia. Built as a solo PFE (final year graduation project).

The platform connects three portals to one shared backend and database:
- **Public website** — company info, open positions, projects & partners
- **Candidate portal** — apply to jobs, track application status, message recruiters, see scheduled interviews
- **HR / Recruiter portal** — review applicants, manage the hiring pipeline, schedule interviews, manage jobs/partners/projects, view hiring reports

> Candidates applying through the public Careers page automatically appear in the HR portal's applicant pipeline, and every status change a recruiter makes is instantly reflected on the candidate's own dashboard.

---

## Screenshots

*(add screenshots here before submitting — home page, candidate dashboard, HR applicant review, reports panel)*

---

## Tech Stack

| Layer | Technology |
|---|---|
| Backend | Node.js, Express |
| Database | MySQL |
| ORM | Sequelize (migrations + seeders) |
| Authentication | JWT + bcrypt |
| File uploads | Multer |
| Validation | express-validator |
| Testing | Jest + Supertest |
| Frontend | Plain HTML, CSS, JavaScript (no framework) |

---

## Project Structure

```
mach2-project/
├── backend/                  # Express API + MySQL
│   ├── config/                # Sequelize DB config
│   ├── models/                # 13 Sequelize models
│   ├── migrations/            # Database schema history
│   ├── seeders/               # Demo/starter data
│   ├── controllers/           # Business logic
│   ├── routes/                # API route definitions
│   ├── middleware/            # Auth (JWT) + file upload
│   ├── tests/                 # Jest/Supertest test suite (48 tests)
│   ├── DEPLOYMENT.md          # Guide for deploying to production
│   └── server.js
│
└── frontend/                  # Static site, no build step
    ├── index.html              # Home
    ├── projects.html           # Projects & Partners
    ├── jobs.html                # Careers + Candidate/Client portal
    ├── hr.html                  # HR/Recruiter portal
    ├── css/style.css            # Design system (light/dark theme)
    └── js/
        ├── script.js            # Shared frontend logic
        └── hr.js                 # HR portal logic
```

---

## Features

**Public Website**
- Home, Projects & Partners, Careers pages
- Live job listings with skill-based filtering
- Light/dark theme toggle

**Candidate Portal**
- Register/login (JWT)
- Apply to jobs with CV upload (PDF/DOC/DOCX)
- Track application status through the full hiring pipeline
- See scheduled interviews with meeting links
- Message recruiters directly on an application
- In-app notifications

**HR / Recruiter Portal**
- Review applicants per job, with a live hiring pipeline (Applied → Screening → Interview → Technical → HR → Offer → Accepted/Rejected)
- Change application status, add internal notes, schedule interviews
- Message candidates
- Create, edit, archive, and delete job postings
- Manage partners and client projects (full CRUD)
- Team management: HR admins can create or remove other HR accounts for their company directly from the portal, no API request needed — non-admin HR accounts can view the team but not manage it
- Hiring reports: funnel breakdown, applications per month, average time-to-hire, top jobs, CSV export

**Client Portal**
- Login and track the status of their company's projects

---

## Getting Started

### Prerequisites
- Node.js (v18+)
- MySQL (running locally, or a hosted instance)

### Backend Setup
```bash
cd backend
npm install
cp .env.example .env
```
Edit `.env` with your MySQL credentials, then:
```bash
mysql -u root -p -e "CREATE DATABASE mach2_db"
npm run db:migrate
npm run db:seed
npm run dev
```
Confirm it's running: visit `http://localhost:5000/api/health` — should return `{"status":"ok","database":"connected"}`

### Running Tests
```bash
mysql -u root -p -e "CREATE DATABASE mach2_db_test"
npm test
```

### Frontend Setup
No build step — just open `frontend/index.html` in a browser (or serve the folder with any static server). Make sure the backend is running first.

If you deploy the backend somewhere other than `localhost:5000`, update `API_BASE` at the top of `frontend/js/script.js` and `frontend/js/hr.js`.

---

## Demo Accounts

| Role | Email | Password | Notes |
|---|---|---|---|
| Client | demo-client@mach2.com | demoClient123 | Seeded automatically |
| Recruiter (HR admin) | demo-recruiter@mach2.com | demoRecruiter123 | Seeded automatically — seeded as an HR admin, so it can create/remove other HR accounts from Manage → Team |
| Candidate | — | — | No candidate is pre-seeded — register one via the "Apply" flow on the Careers page, or via the API |

> If you already had a database from before the `isAdmin` column was added, re-run the seeders (`npx sequelize-cli db:seed:undo:all && npm run db:seed`) so the demo recruiter is marked as admin — the migration alone only adds the column, it doesn't update existing rows.

---

## API Overview

All endpoints are under `/api`. Full list in `backend/routes/`. Highlights:

- `POST /api/auth/{candidate,client,recruiter}/register` and `/login`
- `GET /api/jobs` (with `?skill=` filter), `GET /api/jobs/:id`
- `POST /api/applications` (multipart, CV upload), `GET /api/applications/me`
- `GET /api/projects`, `GET /api/projects/me` (client)
- `GET /api/partners`
- `GET /api/recruiter/jobs/:jobId/applicants`, `PATCH /api/recruiter/applications/:id/status`
- `POST /api/recruiter/applications/:id/interviews`
- `GET /api/notifications/me`
- `GET/POST /api/applications/:id/messages`
- `GET /api/recruiter/reports/summary`, `GET /api/recruiter/reports/export`
- `GET/POST /api/recruiter/team`, `DELETE /api/recruiter/team/:id` (HR admin only — create/remove HR accounts for your own company)
- Full CRUD for recruiter-managed jobs, partners, and projects

---

## Known Limitations (documented, not oversights)

- Recruiter notifications are broadcast to all recruiters (jobs aren't assigned to a specific recruiter)
- No candidate self-signup form yet — accounts are created via the apply flow or directly through the API
- "Meeting link" for interviews is a plain URL field, not a live Calendar/Zoom API integration
- Uploaded CVs are stored on local disk — a production deployment would use cloud storage (S3/Cloudinary)
- No UI yet to promote/demote an existing HR account's admin status after creation — it's set at creation time, or via the database
- Not yet deployed to a public URL — see `backend/DEPLOYMENT.md` for the documented steps

---

## Author

Built solo as a PFE (Projet de Fin d'Études) for Mach2 Teleservices SARL.
