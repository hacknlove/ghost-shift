export const CLIMB_PROJECTILE_CAP = 5;
export const CLIMB_PROJECTILE_COOLDOWN_MS = 2_000;
export const CLIMB_NPC_STARTING_LIVES = 3;
export const CLIMB_NPC_SPEED = 66;
export const CLIMB_NPC_CLIMB_SPEED = 54;
export const CLIMB_NPC_JUMP_VELOCITY = -154;
export const CLIMB_NPC_JUMP_GRAVITY = 430;
export const CLIMB_AI_REPLAN_MS = 520;
export const CLIMB_PROJECTILE_GRAVITY = 390;
export const CLIMB_PROJECTILE_MAX_ROLL_SPEED = 78;
export const CLIMB_MIN_SHOT_SPEED = 190;
export const CLIMB_MAX_SHOT_SPEED = 520;
export const CLIMB_AIM_MIN_DEGREES = 45;
export const CLIMB_AIM_MAX_DEGREES = 135;
export const CLIMB_DRAG_MAX_DISTANCE = 110;
export const CLIMB_DRAG_MIN_DISTANCE = 12;
export const CLIMB_DRAG_MIN_BACKTRACK = 8;
export const CLIMB_DODGE_LOOKAHEAD_SECONDS = 1.8;
export const CLIMB_GORILLA_X = 106;
export const CLIMB_DRAG_POINT = { x: 80, y: 61 } as const;
export const CLIMB_LAUNCH_POINT = { x: 177, y: 60 } as const;

export type ClimbControlStage = "aim" | "power" | "ready";

export type ClimbPoint = {
  x: number;
  y: number;
};

export type ClimbPlatform = {
  id: number;
  leftX: number;
  leftY: number;
  rightX: number;
  rightY: number;
};

export type ClimbLadder = {
  complete: boolean;
  from: number;
  id: string;
  to: number;
  x: number;
};

export type ClimbHazard = ClimbPoint & {
  platformIndex: number | null;
  vx: number;
  vy: number;
};

export type ClimbDodgeDecision = {
  action: "jump" | "replan" | "retreat" | "none";
  direction: -1 | 0 | 1;
  threatDistance: number;
};

export type ClimbDragThrow = {
  angle: number;
  powerRatio: number;
  pullDistance: number;
  valid: boolean;
};

export const CLIMB_PLATFORMS = [
  { id: 0, leftX: 28, leftY: 507, rightX: 478, rightY: 493 },
  { id: 1, leftX: 28, leftY: 410, rightX: 478, rightY: 424 },
  { id: 2, leftX: 28, leftY: 343, rightX: 478, rightY: 329 },
  { id: 3, leftX: 28, leftY: 246, rightX: 478, rightY: 260 },
  { id: 4, leftX: 28, leftY: 179, rightX: 478, rightY: 165 },
  { id: 5, leftX: 40, leftY: 112, rightX: 278, rightY: 119 },
] as const satisfies readonly ClimbPlatform[];

export const CLIMB_LADDERS = [
  { id: "0-left", from: 0, to: 1, x: 126, complete: true },
  { id: "0-broken", from: 0, to: 1, x: 268, complete: false },
  { id: "0-right", from: 0, to: 1, x: 412, complete: true },
  { id: "1-left", from: 1, to: 2, x: 76, complete: true },
  { id: "1-mid", from: 1, to: 2, x: 332, complete: true },
  { id: "1-broken", from: 1, to: 2, x: 432, complete: false },
  { id: "2-broken", from: 2, to: 3, x: 84, complete: false },
  { id: "2-mid", from: 2, to: 3, x: 190, complete: true },
  { id: "2-right", from: 2, to: 3, x: 428, complete: true },
  { id: "3-left", from: 3, to: 4, x: 90, complete: true },
  { id: "3-mid", from: 3, to: 4, x: 318, complete: true },
  { id: "3-broken", from: 3, to: 4, x: 432, complete: false },
  { id: "4-broken", from: 4, to: 5, x: 70, complete: false },
  { id: "4-left", from: 4, to: 5, x: 132, complete: true },
  { id: "4-right", from: 4, to: 5, x: 236, complete: true },
] as const satisfies readonly ClimbLadder[];

export function getClimbAimDisplayDegrees(angleRadians: number) {
  return ((((angleRadians * 180) / Math.PI + 90) % 360) + 360) % 360;
}

