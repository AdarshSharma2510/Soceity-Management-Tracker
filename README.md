# Society Maintenance Tracker

A simple MVP for managing society complaints and notices. Residents raise complaints
(with optional photos), track their status, and read notices. Admins triage
complaints, change status and priority, post notices, and watch a live dashboard.
Status changes and important notices trigger email notifications (Resend in
production, console‑logged in development).

---

Backend deployment : https://soceity-management-tracker.onrender.com/
Frontend deployment : https://soceity-management-tracker.vercel.app/

## Architecture

```
┌──────────────────────────┐        ┌──────────────────────────┐
│  React + Vite + Tailwind │  HTTP  │  FastAPI + SQLAlchemy    │
│  Resident + Admin pages  │ ─────► │  JWT auth, RBAC, REST    │
│  Vite dev proxy on /api  │  JWT   │  Photo uploads, email    │
└──────────────────────────┘        └────────────┬─────────────┘
                                                 │ SQLAlchemy
                                                 ▼
                                      ┌──────────────────────┐
                                      │  PostgreSQL (prod)   │
                                      │  SQLite (dev fallback)│
                                      └──────────────────────┘
```

Two packages:

* **`backend/`** — FastAPI app (`app/`), entrypoint `app/main.py`
* **`frontend/`** — Vite + React + Tailwind, routes in `src/App.jsx`

See [`DESIGN.md`](DESIGN.md) for the four key design decisions behind the MVP:
the complaint history model, on‑read overdue detection, photo storage, and the
notification flow. For production deployment to Vercel + Render + Postgres, see
[`DEPLOY.md`](DEPLOY.md).

---

## Quick start (Windows / PowerShell)

Requires **Python 3.10+**, **Node.js 18+**, and (for production) **PostgreSQL 13+**.

### 1. Backend

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
Copy-Item .env.example .env
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

The first run creates `society.db` (SQLite fallback) and all tables automatically.
A default `OVERDUE_DAYS=3` row is seeded into `app_settings`.

### 2. Create the first admin (in a new terminal, while the server runs or is stopped)

```powershell
cd backend
.\.venv\Scripts\python.exe create_admin.py `
  --email admin@example.com `
  --password change-me `
  --name "Society Admin"
```

The script is idempotent — re‑running it promotes an existing user to admin and
resets the password.

### 3. Frontend

```powershell
cd ..\frontend
npm install
Copy-Item .env.example .env
npm run dev
```

Visit **http://localhost:5173**. Vite proxies `/api` and `/uploads` to
`http://127.0.0.1:8000`, so no CORS or absolute URLs are needed in development.

### 4. Production frontend build

```powershell
npm run build
```

Output is in `frontend/dist/`.

---

## Environment variables

### Backend (`backend/.env`)

| Variable | Purpose | Default |
|---|---|---|
| `DATABASE_URL` | SQLAlchemy URL | `sqlite:///./society.db` |
| `JWT_SECRET` | HMAC secret for JWTs | `change-me-to-a-long-random-string` |
| `JWT_ALGORITHM` | JWT algorithm | `HS256` |
| `JWT_EXPIRE_MINUTES` | Token lifetime in minutes | `1440` (24 h) |
| `RESEND_API_KEY` | Resend API key (empty = log only) | empty |
| `EMAIL_FROM` | `From:` header | `Society Tracker <noreply@example.com>` |
| `OVERDUE_DAYS` | Default overdue threshold | `3` |
| `FRONTEND_URL` | Used inside email links | `http://localhost:5173` |
| `UPLOAD_DIR` | Where uploaded photos go | `app/uploads` |
| `BASE_URL` | Public base URL for photo links | `http://localhost:8000` |

### Frontend (`frontend/.env`)

| Variable | Purpose | Default |
|---|---|---|
| `VITE_API_BASE` | API base path | `/api` |

---

## Database schema

| Table | Columns |
|---|---|
| **users** | id, name, email (unique), password_hash, role, created_at |
| **complaints** | id, resident_id → users, category, description, photo_path, status, priority, created_at, updated_at |
| **complaint_status_history** | id, complaint_id → complaints, previous_status, new_status, actor_id → users, note, created_at |
| **notices** | id, title, content, important, created_at, created_by_id → users |
| **app_settings** | key (PK), value |

Indexes: `users.email`, `complaints.resident_id`, `complaints.status`, `complaints.category`,
`complaints.created_at`, `complaint_status_history.complaint_id`, `complaint_status_history.created_at`,
`notices.important`, `notices.created_at`, plus a composite `(status, priority)`.

Default categories the UI offers: Plumbing, Electrical, Cleaning, Security, Lift, Parking,
Garden, Noise, Other (defined in `frontend/src/lib/format.js`).

---

## API overview

