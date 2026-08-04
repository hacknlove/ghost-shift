import assert from "node:assert/strict";
import test from "node:test";
import {
  DIRECTION_NAMES,
  MAZE,
  OPPOSITE,
  decideGhostMove,
  decideGhostSequenceMove,
  getAvailableDirections,
  getNeighbor,
  keyFor,
  nextGhostIndex,
  planRunnerMove,
  previousGhostIndex,
  regenerateMaze,
  shouldAutoReleaseGhosts,
} from "../app/game-logic.ts";
import {
  ARCADE_LEVEL_ORDER,
  ARCADE_ORIGINAL_RELEASE_YEAR,
  DEFENDER_FIRE_COOLDOWN_MS,
  DEFENDER_MAX_SHOTS,
  DEFENDER_RESPAWN_MS,
  DEFENDER_STARTING_LIVES,
  INVADER_BASE_SPEED,
  INVADER_BOTTOM_EMERGENCY_DISTANCE,
  INVADER_BOTTOM_PRIORITY_TURNS,
  INVADER_COLUMN_COOLDOWN_MS,
  INVADER_FORMATION_DROP,
  INVADER_MAX_SHOTS,
  INVADER_MAX_SPEED,
  INVADER_MIN_COLUMN_COOLDOWN_MS,
  canDefenderFire,
  canFireAlienColumn,
  chooseDefenderFiringOpportunity,
  chooseDefenderTarget,
  createDefenderStrategy,
  getAdjacentLivingColumn,
  getColumnCooldownMs,
  getColumnCooldownRatio,
  getArcadeWaveNumber,
  getInvaderFormationSpeed,
  getLowestAliveAlienRow,
  getReplacementLivingColumn,
  getNextArcadeLevel,
  getRequestedLevel,
  getShelterDamageCells,
  isVerticalShotPathBlocked,
  resolveDefenderHit,
  shouldDefenderPrioritizeBottomRow,
} from "../app/invader-logic.ts";
import {
  ROAD_CHECKPOINT_BONUS_MS,
  ROAD_CHECKPOINT_PAR_MS,
  ROAD_INITIAL_TIME_MS,
  ROAD_MAX_SPEED_KPH,
  ROAD_MAX_TRAFFIC,
  ROAD_PERFECT_CHECKPOINT_MS,
  ROAD_STRAIGHT_CHECKPOINT_DISTANCE_M,
  ROAD_TRAFFIC_CLOSING_MULTIPLIER,
  ROAD_VISUAL_SPEED_MULTIPLIER,
  ROAD_TRAFFIC_COOLDOWN_MS,
  adjustPendingRoadCurve,
  advanceRoadCheckpoints,
  canSpawnRoadTraffic,
  chooseAutonomousRoadLane,
  getRoadCheckpointProgress,
  getRoadCurveLabel,
  getRoadCurveStress,
  getRoadParTimeDeltaMs,
  getProjectedRoadCheckpointDistanceM,
  getRoadSteeringRate,
  getRoadTrafficDistanceDeltaM,
  getRoadTrafficCooldownRatio,
  getSafeRoadCurveSpeedKph,
} from "../app/road-logic.ts";
import {
  CLIMB_AIM_MAX_DEGREES,
  CLIMB_AIM_MIN_DEGREES,
  CLIMB_DRAG_MAX_DISTANCE,
  CLIMB_LADDERS,
  CLIMB_MAX_SHOT_SPEED,
  CLIMB_MIN_SHOT_SPEED,
  CLIMB_NPC_STARTING_LIVES,
  CLIMB_PLATFORMS,
  CLIMB_PROJECTILE_CAP,
  CLIMB_PROJECTILE_COOLDOWN_MS,
  canClimberEnterLadder,
  canFireClimbProjectile,
  chooseClimbLadder,
  getClimbAimDisplayDegrees,
  getClimbCooldownRemainingMs,
  getClimbDragThrow,
  getClimbDodgeDecision,
  getClimbDownhillDirection,
  getClimbHazardClosestApproach,
  getClimbPlatformY,
  getClimbProgress,
  getClimbProjectileRollVelocity,
  getClimbSafeRetreatDirection,
  getClimbShotVelocity,
  isClimbProjectileHit,
} from "../app/climb-logic.ts";
import {
  CROSS_BOARD_WIDTH,
  CROSS_FROG_STARTING_LIVES,
  CROSS_GOALS_TO_WIN,
  CROSS_HOME_X,
  CROSS_HOP_DURATION_MS,
  CROSS_LANES,
  CROSS_LANE_COOLDOWN_MS,
  CROSS_MAX_HAZARDS,
  CROSS_RIVER_ESCAPE_HORIZON_MS,
  CROSS_RIVER_GROUPS_PER_ROW,
  CROSS_TURTLE_CYCLE_MS,
  CROSS_TURTLE_ESCAPE_HORIZON_MS,
  CROSS_TURTLE_SAFE_LANDING_MS,
  canSpawnCrossHazard,
  chooseCrossRiverTarget,
  chooseCrossHome,
  chooseCrossRoadTarget,
  createCrossRiverPlatformRow,
  getCrossCooldownRatio,
  getCrossHazardClearance,
  getCrossHopHazardClearance,
  getCrossPlatformLateralTargets,
  getCrossProgress,
  getCrossTurtleDepth,
  getCrossTurtleState,
  getCrossWrappedX,
  isCrossTurtleAvailableAt,
  isCrossTurtleSafeThrough,
} from "../app/cross-logic.ts";
import {
  METEOR_AIM_CONE_DEGREES,
  METEOR_COOLDOWN_MS,
  METEOR_HIT_SPEED_RETENTION,
  METEOR_LAUNCHER_COUNT,
  METEOR_MAX_SPEED,
  METEOR_MIN_SPEED,
  METEOR_PRIMARY_CAP,
  METEOR_RUN_DURATION_MS,
  METEOR_SHIP_LASER_RANGE,
  METEOR_SHIP_LASER_SPEED,
  canBeginMeteorDrag,
  chooseMeteorShipForwardTarget,
  chooseMeteorShipVelocity,
  createMeteorLaunchPoints,
  getMeteorCooldownRemainingMs,
  getMeteorDragLaunch,
  getMeteorFragmentVelocities,
  getMeteorHitVelocity,
  getReadyMeteorLaunchIndices,
  getMeteorRunProgress,
  getMeteorWrappedCoordinate,
  getMeteorWrappedDistance,
} from "../app/meteor-logic.ts";
import {
  BRAWL_AI_DECISION_MS,
  BRAWL_AI_LOOKAHEAD_STEPS,
  BRAWL_BOSS_MAX_HEALTH,
  BRAWL_ENCOUNTERS,
  BRAWL_HERO_SPEED,
  BRAWL_HERO_MAX_HEALTH,
  BRAWL_LANE_BOTTOM,
  BRAWL_LANE_TOP,
  BRAWL_MAX_ENEMIES,
  BRAWL_WORLD_LENGTH,
  advanceBrawlCameraX,
  canBrawlTargetReceiveHit,
  chooseBrawlHeroIntent,
  getBrawlAttackSpec,
  getBrawlCombatGateX,
  getBrawlEntryMoveX,
  getBrawlProgress,
  getBrawlHeroMinimumX,
  getBrawlPendingEntryX,
  getBrawlPlanningMovementScale,
  getBrawlSpawnLayout,
  getNextBrawlSlot,
  isBrawlAttackHit,
  planBrawlHeroAction,
  resolveBrawlContextAttack,
} from "../app/brawl-logic.ts";

const ghostStarts = [
  { x: 7, y: 11, direction: "left" },
  { x: 10, y: 11, direction: "up" },
  { x: 12, y: 11, direction: "up" },
  { x: 15, y: 11, direction: "right" },
];
const runnerStart = { x: 11, y: 3, direction: "right" };

function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1_664_525) + 1_013_904_223) >>> 0;
    return state / 4_294_967_296;
  };
}

test("procedural mazes are varied, symmetric, connected and playable", () => {
  const layouts = new Set();

  for (let seed = 1; seed <= 12; seed += 1) {
    const maze = regenerateMaze(seededRandom(seed));
    layouts.add(maze.join("\n"));

    assert.equal(maze.length, 25);
    assert.ok(maze.every((row) => row.length === 23));
    assert.equal(maze.join("").split("o").length - 1, 4);

    for (const row of maze) {
      assert.equal(row, [...row].reverse().join(""));
    }

    for (const spawn of [runnerStart, ...ghostStarts]) {
      assert.notEqual(maze[spawn.y][spawn.x], "#");
      assert.notEqual(maze[spawn.y][spawn.x], "h");
      assert.notEqual(maze[spawn.y][spawn.x], "g");
    }

    const walkable = [];
    for (let y = 0; y < maze.length; y += 1) {
      for (let x = 0; x < maze[0].length; x += 1) {
        if (maze[y][x] === "." || maze[y][x] === "o") walkable.push({ x, y });
      }
    }

    const reached = new Set([keyFor(walkable[0].x, walkable[0].y)]);
    const queue = [walkable[0]];
    for (let index = 0; index < queue.length; index += 1) {
      const point = queue[index];
      for (const direction of DIRECTION_NAMES) {
        const neighbor = getNeighbor(point.x, point.y, direction);
        if (!neighbor) continue;
        const key = keyFor(neighbor.x, neighbor.y);
        if (reached.has(key)) continue;
        reached.add(key);
        queue.push(neighbor);
      }
    }
    assert.equal(reached.size, walkable.length);
  }

  assert.ok(layouts.size >= 10);
});

