import { fileURLToPath } from "node:url";
import sharp from "sharp";

const CELL_SIZE = 181;
const COLUMN_COUNT = 8;
const DESTINATION_ANCHOR_X = Math.floor(CELL_SIZE / 2);
const ALPHA_THRESHOLD = 24;
const MAX_INTERNAL_GAP = 16;
const SOURCE_ERASE_REGIONS = [
  // The generated prone pose carried a detached grey floor/rod fragment just
  // beyond the right boot. It is not part of the fighter silhouette.
  { maxX: 2129, maxY: 454, minX: 2098, minY: 449 },
];

const sourcePath = fileURLToPath(
  new URL(
    "../public/sprites/brawl/enforcer-unarmed-source-v2.png",
    import.meta.url,
  ),
);
const referencePath = fileURLToPath(
  new URL("../public/sprites/brawl/enforcer-clean-v1.png", import.meta.url),
);
const outputPath = fileURLToPath(
  new URL("../public/sprites/brawl/enforcer-clean-v2.png", import.meta.url),
);

const { data: source, info: sourceInfo } = await sharp(sourcePath)
  .ensureAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true });
const { data: reference, info: referenceInfo } = await sharp(referencePath)
  .ensureAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true });

if (
  referenceInfo.width !== CELL_SIZE * COLUMN_COUNT ||
  referenceInfo.height !== CELL_SIZE ||
  referenceInfo.channels !== 4
) {
  throw new Error("Unexpected enforcer reference geometry");
}

// Remove the last near-transparent chroma-key residue before measuring poses.
for (let byte = 0; byte < source.length; byte += 4) {
  if (source[byte + 3] < ALPHA_THRESHOLD) {
    source.fill(0, byte, byte + 4);
  }
}
for (const region of SOURCE_ERASE_REGIONS) {
  for (let y = region.minY; y <= region.maxY; y += 1) {
    for (let x = region.minX; x <= region.maxX; x += 1) {
      const byte = (y * sourceInfo.width + x) * 4;
      source.fill(0, byte, byte + 4);
    }
  }
}

function alphaAt(data, width, x, y) {
  return data[(y * width + x) * 4 + 3];
}

function occupiedColumn(x) {
  for (let y = 0; y < sourceInfo.height; y += 1) {
    if (alphaAt(source, sourceInfo.width, x, y) > 0) return true;
  }
  return false;
}

const occupiedColumns = [];
for (let x = 0; x < sourceInfo.width; x += 1) {
  if (occupiedColumn(x)) occupiedColumns.push(x);
}

const sourceRuns = [];
let runStart = occupiedColumns[0];
let runEnd = occupiedColumns[0];
for (const x of occupiedColumns.slice(1)) {
  if (x - runEnd > MAX_INTERNAL_GAP) {
    sourceRuns.push([runStart, runEnd]);
    runStart = x;
  }
  runEnd = x;
}
sourceRuns.push([runStart, runEnd]);

if (sourceRuns.length !== COLUMN_COUNT) {
  throw new Error(
    `Expected ${COLUMN_COUNT} isolated enforcer poses, found ${sourceRuns.length}`,
  );
}

function getBounds(data, width, height, minimumX, maximumX) {
  let minX = maximumX;
  let minY = height;
  let maxX = minimumX;
  let maxY = -1;
  for (let y = 0; y < height; y += 1) {
    for (let x = minimumX; x <= maximumX; x += 1) {
      if (alphaAt(data, width, x, y) === 0) continue;
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x);
      maxY = Math.max(maxY, y);
    }
  }
  if (maxY < 0) throw new Error("Empty pose while measuring enforcer row");
  return { maxX, maxY, minX, minY };
}

const referenceBounds = Array.from({ length: COLUMN_COUNT }, (_, column) =>
  getBounds(
    reference,
    referenceInfo.width,
    referenceInfo.height,
    column * CELL_SIZE,
    (column + 1) * CELL_SIZE - 1,
  ),
);

function weightedMedianOpaqueX(bounds, minimumY, maximumY) {
  const weights = new Float64Array(bounds.maxX - bounds.minX + 1);
  let totalWeight = 0;
  for (let y = minimumY; y <= maximumY; y += 1) {
    for (let x = bounds.minX; x <= bounds.maxX; x += 1) {
      const weight = alphaAt(source, sourceInfo.width, x, y) / 255;
      weights[x - bounds.minX] += weight;
      totalWeight += weight;
    }
  }
  let accumulatedWeight = 0;
  for (let index = 0; index < weights.length; index += 1) {
    accumulatedWeight += weights[index];
    if (accumulatedWeight >= totalWeight / 2) return bounds.minX + index;
  }
  return Math.round((bounds.minX + bounds.maxX) / 2);
}

