export const CROSS_BOARD_WIDTH = 506;
export const CROSS_LANE_COOLDOWN_MS = 1_000;
export const CROSS_MAX_HAZARDS = 10;
export const CROSS_FROG_STARTING_LIVES = 3;
export const CROSS_GOALS_TO_WIN = 5;
export const CROSS_HOP_DURATION_MS = 420;
export const CROSS_FROG_RADIUS = 14;
export const CROSS_RIVER_GROUPS_PER_ROW = 3;
export const CROSS_RIVER_ESCAPE_HORIZON_MS = 5_800;
export const CROSS_TURTLE_ESCAPE_HORIZON_MS = 2_000;
export const CROSS_TURTLE_SAFE_LANDING_MS = 900;
export const CROSS_TURTLE_CYCLE_MS = 7_200;
export const CROSS_TURTLE_DIVE_START_MS = 4_700;
export const CROSS_TURTLE_SUBMERGED_START_MS = 5_350;
export const CROSS_TURTLE_RISE_START_MS = 6_200;
export const CROSS_HOME_X = [65, 155, 253, 351, 441] as const;
export const CROSS_ROW_Y = [
  512,
  445,
  405,
  365,
  325,
  285,
  250,
  215,
  175,
  135,
  95,
  38,
] as const;

export type CrossLaneKind = "river" | "road";
export type CrossHazardKind = "car" | "croc" | "speedboat" | "truck";
export type CrossRiverPlatformKind = "log" | "turtles";
export type CrossTurtleState =
  | "rising"
  | "submerged"
  | "surface"
  | "warning";

export type CrossLane = {
  direction: -1 | 1;
  hazardKind: CrossHazardKind;
  id: number;
  kind: CrossLaneKind;
  label: string;
  speed: number;
  width: number;
  y: number;
};

export type CrossMovingHazard = {
  lane: number;
  velocityX: number;
  width: number;
  x: number;
};

export type CrossRiverPlatform = {
  id: number;
  lane: number;
  velocityX: number;
  width: number;
  x: number;
};

export type CrossRiverPlatformSpec = Omit<CrossRiverPlatform, "id"> & {
  kind: CrossRiverPlatformKind;
  sinkOffsetMs: number;
  slot: number;
};

export const CROSS_LANES = [
  { id: 0, y: 445, direction: 1, speed: 142, width: 50, kind: "road", hazardKind: "car", label: "ROAD 1" },
  { id: 1, y: 405, direction: -1, speed: 116, width: 72, kind: "road", hazardKind: "truck", label: "ROAD 2" },
  { id: 2, y: 365, direction: 1, speed: 166, width: 46, kind: "road", hazardKind: "car", label: "ROAD 3" },
  { id: 3, y: 325, direction: -1, speed: 132, width: 62, kind: "road", hazardKind: "truck", label: "ROAD 4" },
  { id: 4, y: 285, direction: 1, speed: 182, width: 42, kind: "road", hazardKind: "car", label: "ROAD 5" },
  { id: 5, y: 215, direction: -1, speed: 108, width: 58, kind: "river", hazardKind: "croc", label: "RIVER 1" },
  { id: 6, y: 175, direction: 1, speed: 92, width: 66, kind: "river", hazardKind: "croc", label: "RIVER 2" },
  { id: 7, y: 135, direction: -1, speed: 122, width: 52, kind: "river", hazardKind: "croc", label: "RIVER 3" },
  { id: 8, y: 95, direction: 1, speed: 102, width: 66, kind: "river", hazardKind: "croc", label: "RIVER 4" },
] as const satisfies readonly CrossLane[];

export function getCrossLaneForRow(row: number) {
  if (row >= 1 && row <= 5) return CROSS_LANES[row - 1] ?? null;
  if (row >= 7 && row <= 10) return CROSS_LANES[row - 2] ?? null;
  return null;
}

export function getCrossRowForLane(lane: number) {
  if (lane >= 0 && lane <= 4) return lane + 1;
  if (lane >= 5 && lane < CROSS_LANES.length) return lane + 2;
  return null;
}

export function canSpawnCrossHazard({
  activeHazards,
  lane,
  lastSpawnAtMs,
  nowMs,
  riverHazardReady = true,
}: {
  activeHazards: number;
  lane: number;
  lastSpawnAtMs: readonly number[];
  nowMs: number;
  riverHazardReady?: boolean;
}) {
  const selectedLane = CROSS_LANES[lane];
  return (
    Boolean(selectedLane) &&
    activeHazards < CROSS_MAX_HAZARDS &&
    (selectedLane?.kind === "river"
      ? riverHazardReady
      : nowMs - (lastSpawnAtMs[lane] ?? Number.NEGATIVE_INFINITY) >=
        CROSS_LANE_COOLDOWN_MS)
  );
}

