# EventHub

Event discovery & ticket-booking platform with a separate **EventHub for Business** portal.
Full-stack module project: **React (Vite) · Node.js/Express · Socket.IO · MongoDB (Mongoose) · Docker**.

```
eventhub/
├─ client/                React frontend (all pages built)
│  ├─ public/images/      illustrated event/category images
│  └─ src/
│     ├─ components/      shared UI (navbar, cards, tables, dialogs, layouts...)
│     ├─ pages/           public/ attendee/ business/ admin/
│     ├─ services/        ← API layer (one block per entity) + socket client
│     ├─ mock/            sample data used when VITE_USE_MOCK=true
│     └─ context/         auth, toasts, real-time notifications
├─ server/                Node.js + Express + Socket.IO API
│  └─ src/ models/ routes/ middleware/ sockets/ utils/ seed.js
├─ docs/                  API_CONTRACT.md · DATABASE.md · TEAM_GUIDE.md
├─ docker-compose.yml     mongo + server + client containers
└─ .github/               PR template, issue template, CI
```

## Quick start

### A) Frontend only (no backend, no DB) - fastest way to see the UI
```bash
cd client
npm install
npm run dev            # http://localhost:5173  (VITE_USE_MOCK=true → sample data)
```

### B) Full stack with Docker (everything in containers)
```bash
cp .env.example .env              # then set JWT_SECRET to a long random string
docker compose up --build         # http://localhost:8080
docker compose exec server npm run seed   # load demo data (first time)
```

### C) Development (hot reload) - DB in Docker, code on your machine
```bash
docker compose up -d mongo
cd server && cp .env.example .env && npm install && npm run seed && npm run dev   # API on :5000
cd client && cp .env.example .env && npm install && npm run dev                    # UI on :5173
# set VITE_USE_MOCK=false in client/.env to use the real API
```

## Demo accounts (mock mode and after `npm run seed`)
| Role | Login page | Email | Password |
|---|---|---|---|
| Attendee | `/login` | attendee@demo.com | Demo@123 |
| Business organiser (approved) | `/business/login` | business@demo.com | Demo@123 |
| Business organiser (pending) | `/business/login` | pending@demo.com | Demo@123 |
| Admin | `/admin/login` | admin@eventhub.lk | Admin@123 |

(Change/delete these before any real deployment.)

## Mock mode vs real API
`client/.env` → `VITE_USE_MOCK=true|false`. Mock mode stores data in the browser's localStorage and simulates
WebSockets between browser tabs. The real API calls are defined per entity in `client/src/services/index.js`.

## Status of the system
| Area | State |
|---|---|
| Frontend (27 pages, shared components, responsive, validation, loading/empty/error states) | ✅ built |
| Backend skeleton: Express app, JWT auth, role middleware, Socket.IO server, 7 Mongoose models, seed | ✅ built |
| Auth endpoints (register/login for attendee, business, admin) | ✅ working base |
| Category endpoints | ✅ reference implementation |
| User, Business, Event, TicketType, Booking, Notification endpoints | ⬜ TODO - one per team member (see `docs/TEAM_GUIDE.md`) |

## Troubleshooting
* **"Cannot reach the server"** → backend isn't running, or `VITE_USE_MOCK=false` but the endpoint isn't built yet.
* **Changed `.env` but nothing changed** → restart `npm run dev` (Vite reads env at startup). For Docker: `docker compose up --build`.
* **Port in use** → stop the other process or change the port mapping in `docker-compose.yml`.
* **Mongo connection refused** → `docker compose ps`; the server retries for ~30 s while Mongo starts.
* **Reset mock data** → clear site data in the browser (localStorage key `eventhub_mock_v3`).

Payments are **simulated** - never enter real card details.
