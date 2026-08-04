import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const CELL_SIZE = 181;
const COLUMN_COUNT = 8;
const ROW_COUNT = 6;
const FRAME_COUNT = COLUMN_COUNT * ROW_COUNT;
const MAIN_COMPONENT_MIN_PIXELS = 1_000;
const MIN_ATTACHED_COMPONENT_PIXELS = 2;
const NEAR_COMPONENT_DISTANCE = 42;
const LARGE_COMPONENT_DISTANCE = 64;
const LARGE_ATTACHED_COMPONENT_PIXELS = 24;
const CELL_PADDING = 4;

// brawl-scene.ts renders every frame with origin (0.5, 0.96).
// Registering the original horizontal cell anchor and the detected ground line
// here makes the actor's logical position coincide with its feet without
// changing runtime code.
const DESTINATION_ANCHOR_X = Math.floor(CELL_SIZE / 2);
const DESTINATION_GROUND_Y = Math.round(CELL_SIZE * 0.96);
const AIRBORNE_COLUMN = 5;
const GROUNDED_REFERENCE_COLUMNS = [0, 1, 2, 3, 4, 6];

const HERO_ROW = 0;
const HIT_COLUMN = 6;
const ENFORCER_ROW = 4;
const ENFORCER_REPAIR_GROUND_OFFSET_Y = 9;
const HIT_EFFECT_ERASE_POLYGONS = [
  [[80, 68], [99, 76], [95, 101], [76, 105], [60, 88], [61, 80]],
  [[78, 69], [99, 79], [94, 102], [74, 104], [58, 89], [58, 80]],
  [[78, 62], [99, 73], [95, 98], [73, 100], [57, 81], [59, 74]],
  [[78, 65], [99, 75], [94, 106], [70, 105], [54, 83], [55, 76]],
  [[78, 60], [100, 72], [95, 98], [72, 102], [56, 80], [58, 72]],
  [[79, 54], [101, 63], [98, 89], [77, 92], [65, 78], [67, 65]],
];

const sourceUrl = new URL(
  "../public/sprites/brawl/fighters.png",
  import.meta.url,
);
const enforcerRepairUrl = new URL(
  "../public/sprites/brawl/enforcer-clean-v2.png",
  import.meta.url,
);
const outputUrl = new URL(
  "../public/sprites/brawl/fighters-curated-v7.png",
  import.meta.url,
);
const sourcePath = fileURLToPath(sourceUrl);
const enforcerRepairPath = fileURLToPath(enforcerRepairUrl);
const outputPath = fileURLToPath(outputUrl);

const { data: source, info } = await sharp(sourcePath)
  .ensureAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true });
const { data: enforcerRepair, info: enforcerRepairInfo } = await sharp(
  enforcerRepairPath,
)
  .ensureAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true });

if (
  info.width !== CELL_SIZE * COLUMN_COUNT ||
  info.height !== CELL_SIZE * ROW_COUNT ||
  info.channels !== 4
) {
  throw new Error(
    `Unexpected fighter atlas geometry: ${info.width}×${info.height}×${info.channels}`,
  );
}
if (
  enforcerRepairInfo.width !== info.width ||
  enforcerRepairInfo.height !== CELL_SIZE ||
  enforcerRepairInfo.channels !== 4
) {
  throw new Error(
    `Unexpected enforcer repair geometry: ${enforcerRepairInfo.width}×${enforcerRepairInfo.height}×${enforcerRepairInfo.channels}`,
  );
}

const pixelCount = info.width * info.height;
const labels = new Int32Array(pixelCount);
labels.fill(-1);
const queue = new Int32Array(pixelCount);
const components = [];

function alphaAt(pixelIndex) {
  return source[pixelIndex * 4 + 3];
}

