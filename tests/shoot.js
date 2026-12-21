// Screenshot helper for design reviews.
// node tests/shoot.js <path> <out.png> [--w 1440] [--h 900] [--full] [--at "#selector"] [--scale 1]
// Starts a static server, opens the page, scrolls through it so scroll-triggered
// animations finish, then saves either the viewport at --at, or the full page.
const { chromium } = require("playwright");
const { spawn } = require("child_process");
const net = require("net");
const http = require("http");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const args = process.argv.slice(2);
const urlPath = args[0];
const out = args[1];
const opt = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i === -1 ? fallback : args[i + 1];
};
const width = Number(opt("w", 1440));
const height = Number(opt("h", 900));
const scale = Number(opt("scale", 1));
const full = args.includes("--full");
const at = opt("at", "");

if (!urlPath || !out) {
  console.error('usage: node tests/shoot.js <path> <out.png> [--w 1440] [--h 900] [--full] [--at "#id"] [--scale 1]');
  process.exit(1);
}

const freePort = () => new Promise((resolve) => {
  const srv = net.createServer();
  srv.listen(0, "127.0.0.1", () => { const { port } = srv.address(); srv.close(() => resolve(port)); });
});
const waitFor = (url) => new Promise((resolve, reject) => {
  let n = 50;
  const attempt = () => http.get(url, (r) => { r.resume(); resolve(); })
    .on("error", () => (n-- <= 0 ? reject(new Error("no server")) : setTimeout(attempt, 100)));
  attempt();
});

(async () => {
  const port = await freePort();
  const server = spawn("python3", ["-m", "http.server", String(port), "--bind", "127.0.0.1", "--directory", ROOT], { stdio: "ignore" });
  const base = `http://127.0.0.1:${port}`;
  await waitFor(base + "/index.html");
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: scale });
    page.on("pageerror", (e) => console.log("pageerror:", e.message));
    page.on("console", (m) => { if (m.type() === "error") console.log("console:", m.text()); });
    await page.goto(base + urlPath, { waitUntil: "networkidle", timeout: 60000 });
    await page.waitForTimeout(1200);
    const total = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < total; y += 450) {
      await page.mouse.wheel(0, 450);
      await page.waitForTimeout(110);
    }
    await page.waitForTimeout(1200);
    if (at) {
      await page.evaluate((sel) => {
        const el = document.querySelector(sel);
        if (!el) throw new Error(`no element ${sel}`);
        const top = el.getBoundingClientRect().top + window.scrollY - 80;
        if (window.WL && window.WL.lenis) window.WL.lenis.scrollTo(top, { immediate: true });
        else window.scrollTo(0, top);
      }, at);
      await page.waitForTimeout(1500);
      await page.screenshot({ path: out });
    } else if (full) {
      await page.evaluate(() => (window.WL && window.WL.lenis ? window.WL.lenis.scrollTo(0, { immediate: true }) : window.scrollTo(0, 0)));
      await page.waitForTimeout(900);
      await page.screenshot({ path: out, fullPage: true });
    } else {
      await page.evaluate(() => (window.WL && window.WL.lenis ? window.WL.lenis.scrollTo(0, { immediate: true }) : window.scrollTo(0, 0)));
      await page.waitForTimeout(900);
      await page.screenshot({ path: out });
    }
    console.log("saved", out);
  } finally {
    await browser.close();
    server.kill();
  }
})().catch((e) => { console.error(e); process.exit(1); });
