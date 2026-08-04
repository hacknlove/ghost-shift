import { fileURLToPath } from "node:url";
import sharp from "sharp";

export const BRAWL_PANORAMA_FADE_WIDTH = 224;
const PANORAMA_WIDTH = 2_172;
const PANORAMA_HEIGHT = 724;

const panoramaDirectory = new URL("../public/sprites/brawl/", import.meta.url);
const variants = [
  ["street-panorama-mid-v1.png", "street-panorama-mid-v2.png"],
  ["street-panorama-final-v1.png", "street-panorama-final-v2.png"],
];

const fadeMask = Buffer.from(`
  <svg width="${PANORAMA_WIDTH}" height="${PANORAMA_HEIGHT}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="edge-fade" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${BRAWL_PANORAMA_FADE_WIDTH}" y2="0">
        <stop offset="0" stop-color="#fff" stop-opacity="0" />
        <stop offset="1" stop-color="#fff" stop-opacity="1" />
      </linearGradient>
    </defs>
    <rect width="${PANORAMA_WIDTH}" height="${PANORAMA_HEIGHT}" fill="url(#edge-fade)" />
  </svg>
`);

for (const [sourceName, destinationName] of variants) {
  const sourcePath = fileURLToPath(new URL(sourceName, panoramaDirectory));
  const destinationPath = fileURLToPath(
    new URL(destinationName, panoramaDirectory),
  );
  const metadata = await sharp(sourcePath).metadata();
  if (
    metadata.width !== PANORAMA_WIDTH ||
    metadata.height !== PANORAMA_HEIGHT
  ) {
    throw new Error(`Unexpected panorama geometry for ${sourceName}`);
  }
  await sharp(sourcePath)
    .ensureAlpha()
    .composite([{ blend: "dest-in", input: fadeMask }])
    .png()
    .toFile(destinationPath);
}