for (let start = 0; start < pixelCount; start += 1) {
  if (labels[start] !== -1 || alphaAt(start) === 0) continue;

  const componentId = components.length;
  let queueStart = 0;
  let queueEnd = 1;
  let minX = info.width;
  let maxX = 0;
  let minY = info.height;
  let maxY = 0;
  let pixelTotal = 0;
  let xTotal = 0;
  let yTotal = 0;
  queue[0] = start;
  labels[start] = componentId;

  while (queueStart < queueEnd) {
    const pixelIndex = queue[queueStart];
    queueStart += 1;
    const x = pixelIndex % info.width;
    const y = Math.floor(pixelIndex / info.width);
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
    pixelTotal += 1;
    xTotal += x;
    yTotal += y;

    if (x > 0) {
      const neighbor = pixelIndex - 1;
      if (labels[neighbor] === -1 && alphaAt(neighbor) !== 0) {
        labels[neighbor] = componentId;
        queue[queueEnd] = neighbor;
        queueEnd += 1;
      }
    }
    if (x + 1 < info.width) {
      const neighbor = pixelIndex + 1;
      if (labels[neighbor] === -1 && alphaAt(neighbor) !== 0) {
        labels[neighbor] = componentId;
        queue[queueEnd] = neighbor;
        queueEnd += 1;
      }
    }
    if (y > 0) {
      const neighbor = pixelIndex - info.width;
      if (labels[neighbor] === -1 && alphaAt(neighbor) !== 0) {
        labels[neighbor] = componentId;
        queue[queueEnd] = neighbor;
        queueEnd += 1;
      }
    }
    if (y + 1 < info.height) {
      const neighbor = pixelIndex + info.width;
      if (labels[neighbor] === -1 && alphaAt(neighbor) !== 0) {
        labels[neighbor] = componentId;
        queue[queueEnd] = neighbor;
        queueEnd += 1;
      }
    }
  }

  components.push({
    frameIndex: -1,
    id: componentId,
    maxX,
    maxY,
    minX,
    minY,
    pixelTotal,
    x: xTotal / pixelTotal,
    y: yTotal / pixelTotal,
  });
}

const mainComponents = components
  .filter((component) => component.pixelTotal >= MAIN_COMPONENT_MIN_PIXELS)
  .sort((left, right) => left.y - right.y);

if (mainComponents.length !== FRAME_COUNT) {
  throw new Error(
    `Expected ${FRAME_COUNT} fighter poses, found ${mainComponents.length}`,
  );
}

for (let row = 0; row < ROW_COUNT; row += 1) {
  mainComponents
    .slice(row * COLUMN_COUNT, (row + 1) * COLUMN_COUNT)
    .sort((left, right) => left.x - right.x)
    .forEach((component, column) => {
      component.frameIndex = row * COLUMN_COUNT + column;
    });
}

function distanceToComponent(component, candidate) {
  const dx = Math.max(
    component.minX - candidate.x,
    0,
    candidate.x - component.maxX,
  );
  const dy = Math.max(
    component.minY - candidate.y,
    0,
    candidate.y - component.maxY,
  );
  return Math.hypot(dx, dy);
}

let discardedComponentCount = 0;
let discardedPixelCount = 0;
for (const component of components) {
  if (component.frameIndex !== -1) continue;
  const nearest = mainComponents.reduce(
    (nearestFrame, mainComponent) => {
      const distance = distanceToComponent(mainComponent, component);
      return distance < nearestFrame.distance
        ? { distance, frameIndex: mainComponent.frameIndex }
        : nearestFrame;
    },
    { distance: Number.POSITIVE_INFINITY, frameIndex: -1 },
  );
  const keep =
    component.pixelTotal >= MIN_ATTACHED_COMPONENT_PIXELS &&
    (nearest.distance <= NEAR_COMPONENT_DISTANCE ||
      (component.pixelTotal >= LARGE_ATTACHED_COMPONENT_PIXELS &&
        nearest.distance <= LARGE_COMPONENT_DISTANCE));
  if (keep) {
    component.frameIndex = nearest.frameIndex;
  } else {
    discardedComponentCount += 1;
    discardedPixelCount += component.pixelTotal;
  }
}

const frames = Array.from({ length: FRAME_COUNT }, (_, frameIndex) => ({
  componentIds: new Set(),
  frameIndex,
  mainComponent: mainComponents.find(
    (component) => component.frameIndex === frameIndex,
  ),
  maxX: Number.NEGATIVE_INFINITY,
  maxY: Number.NEGATIVE_INFINITY,
  minX: Number.POSITIVE_INFINITY,
  minY: Number.POSITIVE_INFINITY,
}));

