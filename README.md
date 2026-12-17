# Trackline — Job Application & Interview Pipeline Tracker

Trackline is a full-stack **MERN** (MongoDB, Express.js, React.js, Node.js) web application built to bring structure and visibility to an active job search. Instead of juggling scattered spreadsheets, browser bookmarks, and calendar reminders, Trackline centralizes every opportunity in a visual pipeline backed by MongoDB aggregation analytics, interview round tracking, follow-up alerts, and CSV export.

---

## Problem Statement

Job seekers often apply to dozens of roles across multiple job boards and referrals simultaneously. Without a dedicated workflow, it is easy to:
- Lose track of which stage each application is in.
- Miss timely recruiter follow-ups after interviews or screenings.
- Forget interview feedback, panel details, and compensation ranges across rounds.
- Lack visibility into which stages convert (or stall) in the job search funnel.

**Trackline** solves this by combining a fast Kanban/Table pipeline with embedded interview round logs, automatic stage-change history, overdue follow-up detection, and live conversion metrics.

---

## Core Features & User Workflows

- **JWT Authentication + Instant Demo Workspace**
  - Register a personal workspace or sign in securely with `bcryptjs` password hashing and JWT bearer tokens.
  - One-click **Launch Demo Workspace** seeds 10 realistic job applications, scheduled interviews, overdue follow-ups, and timeline history for immediate exploration.
- **Visual Kanban Pipeline & Structured Table View**
  - Organize applications across **Wishlist → Applied → Screening → Interview → Offer → Rejected / Archived**.
  - Drag and drop cards across stages (or use accessible stage dropdowns) with optimistic UI updates and automatic server-side activity logging.
  - Switch to a structured Table view for quick comparison of compensation, work mode, and follow-up status.
- **Interview Rounds & Automatic Activity Log**
  - Slide-over detail drawer to add, update outcomes (`scheduled`, `passed`, `failed`, `cancelled`), and remove individual interview rounds stored as MongoDB subdocuments.
  - Every creation, stage transition, and interview update is recorded in an immutable-style activity history timeline.
- **Search, Multi-Facet Filtering & CSV Export**
  - Filter by stage, priority, work mode, overdue/upcoming follow-ups, and keyword search across company, role, location, source, and tags.
  - Export filtered results to RFC-4180 CSV with spreadsheet formula-injection protection.
- **Live Pipeline Analytics & Follow-Up Radar**
  - Powered by a single MongoDB `$facet` aggregation pipeline computing response rate, interview conversion rate, offer rate, stage distribution, weekly velocity, weekly goal progress, and an interactive **Follow-Up Radar** highlighting overdue and upcoming reminders.
- **Validation & Centralized Error Handling**
  - Request payloads and query params validated with **Zod** (e.g., `salaryMax >= salaryMin`, valid `http/https` job URLs, enum enforcement).
  - Centralized Express error middleware handles Mongoose `CastError`, `ValidationError`, duplicate key `11000`, JWT failures, and operational `AppError` responses consistently.

---

## Screenshots

### Sign-In & Instant Demo Workspace
![Trackline Sign-In Screen](docs/screenshots/01-auth.png)

> *Tip: After connecting your MongoDB Atlas cluster (or local MongoDB) and clicking **Launch Demo Workspace**, you can optionally capture additional screenshots of the Kanban Board, Interview Rounds Drawer, and Analytics Dashboard and save them in `docs/screenshots/`.*

---

## Technologies Used

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, Vite 6, Lucide React Icons, Custom CSS Design System |
| **Backend** | Node.js (ESM), Express.js 4, Zod (schema validation), Helmet, CORS, Morgan, Express Rate Limit |
| **Database** | MongoDB, Mongoose 8 (embedded subdocuments, compound indexes, `$facet` aggregation pipelines) |
| **Auth & Security** | JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, per-user query scoping, CSV formula escaping |
| **Testing & Local Demo** | Node.js Built-in Test Runner (`node:test`), Supertest, `mongodb-memory-server` (real MongoDB engine for automated integration tests & zero-install demos) |

---

## Application Architecture

```mermaid
flowchart LR
    UI["React SPA (Vite)"] -->|"REST API + JWT Bearer"| API["Express.js Server"]
    API --> MW["Middleware: Helmet, CORS, Rate Limit, Auth, Zod Validate"]
    MW --> CTRL["Controllers: Auth & Applications"]
    CTRL --> MODEL["Mongoose Models: User, Application (Interviews + ActivityLog)"]
    MODEL --> DB[("MongoDB / Atlas")]
```

