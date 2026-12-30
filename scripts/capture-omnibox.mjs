import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const root = process.cwd();
const chromePath = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const profile = path.join(os.tmpdir(), "ojira-omnibox-profile");
const port = 9333;

fs.rmSync(profile, { recursive: true, force: true });

spawn(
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
  { stdio: "ignore", detached: true }
).unref();

async function waitForDebugger() {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    try {
      const response = await fetch(`http://127.0.0.1:${port}/json/version`);
      if (response.ok) return response.json();
    } catch (error) {
      // Chrome is still starting.
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error("Chrome debugging port did not open");
}

function connectCdp(wsUrl) {
  const socket = new WebSocket(wsUrl);
  let nextId = 1;
  const pending = new Map();

  socket.addEventListener("message", (event) => {
    const message = JSON.parse(event.data);
    if (message.id && pending.has(message.id)) {
      pending.get(message.id)(message);
      pending.delete(message.id);
    }
  });

  const ready = new Promise((resolve, reject) => {
    socket.addEventListener("open", resolve);
    socket.addEventListener("error", reject);
  });

  async function send(method, params = {}, sessionId) {
    await ready;
    const id = nextId;
    nextId += 1;
    socket.send(JSON.stringify({ id, method, params, sessionId }));
    const message = await new Promise((resolve) => pending.set(id, resolve));
    if (message.error) {
      throw new Error(message.error.message);
    }
    return message.result;
  }

  return {
    send,
    close() {
      socket.close();
    },
  };
}

const version = await waitForDebugger();
const browser = connectCdp(version.webSocketDebuggerUrl);

let extensionId = "";
for (let attempt = 0; attempt < 40 && !extensionId; attempt += 1) {
  const { targetInfos } = await browser.send("Target.getTargets");
  const worker = targetInfos.find(
    (target) => target.type === "service_worker" && target.url.startsWith("chrome-extension://")
  );
  if (worker) {
    extensionId = new URL(worker.url).host;
    break;
  }
  await new Promise((resolve) => setTimeout(resolve, 250));
}
if (!extensionId) {
  throw new Error("Extension service worker not found");
}

const { targetId } = await browser.send("Target.createTarget", {
  url: `chrome-extension://${extensionId}/popup.html`,
});
const { sessionId } = await browser.send("Target.attachToTarget", {
  targetId,
  flatten: true,
});
await browser.send("Runtime.enable", {}, sessionId);
await browser.send(
  "Runtime.evaluate",
  {
    awaitPromise: true,
    expression: `new Promise((resolve) => {
      chrome.storage.sync.set(
        {
          useURL: "https://example.atlassian.net",
          useDefaultProject: "STACK",
          useProjectTracker: 1,
          useAllowUnderscores: false,
        },
        resolve
      );
    })`,
  },
  sessionId
);
await browser.send("Target.closeTarget", { targetId });

fs.writeFileSync(path.join(root, "screenshots", "omnibox-extension-id.txt"), extensionId);
console.log("ready", extensionId);
browser.close();
