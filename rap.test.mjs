import { chromium } from "playwright";
import { preview } from "vite";
import assert from "node:assert/strict";
import data from "./src/content/rapQuiz.json" with { type: "json" };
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
    await p.goto("http://127.0.0.1:4175/ppk/#/games/2");
    await p.reload();
    for (const q of data.questions.filter((x) => x.day === day)) {
      const track = data.tracks.find((t) => t.id === q.correctTrackId);
      await p.getByText(q.prompt, { exact: true }).waitFor();
      assert.equal(await p.locator(".option").count(), 4);
      assert.equal(await p.locator("audio").count(), 0);
      assert.equal(await p.locator("section strong").count(), 0);
      const link = p.getByText("Слушать в Яндекс Музыке", { exact: true });
      assert.equal(await link.count(), 0);
      if (q.type === "lyric")
        await p.getByText(q.lyricExcerpt, { exact: true }).waitFor();
      if (q.type === "picture") {
        const img = p.locator("section [role=img]");
        const style = await img.evaluate(async (el) => {
          const s = getComputedStyle(el);
          const a = new Image();
          a.src = s.backgroundImage.slice(5, -2);
          await a.decode();
          return [a.width, a.height, s.backgroundSize, s.backgroundPosition];
        });
        assert.deepEqual(style, [
          1254,
          1254,
          "300% 300%",
          (q.frameIndex % 3) * 50 +
            "% " +
            Math.floor(q.frameIndex / 3) * 50 +
            "%",
        ]);
        if (day === 1) {
          await p.waitForTimeout(600);
          await p.screenshot({ path: "screens/rap.png" });
        }
      }
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth === innerWidth,
        ),
      );
      const wrong = q.id === "d1-q1";
      const option = wrong
        ? q.wordOptions.find((word) => word !== q.correctWord)
        : (q.correctWord ?? track.title);
      await p.getByRole("button", { name: option, exact: true }).tap();
      if (q.type === "lyric")
        await p
          .getByText(q.lyricExcerpt.replace("___", q.correctWord), {
            exact: true,
          })
          .waitFor();
      assert.equal(await link.getAttribute("href"), track.listenUrl);
      assert.equal(await link.getAttribute("target"), "_blank");
      assert.equal(await link.getAttribute("rel"), "noopener noreferrer");
      await p
        .getByText(track.artist + " — " + track.title, { exact: true })
        .waitFor();
      await p.getByText(/^(Далее|Итоги)$/).tap();
    }
    await p.reload();
    await p.locator("article").waitFor();
    assert.match(
      await p.locator("article").innerText(),
      day === 1 ? /4 из 5/ : /5 из 5/,
    );
    assert.equal(await p.locator(".option").count(), 0);
    console.log(day, "OK");
  }
} finally {
  await browser.close();
  await server.close();
}
