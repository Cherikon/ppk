import { chromium } from "playwright";
import { preview } from "vite";
import assert from "node:assert/strict";
const server = await preview({
  base: "/ppk/",
  preview: { host: "127.0.0.1", port: 4189, strictPort: true },
});
let b;
try {
  b = await chromium.launch({ channel: "msedge" });
  const url = "http://127.0.0.1:4189/ppk/";
  const c = await b.newContext({
    serviceWorkers: "block",
    viewport: { width: 402, height: 874 },
  });
  c.setDefaultTimeout(6000);
  const open = async () => {
    const p = await c.newPage();
    await p.clock.install({ time: new Date("2026-12-30T10:00Z") });
    await p.goto(url);
    await p.locator(".days").waitFor();
    return p;
  };
  const a = await open(),
    other = await open();
  await a.locator(".welcome button:last-child").click();
  await a.locator(".entry").first().click();
  await a.locator(".seal").click();
  await a.locator("article").waitFor();
  assert.equal(await a.locator(".celebration").count(), 0);
  await other.waitForFunction(
    () => document.querySelector("progress").value === 1,
  );
  await other.locator(".entry").nth(4).click();
  await other.locator(".seal").click();
  await a.locator("nav a").first().click();
  await a.waitForFunction(() => document.querySelector("progress").value === 2);
  console.log("Two tabs OK");
  await a.goto(url + "#/games/3");
  await a.locator(".option").first().click();
  await a.reload();
  await a.getByText("Далее", { exact: true }).click();
  await a.getByText("Вопрос 2 / 5", { exact: true }).waitFor();
  await a.clock.setSystemTime(new Date("2026-12-31T10:00Z"));
  await a.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await a.getByText("Вопрос 2 / 5", { exact: true }).waitFor();
  await a.locator("nav a").first().click();
  await a.locator(".resume").click();
  await a.getByText("Вопрос 2 / 5", { exact: true }).waitFor();
  console.log("Resume OK");
  await a.route("**/RapQuiz-*.js", (r) => r.abort());
  await a.goto(url + "#/games/2");
  await a.locator(".rescue").waitFor();
  await a.locator(".rescue a").click();
  await a.locator(".days").waitFor();
  console.log("Error recovery OK");
  await other.addInitScript(() =>
    Object.defineProperty(window, "localStorage", {
      get() {
        throw Error("blocked");
      },
    }),
  );
  await other.reload();
  await other.locator(".nosave").waitFor();
  await other.locator(".seal").click();
  await other.locator("article").waitFor();
  console.log("Blocked storage OK");
  const p = await c.newPage();
  await p.route("http://calendar.test/**", async (r) => {
    const req = r.request();
    if (req.method() === "HEAD")
      return r.fulfill({
        status: 200,
        headers: { date: "Sat, 02 Jan 2027 08:00:00 GMT" },
      });
    const response = await c.request.get(
      req.url().replace("http://calendar.test/ppk/", url),
    );
    await r.fulfill({ response });
  });
  await p.clock.install({ time: new Date("2026-12-29T05:30Z") });
  await p.goto("http://calendar.test/ppk/");
  await p.waitForFunction(
    () => document.querySelectorAll(".days button:not(.locked)").length === 4,
  );
  console.log("Server time correction OK");
} finally {
  await b?.close();
  await server.close();
}
