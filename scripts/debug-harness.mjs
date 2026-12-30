import puppeteer from "puppeteer-core";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const server = http.createServer((req, res) => {
  const file = path.join(root, decodeURIComponent(req.url.split("?")[0]).replace(/^\//, ""));
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    res.writeHead(404);
    res.end("no");
    return;
  }
  const ext = path.extname(file);
  const type =
    ext === ".js" ? "text/javascript" : ext === ".css" ? "text/css" : ext === ".html" ? "text/html" : "application/octet-stream";
  res.writeHead(200, { "content-type": type });
  fs.createReadStream(file).pipe(res);
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const port = server.address().port;
const browser = await puppeteer.launch({
  executablePath: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  headless: true,
});
const page = await browser.newPage();
page.on("console", (message) => console.log("console", message.type(), message.text()));
page.on("pageerror", (error) => console.log("pageerror", error.message));
page.on("requestfailed", (request) => console.log("fail", request.url()));
await page.setViewport({ width: 1280, height: 800 });
await page.goto(`http://127.0.0.1:${port}/screenshots/harness/store.html?shot=1`, {
  waitUntil: "networkidle0",
});
await new Promise((resolve) => setTimeout(resolve, 800));
const frame = page.frames().find((item) => item.url().includes("popup.html"));
console.log(
  await frame.evaluate(() => ({
    toggle: document.getElementById("toggleProject").textContent,
    preview: document.getElementById("ticket-preview").textContent,
    reviewHidden: document.getElementById("review-prompt").hidden,
    reviewDisplay: getComputedStyle(document.getElementById("review-prompt")).display,
  }))
);
await page.screenshot({ path: "screenshots/debug-store.png" });
await browser.close();
server.close();
