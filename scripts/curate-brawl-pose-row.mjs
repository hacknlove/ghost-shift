import { fileURLToPath } from "node:url";
import sharp from "sharp";

const CELL_SIZE = 181;
const FIGHTER_COUNT = 6;
const SOURCE_WIDTH = 2_172;
const SOURCE_HEIGHT = 724;
const DESTINATION_ANCHOR_X = Math.floor(CELL_SIZE / 2);
const DESTINATION_GROUND_Y = Math.round(CELL_SIZE * 0.96);
const CELL_PADDING = 4;
const ALPHA_THRESHOLD = 8;

const configurations = {
  jump: {
    output: "fighters-jump-v1.png",
    referenceColumn: 0,
    source: "fighters-jump-source-v1.png",
  },
  kick: {
    output: "fighters-kick-v1.png",
    referenceColumn: 4,
    source: "fighters-kick-source-v1.png",
  },
};

const pose = process.argv[2];
const configuration = configurations[pose];
if (!configuration) {
  throw new Error("Usage: node scripts/curate-brawl-pose-row.mjs <jump|kick>");
}

const sourcePath = fileURLToPath(
  new URL(`../public/sprites/brawl/${configuration.source}`, import.meta.url),
);
const referencePath = fileURLToPath(
  new URL("../public/sprites/brawl/fighters-curated-v7.png", import.meta.url),
);
const outputPath = fileURLToPath(
  new URL(`../public/sprites/brawl/${configuration.output}`, import.meta.url),
);

function getOpaqueBounds(data, width, height) {
  let minX = width;
  let maxX = -1;
  let minY = height;
  let maxY = -1;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (data[(y * width + x) * 4 + 3] <= ALPHA_THRESHOLD) continue;
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
    }
  }
  if (maxX < minX || maxY < minY) throw new Error("Empty fighter frame");
  return {
    height: maxY - minY + 1,
    maxX,
    maxY,
    minX,
    minY,
    width: maxX - minX + 1,
  };
}

function getFootAnchorX(data, width, bounds) {
  const startY = Math.max(
    bounds.minY,
    bounds.maxY - Math.max(8, Math.round(bounds.height * 0.18)),
  );
  const weights = new Float64Array(width);
  let total = 0;
  for (let y = startY; y <= bounds.maxY; y += 1) {
    for (let x = bounds.minX; x <= bounds.maxX; x += 1) {
      const alpha = data[(y * width + x) * 4 + 3] / 255;
      if (alpha <= 0) continue;
      weights[x] += alpha;
      total += alpha;
    }
  }
  let accumulated = 0;
  for (let x = bounds.minX; x <= bounds.maxX; x += 1) {
    accumulated += weights[x];
    if (accumulated >= total / 2) return x;
  }
  return (bounds.minX + bounds.maxX) / 2;
}

function findMainComponents(data, width, height) {
  const pixelCount = width * height;
  const visited = new Uint8Array(pixelCount);
  const queue = new Int32Array(pixelCount);
  const components = [];
  for (let start = 0; start < pixelCount; start += 1) {
    if (visited[start] || data[start * 4 + 3] <= ALPHA_THRESHOLD) continue;
    let queueStart = 0;
    let queueEnd = 1;
    let minX = width;
    let maxX = -1;
    let minY = height;
    let maxY = -1;
    let pixels = 0;
    queue[0] = start;
    visited[start] = 1;
    while (queueStart < queueEnd) {
      const pixelIndex = queue[queueStart];
      queueStart += 1;
      const x = pixelIndex % width;
      const y = Math.floor(pixelIndex / width);
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
      pixels += 1;
      const neighbors = [
        x > 0 ? pixelIndex - 1 : -1,
        x + 1 < width ? pixelIndex + 1 : -1,
        y > 0 ? pixelIndex - width : -1,
        y + 1 < height ? pixelIndex + width : -1,
      ];
      for (const neighbor of neighbors) {
        if (
          neighbor < 0 ||
          visited[neighbor] ||
          data[neighbor * 4 + 3] <= ALPHA_THRESHOLD
        ) {
          continue;
        }
        visited[neighbor] = 1;
        queue[queueEnd] = neighbor;
        queueEnd += 1;
      }
    }
    components.push({
      height: maxY - minY + 1,
      maxX,
      maxY,
      minX,
      minY,
      pixels,
      width: maxX - minX + 1,
    });
  }
  const main = components
    .sort((left, right) => right.pixels - left.pixels)
    .slice(0, FIGHTER_COUNT)
    .sort((left, right) => left.minX - right.minX);
  if (main.length !== FIGHTER_COUNT) {
    throw new Error(`Expected ${FIGHTER_COUNT} fighters, found ${main.length}`);
  }
  return main;
}