test("ghosts keep going straight whenever the path ahead is open", () => {
  for (let y = 0; y < MAZE.length; y += 1) {
    for (let x = 0; x < MAZE[0].length; x += 1) {
      for (const direction of DIRECTION_NAMES) {
        if (!getNeighbor(x, y, direction)) continue;
        const decision = decideGhostMove({ x, y, direction }, null, () => 0.99);
        assert.equal(decision.direction, direction);
        assert.equal(decision.obeyedCommand, false);
      }
    }
  }
});

test("Tab cycles through all four ghosts and wraps around", () => {
  assert.equal(nextGhostIndex(0), 1);
  assert.equal(nextGhostIndex(1), 2);
  assert.equal(nextGhostIndex(2), 3);
  assert.equal(nextGhostIndex(3), 0);
  assert.equal(previousGhostIndex(0), 3);
  assert.equal(previousGhostIndex(3), 2);
});

test("alien columns cool down independently with no global cooldown", () => {
  const lastShotAtMs = [0, Number.NEGATIVE_INFINITY, ...Array(8).fill(Number.NEGATIVE_INFINITY)];

  assert.equal(
    canFireAlienColumn({
      activeShots: 1,
      column: 0,
      hasLivingAlien: true,
      lastShotAtMs,
      nowMs: INVADER_COLUMN_COOLDOWN_MS - 1,
    }),
    false,
  );
  assert.equal(
    canFireAlienColumn({
      activeShots: 1,
      column: 1,
      hasLivingAlien: true,
      lastShotAtMs,
      nowMs: 0,
    }),
    true,
  );
  assert.equal(
    canFireAlienColumn({
      activeShots: 1,
      column: 0,
      hasLivingAlien: true,
      lastShotAtMs,
      nowMs: INVADER_COLUMN_COOLDOWN_MS,
    }),
    true,
  );
});

test("each depleted column cools down from one second to half a second", () => {
  assert.deepEqual(
    [6, 5, 4, 3, 2, 1].map((livingAlienCount) =>
      getColumnCooldownMs(livingAlienCount),
    ),
    [1_000, 900, 800, 700, 600, 500],
  );
  assert.equal(getColumnCooldownMs(6), INVADER_COLUMN_COOLDOWN_MS);
  assert.equal(getColumnCooldownMs(1), INVADER_MIN_COLUMN_COOLDOWN_MS);

  const lastShotAtMs = [0, ...Array(9).fill(Number.NEGATIVE_INFINITY)];
  assert.equal(
    canFireAlienColumn({
      activeShots: 0,
      column: 0,
      hasLivingAlien: true,
      lastShotAtMs,
      livingAlienCount: 1,
      nowMs: 499,
    }),
    false,
  );
  assert.equal(
    canFireAlienColumn({
      activeShots: 0,
      column: 0,
      hasLivingAlien: true,
      lastShotAtMs,
      livingAlienCount: 1,
      nowMs: 500,
    }),
    true,
  );
});

test("the formation accelerates as its population falls", () => {
  assert.equal(getInvaderFormationSpeed(60), INVADER_BASE_SPEED);
  assert.ok(getInvaderFormationSpeed(30) > INVADER_BASE_SPEED);
  assert.ok(getInvaderFormationSpeed(5) > 150);
  assert.ok(getInvaderFormationSpeed(1) > 165);
  assert.equal(getInvaderFormationSpeed(0), INVADER_MAX_SPEED);
  assert.ok(getInvaderFormationSpeed(10) > getInvaderFormationSpeed(40));
  assert.equal(
    getInvaderFormationSpeed(60, true),
    getInvaderFormationSpeed(1),
  );
});

test("alien fire respects the five-shot cap and the lowest living shooter", () => {
  const readyColumns = Array(10).fill(Number.NEGATIVE_INFINITY);
  assert.equal(INVADER_MAX_SHOTS, 5);
  assert.equal(
    canFireAlienColumn({
      activeShots: INVADER_MAX_SHOTS,
      column: 4,
      hasLivingAlien: true,
      lastShotAtMs: readyColumns,
      nowMs: 0,
    }),
    false,
  );
  assert.equal(getLowestAliveAlienRow([true, false, true, false, true, false]), 4);
  assert.equal(getLowestAliveAlienRow([false, false, false]), null);
  assert.equal(getColumnCooldownRatio(250, 750), 0.5);
});

test("the arcade waves follow the original games chronologically", () => {
  assert.deepEqual(ARCADE_LEVEL_ORDER, [
    "invaders",
    "meteor",
    "maze",
    "cross",
    "climb",
    "road",
    "brawl",
  ]);
  assert.deepEqual(
    ARCADE_LEVEL_ORDER.map((level) => ARCADE_ORIGINAL_RELEASE_YEAR[level]),
    [1978, 1979, 1980, 1981, 1981, 1986, 1987],
  );
  assert.equal(getArcadeWaveNumber("invaders"), 1);
  assert.equal(getArcadeWaveNumber("brawl"), 7);
  assert.equal(getNextArcadeLevel("invaders"), "meteor");
  assert.equal(getNextArcadeLevel("meteor"), "maze");
  assert.equal(getNextArcadeLevel("maze"), "cross");
  assert.equal(getNextArcadeLevel("cross"), "climb");
  assert.equal(getNextArcadeLevel("climb"), "road");
  assert.equal(getNextArcadeLevel("road"), "brawl");
  assert.equal(getNextArcadeLevel("brawl"), null);
});

test("the QA level query selects any chronological arcade wave", () => {
  assert.equal(getRequestedLevel(""), "invaders");
  assert.equal(getRequestedLevel("?level=1"), "invaders");
  assert.equal(getRequestedLevel("?level=maze"), "maze");
  assert.equal(getRequestedLevel("?level=2"), "meteor");
  assert.equal(getRequestedLevel("?level=invaders"), "invaders");
  assert.equal(getRequestedLevel("?level=%20INVADERS%20"), "invaders");
  assert.equal(getRequestedLevel("?level=3"), "maze");
  assert.equal(getRequestedLevel("?level=road"), "road");
  assert.equal(getRequestedLevel("?level=%20ROAD%20"), "road");
  assert.equal(getRequestedLevel("?level=4"), "cross");
  assert.equal(getRequestedLevel("?level=climb"), "climb");
  assert.equal(getRequestedLevel("?level=%20CLIMB%20"), "climb");
  assert.equal(getRequestedLevel("?level=5"), "climb");
  assert.equal(getRequestedLevel("?level=cross"), "cross");
  assert.equal(getRequestedLevel("?level=%20CROSS%20"), "cross");
  assert.equal(getRequestedLevel("?level=6"), "road");
  assert.equal(getRequestedLevel("?level=meteor"), "meteor");
  assert.equal(getRequestedLevel("?level=%20METEOR%20"), "meteor");
  assert.equal(getRequestedLevel("?level=7"), "brawl");
  assert.equal(getRequestedLevel("?level=brawl"), "brawl");
  assert.equal(getRequestedLevel("?level=%20BRAWL%20"), "brawl");
  assert.equal(getRequestedLevel("?level=unknown"), "invaders");
});

test("METEOR SHIFT forward drag controls launch speed and an inward angle", () => {
  const topAnchor = { x: 253, y: 25 };
  const shortPush = getMeteorDragLaunch(topAnchor, {
    x: topAnchor.x,
    y: topAnchor.y + 12,
  });
  const fullPush = getMeteorDragLaunch(topAnchor, {
    x: topAnchor.x,
    y: topAnchor.y + 200,
  });
  const sidewaysPush = getMeteorDragLaunch(topAnchor, {
    x: topAnchor.x + 220,
    y: topAnchor.y,
  });

  assert.ok(shortPush.vy > 0);
  assert.ok(fullPush.vy > 0);
  assert.ok(fullPush.speed > shortPush.speed);
  assert.equal(fullPush.speed, METEOR_MAX_SPEED);
  assert.ok(shortPush.speed >= METEOR_MIN_SPEED);
  assert.ok(
    Math.abs(sidewaysPush.angleDegrees - 90) <=
      METEOR_AIM_CONE_DEGREES + 0.000_001,
  );
});

test("METEOR SHIFT wraps every moving object through opposite edges", () => {
  assert.equal(getMeteorWrappedCoordinate(507, 506), 1);
  assert.equal(getMeteorWrappedCoordinate(-1, 506), 505);
  assert.equal(
    getMeteorWrappedDistance({ x: 2, y: 275 }, { x: 504, y: 275 }),
    4,
  );
});

