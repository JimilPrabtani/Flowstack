import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';

const storefront = new URL(process.env.STOREFRONT_URL ?? 'http://127.0.0.1:3000');
const prometheus = new URL(process.env.PROMETHEUS_URL ?? 'http://127.0.0.1:9090');
const grafana = new URL(process.env.GRAFANA_URL ?? 'http://127.0.0.1:3007');

async function request(path, status, options = {}) {
  const { body, token, cookie, authorization, method = 'GET', base = storefront } = options;
  const headers = {};
  if (authorization) headers.Authorization = authorization;
  if (body) {
    headers['Content-Type'] = 'application/json';
    headers.Origin = storefront.origin.replace('127.0.0.1', 'localhost');
  }
  if (token) headers.Authorization = `Bearer ${token}`;
  if (cookie) headers.Cookie = cookie;
  const response = await fetch(new URL(path, base), {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(15_000),
  });
  assert.equal(response.status, status, `${method} ${path}`);
  return response;
}

const home = await request('/', 200);
assert.match(home.headers.get('content-type'), /^text\/html/);
assert.match(home.headers.get('content-security-policy') ?? '', /default-src 'self'/);
const script = (await home.text()).match(/<script[^>]+src="(\/assets\/[^"]+)"/)?.[1];
assert.ok(script, 'The frontend build contains a JavaScript entry point');
assert.match((await request(script, 200)).headers.get('content-type'), /javascript/);
assert.deepEqual(await (await request('/healthz', 200)).json(), { status: 'ok' });
await request('/checkout', 200);

const catalog = await (await request('/api/products?limit=1', 200)).json();
const product = catalog.data.products[0];
assert.ok(product.id && product.price > 0, 'The catalog contains seeded products');
const detail = await (await request(`/api/products/${product.id}`, 200)).json();
assert.equal(detail.data.price, product.price);

const email = `smoke-${randomUUID()}@example.com`;
const password = `Flowstack-${randomUUID()}!9`;
const registration = await request('/api/auth/register', 201, {
  method: 'POST',
  body: { email, password, firstName: 'Flowstack', lastName: 'Demo' },
});
const account = await registration.json();
const login = await request('/api/auth/login', 200, { method: 'POST', body: { email, password } });
const session = await login.json();
assert.equal(session.user.id, account.user.id);
const refreshCookie = login.headers.get('set-cookie');
assert.match(refreshCookie ?? '', /HttpOnly/i);
const refresh = await request('/api/auth/refresh', 200, {
  method: 'POST',
  body: {},
  cookie: refreshCookie.split(';', 1)[0],
});
const { token } = await refresh.json();
assert.ok(token, 'Refreshing the session returns an access token');

const profile = await (await request('/api/users/profile', 200, { token })).json();
assert.equal(profile.data.email, email);
const shippingAddress = { street: '100 Demo Way', city: 'Portland', state: 'OR', zipCode: '97201', country: 'United States' };
const order = (await (await request('/api/orders', 201, {
  method: 'POST',
  token,
  body: { items: [{ productId: product.id, quantity: 2 }], shippingAddress },
})).json()).data;
assert.equal(order.totalAmount, Math.round(product.price * 200) / 100);
assert.equal(order.paymentStatus, 'pending');
const history = (await (await request('/api/orders/my-orders', 200, { token })).json()).data;
assert.equal(history.length, 1);
assert.equal(history[0].id, order.id);
assert.equal(history[0].totalAmount, order.totalAmount);
assert.deepEqual(history[0].shippingAddress, shippingAddress);
assert.equal(history[0].items[0].productId, product.id);
const saved = (await (await request(`/api/orders/${order.id}`, 200, { token })).json()).data;
assert.deepEqual(saved, history[0]);
await request('/api/auth/logout', 200, {
  method: 'POST',
  body: {},
  cookie: refresh.headers.get('set-cookie').split(';', 1)[0],
});

const expectedTargets = ['auth:3002', 'gateway:3001', 'orders:3005', 'product-service:3003', 'user-service:3006'];
let targetStatus = new Map();
for (let attempt = 0; attempt < 20; attempt += 1) {
  const result = await (await request('/api/v1/targets', 200, { base: prometheus })).json();
  targetStatus = new Map(result.data.activeTargets.map((target) => [target.labels.instance, target.health]));
  if (expectedTargets.every((target) => targetStatus.get(target) === 'up')) break;
  await new Promise((resolve) => setTimeout(resolve, 2_000));
}
for (const target of expectedTargets) assert.equal(targetStatus.get(target), 'up', `Prometheus target ${target}`);
const grafanaHealth = await (await request('/api/health', 200, { base: grafana })).json();
assert.equal(grafanaHealth.database, 'ok');
const grafanaPassword = process.env.GRAFANA_ADMIN_PASSWORD;
if (grafanaPassword) {
  const credentials = Buffer.from(`${process.env.GRAFANA_ADMIN_USER ?? 'admin'}:${grafanaPassword}`);
  const response = await request('/api/dashboards/uid/boutique-microservices', 200, {
    base: grafana,
    authorization: `Basic ${credentials.toString('base64')}`,
  });
  const { dashboard } = await response.json();
  assert.equal(dashboard.title, 'Boutique Microservices');
}

console.log('Storefront, catalog, registration, login, refresh, profile, checkout, order history, logout, Prometheus, and Grafana passed.');
