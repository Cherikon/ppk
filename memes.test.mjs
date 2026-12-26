import { chromium } from "playwright";
import { preview } from "vite";
import assert from "node:assert/strict";
const seen = new Set();
const server = await preview({
  base: "/ppk/",
  preview: { host: "127.0.0.1", port: 4175, strictPort: true },
});
const browser = await chromium.launch({
  channel: process.env.BROWSER || "msedge",
});
try {
  const p = await browser.newPage({ isMobile: true, hasTouch: true });
  p.setDefaultTimeout(4000);
  await p.clock.install({ time: new Date("2026-12-30T10:00Z") });
  for (let day = 1; day <= 7; day++) {
    await p.setViewportSize({
      width: [360, 390, 430][(day - 1) % 3],
      height: 800,
    });
    await p.clock.setSystemTime(new Date(Date.UTC(2026, 11, 29 + day, 10)));
    await p.goto("http://127.0.0.1:4175/ppk/#/games/3");
    await p.reload();
    let modern = 0;
    for (let i = 0; i < 5; i++) {
      const img = p.locator(".meme-frame");
      await img.evaluate((el) => el.decode());
      const src = await img.getAttribute("src");
      assert(!seen.has(src));
      seen.add(src);
      if (src.includes("/v")) modern++;
      assert.equal(await p.locator(".option").count(), 4);
      await p.locator(".option").first().tap();
      const feedback = p.locator("section p").filter({ hasText: /^(Верно!|Мимо!)/ });
      await feedback.waitFor();
      assert.equal(await feedback.locator("a").count(), 0);
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      await p.getByText(/^(Далее|Итоги)$/).tap();
    }
    assert.equal(modern, 3);
    await p.getByText(/Первый результат/).waitFor();
    console.log(day, "OK");
  }
} finally {
  await browser.close();
  await server.close();
}
