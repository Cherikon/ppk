import test from "node:test";
import assert from "node:assert/strict";
import { config } from "./src/config/app.config.ts";
import { day, nextDayMessage, storage, matches, score, solved } from "./src/core.ts";
test("Поздравление учитывает открытые дни и расписание", () => {
  const demo = Date.parse("2026-12-27T15:06:00+05:00");
  assert.equal(nextDayMessage(4, 7, demo, config), "");
  assert.equal(nextDayMessage(4, 4, demo, config), "");
  const opening = Date.parse("2027-01-03T11:00:00+05:00");
  const message = (now) => nextDayMessage(4, day(new Date(now), config), now, config);
  assert.equal(message(opening - 5400000), "До новых заданий 1 ч 30 мин");
  assert.equal(message(opening - 1), "До новых заданий 1 мин");
  assert.equal(message(opening), "Следующий день уже ждёт тебя!");
  assert.equal(nextDayMessage(7, 7, opening + 2 * 86400000, config), "");
});
test("30 декабря открытие в 09:00 GMT+5, остальные дни в 11:00", () => {
  for (let i = 0; i < 7; i++) {
    const opening = Date.UTC(2026, 11, 30 + i, i === 0 ? 4 : 6);
    assert.equal(day(new Date(opening - 1), config), i);
    assert.equal(day(new Date(opening), config), i + 1);
  }
  assert.equal(day(new Date("2027-01-06T11:00:00+05:00"), config), 7);
  const start = Date.parse(config.start);
  assert.equal(nextDayMessage(1, 1, start, config), "До новых заданий 26 ч 0 мин");
  assert.equal(nextDayMessage(1, 1, start + 86400000, config), "До новых заданий 2 ч 0 мин");
});
test("Прогресс, повреждение, изоляция версий", () => {
  const map = new Map();
  globalThis.localStorage = {
    getItem: (k) => map.get(k),
    setItem: (k, v) => map.set(k, v),
  };
  storage().set("best", 42);
  assert.equal(storage().get("best"), 42);
  assert.equal(storage("v2").get("best"), 0);
  map.set("kay:v1", "{");
  assert.equal(storage().get("best"), 0);
  delete globalThis.localStorage;
  const ram = storage();
  ram.set("x", 1);
  assert.equal(ram.get("x"), 1);
});
test("Пазл", () => {
  assert.ok(solved([0, 1, 2, 3, 4, 5, 6, 7, 8]));
  assert.ok(!solved([1, 0, 2, 3, 4, 5, 6, 7, 8]));
});
test("Квиз", () => assert.equal(score(score(2, "a", "a"), "a", "b"), 3));
test("Пары", () => {
  assert.ok(matches(0, 0));
  assert.ok(!matches(1, 2));
});

import { fresh, heroX, obstacles, step, jump } from "./src/chase.ts";
test("Разгон до 344 за 32 секунды и до 516 за две минуты", () => {
  const w = fresh();
  for (let i = 1; i <= 125 * 120; i++) {
    w.broken = true;
    const before = w.distance;
    step(w, 1 / 120);
    if (i % 120 === 0) {
      const speed = (w.distance - before) * 120;
      const t = i / 120;
      const expected = t <= 32 ? 152 + 6 * t : Math.min(516, 344 + (t - 32) * 172 / 88);
      assert.ok(Math.abs(speed - expected) < 1e-6);
    }
  }
});
test("Шесть препятствий проходимы на начальной и предельной скорости", () => {
  for (const [kind] of obstacles.entries())
    for (const [speed, seconds] of [[152, 0], [344, 32], [516, 120]]) {
      const w = {
        ...fresh(),
        kind,
        x: heroX + speed * 0.4,
        seconds,
      };
      jump(w);
      for (let i = 0; i < 110; i++) assert(step(w, 1 / 120));
      assert.equal(w.y, 0);
      w.x = heroX;
      w.shield = 0;
      w.itemX = -100;
      assert(!step(w, 1 / 120));
    }
});
test("Щит защищает пять секунд, бонус не выдаётся повторно", () => {
  for (const item of [6, 7, 8]) {
    const w = { ...fresh(), item, itemX: heroX, y: 84 };
    step(w, 0.01);
    step(w, 0.01);
    assert.equal(w.bonus, item === 6 ? 15 : item === 7 ? 25 : 0);
    if (item === 8) {
      assert.equal(w.shield, 4.99);
      w.y = 0;
      w.x = heroX;
      assert(step(w, 0.01) && w.broken);
      for (let i = 0; i < 510; i++) step(w, 0.01);
      assert.equal(w.shield, 0);
    }
  }
});

import quiz from "./src/content/rapQuiz.json" with { type: "json" };
test("Рэп-знаток — семь раундов без повторяющихся ответов", () => {
  const ids = new Set(quiz.tracks.map((t) => t.id));
  assert.equal(ids.size, 15);
  assert.equal(quiz.questions.length, 35);
  assert.equal(new Set(quiz.questions.map((q) => q.id)).size, 35);
  for (let day = 1; day <= 7; day++) {
    const qs = quiz.questions.filter((q) => q.day === day);
    assert.equal(qs.length, 5);
    assert.equal(new Set(qs.map((q) => q.correctTrackId)).size, 5);
  }
  for (const q of quiz.questions) {
    assert(ids.has(q.correctTrackId));
    assert(["lyric", "picture", "absurd", "emoji"].includes(q.type));
    const options = q.wordOptions ?? q.options;
    assert.equal(options.length, 4);
    assert.equal(new Set(options).size, 4);
    if (q.type === "lyric") {
      assert.equal(q.lyricExcerpt.split("___").length, 2);
      assert(options.includes(q.correctWord));
    } else {
      assert(options.every((id) => ids.has(id)));
      assert(options.includes(q.correctTrackId));
    }
    if (q.type === "picture")
      assert(
        Number.isInteger(q.frameIndex) && q.frameIndex >= 0 && q.frameIndex < 9,
      );
    if (q.type === "absurd") assert(q.clue);
    if (q.type === "emoji") assert(q.emoji);
  }
});

test("У каждого трека своя прямая ссылка Яндекс Музыки", () => {
  assert.equal(new Set(quiz.tracks.map(t => t.listenUrl)).size, 15);
  for (const track of quiz.tracks) {
    assert.equal(track.listenUrlKind, "direct");
    assert.match(track.listenUrl, /^https:\/\/music\.yandex\.ru\/album\/\d+\/track\/\d+$/);
  }
});
