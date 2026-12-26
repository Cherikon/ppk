import { heroX, obstacles, type World } from "./chase";
const root = import.meta.env.BASE_URL + "assets/runner/";
type Sheet = {
  file: string;
  columns: number;
  frameWidth: number;
  frameHeight: number;
};
type Character = { run: Sheet & { fps: number }; actions: Sheet };
type Manifest = {
  characters: { key: Character; sega: Character };
  props: Sheet;
  background: { file: string };
};
async function image(file: string) {
  const img = new Image();
  img.src = root + file;
  await img.decode();
  return img;
}
async function atlas(sheet: Sheet) {
  const img = await image(sheet.file);
  return { ...sheet, img };
}
export async function preload() {
  const response = await fetch(root + "manifest.json");
  if (!response.ok) throw Error("manifest");
  const m: Manifest = await response.json(),
    { key, sega } = m.characters;
  const [forest, run, actions, chase, poses, props] = await Promise.all([
    image(m.background.file),
    atlas(key.run),
    atlas(key.actions),
    atlas(sega.run),
    atlas(sega.actions),
    atlas(m.props),
  ]);
  return { forest, run, actions, chase, poses, props, fps: key.run.fps };
}
type Art = Awaited<ReturnType<typeof preload>>;
export type Mode = "start" | "go" | "pause" | "lost";
// Anchors in a 128-unit square. Running anchors track hips and baseline.
const keyRun = [
  [66, 119],
  [64, 121],
  [64, 120],
  [66, 119],
  [64, 121],
  [64, 120],
];
const segaRun = [
  [72, 115],
  [70, 115],
  [70, 115],
  [72, 115],
  [70, 115],
  [70, 115],
];
const keyPose = [
  [69, 118],
  [67, 92],
  [66, 118],
  [64, 122],
  [62, 122],
  [56, 121],
];
const segaPose = [
  [69, 125],
  [64, 125],
  [61, 125],
  [67, 124],
  [60, 124],
  [67, 124],
];
const bases = [102, 117, 118, 123, 117, 114, 120, 122, 122];
export function paint(
  c: CanvasRenderingContext2D,
  a: Art,
  w: World,
  mode: Mode,
  clock: number,
) {
  const ground = 193;
  function sprite(
    s: Art["run"],
    i: number,
    x: number,
    y: number,
    size: number,
    anchors?: number[][],
  ) {
    const [ax, ay] = anchors ? anchors[i] : [64, bases[i]];
    // В первых двух колонках волосы поз ожидания начинаются с y=496 и 494.
    // Делим ряды по прозрачному зазору, сохраняя масштаб и опору обеих поз.
    const split = s === a.actions && i % s.columns < 2 ? 28 : 0;
    const top = i >= s.columns ? -split : 0;
    const height = s.frameHeight + (i >= s.columns ? split : -split);
    c.drawImage(
      s.img,
      (i % s.columns) * s.frameWidth,
      Math.floor(i / s.columns) * s.frameHeight + top,
      s.frameWidth,
      height,
      x - (ax * size) / 128,
      y - (ay * size) / 128 + (top * size) / s.frameHeight,
      size,
      (height * size) / s.frameHeight,
    );
  }
  const offset = w.distance % 944;
  for (let j = 0; j < 3; j++) {
    c.save();
    c.translate(j * 472 - offset + (j % 2 ? 472 : 0), 0);
    if (j % 2) c.scale(-1, 1);
    c.drawImage(a.forest, 0, 0, 472.5, 236);
    c.restore();
  }
  const lost = mode === "lost",
    idle = mode === "start";
  const frame = Math.floor((w.seconds * 0.8 + w.distance / 760) * a.fps) % 6;
  const bob = Math.floor(clock * 2);
  if (!lost && !idle) {
    if (!w.broken) sprite(a.props, w.kind, w.x, ground, obstacles[w.kind][2]);
    if (w.itemX > -20) sprite(a.props, w.item, w.itemX, ground - 92 + 14, 31);
  }
  if (lost || idle) {
    sprite(
      a.poses,
      lost ? 3 + (bob % 2) : bob % 3,
      lost ? 113 : 41,
      ground,
      86,
      segaPose,
    );
    sprite(
      a.actions,
      lost ? 5 : 3 + (bob % 2),
      lost ? 220 : heroX,
      ground,
      78,
      keyPose,
    );
    return;
  }
  sprite(a.chase, frame, 43 + 3 * Math.sin(w.seconds * 4), ground, 83, segaRun);
  const y = ground - w.y;
  if (w.shield) {
    c.save();
    c.strokeStyle = "#92ebff";
    c.fillStyle = "#92ebff30";
    c.shadowColor = "#69d9ff";
    c.shadowBlur = 12;
    c.lineWidth = 2;
    c.beginPath();
    c.arc(heroX, y - 34, 42, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.restore();
  }
  if (w.y || w.land)
    sprite(
      a.actions,
      w.land || w.v < -320 ? 2 : w.v > 300 ? 0 : 1,
      heroX,
      y,
      78,
      keyPose,
    );
  else sprite(a.run, frame, heroX, y, 78, keyRun);
}
