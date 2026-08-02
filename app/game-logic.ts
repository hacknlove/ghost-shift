export const COLS = 23;
export const ROWS = 25;
export const TUNNEL_ROW = 12;

const FALLBACK_MAZE = [
  "#######################",
  "#o........#.#........o#",
  "#.####.##.#.#.##.####.#",
  "#.....................#",
  "#.##.#.#######.#.##.#.#",
  "#....#....#.#....#....#",
  "####.####.#.#.####.####",
  "#.......#.....#.......#",
  "#.#####.#.###.#.#####.#",
  "#.#.....#.....#.....#.#",
  "#.#.###.##...##.###.#.#",
  "#...#.............#...#",
  "....#.###hhghh###.#....",
  "#...#.###hhhhh###.#...#",
  "#.#.#.####...####.#.#.#",
  "#.#.......#.#.......#.#",
  "#.###.###.#.#.###.###.#",
  "#.....#.........#.....#",
  "###.#.#.#######.#.#.###",
  "#...#.............#...#",
  "#.#####.#.###.#.#####.#",
  "#o......#.....#......o#",
  "#.####.###.#.###.####.#",
  "#.....................#",
  "#######################",
] as const;

export let MAZE: readonly string[] = FALLBACK_MAZE;
export const HOUSE_GATE = { x: 11, y: 12 } as const;
export const HOUSE_RESCUE_TILE = { x: 11, y: 11 } as const;
export const HOUSE_SLOTS = [
  { x: 9, y: 13 },
  { x: 10, y: 13 },
  { x: 12, y: 13 },
  { x: 13, y: 13 },
] as const;

const LEFT_ROOM_COLUMNS = [1, 3, 5, 7, 9] as const;
const ROOM_ROWS = [1, 3, 5, 7, 9, 11, 13, 15, 17, 19, 21, 23] as const;
const FIXED_CROSSINGS = [3, 11] as const;
const OPTIONAL_CROSSINGS = [5, 7, 9, 15, 17, 19, 21] as const;

function shuffled<T>(values: readonly T[], random: () => number) {
  const result = [...values];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
  }
  return result;
}

function isLeftRoom(x: number, y: number) {
  return (
    LEFT_ROOM_COLUMNS.includes(x as (typeof LEFT_ROOM_COLUMNS)[number]) &&
    ROOM_ROWS.includes(y as (typeof ROOM_ROWS)[number]) &&
    !(x === 9 && y === 13)
  );
}

