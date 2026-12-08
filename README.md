# SwiftParcel: Courier Booking & Tracking System

ITUE301 Advanced Web Development Frameworks, open-book practical examination, **Set A**.
Roll number: **24DCS091**

SwiftParcel used to book parcels over the phone and track them in a spreadsheet. This web platform replaces that:
- Customers book and track their own parcels.
- Delivery agents move parcels through a strict, forward-only status flow.
- Admins have every agent permission plus an overview of all accounts.
- The hub list, read on every booking, is served from an in-memory cache.
- Booking notifications run in the background, so the API is never blocked.

| Layer | Technology |
|---|---|
| Frontend | React 19 + Vite 8, React Router 7, axios, Context API |
| Backend | Node.js 24, Express 5, jsonwebtoken, bcryptjs, node-cache, Node.js `events` |
| Database | MongoDB 8 with Mongoose 9 |

```
itue301-exam-24dcs091/
├── backend/
│   ├── config/db.js                   Mongoose connection (MONGO_URI)
│   ├── controllers/                   auth, hub, parcel, customer handlers
│   ├── events/parcelEvents.js         custom EventEmitter (shared instance)
│   ├── listeners/notificationListener.js   handles 'parcel-booked' (2s simulated SMS)
│   ├── middleware/                    requestLogger, authGuard, authorize, validateParcel, notFound, errorHandler
│   ├── models/                        Customer, Hub, Parcel
│   ├── routes/                        /api/v1/auth, /api/v1/hubs, /api/v1/parcels, /api/v1/customers
│   ├── scripts/                       smokeTest.mjs, roleTest.mjs, measureCache.mjs
│   ├── utils/                         cache.js, charge.js, AppError.js
│   ├── seed.js                        3 hubs + agent and admin accounts
│   └── server.js                      entry point
├── frontend/
│   └── src/
│       ├── components/                NavBar (icon rail), TopBar, ParcelCard, JourneyTrack, ProtectedRoute, Icon
│       ├── context/AuthContext.jsx    { customer, token, role } + login() / logout()
│       ├── pages/                     LoginPage, BookParcelPage, MyParcelsPage, AgentPanel (lazy)
│       ├── services/api.js            axios instance (VITE_API_URL)
│       └── utils/charge.js            client-side estimate
├── docs/PLAN.md                       analysis, requirements (FR/NFR/SEC/API IDs), architecture
└── docs/DESIGN.md                     design brief for the dashboard layout
```

---

## 1. Setup and run

**Prerequisites:** Node.js 18+ (tested on 24.18) and MongoDB running locally (tested on 8.3) or a MongoDB Atlas URI.

### MongoDB setup
1. Install MongoDB Community Server and make sure the `MongoDB` service is running. It listens on `127.0.0.1:27017`.
2. No manual database creation is needed. MongoDB creates `swiftparcel_24dcs091` on the first write.
3. Use `127.0.0.1` rather than `localhost` in `MONGO_URI`. On Windows, Node can resolve `localhost` to IPv6 `::1`, where mongod is not listening.

### Backend
```bash
cd backend
npm install
cp .env.example .env      # then fill in JWT_SECRET and the seed passwords
npm run seed              # 3 hubs (Vadodara Depot is non-operational) + agent and admin accounts
npm start                 # = node server.js  ->  http://localhost:5000
```

| Variable | Purpose |
|---|---|
| `PORT` | API port (5000) |
| `MONGO_URI` | e.g. `mongodb://127.0.0.1:27017/swiftparcel_24dcs091` |
| `JWT_SECRET` | Long random string used to sign tokens |
| `CLIENT_ORIGIN` | Allowed CORS origin (`http://localhost:5173`) |
| `SEED_AGENT_EMAIL` / `SEED_AGENT_PASSWORD` | Login for the agent account created by `npm run seed` |
| `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` | Login for the admin account created by `npm run seed` |
| `DEMO_CUSTOMER_EMAIL` / `DEMO_CUSTOMER_PASSWORD` | Optional demo customer, for screenshots |

The agent and admin accounts are created by the seed script, which writes their role directly to MongoDB. `POST /auth/register` always creates a `customer` and ignores any `role` the client sends.

