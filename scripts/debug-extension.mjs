import puppeteer from "puppeteer-core";

const browser = await puppeteer.connect({
  browserURL: "http://127.0.0.1:9335",
  defaultViewport: null,
});
const page = await browser.newPage();
await page.goto("chrome-extension://admccjkmockfdflocgggjfgdacdodkdf/manifest.json");
console.log(await page.evaluate(() => document.body.innerText));
await page.close();
browser.disconnect();