### Project Directory Structure

```text
.
├── package.json                  # Root helper scripts (dev, dev:memory, test, build)
├── docs/screenshots/             # Live UI screenshots
├── server/
│   ├── .env.example
│   ├── src/
│   │   ├── app.js                # Express app setup & middleware pipeline
│   │   ├── server.js             # Entry point & graceful shutdown
│   │   ├── config/               # Environment & MongoDB connection manager
│   │   ├── models/               # Mongoose schemas (User, Application)
│   │   ├── validators/           # Zod request & query validation schemas
│   │   ├── middleware/           # JWT auth, Zod validator, centralized error handler
│   │   ├── controllers/          # Business logic & MongoDB aggregations
│   │   ├── routes/               # Express route definitions
│   │   └── utils/                # AppError, asyncHandler, idempotent demo seeder
│   └── tests/
│       ├── unit.test.js          # Validators, Mongoose schema, middleware & HTTP contract tests
│       └── api.test.js           # Full MongoDB integration test suite
└── client/
    ├── .env.example
    ├── vite.config.js            # Dev proxy (/api -> http://localhost:5000)
    └── src/
        ├── api/                  # Fetch client with auth headers & CSV download
        ├── context/              # AuthContext session management
        ├── constants/            # Pipeline stages, formatters & follow-up helpers
        ├── components/           # KanbanBoard, ApplicationTable, Modal, Drawer, AnalyticsView, StatCard, Toast
        └── pages/                # AuthPage, DashboardPage
```

### Key REST API Endpoints

| Method | Endpoint | Description | Auth |
| --- | --- | --- | --- |
| `GET` | `/api/health` | API & MongoDB connectivity health check | Public |
| `POST` | `/api/auth/register` | Create a new user account | Public |
| `POST` | `/api/auth/login` | Authenticate user and return JWT | Public |
| `POST` | `/api/auth/demo` | Sign in to seeded demo workspace | Public |
| `GET` | `/api/auth/me` | Fetch authenticated user profile | Bearer JWT |
| `GET` | `/api/applications` | List applications (search, filter, sort, paginate) | Bearer JWT |
| `GET` | `/api/applications/analytics` | Pipeline funnel, weekly velocity & follow-up radar | Bearer JWT |
| `GET` | `/api/applications/export/csv` | Export filtered applications to CSV | Bearer JWT |
| `POST` | `/api/applications` | Create a new job application | Bearer JWT |
| `PUT` | `/api/applications/:id` | Update application details | Bearer JWT |
| `PATCH` | `/api/applications/:id/status` | Move application to a new pipeline stage | Bearer JWT |
| `DELETE` | `/api/applications/:id` | Delete an application | Bearer JWT |
| `POST` | `/api/applications/:id/interviews` | Add an interview round subdocument | Bearer JWT |
| `PATCH` | `/api/applications/:id/interviews/:roundId` | Update interview round details/outcome | Bearer JWT |
| `DELETE` | `/api/applications/:id/interviews/:roundId` | Remove an interview round | Bearer JWT |

---

## Setup & Installation

### Prerequisites
- **Node.js** v20+ and **npm** v10+
- **MongoDB** (either a local MongoDB instance or a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster) — *or use the built-in in-memory MongoDB mode below for zero-setup testing.*

### 1. Clone & Install Dependencies

```bash
git clone https://github.com/Premsai5577/trackline-mern.git
cd trackline-mern
npm install
npm run install:all
```

### 2. Configure Environment Variables

Copy the example environment file for the backend:

```bash
cp server/.env.example server/.env
```

Edit `server/.env` with your MongoDB connection string and JWT secret:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/trackline
JWT_SECRET=replace-with-a-strong-32-char-secret-key
JWT_EXPIRES_IN=7d
CLIENT_ORIGIN=http://localhost:5173
USE_IN_MEMORY_DB=false
```

*(Optional)* Seed demo data into your configured MongoDB database:

```bash
npm run seed
```

---

## Running the Application

### Option A: With MongoDB (Local or MongoDB Atlas)

```bash
npm run dev
```

- Frontend (React + Vite): `http://localhost:5173`
- Backend API (Express): `http://localhost:5000/api/health`

### Option B: Zero-Install Demo Mode (Embedded In-Memory MongoDB)

