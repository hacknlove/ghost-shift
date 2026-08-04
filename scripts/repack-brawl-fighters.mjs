import sharp from "sharp";
import { fileURLToPath } from "node:url";

const CELL_SIZE = 181;
const COLUMN_COUNT = 8;
const ROW_COUNT = 6;
const FRAME_COUNT = COLUMN_COUNT * ROW_COUNT;
const MAIN_COMPONENT_MIN_PIXELS = 1_000;
const FRAME_PADDING = 4;

const sourceUrl = new URL(
  "../public/sprites/brawl/fighters.png",
  import.meta.url,
);
const outputUrl = new URL(
  "../public/sprites/brawl/fighters-clean.png",
  import.meta.url,
);
const sourcePath = fileURLToPath(sourceUrl);
const outputPath = fileURLToPath(outputUrl);

const { data: source, info } = await sharp(sourcePath)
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

const pixelCount = info.width * info.height;
const labels = new Int16Array(pixelCount);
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

    const neighbors = [];
    if (x > 0) neighbors.push(pixelIndex - 1);
    if (x + 1 < info.width) neighbors.push(pixelIndex + 1);
    if (y > 0) neighbors.push(pixelIndex - info.width);
    if (y + 1 < info.height) neighbors.push(pixelIndex + info.width);
    for (const neighbor of neighbors) {
      if (labels[neighbor] !== -1 || alphaAt(neighbor) === 0) continue;
      labels[neighbor] = componentId;
      queue[queueEnd] = neighbor;
      queueEnd += 1;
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

for (const component of components) {
  if (component.frameIndex !== -1) continue;
  component.frameIndex = mainComponents.reduce(
    (nearestFrame, mainComponent) => {
      const distance = distanceToComponent(mainComponent, component);
      return distance < nearestFrame.distance
        ? { distance, frameIndex: mainComponent.frameIndex }
        : nearestFrame;
    },
    { distance: Number.POSITIVE_INFINITY, frameIndex: -1 },
  ).frameIndex;
}

const frames = Array.from({ length: FRAME_COUNT }, (_, frameIndex) => ({
  componentIds: new Set(),
  frameIndex,
  maxX: 0,
  maxY: 0,
  minX: info.width,
  minY: info.height,
}));

for (const component of components) {
  const frame = frames[component.frameIndex];
  frame.componentIds.add(component.id);
  frame.minX = Math.min(frame.minX, component.minX);
  frame.maxX = Math.max(frame.maxX, component.maxX);
  frame.minY = Math.min(frame.minY, component.minY);
  frame.maxY = Math.max(frame.maxY, component.maxY);
}

const rowBaselines = Array.from({ length: ROW_COUNT }, (_, row) => {
  const groundedColumns = [0, 1, 2, 3, 4, 6, 7];
  const values = groundedColumns
    .map(
      (column) =>
        mainComponents.find(
          (component) =>
            component.frameIndex === row * COLUMN_COUNT + column,
        ).maxY,
    )
    .sort((left, right) => left - right);
  return values[Math.floor(values.length / 2)];
});

const rowLayouts = Array.from({ length: ROW_COUNT }, (_, row) => {
  const rowFrames = frames.slice(
    row * COLUMN_COUNT,
    (row + 1) * COLUMN_COUNT,
  );
  const baseline = rowBaselines[row];
  const widestFrame = Math.max(
    ...rowFrames.map((frame) => frame.maxX - frame.minX + 1),
  );
  const tallestRise = Math.max(
    ...rowFrames.map((frame) => baseline - frame.minY),
  );
  const deepestFall = Math.max(
    1,
    ...rowFrames.map((frame) => frame.maxY - baseline),
  );
  const scale = Math.min(
    1,
    (CELL_SIZE - FRAME_PADDING * 2) / widestFrame,
    (CELL_SIZE - 1 - FRAME_PADDING * 2) / (tallestRise + deepestFall),
  );
  return {
    baseline:
      CELL_SIZE -
      1 -
      FRAME_PADDING -
      Math.ceil(deepestFall * scale),
    scale,
  };
});

const destination = Buffer.alloc(pixelCount * 4);

for (const frame of frames) {
  const row = Math.floor(frame.frameIndex / COLUMN_COUNT);
  const column = frame.frameIndex % COLUMN_COUNT;
  const sourceWidth = frame.maxX - frame.minX + 1;
  const sourceHeight = frame.maxY - frame.minY + 1;
  const isolatedFrame = Buffer.alloc(sourceWidth * sourceHeight * 4);

  for (let y = frame.minY; y <= frame.maxY; y += 1) {
    for (let x = frame.minX; x <= frame.maxX; x += 1) {
      const sourcePixel = y * info.width + x;
      if (!frame.componentIds.has(labels[sourcePixel])) continue;
      const isolatedPixel =
        ((y - frame.minY) * sourceWidth + x - frame.minX) * 4;
      source.copy(
        isolatedFrame,
        isolatedPixel,
        sourcePixel * 4,
        sourcePixel * 4 + 4,
      );
    }
  }

  const { baseline: destinationBaseline, scale } = rowLayouts[row];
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
  const destinationLeft =
    column * CELL_SIZE + Math.floor((CELL_SIZE - destinationWidth) / 2);
  const destinationTop =
    row * CELL_SIZE +
    Math.round(
      destinationBaseline +
        (frame.minY - rowBaselines[row]) * scale,
    );

  for (let y = 0; y < destinationHeight; y += 1) {
    for (let x = 0; x < destinationWidth; x += 1) {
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
        continue;
      }
      const sourcePixel = (y * destinationWidth + x) * 4;
      if (resizedFrame[sourcePixel + 3] === 0) continue;
      const destinationPixel =
        (destinationY * info.width + destinationX) * 4;
      resizedFrame.copy(
        destination,
        destinationPixel,
        sourcePixel,
        sourcePixel + 4,
      );
    }
  }
}

await sharp(destination, {
  raw: {
    channels: 4,
    height: info.height,
    width: info.width,
  },
})
  .png({ compressionLevel: 9 })
  .toFile(outputPath);

console.log(
  `Wrote ${outputPath} with row scales ${rowLayouts
    .map(({ scale }) => scale.toFixed(3))
    .join(", ")}`,
);
