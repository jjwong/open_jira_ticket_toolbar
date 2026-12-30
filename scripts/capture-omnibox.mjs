import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import puppeteer from "puppeteer-core";

const root = process.cwd();
const chromePath = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const profile = path.join(os.tmpdir(), "ojira-omnibox-profile");
const port = 9333;

fs.rmSync(profile, { recursive: true, force: true });

const chrome = spawn(
  chromePath,
  [
    `--user-data-dir=${profile}`,
    `--disable-extensions-except=${root}`,
    `--load-extension=${root}`,
    "--no-first-run",
    "--no-default-browser-check",
    "--window-size=1280,800",
    "--window-position=20,20",
    `--remote-debugging-port=${port}`,
    "about:blank",
  ],
  { stdio: "ignore" }
);

async function waitForDebugger() {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    try {
      const response = await fetch(`http://127.0.0.1:${port}/json/version`);
      if (response.ok) return;
    } catch (error) {
      // Chrome is still starting.
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error("Chrome debugging port did not open");
}

await waitForDebugger();
const browser = await puppeteer.connect({
  browserURL: `http://127.0.0.1:${port}`,
  defaultViewport: null,
});

let extensionId = "";
for (let attempt = 0; attempt < 40 && !extensionId; attempt += 1) {
  const worker = browser
    .targets()
    .find((target) => target.type() === "service_worker" && target.url().startsWith("chrome-extension://"));
  if (worker) {
    extensionId = new URL(worker.url()).host;
    break;
  }
  await new Promise((resolve) => setTimeout(resolve, 250));
}
if (!extensionId) {
  throw new Error("Extension service worker not found");
}

const setup = await browser.newPage();
await setup.goto(`chrome-extension://${extensionId}/popup.html`);
await setup.evaluate(() => {
  return new Promise((resolve) => {
    chrome.storage.sync.set(
      {
        useURL: "https://example.atlassian.net",
        useDefaultProject: "STACK",
        useProjectTracker: 1,
        useAllowUnderscores: false,
      },
      resolve
    );
  });
});
await setup.close();

const pages = await browser.pages();
const page = pages.find((item) => item.url() === "about:blank") || pages[0];
await page.bringToFront();
fs.writeFileSync(path.join(root, "screenshots", "omnibox-extension-id.txt"), extensionId);
console.log("ready", extensionId);
browser.disconnect();
