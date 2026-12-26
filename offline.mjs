import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
const files = readdirSync("dist", { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile())
  .map((f) => f.parentPath.replaceAll("\\", "/").slice(5) + "/" + f.name)
  .map((p) => p.replace(/^\//, ""))
  .filter(
    (p) =>
      !p.startsWith("art/") &&
      !["sw.js", "assets/runner/character-concept.png"].includes(p),
  )
  .sort();
const worker = readFileSync("worker.js", "utf8");
const hash = createHash("sha256").update(worker);
for (const p of files) hash.update(p).update(readFileSync("dist/" + p));
writeFileSync(
  "dist/sw.js",
  "const version=" +
    JSON.stringify(hash.digest("hex").slice(0, 16)) +
    ", files=" +
    JSON.stringify(files) +
    ";\n" +
    worker,
);