function createProceduralMaze(random: () => number) {
  const cells = Array.from({ length: ROWS }, () =>
    Array.from({ length: COLS }, () => "#"),
  );
  const mirrorX = (x: number) => COLS - 1 - x;
  const carveSymmetric = (x: number, y: number, value = ".") => {
    cells[y][x] = value;
    cells[y][mirrorX(x)] = value;
  };

  const rooms: Array<{ x: number; y: number }> = ROOM_ROWS.flatMap((y) =>
    LEFT_ROOM_COLUMNS.filter((x) => isLeftRoom(x, y)).map((x) => ({ x, y })),
  );
  const start = rooms[Math.floor(random() * rooms.length)] ?? rooms[0];
  const visited = new Set([`${start.x},${start.y}`]);
  const stack = [start];
  carveSymmetric(start.x, start.y);

  // A randomized depth-first walk makes one connected, readable maze on the
  // left half. Every carve is mirrored to keep the classic arcade silhouette.
  while (stack.length > 0) {
    const room = stack[stack.length - 1];
    const neighbors = shuffled(
      [
        { x: room.x, y: room.y - 2 },
        { x: room.x + 2, y: room.y },
        { x: room.x, y: room.y + 2 },
        { x: room.x - 2, y: room.y },
      ].filter(
        (candidate) =>
          isLeftRoom(candidate.x, candidate.y) &&
          !visited.has(`${candidate.x},${candidate.y}`),
      ),
      random,
    );

    const next = neighbors[0];
    if (!next) {
      stack.pop();
      continue;
    }

    carveSymmetric((room.x + next.x) / 2, (room.y + next.y) / 2);
    carveSymmetric(next.x, next.y);
    visited.add(`${next.x},${next.y}`);
    stack.push(next);
  }

  // A few extra doors turn the perfect maze into a Pac-style network with
  // loops, while retaining long corridors, corners and meaningful junctions.
  for (const room of rooms) {
    for (const offset of [
      { x: 2, y: 0 },
      { x: 0, y: 2 },
    ]) {
      const neighbor = { x: room.x + offset.x, y: room.y + offset.y };
      if (!isLeftRoom(neighbor.x, neighbor.y) || random() >= 0.13) continue;
      carveSymmetric((room.x + neighbor.x) / 2, (room.y + neighbor.y) / 2);
    }
  }

  const crossingRows = [
    ...FIXED_CROSSINGS,
    ...shuffled(OPTIONAL_CROSSINGS, random).slice(0, 2),
  ];
  for (const y of crossingRows) {
    for (let x = 9; x <= 13; x += 1) cells[y][x] = ".";
  }

  // The lateral tunnel wraps around the board and also gives both halves a
  // second guaranteed connection away from the central crossings.
  for (let x = 0; x <= 7; x += 1) carveSymmetric(x, TUNNEL_ROW);

  // The house is intentionally outside the normal navigation graph. Its gate
  // and interior are traversed only by the dedicated rescue animation.
  for (let x = 9; x <= 13; x += 1) {
    cells[12][x] = "h";
    cells[13][x] = "h";
  }
  cells[HOUSE_GATE.y][HOUSE_GATE.x] = "g";
  cells[12][8] = "#";
  cells[12][14] = "#";
  cells[13][8] = "#";
  cells[13][14] = "#";

  const placePowerPair = (candidates: Array<{ x: number; y: number }>) => {
    const point = candidates[Math.floor(random() * candidates.length)] ?? candidates[0];
    if (!point) return;
    carveSymmetric(point.x, point.y, "o");
  };
  placePowerPair(
    rooms.filter(({ x, y }) => x <= 7 && y <= 9),
  );
  placePowerPair(
    rooms.filter(({ x, y }) => x <= 7 && y >= 15),
  );

  return cells.map((row) => row.join(""));
}

/** Builds and activates a fresh symmetric, connected maze for a new round. */
export function regenerateMaze(random: () => number = Math.random) {
  MAZE = createProceduralMaze(random);
  return MAZE;
}

export const DIRECTIONS = {
  up: { x: 0, y: -1, symbol: "↑" },
  down: { x: 0, y: 1, symbol: "↓" },
  left: { x: -1, y: 0, symbol: "←" },
  right: { x: 1, y: 0, symbol: "→" },
} as const;

export type DirectionName = keyof typeof DIRECTIONS;
export type GridPoint = { x: number; y: number };
export type MovingGridPoint = GridPoint & {
  direction: DirectionName;
  progress?: number;
};

export const OPPOSITE: Record<DirectionName, DirectionName> = {
  up: "down",
  down: "up",
  left: "right",
  right: "left",
};

export const DIRECTION_NAMES = Object.keys(DIRECTIONS) as DirectionName[];

export function nextGhostIndex(currentIndex: number, ghostCount = 4) {
  return (currentIndex + 1) % Math.max(1, ghostCount);
}

export function previousGhostIndex(currentIndex: number, ghostCount = 4) {
  const safeCount = Math.max(1, ghostCount);
  return (currentIndex - 1 + safeCount) % safeCount;
}

export function shouldAutoReleaseGhosts(
  ghosts: ReadonlyArray<{ jailed: boolean }>,
) {
  return ghosts.length > 0 && ghosts.every((ghost) => ghost.jailed);
}

export function keyFor(x: number, y: number) {
  return `${x},${y}`;
}

