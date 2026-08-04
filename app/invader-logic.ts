export const INVADER_COLUMNS = 10;
export const INVADER_ROWS = 6;
export const INVADER_MAX_SHOTS = 5;
export const INVADER_COLUMN_COOLDOWN_MS = 1_000;
export const INVADER_MIN_COLUMN_COOLDOWN_MS = 500;
export const INVADER_BASE_SPEED = 36;
export const INVADER_MAX_SPEED = 170;
export const INVADER_FORMATION_DROP = 17;
export const INVADER_BOTTOM_PRIORITY_TURNS = 2;
export const INVADER_BOTTOM_EMERGENCY_DISTANCE =
  INVADER_FORMATION_DROP * INVADER_BOTTOM_PRIORITY_TURNS;
export const DEFENDER_MAX_SHOTS = 5;
export const DEFENDER_FIRE_COOLDOWN_MS = 260;
export const DEFENDER_FIRE_TOLERANCE = 10;
export const DEFENDER_STARTING_LIVES = 3;
export const DEFENDER_RESPAWN_MS = 900;

export const ARCADE_LEVEL_ORDER = [
  "invaders",
  "meteor",
  "maze",
  "cross",
  "climb",
  "road",
  "brawl",
] as const;

export type ArcadeLevel = (typeof ARCADE_LEVEL_ORDER)[number];

export const ARCADE_ORIGINAL_RELEASE_YEAR: Record<ArcadeLevel, number> = {
  invaders: 1978,
  meteor: 1979,
  maze: 1980,
  cross: 1981,
  climb: 1981,
  road: 1986,
  brawl: 1987,
};
export type DefenderObjective = "bottom" | "edge";
export type DefenderEdge = "left" | "right";
export type ShotTravelDirection = "down" | "up";

export type DefenderStrategy = {
  edgeSide: DefenderEdge;
  objective: DefenderObjective;
  targetColumn: number | null;
  targetRow: number | null;
};

export type StrategicAlien = {
  column: number;
  row: number;
};

export type DefenderFiringCandidate = {
  pathBlocked: boolean;
  predictedX: number;
  targetY: number;
};

type FireColumnOptions = {
  activeShots: number;
  column: number;
  hasLivingAlien: boolean;
  lastShotAtMs: readonly number[];
  livingAlienCount?: number;
  nowMs: number;
};

type DefenderFireOptions = {
  activeShots: number;
  aligned: boolean;
  nextShotAtMs: number;
  nowMs: number;
  pathBlocked: boolean;
};

type VerticalBarrier = {
  active: boolean;
  x: number;
  y: number;
};

export function getRequestedLevel(search: string): ArcadeLevel {
  const requestedLevel = new URLSearchParams(search)
    .get("level")
    ?.trim()
    .toLowerCase();

  const numericLevel = Number(requestedLevel);
  if (
    requestedLevel &&
    /^\d+$/.test(requestedLevel) &&
    numericLevel >= 1 &&
    numericLevel <= ARCADE_LEVEL_ORDER.length
  ) {
    return ARCADE_LEVEL_ORDER[numericLevel - 1];
  }

  const namedLevel = ARCADE_LEVEL_ORDER.find(
    (level) => level === requestedLevel,
  );
  return namedLevel ?? ARCADE_LEVEL_ORDER[0];
}

export function getArcadeWaveNumber(level: ArcadeLevel) {
  return ARCADE_LEVEL_ORDER.indexOf(level) + 1;
}

export function getNextArcadeLevel(level: ArcadeLevel): ArcadeLevel | null {
  return ARCADE_LEVEL_ORDER[getArcadeWaveNumber(level)] ?? null;
}

export function createDefenderStrategy(): DefenderStrategy {
  return {
    edgeSide: "left",
    objective: "edge",
    targetColumn: null,
    targetRow: null,
  };
}

