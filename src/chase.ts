export const heroX = 108;
// Width and height of solid part, then displayed size of square atlas cell.
export const obstacles = [
  [42, 19, 49],
  [32, 33, 49],
  [24, 29, 53],
  [28, 34, 44],
  [31, 34, 48],
  [38, 23, 48],
] as const;
export function fresh() {
  return {
    y: 0,
    v: 0,
    x: 440,
    itemX: 425,
    kind: 0,
    item: 7,
    distance: 0,
    bonus: 0,
    shield: 0,
    land: 0,
    broken: false,
    seconds: 0,
  };
}
export type World = ReturnType<typeof fresh>;
export const points = (w: World) => Math.floor(w.distance / 10) + w.bonus;
export function jump(w: World) {
  if (!w.y && !w.v) w.v = 430;
}
export function step(w: World, dt: number) {
  w.seconds += dt;
  const speed =
    w.seconds <= 32
      ? 152 + 6 * w.seconds
      : 344 + (516 - 344) * Math.min(1, (w.seconds - 32) / (120 - 32));
  const dx = dt * speed;
  w.distance += dx;
  w.x -= dx;
  w.itemX -= dx;
  if (w.x < -32) {
    // Allow a 0.83 s jump plus time to tap again, even at top speed.
    const minX = Math.max(380, speed * 0.95 - 32);
    w.x = minX + Math.random() * (490 - minX);
    w.kind = Math.floor(Math.random() * obstacles.length);
    w.itemX = w.x - 15;
    const r = Math.random();
    w.item = r < 0.17 ? 8 : r < 0.55 ? 6 : 7;
    w.broken = false;
  }
  w.shield = Math.max(0, w.shield - dt);
  w.land = Math.max(0, w.land - dt);
  if (w.v || w.y) {
    w.y += w.v * dt - 520 * dt * dt;
    w.v -= 1040 * dt;
    if (w.y <= 0) {
      w.y = w.v = 0;
      w.land = 0.09;
    }
  }
  if (Math.abs(w.itemX - heroX) < 21 && w.y + 56 > 81 && w.y < 103) {
    if (w.item === 8) w.shield = 5;
    else w.bonus += w.item === 6 ? 15 : 25;
    w.itemX = -100;
  }
  const [width, height] = obstacles[w.kind];
  if (!w.broken && Math.abs(w.x - heroX) < width / 2 + 10 && w.y < height) {
    if (!w.shield) return false;
    w.broken = true;
  }
  return true;
}