for (const component of components) {
  if (component.frameIndex === -1) continue;
  const frame = frames[component.frameIndex];
  frame.componentIds.add(component.id);
  frame.minX = Math.min(frame.minX, component.minX);
  frame.maxX = Math.max(frame.maxX, component.maxX);
  frame.minY = Math.min(frame.minY, component.minY);
  frame.maxY = Math.max(frame.maxY, component.maxY);
}

for (const frame of frames) {
  if (!frame.mainComponent || frame.componentIds.size === 0) {
    throw new Error(`Frame ${frame.frameIndex} has no isolated fighter pose`);
  }
}

function median(values) {
  const sorted = [...values].sort((left, right) => left - right);
  return sorted[Math.floor(sorted.length / 2)];
}

const sourceRowGroundLines = Array.from({ length: ROW_COUNT }, (_, row) =>
  median(
    GROUNDED_REFERENCE_COLUMNS.map(
      (column) => frames[row * COLUMN_COUNT + column].maxY,
    ),
  ),
);

function weightedMedianOpaqueX(frame, minimumY, maximumY) {
  const weights = new Float64Array(frame.mainComponent.maxX + 1);
  let totalWeight = 0;
  for (let y = Math.max(frame.mainComponent.minY, minimumY); y <= Math.min(frame.mainComponent.maxY, maximumY); y += 1) {
    for (let x = frame.mainComponent.minX; x <= frame.mainComponent.maxX; x += 1) {
      const pixelIndex = y * info.width + x;
      if (labels[pixelIndex] !== frame.mainComponent.id) continue;
      const weight = alphaAt(pixelIndex) / 255;
      weights[x] += weight;
      totalWeight += weight;
    }
  }
  if (totalWeight === 0) {
    return Math.round(
      (frame.mainComponent.minX + frame.mainComponent.maxX) / 2,
    );
  }
  let accumulatedWeight = 0;
  for (let x = frame.mainComponent.minX; x <= frame.mainComponent.maxX; x += 1) {
    accumulatedWeight += weights[x];
    if (accumulatedWeight >= totalWeight / 2) return x;
  }
  return frame.mainComponent.maxX;
}

const sourceHorizontalAnchors = frames.map((frame) => {
  const column = frame.frameIndex % COLUMN_COUNT;
  const component = frame.mainComponent;
  const height = component.maxY - component.minY + 1;
  if (column === 7) {
    // A prone body has no planted foot. Its mass center is a stable ground root
    // and ignores any detached impact/weapon component attached to the frame.
    return weightedMedianOpaqueX(frame, component.minY, component.maxY);
  }
  if (column === AIRBORNE_COLUMN) {
    // Use the torso mass for the aerial pose; an extended attacking leg must
    // not pull the logical actor position sideways.
    return weightedMedianOpaqueX(
      frame,
      component.minY + Math.round(height * 0.16),
      component.minY + Math.round(height * 0.68),
    );
  }
  // Grounded poses are registered by the boots/support area, not by the full
  // silhouette. Long punches, kicks and weapons therefore extend from a fixed
  // actor root instead of recentering the torso every frame.
  return weightedMedianOpaqueX(
    frame,
    component.maxY - Math.max(10, Math.round(height * 0.14)),
    component.maxY,
  );
});

function getSourceAnchor(frame) {
  const row = Math.floor(frame.frameIndex / COLUMN_COUNT);
  const column = frame.frameIndex % COLUMN_COUNT;
  return {
    // Derive the root from the original pose's feet/torso. Unlike bbox
    // centering, an extended fist, kick or weapon cannot drag the torso.
    x: sourceHorizontalAnchors[frame.frameIndex],
    // Grounded frames register their actual lowest retained pixel. The aerial
    // pose keeps its original height relative to the row's detected ground.
    y:
      column === AIRBORNE_COLUMN
        ? sourceRowGroundLines[row]
        : frame.maxY,
  };
}