All routes are prefixed `/api`. Auth uses `Authorization: Bearer <token>` except
where noted. Interactive docs are at **http://127.0.0.1:8000/docs** (Swagger UI).

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/register` | none | Register a resident; returns JWT |
| POST | `/api/auth/login` | none | Login; returns JWT |
| GET  | `/api/auth/me` | any | Current user |
| POST | `/api/uploads` | any | Upload a photo (multipart `file`, ≤5 MB, image MIME) |
| POST | `/api/complaints` | resident | Create complaint |
| GET  | `/api/complaints/mine` | resident | List own complaints |
| GET  | `/api/complaints` | admin | List all. Filters: `category`, `status`, `date_from`, `date_to`, `sort` |
| GET  | `/api/complaints/{id}` | resident (own) or admin | Detail incl. history |
| POST | `/api/complaints/{id}/status` | admin | Update status, optional priority, optional note |
| POST | `/api/complaints/{id}/priority` | admin | Update priority only |
| GET  | `/api/notices` | any | List notices (important first) |
| POST | `/api/notices` | admin | Create notice; emails residents if `important: true` |
| DELETE | `/api/notices/{id}` | admin | Delete notice |
| GET  | `/api/dashboard` | admin | Counts + by‑category breakdown |
| GET  | `/api/settings` | admin | List settings |
| GET  | `/api/settings/overdue-days` | any | Read current overdue threshold |
| PUT  | `/api/settings` | admin | Update a setting (key: `OVERDUE_DAYS`) |

`GET /` returns `{name, docs}`; `GET /health` returns `{status: ok}`.

---

## Manual smoke test

A reviewer can verify the full flow without writing any code:

1. **Register a resident** — open `/register`, create an account, log in. The
   resident dashboard shows zero counts.
2. **File a complaint** — `/complaints/new`, pick a category, describe the
   issue, optionally attach a photo. After submission you land on the detail
   page with a single history row (`Open` / `Complaint created`).
3. **Read notices** — `/notices` shows "No notices yet." for a fresh install.
4. **Admin actions** — log out, log back in as the admin created by
   `create_admin.py`. The admin dashboard shows totals, by‑category bars, and a
   "Top overdue" panel.
5. **Triage** — open any complaint, change status to `In Progress`, add a
   note, save. The history panel appends a row with the admin's name and the
   status transition. If the resident's email exists, the API logs
   `[EMAIL-DEV] subject="Your complaint #N is now In Progress"` (or sends via
   Resend if configured).
6. **Important notice** — `/admin/notices`, post a notice with `Mark as
   important` checked. Every resident receives an email (or dev‑log entry).
7. **Settings** — `/admin/settings`, change `Overdue threshold (days)` to
   `1`. Any complaint older than a day that is not `Resolved` now shows the
   red `Overdue` badge.

---

## Project structure

```
Society Maintainance/
├── backend/
│   ├── app/
│   │   ├── main.py                # FastAPI app, CORS, static, startup
│   │   ├── config.py              # Settings (pydantic-settings)
│   │   ├── database.py            # SQLAlchemy engine + Session
│   │   ├── models.py              # ORM tables
│   │   ├── schemas.py             # Pydantic request/response shapes
│   │   ├── auth.py                # bcrypt + JWT + dependencies
│   │   ├── email_service.py       # Resend + dev-log fallback
│   │   ├── services.py            # Settings lookup, overdue calc, photo URL
│   │   ├── uploads/.gitkeep       # Placeholder so the directory is tracked
│   │   └── routers/
│   │       ├── auth.py
│   │       ├── uploads.py
│   │       ├── complaints.py
│   │       ├── notices.py
│   │       ├── dashboard.py
│   │       └── settings_router.py
│   ├── create_admin.py            # CLI: bootstrap first admin
│   ├── requirements.txt
│   └── .env.example
└── frontend/
    ├── src/
    │   ├── main.jsx
    │   ├── App.jsx                # Routes + role guards
    │   ├── api.js                 # Axios with JWT interceptor
    │   ├── index.css              # Tailwind entry
    │   ├── state/AuthContext.jsx
    │   ├── components/
    │   │   ├── Layout.jsx
    │   │   ├── Badge.jsx
    │   │   └── Stat.jsx
    │   ├── lib/format.js
    │   └── pages/
    │       ├── Login.jsx
    │       ├── Register.jsx
    │       ├── resident/
    │       │   ├── Dashboard.jsx
    │       │   ├── MyComplaints.jsx
    │       │   ├── CreateComplaint.jsx
    │       │   ├── ComplaintDetails.jsx
    │       │   └── Notices.jsx
    │       └── admin/
    │           ├── Dashboard.jsx
    │           ├── Complaints.jsx
    │           ├── ComplaintDetails.jsx
    │           ├── Notices.jsx
    │           └── Settings.jsx
    ├── tailwind.config.js
    ├── postcss.config.js
    ├── vite.config.js
    └── package.json
```

---

## Deployment notes

* **Database.** PostgreSQL is the recommended target. Set
  `DATABASE_URL=postgresql+psycopg2://USER:PASSWORD@HOST:5432/society_maintenance`.
  The app uses `Base.metadata.create_all` on startup; Alembic can be added
  later for proper migrations.
* **JWT_SECRET.** Set a strong random value in production.
* **Static photo storage.** Replace `app/uploads` (mounted at `/uploads`) with
  a cloud bucket (S3, R2, GCS). Set `BASE_URL` to the bucket's public base.
  `services.photo_url_for` already passes absolute URLs through unchanged, so
  existing rows continue to render.
* **Email.** Set `RESEND_API_KEY` to enable real delivery. With the key empty,
  the app logs the email body and continues — useful in dev and CI.
* **CORS.** `FRONTEND_URL` is allow‑listed; add more origins in `app/main.py`
  if needed.
* **Reverse proxy.** Run Uvicorn behind Nginx / Caddy / a PaaS. For static SPA
  hosting, build the frontend (`npm run build`) and serve `dist/` behind the
  same host; remove the Vite dev proxy in production by pointing
  `VITE_API_BASE` to the absolute API URL.

---

## Limitations

* No automated test suite is included; the **Manual smoke test** section above
  is the recommended verification path.
* No password reset, email verification, or rate limiting.
* Complaint list endpoints return the full result set — no pagination yet.
* Synchronous email send after commit (intentional for the MVP). For higher
  volume, swap `send_*_email` calls for `BackgroundTasks` or a queue.
* No Dockerfile or CI pipeline is shipped; deployment is the standard
  Uvicorn‑behind‑reverse‑proxy + static SPA pattern.