const sourceMetadata = await sharp(sourcePath).metadata();
if (
  sourceMetadata.width !== SOURCE_WIDTH ||
  sourceMetadata.height !== SOURCE_HEIGHT
) {
  throw new Error(
    `Unexpected ${pose} source geometry: ${sourceMetadata.width}×${sourceMetadata.height}`,
  );
}

const sourceImage = await sharp(sourcePath)
  .ensureAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true });
const sourceComponents = findMainComponents(
  sourceImage.data,
  sourceImage.info.width,
  sourceImage.info.height,
);

const composites = [];
const report = [];
for (let row = 0; row < FIGHTER_COUNT; row += 1) {
  const sourceBounds = sourceComponents[row];
  const sourceAnchorX = getFootAnchorX(
    sourceImage.data,
    sourceImage.info.width,
    sourceBounds,
  );
  const referenceCell = await sharp(referencePath)
    .extract({
      height: CELL_SIZE,
      left: configuration.referenceColumn * CELL_SIZE,
      top: row * CELL_SIZE,
      width: CELL_SIZE,
    })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const referenceBounds = getOpaqueBounds(
    referenceCell.data,
    referenceCell.info.width,
    referenceCell.info.height,
  );

  let scale = referenceBounds.height / sourceBounds.height;
  if (sourceBounds.width * scale > CELL_SIZE - CELL_PADDING * 2) {
    scale = (CELL_SIZE - CELL_PADDING * 2) / sourceBounds.width;
  }
  const targetWidth = Math.max(1, Math.round(sourceBounds.width * scale));
  const targetHeight = Math.max(1, Math.round(sourceBounds.height * scale));
  const anchorInCrop = (sourceAnchorX - sourceBounds.minX) * scale;
  const destinationLeft = Math.max(
    CELL_PADDING,
    Math.min(
      CELL_SIZE - CELL_PADDING - targetWidth,
      Math.round(DESTINATION_ANCHOR_X - anchorInCrop),
    ),
  );
  const destinationTop = DESTINATION_GROUND_Y - targetHeight + 1;
  const frame = await sharp(sourcePath)
    .extract({
      height: sourceBounds.height,
      left: sourceBounds.minX,
      top: sourceBounds.minY,
      width: sourceBounds.width,
    })
    .resize(targetWidth, targetHeight, {
      fit: "fill",
      kernel: sharp.kernel.nearest,
    })
    .png()
    .toBuffer();
  composites.push({
    input: frame,
    left: row * CELL_SIZE + destinationLeft,
    top: destinationTop,
  });
  report.push({
    destinationLeft,
    destinationTop,
    row,
    targetHeight,
    targetWidth,
  });
}

await sharp({
  create: {
    background: { alpha: 0, b: 0, g: 0, r: 0 },
    channels: 4,
    height: CELL_SIZE,
    width: CELL_SIZE * FIGHTER_COUNT,
  },
})
  .composite(composites)
  .png({ adaptiveFiltering: false, compressionLevel: 9 })
  .toFile(outputPath);

console.log(JSON.stringify({ outputPath, pose, report }, null, 2));
