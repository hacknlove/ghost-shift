export const METEOR_BOARD_WIDTH = 506;
export const METEOR_BOARD_HEIGHT = 550;
export const METEOR_COOLDOWN_MS = 1_250;
export const METEOR_LAUNCHER_COUNT = 3;
export const METEOR_PRIMARY_CAP = 6;
export const METEOR_TOTAL_CAP = 30;
export const METEOR_SHIP_STARTING_LIVES = 3;
export const METEOR_RUN_DURATION_MS = 60_000;
export const METEOR_MIN_SPEED = 110;
export const METEOR_MAX_SPEED = 360;
export const METEOR_MAX_DRAG = 136;
export const METEOR_AIM_CONE_DEGREES = 72;
export const METEOR_HIT_SPEED_RETENTION = 0.7;
export const METEOR_SHIP_FIRE_INTERVAL_MS = 105;
export const METEOR_SHIP_LASER_RANGE = 300;
export const METEOR_SHIP_LASER_SPEED = 475;
export const METEOR_SHIP_SPEED = 154;

export type MeteorPoint = {
  x: number;
  y: number;
};

export type MeteorThreat = MeteorPoint & {
  radius: number;
  vx: number;
  vy: number;
};

export type MeteorLaunch = {
  angleDegrees: number;
  powerRatio: number;
  speed: number;
  vx: number;
  vy: number;
};

const clamp = (value: number, minimum: number, maximum: number) =>
  Math.max(minimum, Math.min(maximum, value));

export function getMeteorWrappedCoordinate(value: number, span: number) {
  return ((value % span) + span) % span;
}

export function getMeteorWrappedDelta(
  from: number,
  to: number,
  span: number,
) {
  const direct = to - from;
  return getMeteorWrappedCoordinate(direct + span / 2, span) - span / 2;
}

export function getMeteorWrappedDistance(
  left: MeteorPoint,
  right: MeteorPoint,
) {
  return Math.hypot(
    getMeteorWrappedDelta(left.x, right.x, METEOR_BOARD_WIDTH),
    getMeteorWrappedDelta(left.y, right.y, METEOR_BOARD_HEIGHT),
  );
}

export function createMeteorLaunchPoints(
  random: () => number = Math.random,
): MeteorPoint[] {
  const inset = 25;
  const edgeMargin = 74;
  const minimumSpacing = 112;
  const points: MeteorPoint[] = [];
  const fallbackPoints: MeteorPoint[] = [
    { x: METEOR_BOARD_WIDTH / 2, y: inset },
    { x: METEOR_BOARD_WIDTH - inset, y: METEOR_BOARD_HEIGHT / 2 },
    { x: METEOR_BOARD_WIDTH / 2, y: METEOR_BOARD_HEIGHT - inset },
  ];

  for (let slot = 0; slot < METEOR_LAUNCHER_COUNT; slot += 1) {
    let selected: MeteorPoint | null = null;
    for (let attempt = 0; attempt < 48 && !selected; attempt += 1) {
      const side = Math.floor(clamp(random(), 0, 0.999_999) * 4);
      const horizontal =
        edgeMargin +
        clamp(random(), 0, 1) *
          (METEOR_BOARD_WIDTH - edgeMargin * 2);
      const vertical =
        edgeMargin +
        clamp(random(), 0, 1) *
          (METEOR_BOARD_HEIGHT - edgeMargin * 2);
      const candidate =
        side === 0
          ? { x: horizontal, y: inset }
          : side === 1
            ? { x: METEOR_BOARD_WIDTH - inset, y: vertical }
            : side === 2
              ? { x: horizontal, y: METEOR_BOARD_HEIGHT - inset }
              : { x: inset, y: vertical };
      if (
        points.every(
          (point) =>
            Math.hypot(point.x - candidate.x, point.y - candidate.y) >=
            minimumSpacing,
        )
      ) {
        selected = candidate;
      }
    }
    points.push(selected ?? fallbackPoints[slot] ?? fallbackPoints[0]);
  }

  return points;
}

export function normalizeMeteorAngle(angle: number) {
  let normalized = angle;
  while (normalized <= -Math.PI) normalized += Math.PI * 2;
  while (normalized > Math.PI) normalized -= Math.PI * 2;
  return normalized;
}

