import { chromium } from "playwright";
import { preview } from "vite";
import { strict as assert } from "node:assert";
import { titles } from "./src/content.ts";

const server = await preview({
  base: "/ppk/",
  preview: { host: "127.0.0.1", port: 4176, strictPort: true },
});
const browser = await chromium.launch({
  channel: process.env.BROWSER || "msedge",
});
try {
  const seen = new Set();
  for (let choice = 1; choice <= 3; choice++) {
    const p = await browser.newPage({
      isMobile: true,
      hasTouch: true,
      viewport: { width: [360, 390, 430][choice - 1], height: 800 },
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(5000);
    await p.clock.install({ time: new Date("2026-12-30T10:00Z") });
    for (let day = 1; day <= 7; day++) {
      await p.clock.setSystemTime(new Date(Date.UTC(2026, 11, 29 + day, 10)));
      await p.goto("http://127.0.0.1:4176/ppk/#/daily/1");
      await p.reload();
      await p.getByRole("button", { name: "Карта " + choice }).tap();
      const img = p.locator(".identity");
      await img.waitFor();
      const src = await img.evaluate(async (el) => {
        await el.decode();
        return el.src;
      });
      assert.ok(
        src.endsWith("/ppk/assets/identities/" + day + "-" + choice + ".webp"),
      );
      seen.add(src);
      await p.reload();
      await img.waitFor();
      assert.equal(
        await p.locator("article h3").textContent(),
        titles[day - 1][choice - 1],
      );
      assert.equal(await img.evaluate((el) => el.src), src);
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth === innerWidth,
        ),
      );
      if (day === 1 && choice === 1) {
        await p.waitForTimeout(600);
        await p.screenshot({ path: "screens/identity.png" });
      }
    }
    await p.close();
  }
  assert.equal(seen.size, 21);
  console.log("21 cards OK");
} finally {
  await browser.close();
  await server.close();
}
