// Generate 192x192 and 512x512 PNG icons from the SVG source.
// Usage: node scripts/generate-icons.mjs

import sharp from "sharp";
import { readFileSync, writeFileSync, mkdirSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..");

const svgPath = join(root, "public", "icons", "icon.svg");
const outDir = join(root, "public", "icons");

// Ensure output directory exists
mkdirSync(outDir, { recursive: true });

const svgBuffer = readFileSync(svgPath);

const sizes = [
  { size: 192, name: "icon-192.png" },
  { size: 512, name: "icon-512.png" },
];

async function main() {
  for (const { size, name } of sizes) {
    const outPath = join(outDir, name);
    await sharp(svgBuffer)
      .resize(size, size)
      .png()
      .toFile(outPath);
    console.log(`✅ Generated ${name} (${size}x${size})`);
  }
  console.log("Done!");
}

main().catch((err) => {
  console.error("Error generating icons:", err);
  process.exit(1);
});