const rowScales = Array.from({ length: ROW_COUNT }, (_, row) => {
  const rowFrames = frames.slice(
    row * COLUMN_COUNT,
    (row + 1) * COLUMN_COUNT,
  );
  let maximumLeft = 0;
  let maximumRight = 0;
  let maximumRise = 0;
  let maximumFall = 0;

  for (const frame of rowFrames) {
    const anchor = getSourceAnchor(frame);
    maximumLeft = Math.max(maximumLeft, anchor.x - frame.minX);
    maximumRight = Math.max(maximumRight, frame.maxX - anchor.x);
    maximumRise = Math.max(maximumRise, anchor.y - frame.minY);
    maximumFall = Math.max(maximumFall, frame.maxY - anchor.y);
  }

  const availableLeft = DESTINATION_ANCHOR_X - CELL_PADDING;
  const availableRight =
    CELL_SIZE - 1 - CELL_PADDING - DESTINATION_ANCHOR_X;
  const availableRise = DESTINATION_GROUND_Y - CELL_PADDING;
  const availableFall =
    CELL_SIZE - 1 - CELL_PADDING - DESTINATION_GROUND_Y;
  const ratios = [
    maximumLeft > 0 ? availableLeft / maximumLeft : 1,
    maximumRight > 0 ? availableRight / maximumRight : 1,
    maximumRise > 0 ? availableRise / maximumRise : 1,
    maximumFall > 0 ? availableFall / maximumFall : 1,
  ];
  return Math.min(1, ...ratios);
});

function rgbToHsv(red, green, blue) {
  const r = red / 255;
  const g = green / 255;
  const b = blue / 255;
  const maximum = Math.max(r, g, b);
  const minimum = Math.min(r, g, b);
  const difference = maximum - minimum;
  let hue = 0;
  if (difference !== 0) {
    if (maximum === r) hue = 60 * (((g - b) / difference) % 6);
    else if (maximum === g) hue = 60 * ((b - r) / difference + 2);
    else hue = 60 * ((r - g) / difference + 4);
  }
  if (hue < 0) hue += 360;
  return {
    hue,
    saturation: maximum === 0 ? 0 : difference / maximum,
    value: maximum,
  };
}

function hsvToRgb(hue, saturation, value) {
  const chroma = value * saturation;
  const sector = hue / 60;
  const intermediate = chroma * (1 - Math.abs((sector % 2) - 1));
  const minimum = value - chroma;
  let channels;
  if (sector < 1) channels = [chroma, intermediate, 0];
  else if (sector < 2) channels = [intermediate, chroma, 0];
  else if (sector < 3) channels = [0, chroma, intermediate];
  else if (sector < 4) channels = [0, intermediate, chroma];
  else if (sector < 5) channels = [intermediate, 0, chroma];
  else channels = [chroma, 0, intermediate];
  return channels.map((channel) =>
    Math.max(0, Math.min(255, Math.round((channel + minimum) * 255))),
  );
}

function recolorHeroHitPixel(red, green, blue) {
  const color = rgbToHsv(red, green, blue);
  if (
    color.hue < 32 ||
    color.hue > 76 ||
    color.saturation < 0.3 ||
    color.value < 0.14
  ) {
    return null;
  }
  return hsvToRgb(
    186 + (color.hue - 50) * 0.12,
    Math.max(0.4, Math.min(0.96, color.saturation * 0.94)),
    color.value,
  );
}

const destination = Buffer.alloc(pixelCount * 4);
let recoloredHeroHitPixels = 0;
let clippedAlphaPixels = 0;
let heroHitAlphaBefore = null;
let heroHitAlphaAfter = null;