test("each of the three meteor launchers cools down independently", () => {
  assert.equal(METEOR_LAUNCHER_COUNT, 3);
  assert.equal(
    canBeginMeteorDrag({
      activePrimaries: 0,
      dragging: false,
      lastLaunchAtMs: Number.NEGATIVE_INFINITY,
      nowMs: 0,
      totalMeteors: 0,
    }),
    true,
  );
  assert.equal(
    canBeginMeteorDrag({
      activePrimaries: 1,
      dragging: true,
      lastLaunchAtMs: Number.NEGATIVE_INFINITY,
      nowMs: 0,
      totalMeteors: 1,
    }),
    false,
  );
  assert.equal(getMeteorCooldownRemainingMs(250, 0), METEOR_COOLDOWN_MS - 250);
  assert.equal(getMeteorCooldownRemainingMs(METEOR_COOLDOWN_MS, 0), 0);
  assert.deepEqual(
    getReadyMeteorLaunchIndices(250, [
      0,
      Number.NEGATIVE_INFINITY,
      Number.NEGATIVE_INFINITY,
    ]),
    [1, 2],
  );
  assert.deepEqual(
    getReadyMeteorLaunchIndices(METEOR_COOLDOWN_MS, [
      0,
      Number.NEGATIVE_INFINITY,
      Number.NEGATIVE_INFINITY,
    ]),
    [0, 1, 2],
  );
  assert.equal(
    canBeginMeteorDrag({
      activePrimaries: METEOR_PRIMARY_CAP,
      dragging: false,
      lastLaunchAtMs: Number.NEGATIVE_INFINITY,
      nowMs: 0,
      totalMeteors: METEOR_PRIMARY_CAP,
    }),
    false,
  );
});

test("meteor launchers are generated as three separated border points", () => {
  let state = 17;
  const points = createMeteorLaunchPoints(() => {
    state = (Math.imul(state, 1_664_525) + 1_013_904_223) >>> 0;
    return state / 4_294_967_296;
  });

  assert.equal(points.length, METEOR_LAUNCHER_COUNT);
  assert.ok(
    points.every(
      (point) =>
        point.x === 25 ||
        point.x === 481 ||
        point.y === 25 ||
        point.y === 525,
    ),
  );
  for (let left = 0; left < points.length; left += 1) {
    for (let right = left + 1; right < points.length; right += 1) {
      assert.ok(
        Math.hypot(
          points[left].x - points[right].x,
          points[left].y - points[right].y,
        ) >= 112,
      );
    }
  }
});

test("meteor hits slow the rock and fragments inherit the reduced speed", () => {
  const slowed = getMeteorHitVelocity({ vx: 200, vy: 0 });
  const fragments = getMeteorFragmentVelocities({
    fallbackAngle: 0,
    generation: 0,
    vx: slowed.vx,
    vy: slowed.vy,
  });

  assert.equal(slowed.vx, 200 * METEOR_HIT_SPEED_RETENTION);
  assert.equal(fragments.length, 2);
  assert.ok(fragments[0].vy < 0);
  assert.ok(fragments[1].vy > 0);
  assert.ok(
    Math.abs(Math.hypot(fragments[0].vx, fragments[0].vy) - slowed.vx) <
      0.000_001,
  );
});

test("the armed ship chooses lateral motion against a direct collision course", () => {
  const velocity = chooseMeteorShipVelocity({
    ship: { x: 253, y: 300, vx: 0, vy: 0 },
    meteors: [{ x: 253, y: 140, vx: 0, vy: 220, radius: 27 }],
  });

  assert.ok(Math.abs(velocity.vx) > 50);
  assert.equal(getMeteorRunProgress(METEOR_RUN_DURATION_MS / 2), 0.5);
  assert.equal(getMeteorRunProgress(METEOR_RUN_DURATION_MS * 2), 1);
});

test("the armed ship only selects targets on its fixed forward cannon line", () => {
  const ship = { x: 253, y: 300, vx: 0, vy: -154 };
  const ahead = { x: 253, y: 160, vx: 0, vy: 0, radius: 16 };
  const fourOClock = { x: 390, y: 390, vx: 0, vy: 0, radius: 27 };

  assert.equal(
    chooseMeteorShipForwardTarget(ship, [fourOClock, ahead]),
    1,
  );
  assert.equal(chooseMeteorShipForwardTarget(ship, [fourOClock]), null);
  assert.equal(METEOR_SHIP_LASER_RANGE, 300);
  assert.equal(METEOR_SHIP_LASER_SPEED, 475);
});

test("CROSS SHIFT gives roads cooldowns and the river one croc per hop", () => {
  const lastSpawnAtMs = [
    0,
    Number.NEGATIVE_INFINITY,
    ...Array(7).fill(Number.NEGATIVE_INFINITY),
  ];

  assert.equal(CROSS_MAX_HAZARDS, 10);
  assert.equal(CROSS_LANE_COOLDOWN_MS, 1_000);
  assert.equal(CROSS_FROG_STARTING_LIVES, 3);
  assert.equal(CROSS_GOALS_TO_WIN, CROSS_HOME_X.length);
  assert.ok(CROSS_HOP_DURATION_MS >= 400);
  assert.ok(CROSS_RIVER_ESCAPE_HORIZON_MS > CROSS_HOP_DURATION_MS * 7);
  assert.ok(CROSS_TURTLE_ESCAPE_HORIZON_MS > CROSS_HOP_DURATION_MS * 4);
  assert.equal(
    canSpawnCrossHazard({
      activeHazards: 1,
      lane: 0,
      lastSpawnAtMs,
      nowMs: CROSS_LANE_COOLDOWN_MS - 1,
    }),
    false,
  );
  assert.equal(
    canSpawnCrossHazard({
      activeHazards: 1,
      lane: 1,
      lastSpawnAtMs,
      nowMs: 0,
    }),
    true,
  );
  assert.equal(
    canSpawnCrossHazard({
      activeHazards: CROSS_MAX_HAZARDS,
      lane: 1,
      lastSpawnAtMs,
      nowMs: CROSS_LANE_COOLDOWN_MS,
    }),
    false,
  );
  assert.ok(
    CROSS_LANES.filter((lane) => lane.kind === "river").every(
      (lane) => lane.hazardKind === "croc",
    ),
  );
  assert.equal(
    canSpawnCrossHazard({
      activeHazards: 1,
      lane: 5,
      lastSpawnAtMs: Array(9).fill(0),
      nowMs: 0,
      riverHazardReady: true,
    }),
    true,
  );
  assert.equal(
    canSpawnCrossHazard({
      activeHazards: 1,
      lane: 5,
      lastSpawnAtMs: Array(9).fill(Number.NEGATIVE_INFINITY),
      nowMs: CROSS_LANE_COOLDOWN_MS,
      riverHazardReady: false,
    }),
    false,
  );
  assert.equal(getCrossCooldownRatio(250, 0), 0.75);
  assert.equal(getCrossCooldownRatio(1_000, 0), 0);
});

test("river rows launch separated groups that keep identical row speed", () => {
  const riverLanes = CROSS_LANES.filter((lane) => lane.kind === "river");

  for (const lane of riverLanes) {
    const row = createCrossRiverPlatformRow(lane);
    assert.equal(row.length, CROSS_RIVER_GROUPS_PER_ROW);
    assert.equal(new Set(row.map((platform) => platform.width)).size, 1);
    assert.equal(new Set(row.map((platform) => platform.velocityX)).size, 1);
    assert.equal(
      row[0]?.kind,
      lane.id % 2 === 0 ? "turtles" : "log",
    );

    for (const elapsedSeconds of [0, 1, 7, 23]) {
      const width = row[0]?.width ?? 0;
      const wrapSpan = CROSS_BOARD_WIDTH + width;
      const positions = row
        .map((platform) =>
          getCrossWrappedX(
            platform.x + platform.velocityX * elapsedSeconds,
            platform.width / 2,
          ) + width / 2,
        )
        .sort((left, right) => left - right);
      const centerGaps = positions.map((position, index) => {
        const next = positions[(index + 1) % positions.length] ?? position;
        return index === positions.length - 1
          ? next + wrapSpan - position
          : next - position;
      });
      assert.ok(centerGaps.every((gap) => gap > width + 70));
    }
  }
});

test("turtle rows warn, submerge, rise and become safe again", () => {
  assert.equal(getCrossTurtleState(0), "surface");
  assert.equal(getCrossTurtleState(4_900), "warning");
  assert.equal(getCrossTurtleState(5_500), "submerged");
  assert.equal(getCrossTurtleState(6_500), "rising");
  assert.equal(getCrossTurtleState(CROSS_TURTLE_CYCLE_MS), "surface");
  assert.equal(getCrossTurtleDepth(0), 0);
  assert.equal(getCrossTurtleDepth(5_500), 1);
  assert.ok(getCrossTurtleDepth(6_500) > 0);
  assert.ok(getCrossTurtleDepth(6_500) < 1);
  assert.equal(isCrossTurtleAvailableAt(0), true);
  assert.equal(isCrossTurtleAvailableAt(4_900), false);
  assert.equal(isCrossTurtleAvailableAt(5_500), false);
  assert.equal(isCrossTurtleAvailableAt(6_500), false);
  assert.equal(
    isCrossTurtleSafeThrough(
      3_000,
      CROSS_TURTLE_SAFE_LANDING_MS,
    ),
    true,
  );
  assert.equal(
    isCrossTurtleSafeThrough(
      4_000,
      CROSS_TURTLE_SAFE_LANDING_MS,
    ),
    false,
  );
});

test("home targets match the five visible openings in the arena texture", () => {
  assert.deepEqual(CROSS_HOME_X, [65, 155, 253, 351, 441]);
  assert.equal(chooseCrossHome([false, false, false, false, false], 250)?.index, 2);
  assert.equal(chooseCrossHome([false, false, false, false, false], 250, 1)?.index, 0);
  assert.equal(chooseCrossHome([false, false, false, false, false], 250, -1)?.index, 4);
});

