import { preview } from "vite";
import { chromium } from "playwright";
import assert from "node:assert/strict";
const server = await preview({
  base: "/ppk/",
  preview: { host: "127.0.0.1", port: 4173, strictPort: true },
});
const browser = await chromium.launch({
  channel: process.env.BROWSER || "msedge",
});
try {
  const p = await browser.newPage({ viewport: { width: 360, height: 800 } });
  p.setDefaultTimeout(5000);
  await p.clock.install({ time: new Date("2026-12-30T05:59:00Z") });
  await p.clock.pauseAt(new Date("2026-12-30T05:59:59Z"));
  await p.goto("http://127.0.0.1:4173/ppk/");
  await p.getByText(/Скоро здесь/).waitFor();
  for (let i = 1; i <= 8; i++) {
    if (i === 1) {
      await p.clock.runFor(999);
      assert.equal(await p.locator(".days").count(), 0);
      await p.clock.runFor(1);
      await p.clock.resume();
    } else {
      await p.clock.setSystemTime(new Date(Date.UTC(2026, 11, 29 + i, 6)));
      if (i === 2)
        await p.evaluate(() =>
          document.dispatchEvent(new Event("visibilitychange")),
        );
      else await p.reload();
    }
    await p.locator(".days").waitFor();
    assert.equal(
      await p.locator(".days button:not(.locked)").count(),
      Math.min(7, i),
    );
    assert.equal(await p.locator(".demo").count(), 0);
  }
  await p.locator(".entry").nth(1).click();
  await p.locator(".card").first().click();
  await p.locator("article img").waitFor();
  assert(
    await p.locator("article img").evaluate((img) => img.naturalWidth > 0),
  );
  await p.locator("nav a").last().click();
  await p.locator(".warning .btn").click();
  await p.locator("a.record").last().click();
  await p.locator(".reader").waitFor();
  await p.waitForTimeout(500);
  await p.evaluate(() => scrollTo(0, document.body.scrollHeight));
  await p.waitForTimeout(500);
  console.log(
    await p.evaluate(() => [location.href, scrollY, localStorage["kay:v1"]]),
  );
  await p.reload();
  await p.locator(".reader").waitFor();
  assert.equal(
    await p.evaluate(() => JSON.parse(localStorage["kay:v1"]).read7),
    1,
  );
  console.log("Production /ppk/ OK");
} finally {
  await browser.close();
  await server.close();
}
