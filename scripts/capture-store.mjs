import { spawn } from "node:child_process";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const chromePath = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";

const mime = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".png": "image/png",
  ".json": "application/json",
};

function startServer() {
  const server = http.createServer((req, res) => {
    const urlPath = decodeURIComponent(req.url.split("?")[0]);
    const filePath = path.join(root, urlPath.replace(/^\//, ""));
    if (!filePath.startsWith(root) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      res.writeHead(404);
      res.end("missing");
      return;
    }
    res.writeHead(200, { "content-type": mime[path.extname(filePath)] || "application/octet-stream" });
    fs.createReadStream(filePath).pipe(res);
  });
  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => resolve(server));
  });
}

function shot(url, file, width, height) {
  return new Promise((resolve, reject) => {
    const chrome = spawn(
      chromePath,
      [
        "--headless=new",
        "--disable-gpu",
        "--hide-scrollbars",
        `--window-size=${width},${height}`,
        `--screenshot=${file}`,
        "--virtual-time-budget=3000",
        url,
      ],
      { stdio: "inherit" }
    );
    chrome.on("error", reject);
    chrome.on("exit", (code) => {
      if (code === 0) {
        console.log("wrote", file);
        resolve();
        return;
      }
      reject(new Error(`Chrome screenshot failed with exit ${code}`));
    });
  });
}

const server = await startServer();
const port = server.address().port;

for (const n of ["1", "2", "4", "5"]) {
  await shot(
    `http://127.0.0.1:${port}/screenshots/harness/store.html?shot=${n}`,
    path.join(root, "screenshots", `store-${n}.png`),
    1280,
    800
  );
}

await shot(
  `http://127.0.0.1:${port}/screenshots/harness/promo.html?size=small`,
  path.join(root, "screenshots", "promo-440x280.png"),
  440,
  280
);
await shot(
  `http://127.0.0.1:${port}/screenshots/harness/promo.html?size=large`,
  path.join(root, "screenshots", "promo-1400x560.png"),
  1400,
  560
);

server.close();