test("the crossing AI finds road gaps but only enters river rows vertically", () => {
  const roadTarget = chooseCrossRoadTarget({
    currentX: 250,
    hazards: [
      { lane: 0, velocityX: -120, width: 70, x: 335 },
    ],
    lane: 0,
  });
  assert.notEqual(roadTarget?.x, 250);

  const riverTarget = chooseCrossRiverTarget({
    arrivalSeconds: 0,
    currentX: 250,
    hazards: [],
    lane: 5,
    platforms: [
      { id: 1, lane: 5, velocityX: 0, width: 100, x: 262 },
      { id: 2, lane: 5, velocityX: 0, width: 80, x: 430 },
    ],
  });
  assert.equal(riverTarget?.platformId, 1);
  assert.equal(riverTarget?.x, 250);
  assert.equal(
    chooseCrossRiverTarget({
      arrivalSeconds: 0,
      currentX: 250,
      hazards: [],
      lane: 5,
      platforms: [
        { id: 2, lane: 5, velocityX: 0, width: 80, x: 430 },
      ],
    }),
    null,
  );
  assert.equal(getCrossProgress(CROSS_HOME_X.length, 0), 1);
});

test("the crossing AI checks moving traffic across the whole hop", () => {
  const hazards = [
    { lane: 0, velocityX: 250, width: 50, x: 190 },
  ];
  assert.equal(
    getCrossHazardClearance({
      hazards,
      lane: 1,
      seconds: CROSS_HOP_DURATION_MS / 1_000,
      targetX: 250,
    }),
    Number.POSITIVE_INFINITY,
  );
  assert.ok(
    getCrossHopHazardClearance({
      fromRow: 1,
      fromX: 250,
      hazards,
      toRow: 2,
      toX: 250,
    }) < 0,
  );
});

test("the crossing AI can reposition sideways without leaving its carrier", () => {
  const platform = {
    id: 1,
    lane: 5,
    velocityX: 40,
    width: 100,
    x: 250,
  };
  const targets = getCrossPlatformLateralTargets({
    currentX: 250,
    desiredXs: [330],
    platform,
  });
  const futureCenter = 250 + 40 * (CROSS_HOP_DURATION_MS / 1_000);
  const supportMargin = platform.width / 2 - 14 - 5;

  assert.ok(targets.some((target) => target > futureCenter + 20));
  assert.ok(
    targets.every(
      (target) => Math.abs(target - futureCenter) <= supportMargin,
    ),
  );
});

test("ROAD SHIFT keeps a perfect driver on a sixty-second clock", () => {
  assert.equal(ROAD_INITIAL_TIME_MS, 60_000);
  assert.equal(ROAD_CHECKPOINT_BONUS_MS, 30_000);
  assert.equal(ROAD_PERFECT_CHECKPOINT_MS, 30_000);
  assert.equal(ROAD_CHECKPOINT_PAR_MS, 30_000);
  assert.equal(ROAD_MAX_SPEED_KPH, 300);
  assert.equal(ROAD_VISUAL_SPEED_MULTIPLIER, 20);
  assert.equal(ROAD_TRAFFIC_CLOSING_MULTIPLIER, 4);
  assert.equal(ROAD_STRAIGHT_CHECKPOINT_DISTANCE_M, 2_500);
  assert.ok(
    Math.abs(
      (ROAD_MAX_SPEED_KPH / 3.6) * (ROAD_PERFECT_CHECKPOINT_MS / 1_000) -
        ROAD_STRAIGHT_CHECKPOINT_DISTANCE_M,
    ) < 0.000_001,
  );

  const perfect = advanceRoadCheckpoints({
    checkpoints: 0,
    courseParMs: ROAD_CHECKPOINT_PAR_MS,
    nextCheckpointParMs: ROAD_CHECKPOINT_PAR_MS,
    timeRemainingMs: ROAD_INITIAL_TIME_MS - ROAD_PERFECT_CHECKPOINT_MS,
  });

  assert.deepEqual(perfect, {
    checkpoints: 1,
    checkpointsReached: 1,
    nextCheckpointParMs: ROAD_CHECKPOINT_PAR_MS * 2,
    timeRemainingMs: ROAD_INITIAL_TIME_MS,
  });
});

test("CLIMB SHIFT limits drag-and-release throws by cap and cooldown", () => {
  assert.equal(CLIMB_PROJECTILE_COOLDOWN_MS, 2_000);
  assert.equal(CLIMB_PROJECTILE_CAP, 5);
  assert.equal(CLIMB_NPC_STARTING_LIVES, 3);
  assert.equal(canFireClimbProjectile(4, 1_999, 0), false);
  assert.equal(canFireClimbProjectile(4, 2_000, 0), true);
  assert.equal(canFireClimbProjectile(5, 3_000, 0), false);
  assert.equal(getClimbCooldownRemainingMs(750, 0), 1_250);
  assert.equal(getClimbCooldownRemainingMs(2_100, 0), 0);
});

test("CLIMB SHIFT drag chooses the opposite direction and distance chooses power", () => {
  const horizontal = getClimbDragThrow({
    startX: 200,
    startY: 100,
    currentX: 200 - CLIMB_DRAG_MAX_DISTANCE,
    currentY: 100,
  });
  assert.equal(horizontal.valid, true);
  assert.equal(horizontal.powerRatio, 1);
  assert.ok(Math.abs(getClimbAimDisplayDegrees(horizontal.angle) - 90) < 0.000_001);

  const upward = getClimbDragThrow({
    startX: 200,
    startY: 100,
    currentX: 150,
    currentY: 150,
  });
  const downward = getClimbDragThrow({
    startX: 200,
    startY: 100,
    currentX: 150,
    currentY: 50,
  });
  assert.ok(Math.abs(getClimbAimDisplayDegrees(upward.angle) - CLIMB_AIM_MIN_DEGREES) < 0.000_001);
  assert.ok(Math.abs(getClimbAimDisplayDegrees(downward.angle) - CLIMB_AIM_MAX_DEGREES) < 0.000_001);

  const halfPower = getClimbDragThrow({
    startX: 200,
    startY: 100,
    currentX: 200 - CLIMB_DRAG_MAX_DISTANCE / 2,
    currentY: 100,
  });
  assert.ok(Math.abs(halfPower.powerRatio - 0.5) < 0.000_001);

  const forwardDrag = getClimbDragThrow({
    startX: 200,
    startY: 100,
    currentX: 230,
    currentY: 100,
  });
  assert.equal(forwardDrag.valid, false);

  const lowShot = getClimbShotVelocity(0, 0);
  const highShot = getClimbShotVelocity(Math.PI / 2, 1);
  assert.equal(lowShot.speed, CLIMB_MIN_SHOT_SPEED);
  assert.equal(highShot.speed, CLIMB_MAX_SHOT_SPEED);
  assert.ok(Math.abs(highShot.vx) < 0.000_001);
  assert.ok(highShot.vy > 0);
});

test("drums turn toward each alternating platform without flying off the tower", () => {
  assert.ok(getClimbProjectileRollVelocity(520, 0) < 0);
  assert.ok(getClimbProjectileRollVelocity(-520, 1) > 0);
  assert.equal(getClimbProjectileRollVelocity(-1_000, 0), -78);
  assert.equal(getClimbProjectileRollVelocity(1_000, 1), 78);
});

test("the climb stage alternates slopes and always offers two viable ladder routes", () => {
  assert.equal(CLIMB_PLATFORMS.length, 6);
  for (let platformIndex = 0; platformIndex < 5; platformIndex += 1) {
    assert.equal(
      getClimbDownhillDirection(platformIndex),
      platformIndex % 2 === 0 ? -1 : 1,
    );
    assert.ok(
      CLIMB_LADDERS.filter(
        (ladder) => ladder.from === platformIndex && ladder.complete,
      ).length >= 2,
    );
  }
  assert.equal(getClimbProgress(0), 0);
  assert.equal(getClimbProgress(5), 1);
});

test("the climber changes ladders when a barrel makes its shortest route unsafe", () => {
  const direct = chooseClimbLadder({
    hazards: [],
    platformIndex: 0,
    x: 200,
  });
  const rerouted = chooseClimbLadder({
    hazards: [
      {
        platformIndex: 0,
        vx: 70,
        vy: 0,
        x: 126,
        y: getClimbPlatformY(0, 126) - 9,
      },
    ],
    platformIndex: 0,
    x: 200,
  });

  assert.equal(direct?.id, "0-left");
  assert.equal(rerouted?.id, "0-right");
});

test("the climber commits to a route unless another ladder is materially safer", () => {
  const stableRoute = chooseClimbLadder({
    currentLadderId: "0-left",
    hazards: [],
    platformIndex: 0,
    x: 270,
  });
  const emergencyRoute = chooseClimbLadder({
    currentLadderId: "0-left",
    hazards: [
      {
        platformIndex: 0,
        vx: 70,
        vy: 0,
        x: 126,
        y: getClimbPlatformY(0, 126) - 9,
      },
    ],
    platformIndex: 0,
    x: 200,
  });

  assert.equal(stableRoute?.id, "0-left");
  assert.equal(emergencyRoute?.id, "0-right");
});

test("the climber only mounts a ladder after physically reaching it", () => {
  const ladder = CLIMB_LADDERS.find((candidate) => candidate.id === "0-left");

  assert.equal(
    canClimberEnterLadder({
      jumping: false,
      ladder,
      platformIndex: 0,
      retreating: false,
      x: 126,
    }),
    true,
  );
  assert.equal(
    canClimberEnterLadder({
      jumping: false,
      ladder,
      platformIndex: 0,
      retreating: true,
      x: CLIMB_PLATFORMS[0].leftX + 10,
    }),
    false,
  );
  assert.equal(
    canClimberEnterLadder({
      jumping: false,
      ladder,
      platformIndex: 0,
      retreating: false,
      x: CLIMB_PLATFORMS[0].leftX + 10,
    }),
    false,
  );
});

