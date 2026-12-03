# 🏥 MediFlow

**MediFlow** is a production-style full-stack healthcare management platform connecting **Patients**, **Doctors**, and **Administrators** in a unified, role-based ecosystem.

---

## 📋 Table of Contents

- [Overview](#-overview)
- [Current Development Status](#-current-development-status)
- [Architecture & Tech Stack](#-architecture--tech-stack)
- [Project Structure](#-project-structure)
- [Database Foundation](#-database-foundation)
- [Local Development Setup](#-local-development-setup)
- [Deployment](#deployment)
- [Modules](#modules)

---

## 🌟 Overview

MediFlow streamlines healthcare operations by providing role-specific workflows for patients to discover doctors and book appointments, doctors to manage availabilities and issue digital prescriptions, and administrators to oversee audit logs and platform operations.

---

## 📊 Current Development Status

- ✅ **API**: Auth, patient and doctor profiles, availability, appointments, consultations, records, prescriptions, documents, notifications, admin management, and audit logs. See [backend/docs/API.md](backend/docs/API.md).
- ✅ **Database**: PostgreSQL with Prisma (13 models, role and appointment enums, unique doctor slot constraint).
- ✅ **Portals**: Patient, doctor, and admin interfaces in the Next.js app, with httpOnly cookie sessions.
- ✅ **CI**: GitHub Actions runs the backend test suite and the frontend typecheck, lint, and tests on every push and pull request.

## Architecture

```mermaid
flowchart LR
  Browser[Patient, doctor, and admin browsers] --> Vercel[Vercel: Next.js frontend]
  Vercel -->|"HTTPS JSON + cookie"| Render[Render: Express API]
  Render --> Neon[(Neon: PostgreSQL)]
  GitHub[GitHub repository] -.->|push to main| Vercel
  GitHub -.->|push to main| Render
```

![MediFlow architecture diagram](docs/architecture.svg)

The frontend calls `NEXT_PUBLIC_API_URL`. The API allows that origin through `CORS_ORIGIN` and sets the session cookie. Helmet, Zod validation, role checks, and an auth rate limiter sit in front of the route handlers.

## Screenshots

![Sign in](docs/screenshots/login.png)

The patient, doctor, and admin dashboards open after sign-in. Capturing those needs a browser session, which was not available from this environment.

---

## 🏗️ Architecture & Tech Stack

### Architecture
MediFlow follows a decoupled client-server architecture:
- **Frontend**: Next.js app hosted on Vercel.
- **Backend API**: Express service hosted on Render.
- **Database**: PostgreSQL on Neon, accessed with Prisma.
- **Source and triggers**: GitHub stores the code. A push to `main` is what tells Vercel and Render to deploy.

### Tech Stack

| Component | Technologies |
| --- | --- |
| **Frontend** | Vercel, Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4 |
| **Backend** | Render, Node.js, Express.js 5, TypeScript |
| **Database** | Neon PostgreSQL, Prisma ORM 5 |
| **Source** | GitHub |
| **Authentication** | JWT in an httpOnly cookie, bcrypt, role checks |

---

## 📂 Project Structure

```text
mediflow/
├── frontend/                 # Next.js App Router Frontend
│   ├── app/                  # Pages, layouts, and components
│   ├── public/               # Static assets
│   ├── package.json          # Frontend dependencies & scripts
│   └── tsconfig.json         # TypeScript configuration
├── backend/                  # Node.js + Express Backend API
│   ├── src/                  # Express application source code
│   │   └── server.ts         # Server entry point & health check
│   ├── prisma/               # Database schema & migrations
│   │   ├── schema.prisma     # Prisma data models (13 models, 2 enums)
│   │   └── migrations/       # SQL migration scripts
│   ├── dist/                 # Compiled JavaScript output
│   ├── .env.example          # Environment variables template
│   ├── package.json          # Backend dependencies & scripts
│   └── tsconfig.json         # TypeScript compiler configuration
├── .gitignore                # Root Git ignore rules
└── README.md                 # Project documentation
```

---

## 🗄️ Database Foundation

The database is built on **PostgreSQL** using **Prisma ORM** for type-safe database access and migration management.

### Key Models & Schemas
- **User & Roles**: `User` (`UserRole`: `PATIENT`, `DOCTOR`, `ADMIN`)
- **Profiles**: `Patient`, `Doctor`, `Specialization`, `DoctorAvailability`
- **Appointments & Care**: `Appointment` (`AppointmentStatus`: `PENDING`, `CONFIRMED`, `COMPLETED`, `CANCELLED`, `NO_SHOW`), `Consultation`
- **Pharmacy & Records**: `Prescription`, `PrescriptionItem`, `MedicalRecord`, `Document`
- **Platform**: `Notification`, `AuditLog`

### Double-Booking Prevention
The `Appointment` schema includes a unique constraint `@@unique([doctorId, startTime])` alongside index optimizations to enforce slot availability and prevent doctor double-booking at the database level.

---

## 🚀 Local Development Setup

### Prerequisites
- **Node.js**: v18+ or v20+
- **npm**: v9+
- **PostgreSQL**: v14+ or v16+ (running locally on port 5432)

### 1. Repository Setup
```bash
git clone https://github.com/Prarock83/mediflow.git
cd mediflow
```

### 2. Backend Setup
```bash
cd backend

# Install dependencies
npm install

# Configure environment variables
cp .env.example .env
# Edit .env with your local PostgreSQL DATABASE_URL if necessary

# Run database migrations
npx prisma migrate dev

# Start development server
npm run dev
```
The backend API runs at `http://localhost:5001` when `PORT=5001` in `backend/.env`.

Verify health endpoint:
```bash
curl http://localhost:5001/api/health
# Response: {"status":"ok","message":"MediFlow API is running"}
```

### 3. Frontend Setup
```bash
cd ../frontend

# Install dependencies
npm install

# Start development server
npm run dev
```
The frontend web application will run at `http://localhost:3000`.

---

## Deployment

| Service | Responsibility |
| --- | --- |
| Vercel | Frontend hosting |
| Render | Backend hosting |
| Neon | PostgreSQL database |
| GitHub | Source code and deployment triggers |

GitHub is the source of truth. Connecting the repository to Vercel and Render makes a push to `main` deploy both apps. Neon is not deployed from Git; Render reads it through `DATABASE_URL`.

`render.yaml` describes the API service. Its root directory is `backend`. The build generates the Prisma client, compiles TypeScript, and runs `prisma migrate deploy`. Set these environment variables on Render:

| Variable | Value |
| --- | --- |
| `DATABASE_URL` | Neon connection string, with `sslmode=require` |
| `JWT_SECRET` | Long random secret |
| `CORS_ORIGIN` | The Vercel site origin, with no trailing slash |
| `NODE_ENV` | `production` |

Production cookies already use `SameSite=None` and `Secure`, which is required because the Vercel site and the Render API are different hosts. Render is one proxy hop, and production defaults `TRUST_PROXY` to `1`.

On Vercel, set the project root directory to `frontend` and set:

| Variable | Value |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | `https://<render-service>.onrender.com/api` |

## Modules

- **Authentication**: Registration, login, logout, and `/api/auth/me`, with the JWT kept in an httpOnly cookie.
- **Patient portal**: Doctor search, slot booking, appointments, records, prescriptions, notifications, and profile.
- **Doctor portal**: Availability, appointment status, consultations, records, and prescriptions.
- **Admin portal**: Users, doctors, patients, appointments, and audit logs.
- **Audit trail**: Core workflows write audit rows that administrators can read.

---

## 📜 License

This project is licensed under the ISC License.