export function getCrossCooldownRatio(nowMs: number, lastSpawnAtMs: number) {
  if (!Number.isFinite(lastSpawnAtMs)) return 0;
  return Math.max(
    0,
    Math.min(
      1,
      (CROSS_LANE_COOLDOWN_MS - (nowMs - lastSpawnAtMs)) /
        CROSS_LANE_COOLDOWN_MS,
    ),
  );
}

export function getCrossWrappedX(
  x: number,
  halfWidth: number,
  boardWidth = CROSS_BOARD_WIDTH,
) {
  const minimum = -halfWidth;
  const span = boardWidth + halfWidth * 2;
  return ((((x - minimum) % span) + span) % span) + minimum;
}

export function createCrossRiverPlatformRow(
  lane: CrossLane,
): CrossRiverPlatformSpec[] {
  const kind: CrossRiverPlatformKind = lane.id % 2 === 0 ? "turtles" : "log";
  const width = kind === "turtles" ? 92 : lane.id === 5 ? 124 : 116;
  const velocityX =
    lane.direction *
    (kind === "turtles" ? 43 + (lane.id - 5) * 4 : 38 + (lane.id - 5) * 5);
  const wrapSpan = CROSS_BOARD_WIDTH + width;
  const spacing = wrapSpan / CROSS_RIVER_GROUPS_PER_ROW;
  const rowOffset = ((lane.id - 5) * 47) % spacing;
  const sinkOffsetMs =
    kind === "turtles"
      ? lane.id === 6
        ? 0
        : CROSS_TURTLE_CYCLE_MS / 2
      : 0;

  return Array.from({ length: CROSS_RIVER_GROUPS_PER_ROW }, (_, slot) => ({
    kind,
    lane: lane.id,
    sinkOffsetMs,
    slot,
    velocityX,
    width,
    x: getCrossWrappedX(
      -width / 2 + spacing * (slot + 0.5) + rowOffset,
      width / 2,
    ),
  }));
}

export function getCrossTurtleCyclePosition(
  elapsedMs: number,
  offsetMs = 0,
) {
  return (
    ((elapsedMs + offsetMs) % CROSS_TURTLE_CYCLE_MS) +
    CROSS_TURTLE_CYCLE_MS
  ) % CROSS_TURTLE_CYCLE_MS;
}

export function getCrossTurtleState(
  elapsedMs: number,
  offsetMs = 0,
): CrossTurtleState {
  const cyclePosition = getCrossTurtleCyclePosition(elapsedMs, offsetMs);
  if (cyclePosition < CROSS_TURTLE_DIVE_START_MS) return "surface";
  if (cyclePosition < CROSS_TURTLE_SUBMERGED_START_MS) return "warning";
  if (cyclePosition < CROSS_TURTLE_RISE_START_MS) return "submerged";
  return "rising";
}

export function getCrossTurtleDepth(elapsedMs: number, offsetMs = 0) {
  const cyclePosition = getCrossTurtleCyclePosition(elapsedMs, offsetMs);
  if (cyclePosition < CROSS_TURTLE_DIVE_START_MS) return 0;
  if (cyclePosition < CROSS_TURTLE_SUBMERGED_START_MS) {
    return (
      ((cyclePosition - CROSS_TURTLE_DIVE_START_MS) /
        (CROSS_TURTLE_SUBMERGED_START_MS -
          CROSS_TURTLE_DIVE_START_MS)) *
      0.58
    );
  }
  if (cyclePosition < CROSS_TURTLE_RISE_START_MS) return 1;
  return Math.max(
    0,
    1 -
      (cyclePosition - CROSS_TURTLE_RISE_START_MS) /
        (CROSS_TURTLE_CYCLE_MS - CROSS_TURTLE_RISE_START_MS),
  );
}

export function isCrossTurtleAvailableAt(
  elapsedMs: number,
  offsetMs = 0,
) {
  return getCrossTurtleState(elapsedMs, offsetMs) === "surface";
}

