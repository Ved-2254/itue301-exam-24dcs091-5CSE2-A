// Permission matrix for the three roles: customer, agent, admin.
// Start the server and run `npm run seed` first, then: npm run roles
import fs from 'fs';

const env = Object.fromEntries(
  fs
    .readFileSync(new URL('../.env', import.meta.url), 'utf8')
    .split(/\r?\n/)
    .filter((l) => l.includes('='))
    .map((l) => l.split(/=(.*)/s).slice(0, 2))
);
const API = `http://127.0.0.1:${env.PORT || 5000}/api/v1`;

const call = async (method, path, { body, token } = {}) => {
  const res = await fetch(API + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, json: await res.json().catch(() => ({})) };
};
const login = async (email, password) => (await call('POST', '/auth/login', { body: { email, password } })).json;

// One throwaway customer per run, plus the seeded agent and admin.
const email = `roles${Date.now()}@test.local`;
await call('POST', '/auth/register', { body: { name: 'Role Test', email, password: 'secret123', role: 'admin' } });
const sessions = {
  customer: await login(email, 'secret123'),
  agent: await login(env.SEED_AGENT_EMAIL, env.SEED_AGENT_PASSWORD),
  admin: await login(env.SEED_ADMIN_EMAIL, env.SEED_ADMIN_PASSWORD),
};
const token = (role) => sessions[role].token;

const { json: hubs } = await call('GET', '/hubs');
const hubId = hubs.data.find((h) => h.isOperational)._id;
const book = async () =>
  (await call('POST', '/parcels', { token: token('customer'), body: { originHubId: hubId, destinationCity: 'Surat', weightKg: 1 } })).json.data;
const p1 = await book();
const p2 = await book();

// [description, role, method, path, body, expected status]
const checks = [
  ['register ignores role:admin from client', null, null, null, null, null],
  ['login role', 'customer', 'ROLE', null, null, 'customer'],
  ['login role', 'agent', 'ROLE', null, null, 'agent'],
  ['login role', 'admin', 'ROLE', null, null, 'admin'],

  ['book a parcel', 'customer', 'POST', '/parcels', { originHubId: hubId, destinationCity: 'Pune', weightKg: 2 }, 201],
  ['book a parcel', 'agent', 'POST', '/parcels', { originHubId: hubId, destinationCity: 'Pune', weightKg: 2 }, 403],
  ['book a parcel', 'admin', 'POST', '/parcels', { originHubId: hubId, destinationCity: 'Pune', weightKg: 2 }, 403],

  ['list own parcels', 'customer', 'GET', '/parcels/my', null, 200],
  ['list own parcels', 'agent', 'GET', '/parcels/my', null, 403],
  ['list own parcels', 'admin', 'GET', '/parcels/my', null, 403],

  ['list ALL parcels', 'customer', 'GET', '/parcels', null, 403],
  ['list ALL parcels', 'agent', 'GET', '/parcels', null, 200],
  ['list ALL parcels', 'admin', 'GET', '/parcels', null, 200],

  ['advance status', 'customer', 'PATCH', `/parcels/${p1._id}/status`, { status: 'in-transit' }, 403],
  ['advance status', 'agent', 'PATCH', `/parcels/${p1._id}/status`, { status: 'in-transit' }, 200],
  ['advance status', 'admin', 'PATCH', `/parcels/${p1._id}/status`, { status: 'out-for-delivery' }, 200],
  ['skip a status (rule applies to admin too)', 'admin', 'PATCH', `/parcels/${p1._id}/status`, { status: 'booked' }, 400],

  ['toggle hub', 'customer', 'PATCH', `/hubs/${hubId}`, null, 403],
  ['toggle hub', 'agent', 'PATCH', `/hubs/${hubId}`, null, 200],
  ['toggle hub (back)', 'admin', 'PATCH', `/hubs/${hubId}`, null, 200],

  ['list accounts', 'customer', 'GET', '/customers', null, 403],
  ['list accounts', 'agent', 'GET', '/customers', null, 403],
  ['list accounts', 'admin', 'GET', '/customers', null, 200],
  ['list accounts without token', null, 'GET', '/customers', null, 401],

  ["cancel someone else's parcel", 'agent', 'PATCH', `/parcels/${p2._id}/cancel`, null, 403],
  ["cancel someone else's parcel", 'admin', 'PATCH', `/parcels/${p2._id}/cancel`, null, 403],
  ['cancel own parcel', 'customer', 'PATCH', `/parcels/${p2._id}/cancel`, null, 200],
];

let pass = 0;
let fail = 0;
const report = (ok, label, got, want) => {
  ok ? pass++ : fail++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label.padEnd(52)} ${got}${ok ? '' : ` (want ${want})`}`);
};

for (const [what, role, method, path, body, want] of checks) {
  if (method === null) {
    report(sessions.customer.data.role === 'customer', what, sessions.customer.data.role, 'customer');
    continue;
  }
  if (method === 'ROLE') {
    report(sessions[role].data?.role === want, `${what} [${role}]`, sessions[role].data?.role, want);
    continue;
  }
  const { status, json } = await call(method, path, { body, token: role && token(role) });
  report(status === want, `${what} [${role || 'no token'}]`, status, want);
  if (path === '/customers' && status === 200) {
    const leaked = json.data.some((c) => 'password' in c);
    report(!leaked, 'accounts list hides password hashes [admin]', leaked ? 'leaked' : 'hidden', 'hidden');
  }
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exitCode = fail ? 1 : 0;