for (const frame of frames) {
  const row = Math.floor(frame.frameIndex / COLUMN_COUNT);
  const column = frame.frameIndex % COLUMN_COUNT;
  const sourceWidth = frame.maxX - frame.minX + 1;
  const sourceHeight = frame.maxY - frame.minY + 1;
  const isolatedFrame = Buffer.alloc(sourceWidth * sourceHeight * 4);
  const isHeroHit = row === HERO_ROW && column === HIT_COLUMN;
  const alphaBefore = isHeroHit ? createHash("sha256") : null;
  const alphaAfter = isHeroHit ? createHash("sha256") : null;

  for (let y = frame.minY; y <= frame.maxY; y += 1) {
    for (let x = frame.minX; x <= frame.maxX; x += 1) {
      const sourcePixelIndex = y * info.width + x;
      const componentId = labels[sourcePixelIndex];
      if (!frame.componentIds.has(componentId)) continue;
      const sourceByte = sourcePixelIndex * 4;
      const isolatedByte =
        ((y - frame.minY) * sourceWidth + x - frame.minX) * 4;
      source.copy(
        isolatedFrame,
        isolatedByte,
        sourceByte,
        sourceByte + 4,
      );

      if (isHeroHit) {
        const alpha = isolatedFrame[isolatedByte + 3];
        alphaBefore.update(Buffer.from([alpha]));
        if (componentId === frame.mainComponent.id) {
          const replacement = recolorHeroHitPixel(
            isolatedFrame[isolatedByte],
            isolatedFrame[isolatedByte + 1],
            isolatedFrame[isolatedByte + 2],
          );
          if (replacement) {
            isolatedFrame[isolatedByte] = replacement[0];
            isolatedFrame[isolatedByte + 1] = replacement[1];
            isolatedFrame[isolatedByte + 2] = replacement[2];
            recoloredHeroHitPixels += 1;
          }
        }
        alphaAfter.update(Buffer.from([isolatedFrame[isolatedByte + 3]]));
      }
    }
  }

  if (isHeroHit) {
    heroHitAlphaBefore = alphaBefore.digest("hex");
    heroHitAlphaAfter = alphaAfter.digest("hex");
  }

  const scale = rowScales[row];
  const destinationWidth = Math.max(1, Math.round(sourceWidth * scale));
  const destinationHeight = Math.max(1, Math.round(sourceHeight * scale));
  const resizedFrame = await sharp(isolatedFrame, {
    raw: {
      channels: 4,
      height: sourceHeight,
      width: sourceWidth,
    },
  })
    .resize(destinationWidth, destinationHeight, { kernel: "nearest" })
    .raw()
    .toBuffer();
  const sourceAnchor = getSourceAnchor(frame);
  const destinationLeft =
    column * CELL_SIZE +
    Math.round(
      DESTINATION_ANCHOR_X - (sourceAnchor.x - frame.minX) * scale,
    );
  const destinationTop =
    row * CELL_SIZE +
    Math.round(
      DESTINATION_GROUND_Y - (sourceAnchor.y - frame.minY) * scale,
    );

  for (let y = 0; y < destinationHeight; y += 1) {
    for (let x = 0; x < destinationWidth; x += 1) {
      const sourceByte = (y * destinationWidth + x) * 4;
      if (resizedFrame[sourceByte + 3] === 0) continue;
      const destinationX = destinationLeft + x;
      const destinationY = destinationTop + y;
      const cellLeft = column * CELL_SIZE;
      const cellTop = row * CELL_SIZE;
      if (
        destinationX < cellLeft ||
        destinationX >= cellLeft + CELL_SIZE ||
        destinationY < cellTop ||
        destinationY >= cellTop + CELL_SIZE
      ) {
        clippedAlphaPixels += 1;
        continue;
      }
      const destinationByte =
        (destinationY * info.width + destinationX) * 4;
      resizedFrame.copy(
        destination,
        destinationByte,
        sourceByte,
        sourceByte + 4,
      );
    }
  }
}

function pointInPolygon(x, y, polygon) {
  let inside = false;
  for (
    let current = 0, previous = polygon.length - 1;
    current < polygon.length;
    previous = current, current += 1
  ) {
    const [currentX, currentY] = polygon[current];
    const [previousX, previousY] = polygon[previous];
    const crosses =
      currentY > y !== previousY > y &&
      x <
        ((previousX - currentX) * (y - currentY)) /
          (previousY - currentY) +
          currentX;
    if (crosses) inside = !inside;
  }
  return inside;
}