export function getNeighbor(
  x: number,
  y: number,
  direction: DirectionName,
): GridPoint | null {
  const vector = DIRECTIONS[direction];
  let nextX = x + vector.x;
  const nextY = y + vector.y;

  if (y === TUNNEL_ROW) {
    if (nextX < 0) nextX = COLS - 1;
    if (nextX >= COLS) nextX = 0;
  }

  if (
    nextX < 0 ||
    nextX >= COLS ||
    nextY < 0 ||
    nextY >= ROWS ||
    MAZE[nextY][nextX] === "#" ||
    MAZE[nextY][nextX] === "h" ||
    MAZE[nextY][nextX] === "g"
  ) {
    return null;
  }

  return { x: nextX, y: nextY };
}

export function getAvailableDirections(x: number, y: number) {
  return DIRECTION_NAMES.filter(
    (direction) => getNeighbor(x, y, direction) !== null,
  );
}

export function decideGhostMove(
  ghost: MovingGridPoint,
  pendingCommand: DirectionName | null,
  random: () => number = Math.random,
) {
  const available = getAvailableDirections(ghost.x, ghost.y);
  const reverse = OPPOSITE[ghost.direction];

  if (
    pendingCommand !== null &&
    available.includes(pendingCommand)
  ) {
    return { direction: pendingCommand, obeyedCommand: true } as const;
  }

  // The autonomous rule is deliberately boring: keep going straight for as
  // long as that is physically possible, even in a wide-open intersection.
  if (available.includes(ghost.direction)) {
    return { direction: ghost.direction, obeyedCommand: false } as const;
  }

  const turns = available.filter((direction) => direction !== reverse);
  if (turns.length === 1) {
    return { direction: turns[0], obeyedCommand: false } as const;
  }
  if (turns.length > 1) {
    return {
      direction: turns[Math.floor(random() * turns.length)],
      obeyedCommand: false,
    } as const;
  }

  // Reversing is only legal when there is literally no other exit.
  return {
    direction: available.includes(reverse) ? reverse : ghost.direction,
    obeyedCommand: false,
  } as const;
}

export function decideGhostSequenceMove(
  ghost: MovingGridPoint,
  sequence: readonly DirectionName[],
  random: () => number = Math.random,
) {
  const decision = decideGhostMove(ghost, sequence[0] ?? null, random);
  return {
    ...decision,
    remainingSequence: decision.obeyedCommand
      ? sequence.slice(1)
      : sequence.slice(),
  };
}

export function buildDistanceField(starts: GridPoint[]) {
  const distances = new Map<string, number>();
  const queue: GridPoint[] = [];

  for (const start of starts) {
    const key = keyFor(start.x, start.y);
    if (!distances.has(key)) {
      distances.set(key, 0);
      queue.push(start);
    }
  }

  let queueIndex = 0;
  while (queueIndex < queue.length) {
    const point = queue[queueIndex];
    queueIndex += 1;
    const distance = distances.get(keyFor(point.x, point.y)) ?? 0;

    for (const direction of DIRECTION_NAMES) {
      const neighbor = getNeighbor(point.x, point.y, direction);
      if (!neighbor) continue;
      const key = keyFor(neighbor.x, neighbor.y);
      if (distances.has(key)) continue;
      distances.set(key, distance + 1);
      queue.push(neighbor);
    }
  }

  return distances;
}

type ForecastState = MovingGridPoint;

function forecastNextGhostStates(states: ForecastState[]) {
  const nextStates: ForecastState[] = [];
  const seen = new Set<string>();

  for (const state of states) {
    const available = getAvailableDirections(state.x, state.y);
    const reverse = OPPOSITE[state.direction];
    let directions: DirectionName[];

    if (available.includes(state.direction)) {
      directions = [state.direction];
    } else {
      const turns = available.filter((direction) => direction !== reverse);
      directions = turns.length > 0 ? turns : available.filter((direction) => direction === reverse);
    }

    for (const direction of directions) {
      const next = getNeighbor(state.x, state.y, direction);
      if (!next) continue;
      const stateKey = `${next.x},${next.y},${direction}`;
      if (seen.has(stateKey)) continue;
      seen.add(stateKey);
      nextStates.push({ ...next, direction });
    }
  }

  return nextStates;
}