export function getClimbDragThrow({
  currentX,
  currentY,
  startX,
  startY,
}: {
  currentX: number;
  currentY: number;
  startX: number;
  startY: number;
}): ClimbDragThrow {
  const pullX = startX - currentX;
  const pullY = startY - currentY;
  const pullDistance = Math.hypot(pullX, pullY);
  const minimumAngle = ((CLIMB_AIM_MIN_DEGREES - 90) * Math.PI) / 180;
  const maximumAngle = ((CLIMB_AIM_MAX_DEGREES - 90) * Math.PI) / 180;
  const rawAngle = Math.atan2(pullY, Math.max(0.001, pullX));
  return {
    angle: Math.max(minimumAngle, Math.min(maximumAngle, rawAngle)),
    powerRatio: Math.max(
      0,
      Math.min(1, pullDistance / CLIMB_DRAG_MAX_DISTANCE),
    ),
    pullDistance,
    valid:
      pullX >= CLIMB_DRAG_MIN_BACKTRACK &&
      pullDistance >= CLIMB_DRAG_MIN_DISTANCE,
  };
}

export function getClimbShotVelocity(
  angleRadians: number,
  powerRatio: number,
) {
  const normalizedPower = Math.max(0, Math.min(1, powerRatio));
  const speed =
    CLIMB_MIN_SHOT_SPEED +
    (CLIMB_MAX_SHOT_SPEED - CLIMB_MIN_SHOT_SPEED) * normalizedPower;
  return {
    speed,
    vx: Math.cos(angleRadians) * speed,
    vy: Math.sin(angleRadians) * speed,
  };
}

export function getClimbCooldownRemainingMs(
  elapsedMs: number,
  lastProjectileAtMs: number,
) {
  return Math.max(
    0,
    CLIMB_PROJECTILE_COOLDOWN_MS - (elapsedMs - lastProjectileAtMs),
  );
}

export function canFireClimbProjectile(
  activeProjectiles: number,
  elapsedMs = 0,
  lastProjectileAtMs = -CLIMB_PROJECTILE_COOLDOWN_MS,
) {
  return (
    activeProjectiles < CLIMB_PROJECTILE_CAP &&
    getClimbCooldownRemainingMs(elapsedMs, lastProjectileAtMs) === 0
  );
}

export function getClimbPlatformY(platformIndex: number, x: number) {
  const platform = CLIMB_PLATFORMS[platformIndex];
  if (!platform) return Number.NaN;
  const ratio = Math.max(
    0,
    Math.min(1, (x - platform.leftX) / (platform.rightX - platform.leftX)),
  );
  return platform.leftY + (platform.rightY - platform.leftY) * ratio;
}

export function getClimbDownhillDirection(platformIndex: number): -1 | 1 {
  const platform = CLIMB_PLATFORMS[platformIndex];
  if (!platform) return 1;
  return platform.rightY > platform.leftY ? 1 : -1;
}

export function getClimbProjectileRollVelocity(
  currentVelocityX: number,
  platformIndex: number,
) {
  const rollDirection = getClimbDownhillDirection(platformIndex);
  const steeredVelocity = currentVelocityX * 0.08 + rollDirection * 60;
  return Math.max(
    -CLIMB_PROJECTILE_MAX_ROLL_SPEED,
    Math.min(CLIMB_PROJECTILE_MAX_ROLL_SPEED, steeredVelocity),
  );
}

export function getClimbLaddersFromPlatform(
  platformIndex: number,
  includeBroken = false,
) {
  return CLIMB_LADDERS.filter(
    (ladder) =>
      ladder.from === platformIndex && (includeBroken || ladder.complete),
  );
}

function getHazardPathPenalty(
  x: number,
  ladder: ClimbLadder,
  hazard: ClimbHazard,
) {
  if (hazard.platformIndex !== ladder.from) return 0;
  const travelTime = Math.abs(ladder.x - x) / CLIMB_NPC_SPEED;
  const sampleCount = Math.max(4, Math.ceil(travelTime * 12));
  let closestPathDistance = Number.POSITIVE_INFINITY;
  for (let sample = 0; sample <= sampleCount; sample += 1) {
    const progress = sample / sampleCount;
    const time = travelTime * progress;
    const climberX = x + (ladder.x - x) * progress;
    const hazardX = hazard.x + hazard.vx * time;
    closestPathDistance = Math.min(
      closestPathDistance,
      Math.abs(hazardX - climberX),
    );
  }

  const distanceFromClimber = Math.abs(hazard.x - x);
  const approaching = (hazard.x - x) * hazard.vx < 0;
  let penalty = 0;

  if (closestPathDistance < 38) {
    penalty += 320 + (38 - closestPathDistance) * 12;
  }
  if (approaching) {
    penalty += Math.max(0, 190 - distanceFromClimber) * 1.4;
  }
  const projectedAtArrival = hazard.x + hazard.vx * travelTime;
  penalty += Math.max(0, 72 - Math.abs(projectedAtArrival - ladder.x)) * 2;
  return penalty;
}