export function isCrossTurtleSafeThrough(
  elapsedMs: number,
  durationMs: number,
  offsetMs = 0,
) {
  const cyclePosition = getCrossTurtleCyclePosition(elapsedMs, offsetMs);
  return (
    cyclePosition < CROSS_TURTLE_DIVE_START_MS &&
    cyclePosition + Math.max(0, durationMs) < CROSS_TURTLE_DIVE_START_MS
  );
}

export function getCrossPredictedPlatformX(
  platform: CrossRiverPlatform,
  seconds: number,
) {
  return getCrossWrappedX(
    platform.x + platform.velocityX * seconds,
    platform.width / 2,
  );
}

export function getCrossPlatformLateralTargets({
  currentX,
  desiredXs,
  platform,
  seconds = CROSS_HOP_DURATION_MS / 1_000,
}: {
  currentX: number;
  desiredXs: readonly number[];
  platform: CrossRiverPlatform;
  seconds?: number;
}) {
  const rawCenter = platform.x + platform.velocityX * seconds;
  const futureCenter = getCrossPredictedPlatformX(platform, seconds);
  if (Math.abs(rawCenter - futureCenter) > CROSS_BOARD_WIDTH / 2) return [];

  const supportMargin = Math.max(
    0,
    platform.width / 2 - CROSS_FROG_RADIUS - 5,
  );
  const minimumX = Math.max(18, futureCenter - supportMargin);
  const maximumX = Math.min(
    CROSS_BOARD_WIDTH - 18,
    futureCenter + supportMargin,
  );
  if (minimumX > maximumX) return [];

  const carriedX = currentX + platform.velocityX * seconds;
  return [...desiredXs, futureCenter, carriedX]
    .map((x) => Math.max(minimumX, Math.min(maximumX, x)))
    .filter(
      (x, index, all) =>
        all.findIndex((candidate) => Math.abs(candidate - x) < 1) === index,
    );
}

export function getCrossHazardClearance({
  hazards,
  lane,
  seconds,
  targetX,
}: {
  hazards: readonly CrossMovingHazard[];
  lane: number;
  seconds: number;
  targetX: number;
}) {
  const laneHazards = hazards.filter((hazard) => hazard.lane === lane);
  if (laneHazards.length === 0) return Number.POSITIVE_INFINITY;
  return Math.min(
    ...laneHazards.map((hazard) => {
      const predictedX = hazard.x + hazard.velocityX * seconds;
      return (
        Math.abs(predictedX - targetX) -
        hazard.width / 2 -
        CROSS_FROG_RADIUS
      );
    }),
  );
}

export function getCrossHopHazardClearance({
  durationMs = CROSS_HOP_DURATION_MS,
  fromRow,
  fromX,
  hazards,
  startDelayMs = 0,
  toRow,
  toX,
}: {
  durationMs?: number;
  fromRow: number;
  fromX: number;
  hazards: readonly CrossMovingHazard[];
  startDelayMs?: number;
  toRow: number;
  toX: number;
}) {
  const fromY = CROSS_ROW_Y[fromRow];
  const toY = CROSS_ROW_Y[toRow];
  if (fromY === undefined || toY === undefined) {
    return Number.NEGATIVE_INFINITY;
  }

  const safeDurationMs = Math.max(1, durationMs);
  const samples = Math.max(16, Math.ceil(safeDurationMs / 22));
  let minimumClearance = Number.POSITIVE_INFINITY;

  for (let step = 0; step <= samples; step += 1) {
    const progress = step / samples;
    const eased = 0.5 - Math.cos(progress * Math.PI) / 2;
    const frogX = fromX + (toX - fromX) * eased;
    const frogY = fromY + (toY - fromY) * eased;
    const seconds = (startDelayMs + safeDurationMs * progress) / 1_000;

    for (const hazard of hazards) {
      const lane = CROSS_LANES[hazard.lane];
      if (!lane || Math.abs(lane.y - frogY) >= 19) continue;
      const hazardX = hazard.x + hazard.velocityX * seconds;
      minimumClearance = Math.min(
        minimumClearance,
        Math.abs(hazardX - frogX) -
          hazard.width / 2 -
          CROSS_FROG_RADIUS,
      );
    }
  }

  return minimumClearance;
}