export function chooseDefenderTarget(
  livingAliens: readonly StrategicAlien[],
  currentStrategy: DefenderStrategy,
  defenderColumn: number,
  prioritizeBottomRow = false,
  formationDirection = 1,
) {
  if (livingAliens.length === 0) {
    return { strategy: { ...currentStrategy }, target: null };
  }

  if (prioritizeBottomRow) {
    const targetRow = Math.max(...livingAliens.map((alien) => alien.row));
    const target = livingAliens
      .filter((alien) => alien.row === targetRow)
      .sort((left, right) => {
        const distance =
          Math.abs(left.column - defenderColumn) -
          Math.abs(right.column - defenderColumn);
        return distance || left.column - right.column;
      })[0];

    return {
      strategy: {
        edgeSide: currentStrategy.edgeSide,
        objective: "bottom",
        targetColumn: null,
        targetRow,
      },
      target,
    };
  }

  const movementEdge: DefenderEdge =
    formationDirection >= 0 ? "right" : "left";
  let strategy: DefenderStrategy =
    currentStrategy.objective === "edge"
      ? { ...currentStrategy, targetRow: null }
      : {
          edgeSide: movementEdge,
          objective: "edge",
          targetColumn: null,
          targetRow: null,
        };

  for (let clearedEdge = 0; clearedEdge < 2; clearedEdge += 1) {
    if (strategy.targetColumn === null) {
      strategy.edgeSide = movementEdge;
      const columns = livingAliens.map((alien) => alien.column);
      strategy.targetColumn =
        strategy.edgeSide === "left"
          ? Math.min(...columns)
          : Math.max(...columns);
    }

    const target = livingAliens
      .filter((alien) => alien.column === strategy.targetColumn)
      .sort((left, right) => right.row - left.row)[0];
    if (target) return { strategy, target };

    strategy = {
      edgeSide: movementEdge,
      objective: "edge",
      targetColumn: null,
      targetRow: null,
    };
  }

  return { strategy, target: livingAliens[0] ?? null };
}

export function shouldDefenderPrioritizeBottomRow(
  lowestAlienBottomY: number,
  groundY: number,
) {
  return (
    groundY - lowestAlienBottomY <= INVADER_BOTTOM_EMERGENCY_DISTANCE
  );
}

export function canDefenderFire({
  activeShots,
  aligned,
  nextShotAtMs,
  nowMs,
  pathBlocked,
}: DefenderFireOptions) {
  return (
    aligned &&
    !pathBlocked &&
    activeShots < DEFENDER_MAX_SHOTS &&
    nowMs >= nextShotAtMs
  );
}

export function chooseDefenderFiringOpportunity<
  Candidate extends DefenderFiringCandidate,
>(
  candidates: readonly Candidate[],
  defenderX: number,
  horizontalTolerance = DEFENDER_FIRE_TOLERANCE,
) {
  return (
    candidates
      .filter(
        (candidate) =>
          !candidate.pathBlocked &&
          Math.abs(candidate.predictedX - defenderX) <= horizontalTolerance,
      )
      .sort((left, right) => {
        const verticalPriority = right.targetY - left.targetY;
        if (verticalPriority !== 0) return verticalPriority;
        return (
          Math.abs(left.predictedX - defenderX) -
          Math.abs(right.predictedX - defenderX)
        );
      })[0] ?? null
  );
}

export function resolveDefenderHit(currentLives: number) {
  const remainingLives = Math.max(0, Math.floor(currentLives) - 1);
  return {
    defeated: remainingLives === 0,
    remainingLives,
  };
}

export function getAdjacentLivingColumn(
  availableColumns: readonly boolean[],
  currentColumn: number,
  direction: -1 | 1,
) {
  if (availableColumns.length === 0) return null;

  const normalizedCurrent =
    ((Math.floor(currentColumn) % availableColumns.length) +
      availableColumns.length) %
    availableColumns.length;

  for (let offset = 1; offset <= availableColumns.length; offset += 1) {
    const candidate =
      (normalizedCurrent + direction * offset + availableColumns.length) %
      availableColumns.length;
    if (availableColumns[candidate]) return candidate;
  }

  return null;
}

