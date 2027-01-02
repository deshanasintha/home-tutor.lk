const assert = require("node:assert/strict");
const http = require("node:http");
const test = require("node:test");

const app = require("../../backend/server");

let server;

test.before(() => {
  server = http.createServer(app);
  server.listen(0);
});

test.after(() => {
  server.close();
});

test("health endpoint responds successfully", async () => {
  const address = server.address();
  const response = await fetch(`http://127.0.0.1:${address.port}/api/health`);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { success: true, status: "ok" });
});

test("booking endpoint requires authentication", async () => {
  const address = server.address();
  const response = await fetch(`http://127.0.0.1:${address.port}/api/bookings`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({}),
  });
  assert.equal(response.status, 401);
  const body = await response.json();
  assert.equal(body.success, false);
});

test("frontend index is served by the Node server", async () => {
  const address = server.address();
  const response = await fetch(`http://127.0.0.1:${address.port}/index.html`);
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /TutorLink LK/);
});