test("the climber jumps an approaching barrel and retreats while jump is unavailable", () => {
  const hazard = {
    platformIndex: 1,
    vx: 78,
    vy: 0,
    x: 110,
    y: getClimbPlatformY(1, 110) - 9,
  };
  const climber = {
    hazards: [hazard],
    platformIndex: 1,
    x: 150,
    y: getClimbPlatformY(1, 150) - 14,
  };

  assert.equal(
    getClimbDodgeDecision({ ...climber, jumpReady: true }).action,
    "jump",
  );
  assert.equal(
    getClimbDodgeDecision({ ...climber, jumpReady: false }).action,
    "retreat",
  );
  assert.equal(isClimbProjectileHit({ x: 10, y: 10 }, { x: 20, y: 20 }), true);
  assert.equal(isClimbProjectileHit({ x: 10, y: 10 }, { x: 40, y: 40 }), false);
});

test("the climber predicts threats and avoids retreating into a platform edge", () => {
  const platformIndex = 0;
  const x = 50;
  const y = getClimbPlatformY(platformIndex, x) - 14;
  const rollingHazard = {
    platformIndex,
    vx: -78,
    vy: 0,
    x: 95,
    y: getClimbPlatformY(platformIndex, 95) - 9,
  };
  const approach = getClimbHazardClosestApproach({
    hazard: rollingHazard,
    x,
    y,
  });
  const decision = getClimbDodgeDecision({
    hazards: [rollingHazard],
    jumpReady: false,
    platformIndex,
    x,
    y,
  });

  assert.ok(approach.timeSeconds > 0.4 && approach.timeSeconds < 0.8);
  assert.ok(approach.distance < 10);
  assert.equal(
    getClimbSafeRetreatDirection({ hazardX: 95, platformIndex, x }),
    1,
  );
  assert.deepEqual(decision.action, "retreat");
  assert.equal(decision.direction, 1);
});

test("curves bring the physical checkpoint closer while preserving its thirty-second par", () => {
  const straightDistance = getProjectedRoadCheckpointDistanceM(
    ROAD_CHECKPOINT_PAR_MS,
    0,
  );
  const mediumCurveDistance = getProjectedRoadCheckpointDistanceM(
    ROAD_CHECKPOINT_PAR_MS,
    2,
  );
  const tightCurveDistance = getProjectedRoadCheckpointDistanceM(
    ROAD_CHECKPOINT_PAR_MS,
    3,
  );

  assert.ok(
    Math.abs(straightDistance - ROAD_STRAIGHT_CHECKPOINT_DISTANCE_M) <
      0.000_001,
  );
  assert.ok(straightDistance > mediumCurveDistance);
  assert.ok(mediumCurveDistance > tightCurveDistance);
  assert.ok(
    Math.abs(getRoadParTimeDeltaMs(tightCurveDistance, 3) - 30_000) <
      0.000_001,
  );
});

test("ROAD SHIFT banks checkpoint time instead of resetting the clock", () => {
  const delayed = advanceRoadCheckpoints({
    checkpoints: 0,
    courseParMs: ROAD_CHECKPOINT_PAR_MS,
    nextCheckpointParMs: ROAD_CHECKPOINT_PAR_MS,
    timeRemainingMs: 18_000,
  });
  assert.equal(delayed.timeRemainingMs, 48_000);
  assert.equal(delayed.checkpoints, 1);

  const doubleCheckpoint = advanceRoadCheckpoints({
    checkpoints: 2,
    courseParMs: ROAD_CHECKPOINT_PAR_MS * 4.1,
    nextCheckpointParMs: ROAD_CHECKPOINT_PAR_MS * 3,
    timeRemainingMs: 10_000,
  });
  assert.equal(doubleCheckpoint.checkpointsReached, 2);
  assert.equal(doubleCheckpoint.checkpoints, 4);
  assert.equal(doubleCheckpoint.timeRemainingMs, 70_000);
  assert.equal(
    getRoadCheckpointProgress(
      ROAD_CHECKPOINT_PAR_MS * 4.5,
      ROAD_CHECKPOINT_PAR_MS * 5,
    ),
    0.5,
  );
});

test("repeated ROAD SHIFT commands stack curve difficulty and opposite input unwinds it", () => {
  let curve = 0;
  curve = adjustPendingRoadCurve(curve, 1);
  curve = adjustPendingRoadCurve(curve, 1);
  curve = adjustPendingRoadCurve(curve, 1);
  curve = adjustPendingRoadCurve(curve, 1);
  assert.equal(curve, 3);
  assert.equal(getRoadCurveLabel(curve), "RIGHT ×3");

  curve = adjustPendingRoadCurve(curve, -1);
  assert.equal(curve, 2);
  curve = adjustPendingRoadCurve(curve, 0);
  assert.equal(curve, 0);
  assert.equal(getRoadCurveLabel(curve), "STRAIGHT");
});

test("tight curves reduce safe speed while high speed reduces steering authority", () => {
  assert.equal(getSafeRoadCurveSpeedKph(0), ROAD_MAX_SPEED_KPH);
  assert.ok(getSafeRoadCurveSpeedKph(1) > getSafeRoadCurveSpeedKph(2));
  assert.ok(getSafeRoadCurveSpeedKph(2) > getSafeRoadCurveSpeedKph(3));
  assert.ok(
    getRoadSteeringRate(40) > getRoadSteeringRate(ROAD_MAX_SPEED_KPH),
  );
  assert.equal(getRoadCurveStress(100, 3), 0);
  assert.ok(getRoadCurveStress(ROAD_MAX_SPEED_KPH, 3) > 0.9);
});

test("road traffic lanes cool down independently and share a six-car cap", () => {
  const lastSpawnAtMs = [0, Number.NEGATIVE_INFINITY, Number.NEGATIVE_INFINITY];
  assert.equal(ROAD_MAX_TRAFFIC, 6);
  assert.equal(
    canSpawnRoadTraffic({
      activeTraffic: 1,
      lane: 0,
      lastSpawnAtMs,
      nowMs: ROAD_TRAFFIC_COOLDOWN_MS - 1,
    }),
    false,
  );
  assert.equal(
    canSpawnRoadTraffic({
      activeTraffic: 1,
      lane: 1,
      lastSpawnAtMs,
      nowMs: 0,
    }),
    true,
  );
  assert.equal(
    canSpawnRoadTraffic({
      activeTraffic: ROAD_MAX_TRAFFIC,
      lane: 1,
      lastSpawnAtMs,
      nowMs: ROAD_TRAFFIC_COOLDOWN_MS,
    }),
    false,
  );
  assert.equal(getRoadTrafficCooldownRatio(500, 0), 0.75);
  assert.equal(getRoadTrafficCooldownRatio(2_000, 0), 0);
});

test("road traffic always closes in, even through the tightest curve", () => {
  const fastestTrafficKph = 64;
  for (const curve of [0, 1, 2, 3]) {
    assert.ok(
      getRoadTrafficDistanceDeltaM(
        getSafeRoadCurveSpeedKph(curve),
        fastestTrafficKph,
        1,
      ) < 0,
    );
  }
  assert.equal(
    getRoadTrafficDistanceDeltaM(0, fastestTrafficKph, 1, true),
    0,
  );
});

test("the autonomous road driver holds an open lane and avoids an isolated blocker", () => {
  assert.equal(chooseAutonomousRoadLane([], 1), 1);
  assert.notEqual(
    chooseAutonomousRoadLane([{ lane: 1, distanceAheadM: 45 }], 1),
    1,
  );
});

test("active alien column selection skips gaps and resolves loss toward the defender", () => {
  const available = [true, false, true, false, true];
  assert.equal(getAdjacentLivingColumn(available, 0, 1), 2);
  assert.equal(getAdjacentLivingColumn(available, 0, -1), 4);
  assert.equal(getAdjacentLivingColumn(available, 2, 1), 4);

  const tiedNeighbors = [false, false, true, false, true, false];
  const columnXs = [0, 50, 100, 150, 200, 250];
  assert.equal(
    getReplacementLivingColumn(tiedNeighbors, 3, 180, columnXs),
    4,
  );
  assert.equal(
    getReplacementLivingColumn(tiedNeighbors, 3, 120, columnXs),
    2,
  );
  assert.equal(
    getReplacementLivingColumn([true, false, false, true], 2, 0, columnXs),
    3,
  );
});

test("the defender finishes its edge then follows formation direction", () => {
  const fullFormation = Array.from({ length: 10 }, (_, column) =>
    Array.from({ length: 6 }, (_unused, row) => ({ column, row })),
  ).flat();

  const firstTarget = chooseDefenderTarget(
    fullFormation,
    createDefenderStrategy(),
    4.5,
  );
  assert.deepEqual(firstTarget.target, { column: 9, row: 5 });
  assert.equal(firstTarget.strategy.objective, "edge");

  const sameEdgeAfterReversal = chooseDefenderTarget(
    fullFormation,
    firstTarget.strategy,
    8,
    false,
    -1,
  );
  assert.deepEqual(sameEdgeAfterReversal.target, { column: 9, row: 5 });

  const withoutRightEdge = fullFormation.filter(
    (alien) => alien.column !== 9,
  );
  const leadingLeftEdge = chooseDefenderTarget(
    withoutRightEdge,
    sameEdgeAfterReversal.strategy,
    8,
    false,
    -1,
  );
  assert.deepEqual(leadingLeftEdge.target, { column: 0, row: 5 });

  const emergencyTarget = chooseDefenderTarget(
    withoutRightEdge,
    leadingLeftEdge.strategy,
    4.5,
    true,
    -1,
  );
  assert.deepEqual(emergencyTarget.target, { column: 4, row: 5 });
  assert.equal(emergencyTarget.strategy.objective, "bottom");
});

