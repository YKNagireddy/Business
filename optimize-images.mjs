// Run from the project folder:  node optimize-images.mjs
// 1. Makes a small .webp copy of every PNG/JPG in src/Assets
// 2. Moves the big originals to image-originals/ (nothing is deleted)
// 3. Updates the file names in your imports
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

sharp.cache(false); // lets Windows move the files afterwards

const SRC = path.resolve("src");
const ASSETS = path.join(SRC, "Assets");
const BACKUP = path.resolve("image-originals");

const walk = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]
  );

const toWebp = (file) => file.replace(/\.(png|jpe?g)$/i, ".webp");
const size = (file) => fs.statSync(file).size;
const mb = (bytes) => (bytes / 1024 / 1024).toFixed(2) + " MB";

const converted = new Set();
let before = 0;
let after = 0;

for (const file of walk(ASSETS).filter((f) => /\.(png|jpe?g)$/i.test(f))) {
  const output = toWebp(file);
  if (fs.existsSync(output)) {
    console.log("Skipped (a .webp with this name exists):", file);
    continue;
  }

  // Category badges are shown small; other images can be wider
  const width = path.basename(path.dirname(file)) === "Categories" ? 500 : 1200;

  try {
    await sharp(file)
      .rotate() // keeps phone photos the right way up
      .resize({ width, withoutEnlargement: true })
      .webp({ quality: 80 })
      .toFile(output);
  } catch (error) {
    console.log("Could not convert:", file, error.message);
    continue;
  }

  before += size(file);
  after += size(output);

  const saved = path.join(BACKUP, path.relative(ASSETS, file));
  fs.mkdirSync(path.dirname(saved), { recursive: true });
  fs.renameSync(file, saved);
  converted.add(file.toLowerCase());
}

// Point the imports at the new .webp files
for (const file of walk(SRC).filter((f) => /\.(jsx?|tsx?|css)$/i.test(f))) {
  const text = fs.readFileSync(file, "utf8");
  const updated = text.replace(
    /(["'])(\.[^"'\n]*?\.(?:png|jpe?g))\1/gi,
    (match, quote, link) =>
      converted.has(path.resolve(path.dirname(file), link).toLowerCase())
        ? quote + toWebp(link) + quote
        : match
  );
  if (updated !== text) {
    fs.writeFileSync(file, updated);
    console.log("Updated imports in", path.relative(SRC, file));
  }
}

console.log(`\n${converted.size} images: ${mb(before)} -> ${mb(after)}`);