export function getMeteorDragLaunch(
  anchor: MeteorPoint,
  pointer: MeteorPoint,
): MeteorLaunch {
  const inwardAngle = Math.atan2(
    METEOR_BOARD_HEIGHT / 2 - anchor.y,
    METEOR_BOARD_WIDTH / 2 - anchor.x,
  );
  const pushX = pointer.x - anchor.x;
  const pushY = pointer.y - anchor.y;
  const dragDistance = Math.hypot(pushX, pushY);
  const requestedAngle =
    dragDistance < 4 ? inwardAngle : Math.atan2(pushY, pushX);
  const maximumOffset = (METEOR_AIM_CONE_DEGREES * Math.PI) / 180;
  const angleOffset = clamp(
    normalizeMeteorAngle(requestedAngle - inwardAngle),
    -maximumOffset,
    maximumOffset,
  );
  const angle = inwardAngle + angleOffset;
  const powerRatio = clamp(dragDistance / METEOR_MAX_DRAG, 0, 1);
  const easedPower = 1 - (1 - powerRatio) ** 1.6;
  const speed = METEOR_MIN_SPEED +
    (METEOR_MAX_SPEED - METEOR_MIN_SPEED) * easedPower;

  return {
    angleDegrees: (normalizeMeteorAngle(angle) * 180) / Math.PI,
    powerRatio,
    speed,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
  };
}

export function getMeteorCooldownRemainingMs(
  nowMs: number,
  lastLaunchAtMs: number,
) {
  if (!Number.isFinite(lastLaunchAtMs)) return 0;
  return Math.max(0, METEOR_COOLDOWN_MS - (nowMs - lastLaunchAtMs));
}

export function getMeteorCooldownRatio(
  nowMs: number,
  lastLaunchAtMs: number,
) {
  return getMeteorCooldownRemainingMs(nowMs, lastLaunchAtMs) /
    METEOR_COOLDOWN_MS;
}

export function getReadyMeteorLaunchIndices(
  nowMs: number,
  lastLaunchAtMs: readonly number[],
) {
  return lastLaunchAtMs.flatMap((_lastLaunch, index) =>
    getMeteorCooldownRemainingMs(
      nowMs,
      lastLaunchAtMs[index] ?? Number.NEGATIVE_INFINITY,
    ) === 0
      ? [index]
      : [],
  );
}

export function canBeginMeteorDrag({
  activePrimaries,
  dragging,
  lastLaunchAtMs,
  nowMs,
  totalMeteors,
}: {
  activePrimaries: number;
  dragging: boolean;
  lastLaunchAtMs: number;
  nowMs: number;
  totalMeteors: number;
}) {
  return (
    !dragging &&
    activePrimaries < METEOR_PRIMARY_CAP &&
    totalMeteors < METEOR_TOTAL_CAP &&
    getMeteorCooldownRemainingMs(nowMs, lastLaunchAtMs) === 0
  );
}

export function getMeteorFragmentVelocities({
  fallbackAngle,
  generation,
  vx,
  vy,
}: {
  fallbackAngle: number;
  generation: number;
  vx: number;
  vy: number;
}) {
  const currentSpeed = Math.hypot(vx, vy);
  const baseAngle = currentSpeed > 8 ? Math.atan2(vy, vx) : fallbackAngle;
  const splitAngle = ((generation === 0 ? 24 : 38) * Math.PI) / 180;
  const speed = currentSpeed > 8 ? currentSpeed : 55;

  return [-splitAngle, splitAngle].map((offset) => ({
    vx: Math.cos(baseAngle + offset) * speed,
    vy: Math.sin(baseAngle + offset) * speed,
  }));
}

export function getMeteorHitVelocity({ vx, vy }: { vx: number; vy: number }) {
  return {
    vx: vx * METEOR_HIT_SPEED_RETENTION,
    vy: vy * METEOR_HIT_SPEED_RETENTION,
  };
}

export function getMeteorClosestApproach({
  horizonSeconds,
  meteor,
  ship,
}: {
  horizonSeconds: number;
  meteor: MeteorThreat;
  ship: MeteorPoint & { vx: number; vy: number };
}) {
  const relativeVx = meteor.vx - ship.vx;
  const relativeVy = meteor.vy - ship.vy;
  const relativeSpeedSquared = relativeVx ** 2 + relativeVy ** 2;
  let closestDistance = Number.POSITIVE_INFINITY;
  let closestTime = 0;

  for (let horizontalImage = -2; horizontalImage <= 2; horizontalImage += 1) {
    for (let verticalImage = -2; verticalImage <= 2; verticalImage += 1) {
      const relativeX =
        meteor.x + horizontalImage * METEOR_BOARD_WIDTH - ship.x;
      const relativeY =
        meteor.y + verticalImage * METEOR_BOARD_HEIGHT - ship.y;
      const candidateTime = relativeSpeedSquared > 0.0001
        ? clamp(
            -(relativeX * relativeVx + relativeY * relativeVy) /
              relativeSpeedSquared,
            0,
            horizonSeconds,
          )
        : 0;
      const closestX = relativeX + relativeVx * candidateTime;
      const closestY = relativeY + relativeVy * candidateTime;
      const candidateDistance = Math.hypot(closestX, closestY);
      if (candidateDistance < closestDistance) {
        closestDistance = candidateDistance;
        closestTime = candidateTime;
      }
    }
  }

  return { distance: closestDistance, timeSeconds: closestTime };
}

