import { preview } from "vite";
import { chromium } from "playwright";
import assert from "node:assert/strict";
const server = await preview({
  base: "/ppk/",
  preview: { host: "127.0.0.1", port: 4186, strictPort: true },
});
const b = await chromium.launch({ channel: "msedge" });
try {
  const p = await b.newPage({
    viewport: { width: 360, height: 800 },
    permissions: ["clipboard-read", "clipboard-write"],
  });
  p.setDefaultTimeout(4000);
  await p.clock.install({ time: new Date("2027-01-05T10:00Z") });
  await p.goto("http://127.0.0.1:4186/ppk/");
  const keys = ["memory8", "memory12", "memory16"];
  for (let d = 0; d < 7; d++) {
    for (let i = 0; i < 6; i++) keys.push("daily" + d + i);
    keys.push("rap:v2:" + d, "m" + d, "puzzle" + d, "read" + (d + 1));
  }
  keys.push("chase60");
  for (const count of [0, 37, 73, 74, 74]) {
    if (count < 74 || !(await p.locator(".unwrap").count()))
      await p.evaluate(
        (arr) =>
          localStorage.setItem(
            "kay:v1",
            JSON.stringify(Object.fromEntries(arr.map((k) => [k, 1]))),
          ),
        keys.slice(0, count),
      );
    await p.reload();
    await p.locator(".reward summary").click();
    assert.equal(
      await p.locator(".reward progress").getAttribute("value"),
      String(count),
    );
    assert.equal(await p.locator(".unwrap").count(), Number(count === 74));
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    if (count === 37)
      assert.match(
        await p.locator(".caption").innerText(),
        /Половина пути пройдена, маленькая наёмница/,
      );
    if (count === 73) assert.equal(await p.locator(".checklist a").count(), 1);
    if (count === 74) {
      await p.locator(".unwrap button").click();
      assert.equal(
        await p.evaluate(() => navigator.clipboard.readText()),
        "Печенег-1368",
      );
    }
    console.log(count, "OK");
  }
} finally {
  await b.close();
  await server.close();
}