function getClimbRemainingRouteDistance(platformIndex: number, x: number) {
  const finalPlatformIndex = CLIMB_PLATFORMS.length - 1;
  if (platformIndex >= finalPlatformIndex) {
    return Math.abs(CLIMB_GORILLA_X - x);
  }
  const ladders = getClimbLaddersFromPlatform(platformIndex);
  if (ladders.length === 0) return 0;
  return Math.min(
    ...ladders.map(
      (ladder) =>
        Math.abs(ladder.x - x) +
        getClimbRemainingRouteDistance(ladder.to, ladder.x),
    ),
  );
}

export function scoreClimbLadder({
  hazards,
  ladder,
  x,
}: {
  hazards: readonly ClimbHazard[];
  ladder: ClimbLadder;
  x: number;
}) {
  let score = Math.abs(ladder.x - x);
  score += getClimbRemainingRouteDistance(ladder.to, ladder.x) * 0.24;

  for (const hazard of hazards) {
    score += getHazardPathPenalty(x, ladder, hazard);
    if (hazard.platformIndex === ladder.to) {
      score += Math.max(0, 105 - Math.abs(hazard.x - ladder.x)) * 1.1;
    }
    if (
      hazard.platformIndex === null &&
      Math.abs(hazard.x - ladder.x) < 58
    ) {
      score += Math.max(0, 82 - Math.abs(hazard.y - getClimbPlatformY(ladder.to, ladder.x)));
    }
  }

  return score;
}

export function chooseClimbLadder({
  currentLadderId,
  hazards,
  platformIndex,
  x,
}: {
  currentLadderId?: string | null;
  hazards: readonly ClimbHazard[];
  platformIndex: number;
  x: number;
}) {
  const candidates = getClimbLaddersFromPlatform(platformIndex);
  const best = candidates.reduce<ClimbLadder | null>((best, candidate) => {
    if (!best) return candidate;
    const candidateScore = scoreClimbLadder({ hazards, ladder: candidate, x });
    const bestScore = scoreClimbLadder({ hazards, ladder: best, x });
    if (candidateScore !== bestScore) {
      return candidateScore < bestScore ? candidate : best;
    }
    return Math.abs(candidate.x - CLIMB_GORILLA_X) <
      Math.abs(best.x - CLIMB_GORILLA_X)
      ? candidate
      : best;
  }, null);

  const current = candidates.find((ladder) => ladder.id === currentLadderId);
  if (!best || !current || current.id === best.id) return best;
  const currentScore = scoreClimbLadder({ hazards, ladder: current, x });
  const bestScore = scoreClimbLadder({ hazards, ladder: best, x });
  const switchThreshold = Math.abs(current.x - x) < 52 ? 105 : 42;
  return currentScore <= bestScore + switchThreshold ? current : best;
}

export function canClimberEnterLadder({
  jumping,
  ladder,
  platformIndex,
  retreating,
  tolerance = 2,
  x,
}: {
  jumping: boolean;
  ladder: ClimbLadder | null | undefined;
  platformIndex: number;
  retreating: boolean;
  tolerance?: number;
  x: number;
}) {
  return Boolean(
    ladder?.complete &&
      ladder.from === platformIndex &&
      !jumping &&
      !retreating &&
      Math.abs(x - ladder.x) <= tolerance,
  );
}