Other scripts (run them while the server is running):
- `npm run smoke` runs 39 endpoint checks covering 200/201/400/401/403/404/409.
- `npm run roles` runs 28 checks of the customer / agent / admin permission matrix.
- `npm run measure` records the cache MISS/HIT timings.

### Frontend
```bash
cd frontend
npm install
cp .env.example .env      # VITE_API_URL=http://localhost:5000
npm run dev               # http://localhost:5173
npm run build             # production build into dist/
```

---

## 2. REST API (`/api/v1`)

| Method | Endpoint | Access | Success | Errors |
|---|---|---|---|---|
| POST | `/auth/register` | Public | 201 | 400 validation, 409 email exists |
| POST | `/auth/login` | Public | 200 + JWT `{id, role}`, 1h | 400, 401 |
| GET | `/hubs` | Public | 200, header `X-Cache: MISS/HIT` | |
| PATCH | `/hubs/:id` | Agent, Admin | 200 (toggles `isOperational`, clears cache) | 401, 403, 404, 400 bad id |
| POST | `/parcels` | Customer | 201 | 400 (body/hub), 401, 403 |
| GET | `/parcels/my` | Customer | 200 (newest first, hub populated) | 401, 403 |
| PATCH | `/parcels/:id/cancel` | Owner only | 200 | 400 not booked, 403 not owner, 404 |
| PATCH | `/parcels/:id/status` | Agent, Admin | 200 (body `{ "status": "<next>" }`) | 400 skip/backward, 403, 404 |
| GET | `/parcels` | Agent, Admin | 200 (all parcels, used by AgentPanel) | 401, 403 |
| GET | `/customers` | Admin | 200 (all accounts, no password hashes) | 401, 403 |

**Middleware pipeline** (order matters):

```
requestLogger → cors → express.json() → routers [authGuard → authorize(role) → validateParcel → controller] → 404 handler → error handler
```

- **`requestLogger`** prints `[METHOD] [PATH] [STATUS] [RESPONSE-TIME ms]` on `res.on('finish')`, when the final status code is known.
- **`authGuard`** returns 401 if the token is missing, invalid or expired, and otherwise sets `req.user = { id, role }`.
- **`authorize(...roles)`** returns 403 when the role is not allowed.
- **`validateParcel`** returns 400 before any database call.
- **Errors** always come back as `{ success:false, message }`, with no stack trace and never a password hash.

**Mongoose error mapping** in `middleware/errorHandler.js`:

| Error | Status | Example response |
|---|---|---|
| `ValidationError` | 400 + list of messages | `{"success":false,"message":"Weight cannot exceed 30 kg","errors":["Weight cannot exceed 30 kg"]}` |
| Duplicate key `11000` | 409 | `{"success":false,"message":"Email already registered"}` |
| `CastError` (bad ObjectId) | 400 | `{"success":false,"message":"Invalid _id: not-an-id"}` |

**Business rules**
- **Charge:** the server computes `round((50 + 20 × weightKg) × 1.5 if express)` and ignores any `charge` sent by the client. Example: 2 kg express gives (50 + 40) × 1.5 = ₹135.
- **Booking:** fails with 400 if the origin hub does not exist or is not operational.
- **Tracking ID:** `SP` + timestamp + 3 random digits; the field has a unique index.
- **Cancel:** allowed only while the status is `booked`.
- **Status moves:** use `FLOW = ['booked','in-transit','out-for-delivery','delivered']`. A move is accepted only when `newIndex === currentIndex + 1`. A cancelled parcel cannot move.
- **Index:** `Parcel` has the compound index `{ customerId: 1, createdAt: -1 }`, which serves `GET /parcels/my` (filter by customer, sort newest first).

### Roles and permissions

| Action | Customer | Agent | Admin |
|---|:-:|:-:|:-:|
| Book a parcel (`POST /parcels`) | ✅ | ❌ 403 | ❌ 403 |
| List own parcels (`GET /parcels/my`) | ✅ | ❌ 403 | ❌ 403 |
| Cancel a parcel (`PATCH /parcels/:id/cancel`) | ✅ own only | ❌ 403 (not owner) | ❌ 403 (not owner) |
| List all parcels (`GET /parcels`) | ❌ 403 | ✅ | ✅ |
| Advance status (`PATCH /parcels/:id/status`) | ❌ 403 | ✅ | ✅ |
| Toggle hub (`PATCH /hubs/:id`) | ❌ 403 | ✅ | ✅ |
| List accounts (`GET /customers`) | ❌ 403 | ❌ 403 | ✅ |