// Impact sparks are baked into the generated hit frames, but the scene already
// supplies a timed burst. Remove the fixed sparks so they cannot travel with a
// falling body or appear twice. The repaired enforcer row is already spark-free.
const removedHitEffectPixels = [];
for (let row = 0; row < ROW_COUNT; row += 1) {
  let removed = 0;
  if (row !== ENFORCER_ROW) {
    const polygon = HIT_EFFECT_ERASE_POLYGONS[row];
    const cellLeft = HIT_COLUMN * CELL_SIZE;
    const cellTop = row * CELL_SIZE;
    for (let y = 0; y < CELL_SIZE; y += 1) {
      for (let x = 0; x < CELL_SIZE; x += 1) {
        if (!pointInPolygon(x + 0.5, y + 0.5, polygon)) continue;
        const destinationByte =
          ((cellTop + y) * info.width + cellLeft + x) * 4;
        if (destination[destinationByte + 3] === 0) continue;
        destination.fill(0, destinationByte, destinationByte + 4);
        removed += 1;
      }
    }
  }
  removedHitEffectPixels.push(removed);
}

// The original generated enforcer row mixed several props into the fighter and
// even leaked part of the boss below it. Replace the row wholesale with the
// deliberately unarmed, transparent repair source instead of guessing at body
// pixels with broad eraser rectangles. Its generated baseline is nine source
// pixels high, so register it to the same y=174 ground line as every other row.
const enforcerDestinationStart =
  ENFORCER_ROW * CELL_SIZE * info.width * 4;
destination.fill(
  0,
  enforcerDestinationStart,
  enforcerDestinationStart + CELL_SIZE * info.width * 4,
);
for (
  let y = 0;
  y < CELL_SIZE - ENFORCER_REPAIR_GROUND_OFFSET_Y;
  y += 1
) {
  const sourceStart = y * info.width * 4;
  const destinationStart =
    ((ENFORCER_ROW * CELL_SIZE + y + ENFORCER_REPAIR_GROUND_OFFSET_Y) *
      info.width) *
    4;
  enforcerRepair.copy(
    destination,
    destinationStart,
    sourceStart,
    sourceStart + info.width * 4,
  );
}

if (clippedAlphaPixels !== 0) {
  throw new Error(`Curated atlas clipped ${clippedAlphaPixels} opaque pixels`);
}
if (heroHitAlphaBefore !== heroHitAlphaAfter) {
  throw new Error("Hero hit recolor changed its alpha silhouette");
}

const frameAnalysis = [];
let totalBorderAlphaPixels = 0;
let minimumCellMargin = CELL_SIZE;
for (let row = 0; row < ROW_COUNT; row += 1) {
  for (let column = 0; column < COLUMN_COUNT; column += 1) {
    let minX = CELL_SIZE;
    let minY = CELL_SIZE;
    let maxX = -1;
    let maxY = -1;
    let alphaPixels = 0;
    let borderAlphaPixels = 0;
    for (let y = 0; y < CELL_SIZE; y += 1) {
      for (let x = 0; x < CELL_SIZE; x += 1) {
        const globalX = column * CELL_SIZE + x;
        const globalY = row * CELL_SIZE + y;
        const alpha = destination[(globalY * info.width + globalX) * 4 + 3];
        if (alpha === 0) continue;
        alphaPixels += 1;
        minX = Math.min(minX, x);
        minY = Math.min(minY, y);
        maxX = Math.max(maxX, x);
        maxY = Math.max(maxY, y);
        if (x === 0 || y === 0 || x === CELL_SIZE - 1 || y === CELL_SIZE - 1) {
          borderAlphaPixels += 1;
        }
      }
    }
    if (alphaPixels === 0) {
      throw new Error(`Curated frame ${row * COLUMN_COUNT + column} is empty`);
    }
    totalBorderAlphaPixels += borderAlphaPixels;
    minimumCellMargin = Math.min(
      minimumCellMargin,
      minX,
      minY,
      CELL_SIZE - 1 - maxX,
      CELL_SIZE - 1 - maxY,
    );
    frameAnalysis.push({
      alphaPixels,
      borderAlphaPixels,
      bounds: [minX, minY, maxX, maxY],
      column,
      frame: row * COLUMN_COUNT + column,
      groundDelta:
        column === AIRBORNE_COLUMN ? null : maxY - DESTINATION_GROUND_Y,
      row,
    });
  }
}

