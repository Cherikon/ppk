import { useEffect, useState } from "react";

import { portrait, puzzles } from "./art";
import { tracks } from "./content";

export function useSchedule() {
  const [current, set] = useState(Date.now);
  useEffect(() => {
    let offset = 0,
      timer = 0,
      syncTimer = 0,
      pending: AbortController | undefined;
    function tick() {
      clearTimeout(timer);
      if (document.hidden) return;
      const now = Date.now() + offset;
      set(now);
      // Calendar unlocks and New Year both fall on exact minute boundaries.
      timer = window.setTimeout(tick, 60000 - (now % 60000));
    }
    async function sync() {
      clearTimeout(syncTimer);
      pending?.abort();
      tick();
      if (
        document.hidden ||
        !navigator.onLine ||
        !import.meta.env.PROD ||
        ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname)
      )
        return;
      const ctl = (pending = new AbortController());
      const timeout = setTimeout(() => ctl.abort(), 5000);
      try {
        const start = Date.now();
        const response = await fetch("./index.html?clock=" + start, {
          method: "HEAD",
          cache: "no-store",
          signal: ctl.signal,
        });
        const time = Date.parse(response.headers.get("date") || "");
        if (response.ok && Number.isFinite(time) && !ctl.signal.aborted) {
          const diff =
            time +
            Number(response.headers.get("age") || 0) * 1000 -
            (Date.now() + start) / 2;
          offset = Math.abs(diff) > 2000 ? diff : 0;
          tick();
        }
      } catch {
        /* Local clock or the last successful correction. */
      } finally {
        clearTimeout(timeout);
        if (pending === ctl && !document.hidden)
          syncTimer = window.setTimeout(sync, 900000);
      }
    }
    sync();
    document.addEventListener("visibilitychange", sync);
    window.addEventListener("online", sync);
    window.addEventListener("pageshow", sync);
    return () => {
      clearTimeout(timer);
      clearTimeout(syncTimer);
      pending?.abort();
      pending = undefined;
      document.removeEventListener("visibilitychange", sync);
      window.removeEventListener("online", sync);
      window.removeEventListener("pageshow", sync);
    };
  }, []);
  return current;
}
export function useWarmDay(d: number) {
  useEffect(() => {
    if (d < 0 || document.hidden) return;
    const id = setTimeout(() => {
      if (document.hidden) return;
      for (const src of [
        puzzles[d],
        tracks[d].cover,
        ...[1, 2, 3].map((n) => portrait(d + 1, n)),
      ]) {
        const img = new Image();
        img.fetchPriority = "low";
        img.src = src;
      }
    }, 500);
    return () => clearTimeout(id);
  }, [d]);
}
const readyMessage = "Готово к игре без интернета";
export function useOffline(visible: boolean) {
  const [state, set] = useState("");
  useEffect(() => {
    if (!visible || state !== readyMessage) return;
    let timer = 0;
    function scheduleHide() {
      clearTimeout(timer);
      if (!document.hidden) timer = window.setTimeout(() => set(""), 10000);
    }
    scheduleHide();
    document.addEventListener("visibilitychange", scheduleHide);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", scheduleHide);
    };
  }, [visible, state]);
  useEffect(() => {
    if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;
    let active = true;
    async function install() {
      try {
        const firstInstall = !navigator.serviceWorker.controller;
        if (firstInstall) set("Сохраняем для игры без интернета…");
        const registration = await navigator.serviceWorker.register("./sw.js");
        const worker = registration.installing;
        function check() {
          if (active && worker?.state === "redundant" && !registration.active)
            set("Для офлайн-режима обнови страницу с интернетом");
        }
        worker?.addEventListener("statechange", check);
        check();
        await navigator.serviceWorker.ready;
        if (active && firstInstall) set(readyMessage);
      } catch {
        if (active) set("Офлайн-режим пока недоступен");
      }
    }
    install();
    window.addEventListener("online", install);
    return () => {
      active = false;
      window.removeEventListener("online", install);
    };
  }, []);
  return state;
}
