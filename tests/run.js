// Test runner for the WanderLux static site.
// Usage: node tests/run.js            -> runs every tests/*.test.js
//        node tests/run.js home site  -> runs only home.test.js and site.test.js
// Starts a throwaway static server, drives Chromium through Playwright,
// prints PASS/FAIL per step and exits non-zero if anything failed.
const { chromium } = require("playwright");
const { spawn } = require("child_process");
const assert = require("assert/strict");
const fs = require("fs");
const net = require("net");
const path = require("path");
const http = require("http");

const ROOT = path.resolve(__dirname, "..");

function freePort() {
  return new Promise((resolve) => {
    const srv = net.createServer();
    srv.listen(0, "127.0.0.1", () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });
}

function waitForServer(url, tries = 50) {
  return new Promise((resolve, reject) => {
    const attempt = (n) => {
      http.get(url, (res) => { res.resume(); resolve(); })
        .on("error", () => (n <= 0 ? reject(new Error("server did not start")) : setTimeout(() => attempt(n - 1), 100)));
    };
    attempt(tries);
  });
}

(async () => {
  const filter = process.argv.slice(2);
  const files = fs.readdirSync(__dirname)
    .filter((f) => f.endsWith(".test.js"))
    .filter((f) => !filter.length || filter.includes(f.replace(".test.js", "")))
    .sort();

  const port = await freePort();
  const server = spawn("python3", ["-m", "http.server", String(port), "--bind", "127.0.0.1", "--directory", ROOT], { stdio: "ignore" });
  const base = `http://127.0.0.1:${port}`;
  await waitForServer(base + "/index.html");

  const browser = await chromium.launch();
  const results = [];

  // Opens a page in a fresh context and records problems that every test cares about.
  async function open(urlPath, options = {}) {
    const { viewport = { width: 1440, height: 900 }, waitUntil = "load", ...ctxOptions } = options;
    const context = await browser.newContext({ viewport, ...ctxOptions });
    const page = await context.newPage();
    const errors = [];
    const failed = [];
    page.on("pageerror", (err) => errors.push(`pageerror: ${err.message}`));
    page.on("console", (msg) => {
      if (msg.type() !== "error") return;
      const url = (msg.location() && msg.location().url) || "";
      if (/Failed to load resource/.test(msg.text())) return; // covered by response checks below
      if (url && !url.startsWith(base)) return; // third-party frames (maps) are not ours
      errors.push(`console: ${msg.text()}`);
    });
    page.on("response", (res) => {
      if (res.url().startsWith(base) && res.status() >= 400) failed.push(`${res.status()} ${res.url()}`);
    });
    page.on("requestfailed", (req) => {
      if (req.url().startsWith(base)) failed.push(`failed ${req.url()}`);
    });
    const response = await page.goto(base + urlPath, { waitUntil });
    return { page, context, errors, failed, response };
  }

  async function step(name, fn) {
    try {
      await fn();
      results.push({ name, ok: true });
      console.log(`  PASS  ${name}`);
    } catch (err) {
      results.push({ name, ok: false, err });
      console.log(`  FAIL  ${name}\n        ${String(err && err.message || err).split("\n").join("\n        ")}`);
    }
  }

  const ctx = { base, browser, assert, step, open, ROOT };
  try {
    for (const file of files) {
      console.log(`\n${file}`);
      await require(path.join(__dirname, file))(ctx);
    }
  } finally {
    await browser.close();
    server.kill();
  }

  const failedCount = results.filter((r) => !r.ok).length;
  console.log(`\n${results.length - failedCount} passed, ${failedCount} failed`);
  process.exit(failedCount ? 1 : 0);
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
