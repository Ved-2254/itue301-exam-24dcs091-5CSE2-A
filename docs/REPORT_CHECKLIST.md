# Report checklist: `24DCS091_SetA_Report.pdf`

**Before you start:**
- Run `npm start` in `backend/` and `npm run dev` in `frontend/`.
- In Postman, create a variable `baseUrl` = `http://localhost:5000/api/v1`.
- The agent and admin logins are `SEED_AGENT_*` and `SEED_ADMIN_*` in `backend/.env`.

## Postman: required by the paper

| # | Request | What must be visible |
|---|---|---|
| 1 | `POST {{baseUrl}}/parcels`, header `Authorization: Bearer <customer token>`, body `{"originHubId":"<hub _id>","destinationCity":"Surat","weightKg":2,"serviceType":"express"}` | **201 Created**, `charge: 135`, `trackingId` |
| 2 | Task 4 error: `POST {{baseUrl}}/auth/register` with an existing email, **or** the parcel POST with `"weightKg": 50` | **409** "Email already registered", **or** **400** "Weight cannot exceed 30 kg" with `errors` |
| 3 | `GET {{baseUrl}}/hubs`, the first call after a server start (or after a toggle) | Headers tab: **`X-Cache: MISS`** |
| 4 | `GET {{baseUrl}}/hubs` again within 60s | Headers tab: **`X-Cache: HIT`** |
| 5 | 3 MISS + 3 HIT timings for the README table | The response time for each call. Force each MISS with `PATCH {{baseUrl}}/hubs/<id>` twice (agent token), then GET. |

## Postman: optional viva evidence
6. `POST /auth/login` returning **200** with `token`.
7. `GET /parcels/my` without a token returning **401**.
8. `PATCH /parcels/:id/status` with a customer token returning **403**.
9. `PATCH /parcels/:id/status` with an agent token, skipping a step, returning **400**.
10. `PATCH /parcels/:id/cancel` with another customer's token returning **403**.
11. `PATCH /hubs/abc` with the agent token returning **400** "Invalid _id" (CastError).

## MongoDB Compass (database `swiftparcel_24dcs091`)
12. **Required:** the `parcels` collection with one document expanded: `trackingId`, `customerId`, `originHubId`, `weightKg`, `serviceType`, `charge`, `status`, `createdAt`.
13. Optional: `parcels` → Indexes tab showing `customerId_1_createdAt_-1` and the unique `trackingId_1`.
14. Optional: `hubs`, with 3 documents and one where `isOperational: false`.
15. Optional: `customers`, showing `password` as a bcrypt hash (`$2b$10$…`).

## Browser and terminal (required by the paper)
16. MyParcelsPage showing parcel rows with coloured status pills and the status filter.
17. `npm run build` output showing the separate `AgentPanel-*.js` chunk.
18. DevTools Network tab with **Slow 3G** throttling, where the AgentPanel chunk loads only after opening `/agent`.
19. Backend console: `[POST] [/api/v1/parcels] [201] [… ms]` appears **before** `[NOTIFY] done`.

## Submit
- The public repo link and the final commit SHA (`git rev-parse HEAD` after pushing).
- `24DCS091_SetA_Report.pdf`, through the faculty's Google Form.
