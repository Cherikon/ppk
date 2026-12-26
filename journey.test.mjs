import { chromium, webkit } from "playwright";
import { preview } from "vite";
import assert from "node:assert/strict";
const server = await preview({
  base: "/ppk/",
  preview: { host: "127.0.0.1", port: 4187, strictPort: true },
});
let b;
try {
  b = process.env.WEBKIT
    ? await webkit.launch()
    : await chromium.launch({ channel: "msedge" });
  const c = await b.newContext({
    viewport: { width: 402, height: 874 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: "reduce",
  });
  const p = await c.newPage(),
    errors = [];
  p.setDefaultTimeout(7000);
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(String(e));
  });
  p.on("console", (m) => {
    if (m.type() === "error") console.log(m.text().slice(0, 120));
  });
  const url = "http://127.0.0.1:4187/ppk/";
  await c.addInitScript(() => {
    const RealDate = Date;
    window.Date = class extends RealDate {
      static now() {
        return (
          RealDate.UTC(2026, 11, 30, 7) +
          Number(sessionStorage.day || 0) * 86400000 +
          (RealDate.now() % 3600000)
        );
      }
      constructor(...args) {
        super(...(args.length ? args : [window.Date.now()]));
      }
    };
  });
  const loc = (s) => p.locator(s);
  const click = async (s) => loc(s).first().dispatchEvent("click");
  const go = async (path) => p.evaluate((v) => (location.hash = v), path);
  const home = async () => {
    await go("/");
    await loc(".days").waitFor();
  };
  await p.goto(url);
  await loc(".welcome").waitFor();
  await click(".welcome .primary");
  await loc(".steps").waitFor();
  await p.screenshot({ path: "screens/new-home.png" });
  await click(".welcome button:last-child");
  await p.getByText("Готово к игре без интернета").waitFor({ timeout: 30000 });
  await p.waitForFunction(() => !!navigator.serviceWorker.controller);
  await c.setOffline(true);
  await p.reload();
  await loc(".days").waitFor();
  assert.equal(await loc(".welcome").count(), 0);
  console.log("Offline launch OK");
  for (let d = 0; d < 7; d++) {
    if (d) {
      await p.evaluate((i) => (sessionStorage.day = i), d);
      await p.reload();
    }
    await loc(".days").waitFor();
    if (d === 2) await click(".celebration .dismiss");
    assert.equal(await loc(".days button:not(.locked)").count(), d + 1);
    for (let i = 0; i < 6; i++) {
      await loc(".entry").nth(i).dispatchEvent("click");
      if (i !== 3) await click(i === 1 ? ".card" : ".seal");
      await loc("article").waitFor();
      if (i === 1 || i === 3)
        await loc("article img").evaluate((img) => img.decode());
      await home();
    }
    await go("/games/0");
    const parts = loc(".puzzle button");
    await parts.first().waitFor();
    const a = await parts.evaluateAll((nodes) =>
      nodes.map((el) => {
        const [x, y] = el.style.backgroundPosition.split(" ").map(parseFloat);
        return (x + y * 3) / 50;
      }),
    );
    for (let i = 0; i < 9; i++) {
      const j = a.indexOf(i);
      if (j === i) continue;
      await parts.nth(i).dispatchEvent("click");
      await parts.nth(j).dispatchEvent("click");
      [a[i], a[j]] = [a[j], a[i]];
    }
    await p.getByText(/Ебальце в сборе/).waitFor();
    for (const game of [2, 3]) {
      await go("/games/" + game);
      for (let q = 1; q <= 5; q++) {
        await p.getByText("Вопрос " + q + " / 5", { exact: true }).waitFor();
        if (game === 3)
          await loc(".meme-frame").evaluate((img) => img.decode());
        if (!d && q === 3) {
          await home();
          await click(".resume");
          await p.getByText("Вопрос 3 / 5", { exact: true }).waitFor();
        }
        await click(".option");
        await p
          .getByText(q === 5 ? "Итоги" : "Далее", { exact: true })
          .dispatchEvent("click");
      }
      await loc("article").waitFor();
    }
    await go("/tape/" + (d + 1));
    await loc(".reader").waitFor();
    assert.equal(await loc(".celebration").count(), 0);
    await p.waitForTimeout(100);
    await p.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
    await p.getByText("100%", { exact: false }).first().waitFor();
    await loc(".celebration")
      .filter({ hasText: `День ${d + 1} закрыт!` })
      .waitFor();
    await click(".celebration .dismiss");
    await home();
    await p.waitForFunction(
      (n) => document.querySelectorAll(".days .mark").length === n,
      d + 1,
    );
    console.log(
      "Day",
      d + 1,
      await loc(".reward progress").getAttribute("value"),
    );
  }
  await go("/games/4");
  for (const n of [8, 12, 16]) {
    await p.getByText(String(n), { exact: true }).dispatchEvent("click");
    await p.waitForFunction(
      (n) =>
        document.querySelectorAll(".grid button").length === n &&
        localStorage["kay:draft:memory" + n],
      n,
    );
    const deck = await p.evaluate(
      (n) => JSON.parse(localStorage["kay:draft:memory" + n]).deck,
      n,
    );
    for (let v = 0; v < n / 2; v++) {
      for (const i of [deck.indexOf(v), deck.lastIndexOf(v)])
        await loc(".grid button").nth(i).dispatchEvent("click");
    }
    await p.getByText(/Все пары найдены/).waitFor();
  }
  await home();
  assert.equal(await loc(".reward progress").getAttribute("value"), "73");
  console.log("Memory OK");
  await go("/games/1");
  await loc("canvas").waitFor();
  // Simulate taps using visible obstacle positions, advancing one frame at a time.
  await p.evaluate(() => {
    const original = CanvasRenderingContext2D.prototype.drawImage;
    let last = 0,
      jumped = false;
    CanvasRenderingContext2D.prototype.drawImage = function (...args) {
      original.apply(this, args);
      if (!args[0].src?.endsWith("props.png") || args[6] < 130) return;
      const x = args[5] + args[7] / 2;
      if (x > last) jumped = false;
      if (!jumped && x > 108 && x < 108 + (last - x) * 5.5) {
        jumped = true;
        this.canvas.dispatchEvent(
          new PointerEvent("pointerdown", { bubbles: true }),
        );
      }
      last = x;
    };
    const frame = requestAnimationFrame;
    let now = performance.now();
    window.requestAnimationFrame = (f) => frame(() => f((now += 80)));
  });
  await p.getByText("Бежать", { exact: true }).dispatchEvent("click");
  await p
    .getByText(/Минута в побеге|Ещё раз/)
    .first()
    .waitFor({ timeout: 45000 });
  console.log(await loc("section").innerText());
  await home();
  await click(".reward summary");
  await loc(".unwrap").waitFor();
  assert.equal(await loc(".reward progress").getAttribute("value"), "74");
  assert.deepEqual(errors, []);
  console.log("74/74 OK");
} finally {
  await b?.close();
  await server.close();
}