test("the defender gives absolute priority to the bottom row two turns before landing", () => {
  const groundY = 498;
  assert.equal(INVADER_BOTTOM_PRIORITY_TURNS, 2);
  assert.equal(
    INVADER_BOTTOM_EMERGENCY_DISTANCE,
    INVADER_FORMATION_DROP * INVADER_BOTTOM_PRIORITY_TURNS,
  );
  assert.equal(
    shouldDefenderPrioritizeBottomRow(
      groundY - INVADER_BOTTOM_EMERGENCY_DISTANCE - 1,
      groundY,
    ),
    false,
  );
  assert.equal(
    shouldDefenderPrioritizeBottomRow(
      groundY - INVADER_BOTTOM_EMERGENCY_DISTANCE,
      groundY,
    ),
    true,
  );
});

test("the defender sustains five aligned unobstructed shots", () => {
  assert.equal(DEFENDER_MAX_SHOTS, 5);
  assert.equal(DEFENDER_FIRE_COOLDOWN_MS, 260);
  assert.equal(
    canDefenderFire({
      activeShots: 4,
      aligned: true,
      nextShotAtMs: 260,
      nowMs: 260,
      pathBlocked: false,
    }),
    true,
  );
  assert.equal(
    canDefenderFire({
      activeShots: 5,
      aligned: true,
      nextShotAtMs: 260,
      nowMs: 900,
      pathBlocked: false,
    }),
    false,
  );
  assert.equal(
    canDefenderFire({
      activeShots: 1,
      aligned: true,
      nextShotAtMs: 260,
      nowMs: 900,
      pathBlocked: true,
    }),
    false,
  );
});

test("the defender fires at any clear alien crossing its gun line", () => {
  const opportunity = chooseDefenderFiringOpportunity(
    [
      { id: "strategic-but-distant", pathBlocked: false, predictedX: 170, targetY: 260 },
      { id: "clear-upper", pathBlocked: false, predictedX: 99, targetY: 170 },
      { id: "clear-lower", pathBlocked: false, predictedX: 104, targetY: 240 },
      { id: "shielded", pathBlocked: true, predictedX: 100, targetY: 300 },
    ],
    100,
  );

  assert.equal(opportunity?.id, "clear-lower");
  assert.equal(
    chooseDefenderFiringOpportunity(
      [
        { pathBlocked: false, predictedX: 111, targetY: 240 },
        { pathBlocked: true, predictedX: 100, targetY: 300 },
      ],
      100,
    ),
    null,
  );
});

test("the defender has three lives and respawns after non-final hits", () => {
  assert.equal(DEFENDER_STARTING_LIVES, 3);
  assert.equal(DEFENDER_RESPAWN_MS, 900);
  assert.deepEqual(resolveDefenderHit(3), {
    defeated: false,
    remainingLives: 2,
  });
  assert.deepEqual(resolveDefenderHit(2), {
    defeated: false,
    remainingLives: 1,
  });
  assert.deepEqual(resolveDefenderHit(1), {
    defeated: true,
    remainingLives: 0,
  });
});

test("the defender preserves shelters that block its vertical firing line", () => {
  const shelterBlocks = [
    { active: true, x: 100, y: 450 },
    { active: false, x: 140, y: 450 },
  ];
  assert.equal(
    isVerticalShotPathBlocked(shelterBlocks, 100, 502, 220, 5),
    true,
  );
  assert.equal(
    isVerticalShotPathBlocked(shelterBlocks, 112, 502, 220, 5),
    false,
  );
  assert.equal(
    isVerticalShotPathBlocked(shelterBlocks, 140, 502, 220, 5),
    false,
  );
  assert.equal(
    isVerticalShotPathBlocked(
      [{ active: true, x: 100, y: 520 }],
      100,
      502,
      220,
      5,
    ),
    false,
  );
});

test("the defender selects the opposite leading edge after finishing one", () => {
  const formation = Array.from({ length: 8 }, (_, column) => ({
    column: column + 1,
    row: 4,
  }));
  const target = chooseDefenderTarget(
    formation,
    {
      edgeSide: "left",
      objective: "edge",
      targetColumn: 0,
      targetRow: null,
    },
    8,
    false,
    1,
  );
  assert.deepEqual(target.target, { column: 8, row: 4 });
});

test("brawl encounters escalate from one fighter to eight and end in a boss", () => {
  assert.deepEqual(
    BRAWL_ENCOUNTERS.map((encounter) => encounter.archetypes.length),
    [1, 2, 3, 4, 6, 8, 1],
  );
  assert.equal(BRAWL_ENCOUNTERS.at(-1)?.archetypes[0], "boss");
  assert.ok(
    BRAWL_ENCOUNTERS.every(
      (encounter) => encounter.archetypes.length <= BRAWL_MAX_ENEMIES,
    ),
  );
  assert.equal(BRAWL_BOSS_MAX_HEALTH, 220);

  const eightFighterLayout = getBrawlSpawnLayout(5, 2_450);
  assert.equal(eightFighterLayout.length, BRAWL_MAX_ENEMIES);
  assert.deepEqual(
    eightFighterLayout.map((fighter) => fighter.slot),
    [0, 1, 2, 3, 4, 5, 6, 7],
  );
  assert.deepEqual(
    eightFighterLayout.map((fighter) => fighter.entrySide),
    ["right", "left", "right", "left", "right", "left", "right", "left"],
  );
  assert.deepEqual(
    eightFighterLayout.map((fighter) => fighter.delayMs),
    [0, 480, 960, 1_440, 240, 720, 1_200, 1_680],
  );
  const arrivalOrder = [...eightFighterLayout].sort(
    (left, right) => left.delayMs - right.delayMs,
  );
  assert.deepEqual(
    arrivalOrder.map((fighter) => fighter.slot),
    [0, 4, 1, 5, 2, 6, 3, 7],
  );
  assert.deepEqual(
    arrivalOrder.slice(1).map((fighter, index) =>
      fighter.delayMs - arrivalOrder[index].delayMs
    ),
    Array(7).fill(240),
  );
  for (let left = 0; left < eightFighterLayout.length; left += 1) {
    for (let right = left + 1; right < eightFighterLayout.length; right += 1) {
      const first = eightFighterLayout[left];
      const second = eightFighterLayout[right];
      assert.ok(
        Math.hypot(first.x - second.x, first.y - second.y) > 50,
        `spawn slots ${first.slot} and ${second.slot} must not overlap`,
      );
    }
  }
});

test("a selected brawl entrant walks fully on screen before accepting control", () => {
  assert.equal(getBrawlEntryMoveX(925, 900, "left"), 1);
  assert.equal(getBrawlEntryMoveX(952, 900, "left"), 0);
  assert.equal(getBrawlEntryMoveX(1_390, 900, "right"), -1);
  assert.equal(getBrawlEntryMoveX(1_360, 900, "right"), 0);
  assert.equal(getBrawlEntryMoveX(925, 900, "right"), 0);
});

test("the brawl attack button resolves combos, range, weapons and airborne moves", () => {
  const baseContext = {
    airborne: false,
    archetype: "striker",
    comboAvailable: false,
    comboStep: 0,
    descending: false,
    movingTowardTarget: false,
    targetDistance: 30,
    targetStunned: false,
  };
  assert.equal(resolveBrawlContextAttack(baseContext), "jab");
  assert.equal(
    resolveBrawlContextAttack({
      ...baseContext,
      comboAvailable: true,
      comboStep: 1,
    }),
    "combo-cross",
  );
  assert.equal(
    resolveBrawlContextAttack({
      ...baseContext,
      comboAvailable: true,
      comboStep: 2,
    }),
    "finisher-kick",
  );
  assert.equal(
    resolveBrawlContextAttack({ ...baseContext, airborne: true }),
    "rising-strike",
  );
  assert.equal(
    resolveBrawlContextAttack({
      ...baseContext,
      airborne: true,
      descending: true,
    }),
    "air-kick",
  );
  assert.equal(
    resolveBrawlContextAttack({ ...baseContext, archetype: "enforcer" }),
    "heavy-hook",
  );
  assert.equal(
    resolveBrawlContextAttack({
      ...baseContext,
      archetype: "boss",
      movingTowardTarget: true,
      targetDistance: 90,
    }),
    "boss-charge",
  );
  assert.equal(
    resolveBrawlContextAttack({
      ...baseContext,
      airborne: true,
      archetype: "boss",
    }),
    "boss-rising-strike",
  );
  assert.equal(
    resolveBrawlContextAttack({
      ...baseContext,
      airborne: true,
      archetype: "boss",
      descending: true,
    }),
    "boss-air-drop",
  );
});