- **Admin is a supervisor role.** It has every agent permission plus the account overview.
- **Some rules apply to admins too.** Cancelling stays owner-only, as the brief requires, and the forward-only status rule still applies to admins.
- **Every cell is tested** by `npm run roles`: 28 checks, all passing.

### Richardson Maturity Model: Level 2
The API uses separate resource URIs (`/hubs`, `/parcels/:id`) and the correct HTTP verbs (GET, POST, PATCH) with meaningful status codes (200, 201, 400, 401, 403, 404, 409, 500). It does not return hypermedia links (HATEOAS) that tell the client what it can do next, so it does not reach Level 3.

---

## 3. Lazy loading: bundle size (Task 2)

`AgentPanel` is loaded with `React.lazy(() => import('./pages/AgentPanel'))` inside `<Suspense fallback="Loading agent tools…">`.

| Build | Main JS bundle | gzip | Separate AgentPanel chunk |
|---|---|---|---|
| Before lazy loading (commit `c358fff`) | `index-*.js` **334.41 kB** | 107.78 kB | none |
| After lazy loading (commit `d292782`) | `index-*.js` **333.05 kB** | 107.94 kB | `AgentPanel-*.js` **3.43 kB** (1.24 kB gzip) |

Build output after lazy loading:
```
dist/index.html                       0.86 kB │ gzip:   0.46 kB
dist/assets/index-Cvb5pru8.css       10.85 kB │ gzip:   2.81 kB
dist/assets/AgentPanel-c5CzdGEr.js    3.43 kB │ gzip:   1.24 kB
dist/assets/index-CIJkaiyL.js       333.05 kB │ gzip: 107.94 kB
```

**Analysis:**
- The raw main bundle shrinks by 1.36 kB, because the panel's code moved into its own chunk.
- The gzip size grows by 0.16 kB, because the main bundle now includes React's lazy-loading runtime.
- The saving is small because the panel itself is small. Most of the 333 kB is React, ReactDOM and React Router.
- The real benefit is that customers never download agent-only code. As the agent tools grow, that saving grows with them.

I checked in the browser that `AgentPanel` is not requested on `/`, `/book` or `/my-parcels`, and is requested when `/agent` opens.

The table compares the two commits named in it. Later commits added the admin role, redesigned the UI and added the logo, so the current build is larger: main bundle 342.31 kB (110.59 kB gzip), `AgentPanel` chunk 5.11 kB (1.69 kB gzip). AgentPanel is still a separate, lazy-loaded chunk.

---

## 4. Caching: response times (Task 5a, 5b)

`GET /api/v1/hubs` is cached in node-cache under the single key `hubs:all` with a 60s TTL. The response carries `X-Cache: MISS` when it was read from MongoDB and `X-Cache: HIT` when it was served from memory. `PATCH /hubs/:id` calls `cache.del('hubs:all')`, so the next GET is a MISS and shows the updated hub.

Recorded for `GET /api/v1/hubs` against local MongoDB. Each MISS was forced by clearing the cache with `PATCH /hubs/:id` first. The same sequence can be re-run with `npm run measure`.

| Request | X-Cache | Response time |
|---|---|---|
| 1 | MISS | 2.09 ms |
| 2 | MISS | 1.97 ms |
| 3 | MISS | 2.57 ms |
| 4 | HIT | 0.71 ms |
| 5 | HIT | 0.57 ms |
| 6 | HIT | 0.52 ms |
| **Average** | **MISS 2.21 ms** | **HIT 0.60 ms** |

**Interpretation:** a HIT averages about 3.7× faster than a MISS because it is served from memory without querying MongoDB, a saving that grows with the hub list and with database load at peak hours.

---

## 5. Event-driven background work (Task 5c)

- **`events/parcelEvents.js`** defines `class ParcelEvents extends EventEmitter` and exports one shared instance.
- **`POST /parcels`** sends its 201 response first, then emits `parcel-booked` with `{ trackingId, destinationCity, email }`.
- **`listeners/notificationListener.js`** handles the event. It is registered once, in `server.js`. It:
  - logs `[NOTIFY] start`
  - waits 2 seconds (`await delay(2000)`)
  - logs `[NOTIFY] done`
  - wraps everything in `try/catch`, so a failure is logged and never crashes the server.

