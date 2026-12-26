import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: process.env.BROWSER || "msedge" });
try {
  const p = await b.newPage({ isMobile: true, hasTouch: true });
  p.setDefaultTimeout(6000);
  p.on("pageerror", console.error);
  const l = (s) => p.locator(s),
    click = (s) => l(s).first().click(),
    go = async (x) => {
      await p.goto("http://127.0.0.1:5173/#/" + x);
      await p.waitForTimeout(380);
    };
  await go("");
  await l(".days").waitFor();
  for (const width of [390, 360, 430]) {
    await p.setViewportSize({ width, height: 820 });
    await p.screenshot({ path: "screens/" + width + ".png" });
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth === innerWidth,
      ),
    );
  }
  await click("summary");
  for (let i = 0; i < 9; i++) {
    await l("select").selectOption("" + i);
    assert.equal(await l(".days button:not(.locked)").count(), Math.min(i, 7));
  }
  await l("select").selectOption("1");
  await click("summary");
  for (let i = 0; i < 6; i++) {
    await l(".entry").nth(i).click();
    if (i !== 3) await click(i === 1 ? ".card" : ".seal");
    await l("article").waitFor();
    await click(".back");
  }
  await p.reload();
  await l(".days").waitFor();
  await go("daily/1");
  await l("article").waitFor();
  await go("games/0");
  const tiles = l(".puzzle button"),
    a = await tiles.evaluateAll((bs) =>
      bs.map((x) => {
        const [a, b] = x.style.backgroundPosition.split(" ").map(parseFloat);
        return (a + 3 * b) / 50;
      }),
    );
  for (let i = 0; i < 9; i++) {
    let j = a.indexOf(i);
    if (j !== i) {
      await tiles.nth(i).click();
      await tiles.nth(j).click();
      [a[i], a[j]] = [a[j], a[i]];
    }
  }
  await p.getByText(/в сборе/).waitFor();
  await go("games/1");
  await p.getByText("Бежать").click();
  await p.getByText("Ещё раз").waitFor();
  for (const i of [2, 3]) {
    await go("games/" + i);
    for (let j = 0; j < 5; j++) {
      await click(".option");
      await p.getByText(/^(Далее|Итоги)$/).click();
    }
    await l("article").waitFor();
  }
  await go("games/4");
  const seen = new Map(),
    buttons = l(".grid button");
  for (let i = 0; i < 8; i++) {
    await buttons.nth(i).click();
    let src = await buttons.nth(i).locator("img").getAttribute("src");
    if (seen.has(src)) await buttons.nth(seen.get(src)).click();
    else {
      seen.set(src, i);
      if (i < 7) {
        await buttons.nth(i + 1).click();
        if (
          (await buttons
            .nth(i + 1)
            .locator("img")
            .getAttribute("src")) === src
        )
          i++;
        else await p.waitForTimeout(840);
      }
    }
  }
  await p.getByText(/Все пары/).waitFor();
  await go("warning");
  await click(".btn");
  await click(".record");
  await l(".reader").waitFor();
  await p.waitForTimeout(300);
  await p.evaluate(() => scrollTo(0, 1200));
  await p.waitForTimeout(300);
  await p.reload();
  await l(".reader").waitFor();
  await p.waitForTimeout(500);
  console.log(
    await p.evaluate(() => [scrollY, localStorage.getItem("kay:v1")]),
  );
} finally {
  await b.close();
}