If MongoDB is not installed locally, run the full stack against an ephemeral real MongoDB instance powered by `mongodb-memory-server` (auto-seeds the demo workspace on startup):

```bash
npm run dev:memory
```

### Production Frontend Build

```bash
npm run build
```

---

## Testing & Verification

### 1. Unit, Schema Validation & API Contract Tests (No Database Required)
Runs Zod validator checks, synchronous Mongoose schema checks, centralized error-handler mapping, Helmet security headers, and JWT auth guard checks:

```bash
npm test
```

### 2. Full MongoDB Integration Tests
Runs end-to-end tests against MongoDB covering auth, CRUD, validation, per-user isolation, interview rounds, MongoDB `$facet` analytics, and CSV formula-injection escaping:

```bash
# Against a MongoDB Atlas / local test database:
TEST_MONGODB_URI="mongodb+srv://<user>:<pass>@<cluster>/trackline_test" npm run test:integration

# Or using embedded mongodb-memory-server (macOS / Linux / standard Windows):
npm run test:integration
```

### Known Limitations
- **Email/Calendar Push Reminders:** Follow-up reminders are surfaced inside the dashboard KPI strip, badges, and Follow-Up Radar rather than sending outbound emails or calendar invites.
- **In-Memory Demo Mode Persistence & Windows Smart App Control:** Running with `npm run dev:memory` resets data on restart and launches an unsigned `mongod` binary via `mongodb-memory-server`, which Windows 11 Smart App Control may block. For persistent storage (and on Windows with Smart App Control), configure `MONGODB_URI` in `server/.env` using MongoDB Atlas or the official signed MongoDB Community Server MSI installer.
- **Single-User Workspaces:** Applications are scoped per authenticated user; multi-user team sharing or career-coach collaboration is not included in this version.

---

## AI Development Experience (Code0 VS Code Extension)

> **Note for submission:** Complete the 4 activities below inside VS Code using the [Code0 Extension](https://marketplace.visualstudio.com/items?itemName=frigga.code0) and replace the bracketed placeholders with your exact prompts, independent verification steps, and outcomes before final submission.

### Activity 1: Mongoose Schema & Request Validation Review
- **Task:** Reviewed `server/src/models/Application.js` and `server/src/validators/application.validator.js` with Code0 to verify embedded subdocument modeling (`interviews`, `activityLog`) and cross-field validation (`salaryMax >= salaryMin`).
- **How Code0 helped:** *[Summarize Code0's suggestions on schema indexes, validation rules, or edge cases.]*
- **What I independently verified:** *[Note how you tested invalid salary ranges, malformed URLs, and invalid MongoDB ObjectIds via `npm test` or Postman/curl.]*
- **Outcome:** *[Record the final validated behavior.]*

### Activity 2: MongoDB `$facet` Analytics Aggregation
- **Task:** Used Code0 to analyze and refine the aggregation pipeline in `server/src/controllers/application.controller.js` (`getAnalytics`) for response rate, weekly velocity, and overdue follow-up detection.
- **How Code0 helped:** *[Summarize how Code0 explained or optimized the `$facet`, `$isoWeek`, or date-boundary stages.]*
- **What I independently verified:** *[Note how you verified metric percentages against seeded data and unit tests.]*
- **Outcome:** *[Record the final verified analytics response.]*

### Activity 3: React Kanban Drag-and-Drop & Drawer UX Refinement
- **Task:** Used Code0 to inspect and refine `client/src/components/KanbanBoard.jsx` and `client/src/components/ApplicationDrawer.jsx` for optimistic stage transitions, keyboard accessibility, and interview round state updates.
- **How Code0 helped:** *[Summarize Code0's component suggestions or refactoring improvements.]*
- **What I independently verified:** *[Note how you tested drag-and-drop, rollback on API failure, and adding/updating/deleting interview rounds in the browser.]*
- **Outcome:** *[Record the final UI workflow outcome.]*

### Activity 4: API Integration Testing & Debugging
- **Task:** Used Code0 while running `server/tests/api.test.js` to validate error responses, per-user authorization isolation, and CSV formula-injection escaping.
- **How Code0 helped:** *[Summarize how Code0 helped write test assertions or debug any edge cases.]*
- **What I independently verified:** *[Note the exact `npm test` results and manual checks you ran.]*
- **Outcome:** *[Record the final passing test suite and bug fixes.]*