export function getReplacementLivingColumn(
  availableColumns: readonly boolean[],
  eliminatedColumn: number,
  defenderX: number,
  columnXs: readonly number[],
) {
  const candidates = availableColumns
    .map((available, column) => (available ? column : null))
    .filter((column): column is number => column !== null);

  candidates.sort((left, right) => {
    const columnDistance =
      Math.abs(left - eliminatedColumn) - Math.abs(right - eliminatedColumn);
    if (columnDistance !== 0) return columnDistance;

    const leftX = columnXs[left] ?? left;
    const rightX = columnXs[right] ?? right;
    const defenderDistance =
      Math.abs(leftX - defenderX) - Math.abs(rightX - defenderX);
    return defenderDistance || left - right;
  });

  return candidates[0] ?? null;
}

export function isVerticalShotPathBlocked(
  barriers: readonly VerticalBarrier[],
  shotX: number,
  startY: number,
  targetY: number,
  horizontalTolerance: number,
) {
  const minimumY = Math.min(startY, targetY);
  const maximumY = Math.max(startY, targetY);
  return barriers.some(
    (barrier) =>
      barrier.active &&
      Math.abs(barrier.x - shotX) <= horizontalTolerance &&
      barrier.y > minimumY &&
      barrier.y < maximumY,
  );
}

export function getShelterDamageCells(
  column: number,
  row: number,
  travelDirection: ShotTravelDirection,
) {
  return [
    { column, row },
    { column: column - 1, row },
    { column: column + 1, row },
    { column, row: row + (travelDirection === "down" ? 1 : -1) },
  ];
}

export function getLowestAliveAlienRow(aliveRows: readonly boolean[]) {
  for (let row = aliveRows.length - 1; row >= 0; row -= 1) {
    if (aliveRows[row]) return row;
  }

  return null;
}

export function getInvaderFormationSpeed(
  livingAlienCount: number,
  victoryMarch = false,
) {
  const totalAliens = INVADER_COLUMNS * INVADER_ROWS;
  const boundedLivingCount = Math.max(
    0,
    Math.min(totalAliens, victoryMarch ? 1 : livingAlienCount),
  );
  const depletedRatio = 1 - boundedLivingCount / totalAliens;
  return (
    INVADER_BASE_SPEED +
    depletedRatio ** 1.5 * (INVADER_MAX_SPEED - INVADER_BASE_SPEED)
  );
}

export function getColumnCooldownMs(livingAlienCount: number) {
  const boundedLivingCount = Math.max(
    1,
    Math.min(INVADER_ROWS, Math.floor(livingAlienCount)),
  );
  const depletionSteps = INVADER_ROWS - boundedLivingCount;
  return Math.max(
    INVADER_MIN_COLUMN_COOLDOWN_MS,
    INVADER_COLUMN_COOLDOWN_MS - depletionSteps * 100,
  );
}

export function getColumnCooldownRatio(
  lastShotAtMs: number,
  nowMs: number,
  livingAlienCount = INVADER_ROWS,
) {
  const cooldownMs = getColumnCooldownMs(livingAlienCount);
  const remaining = Math.max(
    0,
    lastShotAtMs + cooldownMs - nowMs,
  );
  return Math.min(1, remaining / cooldownMs);
}

export function canFireAlienColumn({
  activeShots,
  column,
  hasLivingAlien,
  lastShotAtMs,
  livingAlienCount = INVADER_ROWS,
  nowMs,
}: FireColumnOptions) {
  if (
    column < 0 ||
    column >= INVADER_COLUMNS ||
    !hasLivingAlien ||
    activeShots >= INVADER_MAX_SHOTS
  ) {
    return false;
  }

  return (
    getColumnCooldownRatio(
      lastShotAtMs[column] ?? Number.NEGATIVE_INFINITY,
      nowMs,
      livingAlienCount,
    ) === 0
  );
}
