type Schedule = { start: string; secondStart: string; duration: number };

function opening(n: number, schedule: Schedule) {
  return n === 1
    ? Date.parse(schedule.start)
    : Date.parse(schedule.secondStart) + (n - 2) * 86400000;
}

export function day(now: Date, schedule: Schedule) {
  for (let n = 1; n <= schedule.duration; n++) {
    if (now.getTime() < opening(n, schedule)) return n - 1;
  }
  return schedule.duration;
}
export function nextDayMessage(
  completedDay: number,
  unlockedDays: number,
  now: number,
  schedule: Schedule,
) {
  const { duration } = schedule;
  if (completedDay < 1 || completedDay >= duration || unlockedDays >= duration)
    return "";
  if (completedDay < unlockedDays) return "Следующий день уже ждёт тебя!";
  // A simulated day may be outside its real calendar window.
  if (now < opening(completedDay, schedule)) return "";
  const minutes = Math.ceil((opening(completedDay + 1, schedule) - now) / 60000);
  if (minutes <= 0) return "";
  const hours = minutes >= 60 ? Math.floor(minutes / 60) + " ч " : "";
  return "До новых заданий " + hours + (minutes % 60) + " мин";
}
export const solved = (a: number[]) =>
  a.length === 9 && a.every((x, i) => x === i);
export const matches = (a: number, b: number) => a === b;
export const score = (n: number, a: string, b: string) => n + Number(a === b);
export function shuffle<T>(a: T[]) {
  const b = [...a];
  for (let i = b.length - 1; i; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}
const listeners = new Set<() => void>();
let revision = 0;
export const snapshot = () => revision;
export function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}
function notify() {
  revision++;
  listeners.forEach((f) => f());
}
export let unavailable = false;
function failed() {
  if (!unavailable) {
    unavailable = true;
    notify();
  }
}
export function storage(key = "kay:v1") {
  let data: Record<string, number> = {};
  function read() {
    const obj = JSON.parse(localStorage.getItem(key) || "{}");
    const result: Record<string, number> = {};
    if (obj && typeof obj === "object" && !Array.isArray(obj))
      for (const [k, v] of Object.entries(obj))
        if (typeof v === "number" && Number.isFinite(v) && v >= 0)
          result[k] = v;
    return result;
  }
  try {
    data = read();
  } catch {
    if (typeof window !== "undefined") failed();
  }
  function update() {
    if (unavailable) return;
    try {
      const next = read();
      if (JSON.stringify(data) !== JSON.stringify(next)) {
        data = next;
        notify();
      }
    } catch {
      failed();
    }
  }
  return {
    update,
    get: (k: string) => data[k] || 0,
    set(k: string, v: number) {
      try {
        if (!unavailable) data = { ...data, ...read() };
      } catch {
        failed();
      }
      if (data[k] === v) return;
      data[k] = v;
      try {
        localStorage.setItem(key, JSON.stringify(data));
      } catch {
        failed();
      }
      if (!k.startsWith("position")) notify();
    },
    reset() {
      data = {};
      try {
        localStorage.removeItem(key);
        for (const k of Object.keys(localStorage))
          if (k.startsWith("kay:draft:")) localStorage.removeItem(k);
      } catch {
        failed();
      }
      notify();
    },
  };
}
export const db = storage();
if (typeof window !== "undefined") {
  try {
    localStorage.setItem("kay:probe", "1");
    localStorage.removeItem("kay:probe");
  } catch {
    failed();
  }
  window.addEventListener("storage", (e) => {
    if (!e.key || e.key === "kay:v1") db.update();
  });
  window.addEventListener("pageshow", db.update);
}
export function draft<T>(key: string): T | undefined {
  try {
    return (
      JSON.parse(localStorage.getItem("kay:draft:" + key) || "null") ??
      undefined
    );
  } catch {
    return undefined;
  }
}
export function saveDraft(key: string, value?: unknown) {
  try {
    if (value === undefined) localStorage.removeItem("kay:draft:" + key);
    else localStorage.setItem("kay:draft:" + key, JSON.stringify(value));
  } catch {
    failed();
  }
}
