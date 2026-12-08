// Measures GET /api/v1/hubs: 3 cache MISSes (cache cleared by an agent toggle before each) and 3 HITs.
// Uses one keep-alive connection so TCP connection setup does not hide the server-side difference.
// Start the server first, then: npm run measure
import fs from 'fs';
import http from 'http';

const env = Object.fromEntries(
  fs
    .readFileSync(new URL('../.env', import.meta.url), 'utf8')
    .split(/\r?\n/)
    .filter((l) => l.includes('='))
    .map((l) => l.split(/=(.*)/s).slice(0, 2))
);
const agent = new http.Agent({ keepAlive: true, maxSockets: 1 });

const request = (method, path, { body, token } = {}) =>
  new Promise((resolve, reject) => {
    const t0 = performance.now();
    const req = http.request(
      {
        host: '127.0.0.1',
        port: env.PORT || 5000,
        path: `/api/v1${path}`,
        method,
        agent,
        headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () =>
          resolve({ cache: res.headers['x-cache'], ms: performance.now() - t0, json: JSON.parse(data || '{}') })
        );
      }
    );
    req.on('error', reject);
    req.end(body && JSON.stringify(body));
  });

const { json: login } = await request('POST', '/auth/login', {
  body: { email: env.SEED_AGENT_EMAIL, password: env.SEED_AGENT_PASSWORD },
});
const { json: hubList } = await request('GET', '/hubs'); // also warms up the connection
const hubId = hubList.data[0]._id;

// Toggling a hub twice leaves the data unchanged but deletes the 'hubs:all' cache key.
const clearCache = async () => {
  for (let i = 0; i < 2; i++) await request('PATCH', `/hubs/${hubId}`, { token: login.token });
};

const rows = [];
for (let i = 0; i < 3; i++) {
  await clearCache();
  rows.push(await request('GET', '/hubs'));
}
for (let i = 0; i < 3; i++) rows.push(await request('GET', '/hubs'));

const avg = (c) => rows.filter((r) => r.cache === c).reduce((s, r) => s + r.ms, 0) / 3;
rows.forEach((r, i) => console.log(`#${i + 1}  X-Cache: ${r.cache}  ${r.ms.toFixed(2)} ms`));
console.log(`Average MISS: ${avg('MISS').toFixed(2)} ms | Average HIT: ${avg('HIT').toFixed(2)} ms`);
agent.destroy();