function buildThreatFields(
  ghosts: MovingGridPoint[],
  horizon: number,
  runnerSpeed: number,
  ghostSpeed: number,
) {
  const fields: Array<Map<string, number>> = [];
  const greatestProgress = ghosts.reduce(
    (highest, ghost) => Math.max(highest, ghost.progress ?? 0),
    0,
  );
  let states: ForecastState[] = ghosts.map((ghost) => ({ ...ghost }));
  let simulatedGhostSteps = 0;

  for (let runnerStep = 1; runnerStep <= horizon; runnerStep += 1) {
    const targetGhostSteps = Math.max(
      1,
      Math.floor((runnerStep * ghostSpeed) / runnerSpeed + greatestProgress),
    );

    while (simulatedGhostSteps < targetGhostSteps) {
      states = forecastNextGhostStates(states);
      simulatedGhostSteps += 1;
    }

    fields.push(buildDistanceField(states));
  }

  return fields;
}

type RunnerPlanNode = MovingGridPoint & {
  collected: Set<string>;
  firstDirection: DirectionName;
  history: string[];
  minimumSafety: number;
  score: number;
};

export function planRunnerMove({
  runner,
  ghosts,
  pellets,
  runnerSpeed,
  ghostSpeed,
  visitCounts = new Map(),
  stepsSincePellet = 0,
  powerStepsRemaining = 0,
}: {
  runner: MovingGridPoint;
  ghosts: MovingGridPoint[];
  pellets: ReadonlySet<string>;
  runnerSpeed: number;
  ghostSpeed: number;
  visitCounts?: ReadonlyMap<string, number>;
  stepsSincePellet?: number;
  powerStepsRemaining?: number;
}): DirectionName {
  const immediateChoices = getAvailableDirections(runner.x, runner.y);
  if (immediateChoices.length === 0) return runner.direction;

  const horizon = 12;
  const pelletDistances = buildDistanceField(
    Array.from(pellets).map((key) => {
      const [x, y] = key.split(",").map(Number);
      return { x, y };
    }),
  );
  const ghostDistances = buildDistanceField(ghosts);
  const nearestGhost = ghostDistances.get(keyFor(runner.x, runner.y)) ?? 99;
  const nearestPellet = pelletDistances.get(keyFor(runner.x, runner.y)) ?? 99;
  const huntIsConvenient =
    powerStepsRemaining > 3 &&
    ghosts.length > 0 &&
    nearestGhost <= powerStepsRemaining - 3 &&
    (nearestGhost <= 7 || nearestGhost <= nearestPellet + 2);

  if (huntIsConvenient) {
    return planHunterMove(runner, ghosts, pellets);
  }

  const dangerousGhosts = powerStepsRemaining >= horizon ? [] : ghosts;
  const threatFields = buildThreatFields(
    dangerousGhosts,
    horizon,
    runnerSpeed,
    ghostSpeed,
  );

  let nodes: RunnerPlanNode[] = [];

  for (let depth = 1; depth <= horizon; depth += 1) {
    const previousNodes =
      depth === 1
        ? [
            {
              x: runner.x,
              y: runner.y,
              direction: runner.direction,
              firstDirection: runner.direction,
              score: 0,
              minimumSafety: Number.POSITIVE_INFINITY,
              collected: new Set<string>(),
              history: [keyFor(runner.x, runner.y)],
            },
          ]
        : nodes;
    const candidates: RunnerPlanNode[] = [];
    const threatField = threatFields[depth - 1];

    for (const node of previousNodes) {
      const choices = getAvailableDirections(node.x, node.y);

      for (const direction of choices) {
        const next = getNeighbor(node.x, node.y, direction);
        if (!next) continue;

        const key = keyFor(next.x, next.y);
        const safety = threatField.get(key) ?? 99;
        const timeWeight = (horizon - depth + 1) / horizon;
        const urgency = timeWeight * timeWeight;
        const safetyScore =
          safety === 0
            ? -100_000
            : safety === 1
              ? -1_400 * urgency
              : safety === 2
                ? -190 * urgency
                : safety === 3
                  ? -28 * urgency
                  : Math.min(safety, 9) * 1.8 * urgency;
        const collected = new Set(node.collected);
        const foundNewPellet = pellets.has(key) && !collected.has(key);
        if (foundNewPellet) collected.add(key);

        const revisits = node.history.reduce(
          (count, previousKey) => count + (previousKey === key ? 1 : 0),
          0,
        );
        const exits = getAvailableDirections(next.x, next.y).length;
        const isReverse = direction === OPPOSITE[node.direction];
        const firstDirection = depth === 1 ? direction : node.firstDirection;
        const historicVisits = visitCounts.get(key) ?? 0;
        const explorationPressure = 2 + Math.min(stepsSincePellet, 40) * 0.3;
        const pelletUrgency = 48 + Math.min(stepsSincePellet, 35) * 1.8;

        candidates.push({
          ...next,
          direction,
          firstDirection,
          collected,
          history: [...node.history.slice(-7), key],
          minimumSafety: Math.min(node.minimumSafety, safety),
          score:
            node.score +
            safetyScore +
            (foundNewPellet ? pelletUrgency * (1 + timeWeight * 0.2) : 0) +
            (direction === node.direction ? 0.8 : 0) -
            (isReverse ? 2.5 : 0) -
            revisits * 17 +
            Math.min(exits, 3) * 0.45 -
            Math.min(historicVisits, 24) * explorationPressure,
        });
      }
    }

    const collisionFree = candidates.filter((candidate) => candidate.minimumSafety > 0);
    const rankedPool = collisionFree.length > 0 ? collisionFree : candidates;
    const bestByState = new Map<string, RunnerPlanNode>();

    for (const candidate of rankedPool) {
      const stateKey = `${candidate.x},${candidate.y},${candidate.direction},${candidate.firstDirection},${candidate.collected.size}`;
      const incumbent = bestByState.get(stateKey);
      if (
        !incumbent ||
        rankRunnerPlan(candidate, pelletDistances, stepsSincePellet) >
          rankRunnerPlan(incumbent, pelletDistances, stepsSincePellet)
      ) {
        bestByState.set(stateKey, candidate);
      }
    }

    nodes = Array.from(bestByState.values())
      .sort(
        (a, b) =>
          rankRunnerPlan(b, pelletDistances, stepsSincePellet) -
          rankRunnerPlan(a, pelletDistances, stepsSincePellet),
      )
      .slice(0, 180);
  }

  return nodes[0]?.firstDirection ?? immediateChoices[0];
}