if (totalBorderAlphaPixels !== 0) {
  throw new Error(
    `Curated atlas has ${totalBorderAlphaPixels} opaque pixels on cell borders`,
  );
}

await sharp(destination, {
  raw: {
    channels: 4,
    height: info.height,
    width: info.width,
  },
})
  .png({ adaptiveFiltering: false, compressionLevel: 9 })
  .toFile(outputPath);

const groundDeltas = frameAnalysis
  .map((frame) => frame.groundDelta)
  .filter((value) => value !== null);

function destinationWeightedMedianX(row, column, minimumY, maximumY) {
  const weights = new Float64Array(CELL_SIZE);
  let totalWeight = 0;
  for (let y = minimumY; y <= maximumY; y += 1) {
    for (let x = 0; x < CELL_SIZE; x += 1) {
      const globalX = column * CELL_SIZE + x;
      const globalY = row * CELL_SIZE + y;
      const alpha = destination[(globalY * info.width + globalX) * 4 + 3];
      if (alpha === 0) continue;
      const weight = alpha / 255;
      weights[x] += weight;
      totalWeight += weight;
    }
  }
  let accumulatedWeight = 0;
  for (let x = 0; x < CELL_SIZE; x += 1) {
    accumulatedWeight += weights[x];
    if (accumulatedWeight >= totalWeight / 2) return x;
  }
  return DESTINATION_ANCHOR_X;
}

const groundedRootXDeltas = [];
for (let row = 0; row < ROW_COUNT; row += 1) {
  for (const column of GROUNDED_REFERENCE_COLUMNS) {
    const analysis = frameAnalysis[row * COLUMN_COUNT + column];
    const [, minY, , maxY] = analysis.bounds;
    const height = maxY - minY + 1;
    const footBandTop = maxY - Math.max(10, Math.round(height * 0.14));
    groundedRootXDeltas.push(
      destinationWeightedMedianX(row, column, footBandTop, maxY) -
        DESTINATION_ANCHOR_X,
    );
  }
}

let heroHitTurquoisePixels = 0;
let heroHitWarmJacketPixels = 0;
for (let y = 0; y < CELL_SIZE; y += 1) {
  for (let x = 0; x < CELL_SIZE; x += 1) {
    const globalX = HIT_COLUMN * CELL_SIZE + x;
    const globalY = HERO_ROW * CELL_SIZE + y;
    const destinationByte = (globalY * info.width + globalX) * 4;
    if (destination[destinationByte + 3] === 0) continue;
    const color = rgbToHsv(
      destination[destinationByte],
      destination[destinationByte + 1],
      destination[destinationByte + 2],
    );
    if (
      color.hue >= 165 &&
      color.hue <= 210 &&
      color.saturation >= 0.3 &&
      color.value >= 0.14
    ) {
      heroHitTurquoisePixels += 1;
    }
    if (
      color.hue >= 32 &&
      color.hue <= 76 &&
      color.saturation >= 0.3 &&
      color.value >= 0.14
    ) {
      heroHitWarmJacketPixels += 1;
    }
  }
}

console.log(
  JSON.stringify(
    {
      alphaSilhouettePreservedForHeroHit:
        heroHitAlphaBefore === heroHitAlphaAfter,
      dimensions: [info.width, info.height],
      destinationGroundY: DESTINATION_GROUND_Y,
      discardedComponentCount,
      discardedPixelCount,
      frameCount: frameAnalysis.length,
      groundDeltaRange: [Math.min(...groundDeltas), Math.max(...groundDeltas)],
      groundedRootXDeltaRange: [
        Math.min(...groundedRootXDeltas),
        Math.max(...groundedRootXDeltas),
      ],
      heroHitPalette: {
        turquoisePixels: heroHitTurquoisePixels,
        warmJacketPixels: heroHitWarmJacketPixels,
      },
      minimumCellMargin,
      outputPath,
      recoloredHeroHitPixels,
      enforcerRepairPath,
      removedHitEffectPixels,
      rowScales: rowScales.map((scale) => Number(scale.toFixed(4))),
      totalBorderAlphaPixels,
    },
    null,
    2,
  ),
);