Console evidence: the POST is logged with its 6.53 ms response time about 2 seconds before `[NOTIFY] done`.
```
[NOTIFY] start 2026-12-08T08:02:23.904Z -> demo.customer@swiftparcel.test: parcel SP1796716943900705 booked to Surat
[POST] [/api/v1/parcels] [201] [6.53 ms]
[NOTIFY] done  2026-12-08T08:02:25.916Z -> demo.customer@swiftparcel.test: SMS sent for SP1796716943900705
```

---

## 6. Scaling analysis (Task 5d)

With 3 instances behind a load balancer, each instance has its own node-cache, so a `PATCH /hubs/:id` on one instance clears only its own copy and the other two serve a stale hub list for up to 60s.
The in-process EventEmitter only reaches listeners in the same process, so a notification is lost if that instance crashes during the 2s delay, and the work cannot be shared between instances.
Replace node-cache with a shared cache such as Redis, so one `DEL` invalidates every instance, and replace the EventEmitter with a durable queue such as BullMQ on Redis or RabbitMQ, consumed by separate workers.
That keeps the API instances stateless: all shared state lives in MongoDB, Redis or the queue, so any instance can serve any request.

---

## 7. Frontend

| Route | Component | Guard |
|---|---|---|
| `/` | LoginPage (login + register) | Logged-in users are redirected to their home page |
| `/book` | BookParcelPage | `ProtectedRoute roles={['customer']}` |
| `/my-parcels` | MyParcelsPage | `ProtectedRoute roles={['customer']}` |
| `/agent` | AgentPanel (lazy) | `ProtectedRoute roles={['agent','admin']}`; a customer is sent to `/my-parcels`. Admins also see an Accounts table |

- **`AuthContext`** holds `{ customer, token, role }` plus `login()` and `logout()`, and persists them in `localStorage`. `ProtectedRoute` redirects to `/` when there is no token.
- **`ParcelCard`** is presentational:
  - It takes `trackingId, destinationCity, weightKg, serviceType, status, charge, onCancel`.
  - It shows a coloured status pill from a colour-map object.
  - It shows an `EXPRESS` tag only for express parcels.
  - It shows a Cancel button only when the status is `booked`, which calls `onCancel(trackingId)`.
- **`BookParcelPage`:**
  - Uses controlled inputs.
  - The "Estimated charge: ₹…" line is derived during render (`const estimate = …`) rather than stored in state.
  - On submit it POSTs and shows the returned `trackingId`.
- **`MyParcelsPage`:**
  - Calls `GET /parcels/my` in `useEffect` with `Authorization: Bearer <token>`.
  - Keeps `parcels`, `loading` and `error` state; `loading` is reset in `finally`.
  - Shows "Unable to load your parcels. Please try again." on failure.
  - A 401 calls `logout()` and redirects to `/`.
  - The status filter uses `.filter()` at render time, with no new request.
  - Cancel PATCHes the parcel and replaces only that parcel in state.
- **Design** (full brief in `docs/DESIGN.md`):
  - A dispatch-board layout: a slim icon rail, a top bar, and modules separated by 1px lines instead of boxed cards.
  - Generous whitespace, a white canvas, and one high-vis amber accent.
  - The Onest typeface with tabular figures.
  - The signature element is the **journey track**, a four-step line showing booked → in transit → out for delivery → delivered.
  - No gradients or shadows. Responsive down to 375px, where the rail becomes a bottom tab bar.

---

## 8. Git workflow

Each verified milestone is its own commit, using Conventional Commit messages: `chore`, `feat(db)`, `feat(api)`, `feat(ui)`, `perf(ui)`, `docs`, `feat(auth)` and `style(ui)`. The redesign was built on a separate branch (`redesign/dashboard`) and merged into `main` after review. `.env` files are ignored; only the `.env.example` files are committed.

## 9. Known limitations
- Admins cannot create or deactivate accounts from the UI; the Accounts section is read-only.
- The JWT is stored in `localStorage` for simplicity. In production, an httpOnly cookie would reduce XSS exposure.
- No rate limiting on `/auth/login`. In production, add `express-rate-limit`.
- The notification is simulated with a delay, and no real SMS is sent.