function planHunterMove(
  runner: MovingGridPoint,
  ghosts: MovingGridPoint[],
  pellets: ReadonlySet<string>,
) {
  const projectedGhosts = forecastNextGhostStates(ghosts);
  const targetField = buildDistanceField([...ghosts, ...projectedGhosts]);
  const choices = getAvailableDirections(runner.x, runner.y);
  let bestDirection = choices[0] ?? runner.direction;
  let bestScore = Number.NEGATIVE_INFINITY;

  for (const direction of choices) {
    const next = getNeighbor(runner.x, runner.y, direction);
    if (!next) continue;
    const targetDistance = targetField.get(keyFor(next.x, next.y)) ?? 99;
    const score =
      -targetDistance * 18 +
      (pellets.has(keyFor(next.x, next.y)) ? 5 : 0) +
      (direction === runner.direction ? 0.6 : 0) -
      (direction === OPPOSITE[runner.direction] ? 0.4 : 0);

    if (score > bestScore) {
      bestScore = score;
      bestDirection = direction;
    }
  }

  return bestDirection;
}

function rankRunnerPlan(
  node: RunnerPlanNode,
  pelletDistances: Map<string, number>,
  stepsSincePellet: number,
) {
  const nearestPellet = pelletDistances.get(keyFor(node.x, node.y)) ?? 99;
  const pursuitPressure = 5.5 + Math.min(stepsSincePellet, 45) * 0.3;
  return (
    node.score +
    Math.min(node.minimumSafety, 7) * 18 -
    nearestPellet * pursuitPressure +
    node.collected.size * 9
  );
}