export function getClimbHazardClosestApproach({
  hazard,
  horizonSeconds = CLIMB_DODGE_LOOKAHEAD_SECONDS,
  x,
  y,
}: {
  hazard: ClimbHazard;
  horizonSeconds?: number;
  x: number;
  y: number;
}) {
  const sampleCount = 24;
  let distance = Number.POSITIVE_INFINITY;
  let timeSeconds = 0;

  for (let sample = 0; sample <= sampleCount; sample += 1) {
    const time = (horizonSeconds * sample) / sampleCount;
    const hazardX = hazard.x + hazard.vx * time;
    const hazardY =
      hazard.platformIndex === null
        ? hazard.y +
          hazard.vy * time +
          0.5 * CLIMB_PROJECTILE_GRAVITY * time * time
        : getClimbPlatformY(hazard.platformIndex, hazardX) - 9;
    const sampleDistance = Math.hypot(hazardX - x, hazardY - y);
    if (sampleDistance < distance) {
      distance = sampleDistance;
      timeSeconds = time;
    }
  }

  return { distance, timeSeconds };
}

export function getClimbSafeRetreatDirection({
  hazardX,
  platformIndex,
  x,
}: {
  hazardX: number;
  platformIndex: number;
  x: number;
}): -1 | 1 {
  const preferred = hazardX >= x ? -1 : 1;
  const platform = CLIMB_PLATFORMS[platformIndex];
  if (!platform) return preferred;
  const leftRoom = x - (platform.leftX + 10);
  const rightRoom = platform.rightX - 10 - x;
  if (preferred < 0 && leftRoom < 48 && rightRoom > leftRoom) return 1;
  if (preferred > 0 && rightRoom < 48 && leftRoom > rightRoom) return -1;
  return preferred;
}

export function getClimbDodgeDecision({
  hazards,
  jumpReady,
  platformIndex,
  x,
  y,
}: {
  hazards: readonly ClimbHazard[];
  jumpReady: boolean;
  platformIndex: number;
  x: number;
  y: number;
}): ClimbDodgeDecision {
  const threats = hazards
    .map((hazard) => {
      const horizontalDistance = Math.abs(hazard.x - x);
      const distance = Math.hypot(hazard.x - x, hazard.y - y);
      const onPlatform = hazard.platformIndex === platformIndex;
      const closestApproach = getClimbHazardClosestApproach({ hazard, x, y });
      const approaching = (hazard.x - x) * hazard.vx < 0;
      const impactSeconds =
        onPlatform && approaching && Math.abs(hazard.vx) > 1
          ? horizontalDistance / Math.abs(hazard.vx)
          : closestApproach.timeSeconds;
      return {
        approaching,
        closestApproach,
        distance,
        hazard,
        horizontalDistance,
        impactSeconds,
        onPlatform,
      };
    })
    .filter(
      (threat) =>
        (threat.onPlatform &&
          threat.approaching &&
          threat.impactSeconds <= CLIMB_DODGE_LOOKAHEAD_SECONDS) ||
        (!threat.onPlatform &&
          threat.closestApproach.timeSeconds <= 1.25 &&
          threat.closestApproach.distance < 52),
    )
    .sort(
      (a, b) =>
        a.impactSeconds - b.impactSeconds ||
        a.closestApproach.distance - b.closestApproach.distance,
    );

  const threat = threats[0];
  if (!threat) {
    return { action: "none", direction: 0, threatDistance: Number.POSITIVE_INFINITY };
  }

  const direction = getClimbSafeRetreatDirection({
    hazardX: threat.hazard.x,
    platformIndex,
    x,
  });
  const jumpWindow = threat.onPlatform
    ? threat.impactSeconds <= 0.64
    : threat.impactSeconds <= 0.5 && threat.closestApproach.distance < 42;
  if (jumpReady && jumpWindow) {
    return { action: "jump", direction, threatDistance: threat.distance };
  }
  if (!jumpReady && threat.impactSeconds <= 1.05) {
    return { action: "retreat", direction, threatDistance: threat.distance };
  }
  return { action: "replan", direction, threatDistance: threat.distance };
}

export function getClimbProgress(
  platformIndex: number,
  ladderProgress = 0,
) {
  const finalPlatformIndex = CLIMB_PLATFORMS.length - 1;
  if (finalPlatformIndex <= 0) return 1;
  return Math.max(
    0,
    Math.min(1, (platformIndex + Math.max(0, Math.min(1, ladderProgress))) / finalPlatformIndex),
  );
}

export function isClimbProjectileHit(
  projectile: ClimbPoint,
  climber: ClimbPoint,
  hitRadius = 18,
) {
  return Math.hypot(
    projectile.x - climber.x,
    projectile.y - climber.y,
  ) <= hitRadius;
}
