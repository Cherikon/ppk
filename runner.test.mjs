import { chromium } from "playwright";
import { preview } from "vite";
import assert from "node:assert/strict";
const server = await preview({
  base: "/ppk/",
  preview: { host: "127.0.0.1", port: 4174, strictPort: true },
});
const browser = await chromium.launch({
  channel: process.env.BROWSER || "msedge",
});
try {
  for (const width of [360, 390, 430]) {
    const page = await browser.newPage({
      viewport: { width, height: 800 },
      hasTouch: true,
      isMobile: true,
    });
    page.setDefaultTimeout(8000);
    page.on("pageerror", console.error);
    await page.clock.install({ time: new Date("2027-01-03T11:00:00Z") });
    await page.goto("http://127.0.0.1:4174/ppk/#/games/1");
    const canvas = page.locator("canvas");
    await canvas.waitFor();
    await page.clock.pauseAt(new Date("2027-01-03T11:01:00Z"));
    const tap = async (text) =>
      page.getByText(text, { exact: true }).dispatchEvent("click");
    const snap = async (name) => {
      await page.clock.runFor(64);
      await page.screenshot({ path: "screens/" + name + width + ".png" });
    };
    await snap("idle");
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth === innerWidth,
      ),
    );
    await tap("Бежать");
    await page.clock.runFor(1640);
    await snap("run");
    const box = await canvas.boundingBox();
    await page.touchscreen.tap(box.x + 80, box.y + 55);
    await page.clock.runFor(330);
    await snap("jump");
    await page.clock.runFor(600);
    await tap("Пауза");
    await page.clock.runFor(64);
    assert.match(await page.locator("section").innerText(), /Очки 6\d/);
    await tap("Продолжить");
    await page.clock.runFor(3600);
    await snap("lost");
    await tap("Ещё раз");
    await page.clock.runFor(64);
    assert.match(
      await page.locator("section").innerText(),
      /Очки 0 · Рекорд [1-9]/,
    );
    console.log(width, "OK");
    await page.close();
  }
} finally {
  await browser.close();
  await server.close();
}
