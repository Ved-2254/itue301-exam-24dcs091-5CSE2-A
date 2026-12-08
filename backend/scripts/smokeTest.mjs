// Smoke test for every endpoint. Start the server first, then: npm run smoke
import fs from 'fs';
const env = Object.fromEntries(fs.readFileSync(process.argv[2] || new URL('../.env', import.meta.url), 'utf8').split(/\r?\n/).filter(Boolean).map(l => l.split(/=(.*)/s).slice(0, 2)));
const B = 'http://localhost:5000/api/v1';
let pass = 0, fail = 0;
const call = async (method, path, body, token) => {
  const r = await fetch(B + path, { method, headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) }, body: body === undefined ? undefined : (typeof body === 'string' ? body : JSON.stringify(body)) });
  let j = null; try { j = await r.json(); } catch {}
  return { s: r.status, j, h: r.headers };
};
const expect = (name, got, want, extra = '') => {
  const ok = got === want; ok ? pass++ : fail++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}: ${got}${ok ? '' : ` (want ${want})`} ${extra}`);
};

const email = `cust${Date.now()}@test.local`;
const other = `other${Date.now()}@test.local`;
let r = await call('POST', '/auth/register', { name: 'Test Customer', email, password: 'secret123', phone: '9876543210', role: 'admin' });
expect('register 201', r.s, 201); expect('register forces role=customer', r.j.data.role, 'customer'); expect('no password in response', 'password' in r.j.data, false);
r = await call('POST', '/auth/register', { name: 'Dup', email, password: 'secret123' }); expect('duplicate email 409', r.s, 409, r.j.message);
r = await call('POST', '/auth/register', { name: '', email: 'bad', password: 'secret123' }); expect('register validation 400', r.s, 400, r.j.message);
r = await call('POST', '/auth/register', '{bad json', undefined); expect('malformed JSON 400', r.s, 400, r.j.message);
await call('POST', '/auth/register', { name: 'Other', email: other, password: 'secret123' });
r = await call('POST', '/auth/login', { email, password: 'wrong' }); expect('bad login 401', r.s, 401);
r = await call('POST', '/auth/login', { email: email.toUpperCase(), password: 'secret123' }); expect('login 200', r.s, 200); const tok = r.j.token;
r = await call('POST', '/auth/login', { email: other, password: 'secret123' }); const otherTok = r.j.token;
r = await call('POST', '/auth/login', { email: env.SEED_AGENT_EMAIL, password: env.SEED_AGENT_PASSWORD }); expect('agent login 200', r.s, 200); expect('agent role', r.j.data.role, 'agent'); const agentTok = r.j.token;

r = await call('GET', '/hubs'); expect('hubs 200', r.s, 200, `count=${r.j.count}`);
const opHub = r.j.data.find(h => h.isOperational), closedHub = r.j.data.find(h => !h.isOperational);

r = await call('POST', '/parcels', { originHubId: opHub._id, destinationCity: 'Surat', weightKg: 2 }); expect('no token 401', r.s, 401, r.j.message);
r = await call('POST', '/parcels', { originHubId: opHub._id, destinationCity: 'Surat', weightKg: 2 }, 'garbage'); expect('bad token 401', r.s, 401, r.j.message);
r = await call('POST', '/parcels', { originHubId: opHub._id, destinationCity: 'Surat', weightKg: 2 }, agentTok); expect('agent cannot book 403', r.s, 403);
r = await call('POST', '/parcels', { originHubId: opHub._id, destinationCity: '', weightKg: '2', serviceType: 'air' }, tok); expect('validateParcel 400', r.s, 400, r.j.message);
r = await call('POST', '/parcels', { originHubId: closedHub._id, destinationCity: 'Surat', weightKg: 2 }, tok); expect('closed hub 400', r.s, 400, r.j.message);
r = await call('POST', '/parcels', { originHubId: '64b000000000000000000000', destinationCity: 'Surat', weightKg: 2 }, tok); expect('missing hub 400', r.s, 400, r.j.message);
r = await call('POST', '/parcels', { originHubId: 'not-an-id', destinationCity: 'Surat', weightKg: 2 }, tok); expect('CastError 400', r.s, 400, r.j.message);
r = await call('POST', '/parcels', { originHubId: opHub._id, destinationCity: 'Surat', weightKg: 45 }, tok); expect('weight max ValidationError 400', r.s, 400, r.j.message);
r = await call('POST', '/parcels', { originHubId: opHub._id, destinationCity: 'Surat', weightKg: 2, serviceType: 'express', charge: 1 }, tok);
expect('book 201', r.s, 201); expect('server charge 135', r.j.data.charge, 135); const p1 = r.j.data;
r = await call('POST', '/parcels', { originHubId: opHub._id, destinationCity: 'Rajkot', weightKg: 1.25 }, tok); expect('book standard charge 75', r.j.data.charge, 75); const p2 = r.j.data;

r = await call('GET', '/parcels/my', undefined, tok); expect('my parcels 200', r.s, 200); expect('newest first', r.j.data[0]._id, p2._id); expect('hub populated', typeof r.j.data[0].originHubId.name, 'string');
r = await call('GET', '/parcels', undefined, tok); expect('customer cannot list all 403', r.s, 403);
r = await call('GET', '/parcels', undefined, agentTok); expect('agent list all 200', r.s, 200);

r = await call('PATCH', `/parcels/${p1._id}/cancel`, undefined, otherTok); expect('cancel not owner 403', r.s, 403);
r = await call('PATCH', `/parcels/${p1._id}/status`, { status: 'out-for-delivery' }, agentTok); expect('skip status 400', r.s, 400, r.j.message);
r = await call('PATCH', `/parcels/${p1._id}/status`, { status: 'in-transit' }, tok); expect('customer status 403', r.s, 403);
r = await call('PATCH', `/parcels/${p1._id}/status`, { status: 'in-transit' }, agentTok); expect('forward status 200', r.s, 200);
r = await call('PATCH', `/parcels/${p1._id}/status`, { status: 'booked' }, agentTok); expect('backward status 400', r.s, 400);
r = await call('PATCH', `/parcels/${p1._id}/cancel`, undefined, tok); expect('cancel non-booked 400', r.s, 400, r.j.message);
r = await call('PATCH', `/parcels/${p2._id}/cancel`, undefined, tok); expect('cancel own booked 200', r.s, 200); expect('status cancelled', r.j.data.status, 'cancelled');
r = await call('PATCH', `/parcels/${p2._id}/status`, { status: 'booked' }, agentTok); expect('cancelled cannot move 400', r.s, 400, r.j.message);
r = await call('PATCH', `/parcels/64b000000000000000000000/cancel`, undefined, tok); expect('cancel missing 404', r.s, 404);
r = await call('PATCH', `/hubs/${opHub._id}`, undefined, tok); expect('customer toggle hub 403', r.s, 403);
r = await call('GET', '/nope'); expect('unknown route 404', r.s, 404, r.j.message);
console.log(`\n${pass} passed, ${fail} failed`);
