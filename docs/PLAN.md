# SwiftParcel — Plan & Specification (Set A)

## 1. Problem analysis

SwiftParcel books parcels by phone and tracks them in a spreadsheet. That causes three problems, each with a fix:

| Problem | Root cause | Fix |
|---|---|---|
| Customers cannot see where their parcel is | There is no customer-facing system | Self-service booking and a "My parcels" view |
| Agents overwrite each other's updates | A shared spreadsheet has no rules about who can change what | The server enforces a forward-only status flow and role checks |
| The hub list is slow at peak hours | The same rarely-changing list is read from storage every time | node-cache with a TTL and invalidate-on-write |

**Users:** customers (book, track, cancel), delivery agents (advance status, toggle hubs) and admins (reserved role).

**Assumptions**
- The charge is computed only on the server. The value the client shows is an estimate.
- Agents are created through the seed script, which writes `role: 'agent'` directly to MongoDB. The register endpoint always creates customers.

**Constraints:** React (Vite), Express, MongoDB and Mongoose only; 3-hour exam; every line must be explainable in the viva.

## 2. Requirements

### Functional
| ID | Requirement |
|---|---|
| FR-001 | Customer registration (role forced to `customer`, bcrypt hash) |
| FR-002 | Login issues a JWT `{ id, role }`, valid for 1h |
| FR-003 | Public list of hubs (cached) |
| FR-004 | Agent toggles a hub's `isOperational` and invalidates the cache |
| FR-005 | Customer books a parcel; the server computes the charge and generates the trackingId |
| FR-006 | Customer lists their own parcels, newest first, with the hub populated |
| FR-007 | Owner cancels a parcel, only while its status is `booked` |
| FR-008 | Agent moves a parcel forward exactly one status step |
| FR-009 | Booking emits `parcel-booked`; the listener simulates an SMS (2s) without blocking the response |
| FR-010 | UI: Login, BookParcel (live estimate), MyParcels (filter, cancel), lazy AgentPanel |

### Non-functional
| ID | Requirement |
|---|---|
| NFR-001 | Cached `GET /hubs` is measurably faster (X-Cache MISS/HIT) |
| NFR-002 | The AgentPanel is its own JS chunk, loaded only on `/agent` |
| NFR-003 | Every error response is `{ success:false, message }` with no stack trace |
| NFR-004 | Every request is logged as `[METHOD] [PATH] [STATUS] [ms]` |

### Security
| ID | Requirement |
|---|---|
| SEC-001 | Passwords are stored as bcrypt hashes; `select:false`; never returned |
| SEC-002 | `authGuard` returns 401 for a missing, invalid or expired token |
| SEC-003 | `authorize(...roles)` returns 403 for a wrong role; ownership check returns 403 |
| SEC-004 | Secrets live only in `.env`; only `.env.example` is committed |

### API
| ID | Method | Path | Access |
|---|---|---|---|
| API-001 | POST | /api/v1/auth/register | Public |
| API-002 | POST | /api/v1/auth/login | Public |
| API-003 | GET | /api/v1/hubs | Public |
| API-004 | PATCH | /api/v1/hubs/:id | Agent |
| API-005 | POST | /api/v1/parcels | Customer |
| API-006 | GET | /api/v1/parcels/my | Customer |
| API-007 | PATCH | /api/v1/parcels/:id/cancel | Owner |
| API-008 | PATCH | /api/v1/parcels/:id/status | Agent |
| API-009 | GET | /api/v1/parcels | Agent (extra, feeds the AgentPanel) |

## 3. Architecture

```
React (Vite)  ──axios + Bearer JWT──▶  Express app
                                        requestLogger → cors → express.json
                                        → /api/v1 routers (authGuard → authorize → validate → controller)
                                        → 404 handler → errorHandler
                                         │                 │
                                    node-cache        parcelEvents (EventEmitter)
                                    'hubs:all'             └─▶ notificationListener (2s SMS sim)
                                         │
                                     MongoDB (Mongoose): customers, hubs, parcels
```

**Backend layout:** `config/`, `models/`, `controllers/`, `routes/`, `middleware/` (one file each), `events/parcelEvents.js`, `listeners/notificationListener.js`, `utils/cache.js`, `seed.js`, `server.js`.

**Frontend layout:** `src/context/AuthContext.jsx`, `src/services/api.js`, `src/components/` (NavBar, ParcelCard, ProtectedRoute), `src/pages/` (LoginPage, BookParcelPage, MyParcelsPage, AgentPanel).

**Why this stack:** it is the stack the exam requires. bcryptjs is a pure-JavaScript bcrypt, so it needs no native build on Windows and uses the same algorithm and hash format.

## 4. Design brief

- **Subject:** a regional courier. The interface borrows from the courier's own world: waybills, consignment labels and the sorting-hub manifest.
- **Identity:** a "printed waybill" look:
  - warm off-white paper (`#F3EFE6`) with near-black ink (`#16140F`)
  - hairline rules and 2px black label borders
  - square corners (2px radius at most); no gradients, no glows, no shadows
- **Typography:**
  - **Archivo**, an industrial grotesque used for signage. Headings use its condensed, heavy weights in uppercase.
  - **IBM Plex Mono** for tracking IDs, weights and money, which are figures people read off a label.
  - The type scale is 12 / 14 / 16 / 20 / 28 / 44.
- **Colour:**
  - One accent, signal vermilion `#D2401E`, like a courier's "priority" stamp. It is used only for the EXPRESS tag and the primary action.
  - Status pills use the colour map the brief requires (blue, orange, purple, green, grey), muted to ink-friendly tones.
- **Spacing:** a 4px base, with steps of 4 / 8 / 12 / 16 / 24 / 32 / 48.
- **Layout:**
  - a single column with a left-aligned reading line (max 960px)
  - the NavBar works like a manifest header strip
  - a ParcelCard is laid out like a waybill: a large mono tracking ID, then label/value fields in a grid
- **Hierarchy:** the tracking ID and status come first, then route and weight, then charge, then actions.
- **Interactions:** the live estimate sits beside the form like a receipt total. The filter is a native `<select>`. Cancel is a plain outlined button. No animation beyond focus and hover states.

## 5. Milestones (each ends in a verified commit)

1. **chore:** project foundation: `/frontend` and `/backend`, env templates
2. **feat(db):** Mongoose schemas, validation, index, seed, error mapping (Task 4)
3. **feat(api):** auth, middleware pipeline, REST endpoints (Task 3)
4. **feat(api):** node-cache on hubs and the event-driven notification (Task 5)
5. **feat(ui):** components, routing, AuthContext, BookParcel estimate (Task 1)
6. **feat(ui):** API wiring, filter, cancel, lazy AgentPanel (Task 2)
7. **docs:** README with measurements, Richardson level, scaling analysis
