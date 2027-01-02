const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const root = path.resolve(__dirname, "../..");
const frontend = path.join(root, "frontend");

test("all HTML pages referenced by the main navigation exist", () => {
  const pages = [
    "index.html",
    "search-tutors.html",
    "tutor-register.html",
    "login.html",
    "parent-register.html",
    "tutor-profile.html",
    "booking-request.html",
    "parent-dashboard.html",
    "tutor-dashboard.html",
    "admin-dashboard.html",
  ];
  for (const page of pages) {
    assert.equal(fs.existsSync(path.join(frontend, page)), true, `${page} should exist`);
  }
});

test("protected dashboard pages load role guard and feature scripts", () => {
  const dashboards = [
    ["parent-dashboard.html", "js/parent-dashboard.js"],
    ["tutor-dashboard.html", "js/tutor-dashboard.js"],
    ["admin-dashboard.html", "js/admin-dashboard.js"],
  ];
  for (const [page, script] of dashboards) {
    const html = fs.readFileSync(path.join(frontend, page), "utf8");
    assert.match(html, /js\/auth-guard\.js/);
    assert.match(html, new RegExp(script.replace("/", "\\/")));
  }
});

test("no placeholder tutor UID remains in booking pages", () => {
  for (const page of ["booking.html", "booking-request.html"]) {
    const html = fs.readFileSync(path.join(frontend, page), "utf8");
    assert.doesNotMatch(html, /SAMPLE_|DUMMY_|PLACEHOLDER_/i);
  }
});