test("brawl attacks require facing, range, depth and compatible height", () => {
  const attack = getBrawlAttackSpec("jab");
  const attacker = { facing: 1, x: 100, y: 410, z: 0 };
  assert.equal(
    isBrawlAttackHit({
      attacker,
      attack,
      target: { x: 142, y: 420, z: 0 },
    }),
    true,
  );
  assert.equal(
    isBrawlAttackHit({
      attacker,
      attack,
      target: { x: 58, y: 420, z: 0 },
    }),
    false,
  );
  assert.equal(
    isBrawlAttackHit({
      attacker,
      attack,
      target: { x: 142, y: 460, z: 0 },
    }),
    false,
  );
  assert.equal(
    isBrawlAttackHit({
      attacker,
      attack,
      target: { x: 142, y: 420, z: 40 },
    }),
    false,
  );
});

test("the courier cannot be hit while knocked down", () => {
  assert.equal(
    canBrawlTargetReceiveHit({ role: "hero", state: "knockdown" }),
    false,
  );
  assert.equal(
    canBrawlTargetReceiveHit({ role: "hero", state: "hit" }),
    true,
  );
  assert.equal(
    canBrawlTargetReceiveHit({ role: "enemy", state: "knockdown" }),
    true,
  );
  assert.equal(
    canBrawlTargetReceiveHit({ role: "hero", state: "dead" }),
    false,
  );
});

test("brawl fighter selection skips empty and defeated slots in either direction", () => {
  const activeSlots = [true, false, false, true, false, false, true, false];
  assert.equal(getNextBrawlSlot(activeSlots, 0, 1), 3);
  assert.equal(getNextBrawlSlot(activeSlots, 3, 1), 6);
  assert.equal(getNextBrawlSlot(activeSlots, 0, -1), 6);
  assert.equal(getNextBrawlSlot(Array(8).fill(false), 0, 1), -1);
});

test("the courier AI advances when safe and searches ahead when surrounded", () => {
  const laneCenter = (BRAWL_LANE_TOP + BRAWL_LANE_BOTTOM) / 2;
  const hero = {
    airborne: false,
    comboStep: 0,
    hp: BRAWL_HERO_MAX_HEALTH,
    x: 500,
    y: laneCenter,
  };
  assert.equal(
    chooseBrawlHeroIntent({ enemies: [], gateX: 800, hero }).label,
    "ADVANCE",
  );

  const plan = planBrawlHeroAction({
    enemies: [
      {
        action: "attack",
        attackActiveInMs: 40,
        attackDamage: 20,
        attackDepth: 30,
        attackRange: 65,
        facing: -1,
        hp: 50,
        id: 1,
        selected: true,
        vx: 0,
        vy: 0,
        x: 545,
        y: laneCenter,
      },
      {
        action: "walk",
        attackActiveInMs: Number.POSITIVE_INFINITY,
        attackDamage: 12,
        attackDepth: 24,
        attackRange: 50,
        facing: 1,
        hp: 40,
        id: 2,
        selected: false,
        vx: 0,
        vy: 0,
        x: 455,
        y: laneCenter,
      },
    ],
    gateX: 800,
    hero,
  });
  assert.equal(BRAWL_AI_LOOKAHEAD_STEPS, 3);
  assert.equal(plan.intent.label, "FLYING KICK");
  assert.ok(plan.alternatives.length >= 2);
  assert.ok(plan.alternatives[0].score >= plan.alternatives[1].score);
});

test("the courier AI ignores offensive pressure from disabled fighters", () => {
  const hero = {
    airborne: false,
    comboStep: 0,
    hp: BRAWL_HERO_MAX_HEALTH,
    x: 500,
    y: 371,
  };
  const threat = {
    action: "hit",
    attackActiveInMs: 0,
    attackDamage: 80,
    attackDepth: 30,
    attackRange: 65,
    facing: -1,
    hp: 38,
    id: 1,
    selected: true,
    vx: 0,
    vy: 0,
    x: 545,
    y: 371,
  };

  for (const action of ["hit", "knockdown"]) {
    const damagingPlan = planBrawlHeroAction({
      enemies: [{ ...threat, action }],
      gateX: 800,
      hero,
    });
    const harmlessPlan = planBrawlHeroAction({
      enemies: [{ ...threat, action, attackDamage: 0 }],
      gateX: 800,
      hero,
    });
    assert.deepEqual(damagingPlan, harmlessPlan);
  }
});

test("the courier AI does not dodge an imminent attack aimed away from it", () => {
  const hero = {
    airborne: false,
    comboStep: 0,
    hp: BRAWL_HERO_MAX_HEALTH,
    x: 500,
    y: 371,
  };
  const threat = {
    action: "attack",
    attackActiveInMs: 40,
    attackDamage: 30,
    attackDepth: 30,
    attackRange: 65,
    facing: -1,
    hp: 50,
    id: 1,
    selected: true,
    vx: 0,
    vy: 0,
    x: 545,
    y: 371,
  };
  const facingPlan = planBrawlHeroAction({
    enemies: [threat],
    gateX: 800,
    hero,
  });
  const facingAwayPlan = planBrawlHeroAction({
    enemies: [{ ...threat, facing: 1 }],
    gateX: 800,
    hero,
  });

  assert.equal(facingPlan.intent.label, "FLYING KICK");
  assert.equal(facingAwayPlan.intent.label, "STRIKE");
  assert.equal(facingAwayPlan.intent.jump, false);
});

test("the courier planning model preserves real jump-attack inertia", () => {
  assert.equal(
    getBrawlPlanningMovementScale({
      attack: true,
      jump: true,
      label: "FLYING KICK",
      moveX: 1,
      moveY: 0,
    }),
    0.82,
  );
  assert.equal(
    getBrawlPlanningMovementScale({
      attack: true,
      jump: false,
      label: "STRIKE",
      moveX: 0,
      moveY: 0,
    }),
    0.34,
  );
});

test("the courier continues ground combos against one passive rival", () => {
  const enemy = {
    action: "idle",
    attackActiveInMs: Number.POSITIVE_INFINITY,
    attackDamage: 13,
    attackDepth: 25,
    attackRange: 72,
    facing: -1,
    hp: 38,
    id: 1,
    selected: true,
    vx: 0,
    vy: 0,
    x: 544,
    y: 371,
  };
  const hero = {
    airborne: false,
    comboStep: 0,
    hp: BRAWL_HERO_MAX_HEALTH,
    x: 500,
    y: 371,
  };
  const groundPlan = planBrawlHeroAction({
    enemies: [enemy],
    gateX: 540,
    hero,
  });
  const finisherPlan = planBrawlHeroAction({
    enemies: [enemy],
    gateX: 540,
    hero: { ...hero, comboStep: 2 },
  });
  const airbornePlan = planBrawlHeroAction({
    enemies: [enemy],
    gateX: 540,
    hero: { ...hero, airborne: true },
  });

  assert.equal(groundPlan.intent.label, "STRIKE");
  assert.equal(groundPlan.intent.jump, false);
  assert.equal(finisherPlan.intent.label, "STRIKE");
  assert.ok(finisherPlan.alternatives[0].score > groundPlan.alternatives[0].score);
  assert.equal(airbornePlan.intent.label, "FLYING KICK");
});

test("the courier AI aligns depth before crediting a flying kick", () => {
  const threat = {
    action: "idle",
    attackActiveInMs: Number.POSITIVE_INFINITY,
    attackDamage: 13,
    attackDepth: 25,
    attackRange: 72,
    facing: -1,
    hp: 38,
    id: 1,
    selected: true,
    vx: 0,
    vy: 0,
    x: 556,
    y: 313,
  };
  const hero = {
    airborne: false,
    comboStep: 0,
    hp: BRAWL_HERO_MAX_HEALTH,
    x: 540,
    y: 371,
  };

  const outOfDepthPlan = planBrawlHeroAction({
    enemies: [threat],
    gateX: 540,
    hero,
  });
  assert.equal(outOfDepthPlan.intent.label, "SIDESTEP HIGH");
  assert.equal(outOfDepthPlan.intent.attack, false);
  assert.equal(outOfDepthPlan.intent.moveY, -1);

  const alignedPlan = planBrawlHeroAction({
    enemies: [threat],
    gateX: 540,
    hero: { ...hero, y: 343 },
  });
  assert.equal(alignedPlan.intent.label, "FLYING KICK");
});

test("the courier AI aligns with a live enemy instead of advancing into a closed gate", () => {
  const plan = planBrawlHeroAction({
    enemies: [
      {
        action: "idle",
        attackActiveInMs: Number.POSITIVE_INFINITY,
        attackDamage: 13,
        attackDepth: 25,
        attackRange: 72,
        facing: -1,
        hp: 38,
        id: 1,
        selected: true,
        vx: 0,
        vy: 0,
        x: 555.5,
        y: 313,
      },
    ],
    gateX: 540,
    hero: {
      airborne: false,
      comboStep: 0,
      hp: BRAWL_HERO_MAX_HEALTH,
      x: 540,
      y: 388.1,
    },
  });

  assert.equal(plan.intent.label, "SIDESTEP HIGH");
  assert.equal(plan.intent.attack, false);
  assert.equal(plan.intent.moveY, -1);
});

