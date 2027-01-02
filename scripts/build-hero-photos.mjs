// Makes small AVIF versions of each hero photo, served from our own domain so
// the first photo needs no connection to another server:
//   public/hero/<id>.avif       9:16 crop for phones
//   public/hero/<id>-wide.avif  16:9 crop for screens up to 1920px
// Writes the list of ids to src/lib/hero-photos.json.
//
//   node scripts/build-hero-photos.mjs              # only missing ones
//   node scripts/build-hero-photos.mjs <id> <id>    # redo these
//
// Run after uploading a new photo. Until then, the page uses the Cloudinary one.
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import sharp from "sharp";

const env = existsSync(".env.local") ? await readFile(".env.local", "utf8") : "";
const cloud = process.env.CLOUDINARY_CLOUD_NAME ?? /^CLOUDINARY_CLOUD_NAME=["']?([^"'\n]+)/m.exec(env)?.[1];
if (!cloud) throw new Error("CLOUDINARY_CLOUD_NAME is not set");

const out = "public/hero";
await mkdir(out, { recursive: true });
const redo = process.argv.slice(2);
const source = await readFile("src/lib/photos.ts", "utf8");
const used = new Set([...source.matchAll(/(?:heroPhoto\(|^\s+"[a-z0-9-]+": |, +"[a-z0-9-]+": )"([a-z0-9-]+)"/gm)].map((m) => m[1]));
const todo = redo.length ? redo : [...used].filter((id) => !existsSync(`${out}/${id}.avif`) || !existsSync(`${out}/${id}-wide.avif`));

// Cloudinary picks the crop, with the same gravity photos.ts asks for.
async function crop(id, file, { gravity = "auto", ratio, from, width, quality }) {
  if (!redo.length && existsSync(file)) return true;
  const res = await fetch(`https://res.cloudinary.com/${cloud}/image/upload/c_fill,g_${gravity},ar_${ratio},w_${from},q_90,f_jpg/gifts-gulf/${id}`);
  if (!res.ok) return false;
  await sharp(Buffer.from(await res.arrayBuffer())).resize(width).avif({ quality, effort: 4 }).toFile(file);
  return true;
}
async function build(id) {
  const gravity = new RegExp(`heroPhoto\\("${id}", "(\\w+)"`).exec(source)?.[1];
  const ok = await Promise.all([
    crop(id, `${out}/${id}.avif`, { ratio: "9:16", from: 1080, width: 640, quality: 40 }),
    crop(id, `${out}/${id}-wide.avif`, { gravity, ratio: "16:9", from: 1920, width: 1600, quality: 42 }),
  ]);
  if (ok.includes(false)) console.error(`incomplete: ${id} (is it on Cloudinary?)`);
}
for (let i = 0; i < todo.length; i += 6) await Promise.all(todo.slice(i, i + 6).map(build));

const ids = (await readdir(out)).filter((f) => f.endsWith("-wide.avif")).map((f) => f.slice(0, -10)).sort();
await writeFile("src/lib/hero-photos.json", `${JSON.stringify(ids, null, 2)}\n`);
console.log(`${todo.length} built, ${ids.length} in total`);