function getSourceAnchorX(bounds, column) {
  const height = bounds.maxY - bounds.minY + 1;
  if (column === 7) {
    return weightedMedianOpaqueX(bounds, bounds.minY, bounds.maxY);
  }
  if (column === 5) {
    return weightedMedianOpaqueX(
      bounds,
      bounds.minY + Math.round(height * 0.16),
      bounds.minY + Math.round(height * 0.68),
    );
  }
  return weightedMedianOpaqueX(
    bounds,
    bounds.maxY - Math.max(10, Math.round(height * 0.14)),
    bounds.maxY,
  );
}

const destination = Buffer.alloc(
  CELL_SIZE * COLUMN_COUNT * CELL_SIZE * 4,
);
const poseAnalysis = [];

for (let column = 0; column < COLUMN_COUNT; column += 1) {
  const [minimumX, maximumX] = sourceRuns[column];
  const bounds = getBounds(
    source,
    sourceInfo.width,
    sourceInfo.height,
    minimumX,
    maximumX,
  );
  const referenceFrame = referenceBounds[column];
  const sourceWidth = bounds.maxX - bounds.minX + 1;
  const sourceHeight = bounds.maxY - bounds.minY + 1;
  const targetHeight = referenceFrame.maxY - referenceFrame.minY + 1;
  const scale = targetHeight / sourceHeight;
  const destinationWidth = Math.max(1, Math.round(sourceWidth * scale));
  const destinationHeight = targetHeight;
  const isolatedPose = Buffer.alloc(sourceWidth * sourceHeight * 4);

  for (let y = bounds.minY; y <= bounds.maxY; y += 1) {
    for (let x = bounds.minX; x <= bounds.maxX; x += 1) {
      const sourceByte = (y * sourceInfo.width + x) * 4;
      const poseByte =
        ((y - bounds.minY) * sourceWidth + x - bounds.minX) * 4;
      source.copy(isolatedPose, poseByte, sourceByte, sourceByte + 4);
    }
  }

  const resizedPose = await sharp(isolatedPose, {
    raw: { channels: 4, height: sourceHeight, width: sourceWidth },
  })
    .resize(destinationWidth, destinationHeight, { kernel: "nearest" })
    .raw()
    .toBuffer();
  const sourceAnchorX = getSourceAnchorX(bounds, column);
  const destinationLeft =
    column * CELL_SIZE +
    Math.round(
      DESTINATION_ANCHOR_X - (sourceAnchorX - bounds.minX) * scale,
    );
  const destinationTop = referenceFrame.maxY - destinationHeight + 1;

  for (let y = 0; y < destinationHeight; y += 1) {
    for (let x = 0; x < destinationWidth; x += 1) {
      const sourceByte = (y * destinationWidth + x) * 4;
      if (resizedPose[sourceByte + 3] === 0) continue;
      const destinationX = destinationLeft + x;
      const destinationY = destinationTop + y;
      const cellLeft = column * CELL_SIZE;
      if (
        destinationX <= cellLeft ||
        destinationX >= cellLeft + CELL_SIZE - 1 ||
        destinationY <= 0 ||
        destinationY >= CELL_SIZE - 1
      ) {
        throw new Error(`Enforcer pose ${column} touches or crosses a cell border`);
      }
      const destinationByte =
        (destinationY * CELL_SIZE * COLUMN_COUNT + destinationX) * 4;
      resizedPose.copy(
        destination,
        destinationByte,
        sourceByte,
        sourceByte + 4,
      );
    }
  }

  poseAnalysis.push({
    column,
    destinationHeight,
    destinationLeft: destinationLeft - column * CELL_SIZE,
    destinationTop,
    destinationWidth,
    sourceBounds: [bounds.minX, bounds.minY, bounds.maxX, bounds.maxY],
  });
}

await sharp(destination, {
  raw: {
    channels: 4,
    height: CELL_SIZE,
    width: CELL_SIZE * COLUMN_COUNT,
  },
})
  .png({ adaptiveFiltering: false, compressionLevel: 9 })
  .toFile(outputPath);

console.log(JSON.stringify({ outputPath, poseAnalysis }, null, 2));