export function chooseMeteorShipVelocity({
  meteors,
  ship,
}: {
  meteors: readonly MeteorThreat[];
  ship: MeteorPoint & { vx: number; vy: number };
}) {
  const currentAngle =
    Math.hypot(ship.vx, ship.vy) > 8
      ? Math.atan2(ship.vy, ship.vx)
      : -Math.PI / 2;
  const candidates = Array.from({ length: 24 }, (_, index) =>
    (index / 24) * Math.PI * 2,
  );
  candidates.push(currentAngle);

  let bestAngle = currentAngle;
  let bestScore = Number.POSITIVE_INFINITY;

  for (const angle of candidates) {
    const vx = Math.cos(angle) * METEOR_SHIP_SPEED;
    const vy = Math.sin(angle) * METEOR_SHIP_SPEED;
    let score = 0;

    for (const meteor of meteors) {
      const approach = getMeteorClosestApproach({
        horizonSeconds: 1.25,
        meteor,
        ship: { ...ship, vx, vy },
      });
      const safeDistance = meteor.radius + 22;
      const clearance = approach.distance - safeDistance;
      if (clearance <= 0) {
        score += 600_000 + Math.abs(clearance) * 25_000;
      } else {
        score +=
          (meteor.radius + 10) * 3_000 /
          (clearance ** 1.65 * (0.3 + approach.timeSeconds));
      }
    }

    score +=
      Math.abs(normalizeMeteorAngle(angle - currentAngle)) *
      (meteors.length === 0 ? 22 : 4);

    if (score < bestScore) {
      bestScore = score;
      bestAngle = angle;
    }
  }

  return {
    dangerScore: bestScore,
    vx: Math.cos(bestAngle) * METEOR_SHIP_SPEED,
    vy: Math.sin(bestAngle) * METEOR_SHIP_SPEED,
  };
}

export function chooseMeteorShipForwardTarget(
  ship: MeteorPoint & { vx: number; vy: number },
  meteors: readonly MeteorThreat[],
) {
  const shipSpeed = Math.hypot(ship.vx, ship.vy);
  if (shipSpeed < 1) return null;

  const headingX = ship.vx / shipSpeed;
  const headingY = ship.vy / shipSpeed;
  const muzzleX = ship.x + headingX * 13;
  const muzzleY = ship.y + headingY * 13;
  const laserVx = headingX * METEOR_SHIP_LASER_SPEED;
  const laserVy = headingY * METEOR_SHIP_LASER_SPEED;
  const lifetimeSeconds = METEOR_SHIP_LASER_RANGE / METEOR_SHIP_LASER_SPEED;
  let bestIndex: number | null = null;
  let bestTime = Number.POSITIVE_INFINITY;
  let bestMissDistance = Number.POSITIVE_INFINITY;

  meteors.forEach((meteor, index) => {
    const relativeVx = meteor.vx - laserVx;
    const relativeVy = meteor.vy - laserVy;
    const relativeSpeedSquared = relativeVx ** 2 + relativeVy ** 2;

    for (
      let horizontalImage = -3;
      horizontalImage <= 3;
      horizontalImage += 1
    ) {
      for (
        let verticalImage = -3;
        verticalImage <= 3;
        verticalImage += 1
      ) {
        const relativeX =
          meteor.x + horizontalImage * METEOR_BOARD_WIDTH - muzzleX;
        const relativeY =
          meteor.y + verticalImage * METEOR_BOARD_HEIGHT - muzzleY;
        const hitTime = relativeSpeedSquared > 0.0001
          ? clamp(
              -(relativeX * relativeVx + relativeY * relativeVy) /
                relativeSpeedSquared,
              0,
              lifetimeSeconds,
            )
          : 0;
        const missX = relativeX + relativeVx * hitTime;
        const missY = relativeY + relativeVy * hitTime;
        const missDistance = Math.hypot(missX, missY);
        if (missDistance > meteor.radius + 3) continue;
        if (
          hitTime < bestTime - 0.000_001 ||
          (Math.abs(hitTime - bestTime) <= 0.000_001 &&
            missDistance < bestMissDistance)
        ) {
          bestIndex = index;
          bestTime = hitTime;
          bestMissDistance = missDistance;
        }
      }
    }
  });

  return bestIndex;
}

export function getMeteorRunProgress(elapsedRunMs: number) {
  return clamp(elapsedRunMs / METEOR_RUN_DURATION_MS, 0, 1);
}