export function chooseCrossRoadTarget({
  arrivalSeconds = CROSS_HOP_DURATION_MS / 1_000,
  currentX,
  fromRow,
  hazards,
  lane,
  toRow,
}: {
  arrivalSeconds?: number;
  currentX: number;
  fromRow?: number;
  hazards: readonly CrossMovingHazard[];
  lane: number;
  toRow?: number;
}) {
  const roadRow = getCrossRowForLane(lane) ?? 0;
  const originRow = fromRow ?? roadRow;
  const destinationRow = toRow ?? roadRow;
  const durationMs = Math.max(1, arrivalSeconds * 1_000);
  const laneHazards = hazards.filter((hazard) => hazard.lane === lane);
  const candidates = [-80, -40, 0, 40, 80]
    .map((offset) => Math.max(24, Math.min(CROSS_BOARD_WIDTH - 24, currentX + offset)))
    .filter((candidate, index, all) => all.indexOf(candidate) === index);
  return candidates
    .map((x) => {
      const lateralClearance = getCrossHopHazardClearance({
        durationMs,
        fromRow: originRow,
        fromX: currentX,
        hazards: laneHazards,
        toRow: originRow,
        toX: x,
      });
      const entryClearance = getCrossHopHazardClearance({
        durationMs,
        fromRow: originRow,
        fromX: x,
        hazards: laneHazards,
        startDelayMs: durationMs,
        toRow: destinationRow,
        toX: x,
      });
      const clearance = Math.min(lateralClearance, entryClearance);
      const finiteClearance = Number.isFinite(clearance) ? clearance : 180;
      const score =
        finiteClearance * 3 -
        Math.abs(x - currentX) * 0.34 -
        Math.abs(x - CROSS_BOARD_WIDTH / 2) * 0.025;
      return { clearance, score, x };
    })
    .sort((left, right) => right.score - left.score)[0] ?? null;
}

export function chooseCrossRiverTarget({
  arrivalSeconds = CROSS_HOP_DURATION_MS / 1_000,
  currentX,
  fromRow,
  hazards,
  lane,
  platforms,
  startDelayMs = 0,
  toRow,
}: {
  arrivalSeconds?: number;
  currentX: number;
  fromRow?: number;
  hazards: readonly CrossMovingHazard[];
  lane: number;
  platforms: readonly CrossRiverPlatform[];
  startDelayMs?: number;
  toRow?: number;
}) {
  const destinationRow = toRow ?? getCrossRowForLane(lane) ?? 0;
  const originRow = fromRow ?? Math.max(0, destinationRow - 1);
  const durationMs = Math.max(1, arrivalSeconds * 1_000);
  const predictionSeconds = (startDelayMs + durationMs) / 1_000;
  const laneHazards = hazards.filter((hazard) => hazard.lane === lane);
  return (
    platforms
      .filter((platform) => platform.lane === lane)
      .map((platform) => {
        const platformX = getCrossPredictedPlatformX(
          platform,
          predictionSeconds,
        );
        const landingMargin =
          platform.width / 2 -
          CROSS_FROG_RADIUS -
          Math.abs(platformX - currentX);
        const hazardClearance = getCrossHopHazardClearance({
          durationMs,
          fromRow: originRow,
          fromX: currentX,
          hazards: laneHazards,
          startDelayMs,
          toRow: destinationRow,
          toX: currentX,
        });
        const clearance = Math.min(landingMargin, hazardClearance);
        const finiteClearance = Number.isFinite(hazardClearance)
          ? hazardClearance
          : 180;
        const edgePenalty =
          Math.max(0, 38 - currentX) +
          Math.max(0, currentX - (CROSS_BOARD_WIDTH - 38));
        const score =
          finiteClearance * 3 -
          Math.abs(platformX - currentX) * 0.28 +
          landingMargin * 2 -
          edgePenalty * 4;
        return {
          clearance,
          landingMargin,
          platformId: platform.id,
          score,
          x: currentX,
        };
      })
      .filter((candidate) => candidate.landingMargin >= 0)
      .sort((left, right) => right.score - left.score)[0] ?? null
  );
}

export function chooseCrossHome(
  occupiedHomes: readonly boolean[],
  currentX: number,
  travelDirection?: -1 | 1,
) {
  return (
    CROSS_HOME_X.map((x, index) => ({ index, x }))
      .filter((home) => !occupiedHomes[home.index])
      .sort(
        (left, right) =>
          travelDirection === 1
            ? left.x - right.x
            : travelDirection === -1
              ? right.x - left.x
              : Math.abs(left.x - currentX) -
                Math.abs(right.x - currentX),
      )[0] ?? null
  );
}

export function getCrossProgress(goals: number, row: number) {
  const crossingProgress = Math.max(0, Math.min(1, row / 11));
  return Math.max(
    0,
    Math.min(1, (goals + crossingProgress) / CROSS_GOALS_TO_WIN),
  );
}