test("the courier AI retreats toward a live enemy stranded behind the combat gate", () => {
  const threat = {
    action: "idle",
    attackActiveInMs: Number.POSITIVE_INFINITY,
    attackDamage: 13,
    attackDepth: 25,
    attackRange: 72,
    facing: 1,
    hp: 38,
    id: 2,
    selected: true,
    vx: 0,
    vy: 0,
    x: 770.2,
    y: 347,
  };
  let hero = {
    airborne: false,
    comboStep: 0,
    hp: BRAWL_HERO_MAX_HEALTH,
    x: 963,
    y: 375.6,
  };
  const firstPlan = planBrawlHeroAction({
    enemies: [threat],
    gateX: 963,
    hero,
  });
  assert.equal(firstPlan.intent.label, "RETREAT");
  assert.equal(firstPlan.intent.moveX, -1);

  let attackReached = false;
  for (let decision = 0; decision < 30; decision += 1) {
    const plan = planBrawlHeroAction({
      enemies: [threat],
      gateX: 963,
      hero,
    });
    if (plan.intent.attack) {
      attackReached = true;
      break;
    }
    const diagonalScale =
      plan.intent.moveX !== 0 && plan.intent.moveY !== 0 ? 0.72 : 1;
    const decisionSeconds = BRAWL_AI_DECISION_MS / 1_000;
    hero = {
      ...hero,
      x: Math.max(
        20,
        Math.min(
          963,
          hero.x +
            plan.intent.moveX *
              BRAWL_HERO_SPEED *
              decisionSeconds *
              diagonalScale,
        ),
      ),
      y: Math.max(
        BRAWL_LANE_TOP,
        Math.min(
          BRAWL_LANE_BOTTOM,
          hero.y +
            plan.intent.moveY *
              BRAWL_HERO_SPEED *
              decisionSeconds *
              diagonalScale,
        ),
      ),
    };
  }

  assert.equal(attackReached, true);
  assert.ok(
    Math.abs(hero.x - threat.x) <= getBrawlAttackSpec("long-kick").range,
  );
});

test("the courier AI does not know which fighter the player selected", () => {
  const laneCenter = (BRAWL_LANE_TOP + BRAWL_LANE_BOTTOM) / 2;
  const hero = {
    airborne: false,
    comboStep: 0,
    hp: BRAWL_HERO_MAX_HEALTH,
    x: 500,
    y: laneCenter,
  };
  const threat = {
    action: "walk",
    attackActiveInMs: Number.POSITIVE_INFINITY,
    attackDamage: 14,
    attackDepth: 26,
    attackRange: 55,
    facing: -1,
    hp: 50,
    id: 1,
    selected: false,
    vx: -20,
    vy: 0,
    x: 552,
    y: laneCenter,
  };
  const unselectedPlan = planBrawlHeroAction({
    enemies: [threat],
    gateX: 800,
    hero,
  });
  const selectedPlan = planBrawlHeroAction({
    enemies: [{ ...threat, selected: true }],
    gateX: 800,
    hero,
  });
  assert.equal(selectedPlan.intent.label, unselectedPlan.intent.label);
  assert.deepEqual(selectedPlan.alternatives, unselectedPlan.alternatives);
});

test("brawl progress spans the complete scrolling district", () => {
  assert.equal(getBrawlProgress(92), 0);
  assert.equal(getBrawlProgress(BRAWL_WORLD_LENGTH), 1);
});

test("pending brawl entrants stay beyond the moving camera edge", () => {
  assert.equal(getBrawlPendingEntryX(600, 100, 24, 506), 630);
  assert.equal(getBrawlPendingEntryX(700, 100, 24, 506), 700);
  assert.equal(getBrawlPendingEntryX(700, 240, 24, 506), 770);
  assert.equal(getBrawlPendingEntryX(700, 240, 24, 506, "left"), 216);
});

test("the brawl camera advances but never follows a retreat backward", () => {
  const advancedCameraX = advanceBrawlCameraX(400, 900);
  assert.ok(advancedCameraX > 400);
  assert.ok(advancedCameraX < 900);
  assert.equal(advanceBrawlCameraX(advancedCameraX, 250), advancedCameraX);
  assert.equal(getBrawlHeroMinimumX(advancedCameraX), advancedCameraX + 34);
});

test("an active brawl arena keeps its exit inside the locked viewport", () => {
  assert.equal(getBrawlCombatGateX(1_410, 916, 512), 1_394);
  assert.equal(getBrawlCombatGateX(980, 710, 512), 980);
});

test("shelter impacts erode inward from either firing direction", () => {
  assert.deepEqual(getShelterDamageCells(5, 1, "down"), [
    { column: 5, row: 1 },
    { column: 4, row: 1 },
    { column: 6, row: 1 },
    { column: 5, row: 2 },
  ]);
  assert.deepEqual(getShelterDamageCells(5, 4, "up"), [
    { column: 5, row: 4 },
    { column: 4, row: 4 },
    { column: 6, row: 4 },
    { column: 5, row: 3 },
  ]);
});

test("the house opens automatically only when every ghost is jailed", () => {
  assert.equal(
    shouldAutoReleaseGhosts([
      { jailed: true },
      { jailed: true },
      { jailed: true },
      { jailed: true },
    ]),
    true,
  );
  assert.equal(
    shouldAutoReleaseGhosts([
      { jailed: true },
      { jailed: true },
      { jailed: false },
      { jailed: true },
    ]),
    false,
  );
});

test("an explicit command may reverse a ghost", () => {
  const decision = decideGhostSequenceMove(
    { x: 11, y: 11, direction: "right" },
    ["left", "up"],
  );
  assert.equal(decision.direction, "left");
  assert.equal(decision.obeyedCommand, true);
  assert.deepEqual(decision.remainingSequence, ["up"]);
});

test("an impossible first direction stays at the front of its sequence", () => {
  const decision = decideGhostSequenceMove(
    { x: 11, y: 11, direction: "right" },
    ["down", "left"],
  );
  assert.equal(decision.direction, "right");
  assert.equal(decision.obeyedCommand, false);
  assert.deepEqual(decision.remainingSequence, ["down", "left"]);
});

test("ghosts reverse only at a dead end", () => {
  let checkedDeadEnd = false;

  for (let y = 0; y < MAZE.length; y += 1) {
    for (let x = 0; x < MAZE[0].length; x += 1) {
      const available = getAvailableDirections(x, y);
      if (available.length !== 1) continue;
      const exit = available[0];
      const incoming = OPPOSITE[exit];
      const decision = decideGhostMove({ x, y, direction: incoming }, null);
      assert.equal(decision.direction, exit);
      checkedDeadEnd = true;
    }
  }

  assert.equal(checkedDeadEnd, true);
});

test("the house and its gate are closed to normal maze movement", () => {
  assert.equal(getNeighbor(11, 11, "down"), null);
  assert.equal(getNeighbor(10, 12, "down"), null);
  assert.equal(getNeighbor(12, 12, "down"), null);
});

test("powered PAC-AI hunts a nearby ghost when there is enough time", () => {
  const direction = planRunnerMove({
    runner: { x: 11, y: 3, direction: "left" },
    ghosts: [{ x: 15, y: 3, direction: "left", progress: 0 }],
    pellets: new Set([keyFor(1, 21)]),
    runnerSpeed: 4.15,
    ghostSpeed: 3.85,
    powerStepsRemaining: 30,
  });

  assert.equal(direction, "right");
});

test("PAC-AI clears the maze without help from uncommanded ghosts", () => {
  const random = seededRandom(1);
  const pellets = new Set();
  const visits = new Map([[keyFor(runnerStart.x, runnerStart.y), 1]]);
  let ghosts = structuredClone(ghostStarts);
  let runner = { ...runnerStart };
  let ghostProgress = 0;
  let stepsSincePellet = 0;
  let caught = false;

  for (let y = 0; y < MAZE.length; y += 1) {
    for (let x = 0; x < MAZE[0].length; x += 1) {
      if (MAZE[y][x] === "." || MAZE[y][x] === "o") {
        pellets.add(keyFor(x, y));
      }
    }
  }
  for (const spawn of [runner, ...ghosts]) {
    pellets.delete(keyFor(spawn.x, spawn.y));
  }

  for (let step = 0; step < 1_400 && pellets.size > 0 && !caught; step += 1) {
    const direction = planRunnerMove({
      runner: { ...runner, progress: 0 },
      ghosts: ghosts.map((ghost) => ({ ...ghost, progress: ghostProgress })),
      pellets,
      runnerSpeed: 4.15,
      ghostSpeed: 3.85,
      visitCounts: visits,
      stepsSincePellet,
    });
    const previousRunner = { ...runner };
    const previousGhosts = structuredClone(ghosts);
    runner = { ...getNeighbor(runner.x, runner.y, direction), direction };

    const runnerKey = keyFor(runner.x, runner.y);
    visits.set(runnerKey, (visits.get(runnerKey) ?? 0) + 1);
    stepsSincePellet += 1;
    if (pellets.delete(runnerKey)) stepsSincePellet = 0;

    ghostProgress += 3.85 / 4.15;
    if (ghostProgress >= 1) {
      ghostProgress -= 1;
      ghosts = ghosts.map((ghost) => {
        const ghostDirection = decideGhostMove(ghost, null, random).direction;
        return {
          ...getNeighbor(ghost.x, ghost.y, ghostDirection),
          direction: ghostDirection,
        };
      });
    }

    caught = ghosts.some(
      (ghost, index) =>
        (ghost.x === runner.x && ghost.y === runner.y) ||
        (previousGhosts[index].x === runner.x &&
          previousGhosts[index].y === runner.y &&
          ghost.x === previousRunner.x &&
          ghost.y === previousRunner.y),
    );
  }

  assert.equal(caught, false);
  assert.equal(pellets.size, 0);
});
