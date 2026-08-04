const BRAWL_AIR_ATTACK_MOMENTUM_DECAY_PER_SECOND = 1.8;

export type BrawlCourierKnockoutTransition =
  | "none"
  | "wait"
  | "respawn"
  | "defeat";

export function getBrawlCourierKnockoutTransition({
  groundedElapsedMs,
  groundPauseMs,
  lives,
  pendingKnockout,
  state,
  z,
}: {
  groundedElapsedMs: number;
  groundPauseMs: number;
  lives: number;
  pendingKnockout: boolean;
  state: string;
  z: number;
}): BrawlCourierKnockoutTransition {
  if (!pendingKnockout || state !== "knockdown") return "none";
  if (!Number.isFinite(z) || z > 0) return "wait";
  if (
    !Number.isFinite(groundedElapsedMs) ||
    groundedElapsedMs < Math.max(0, groundPauseMs)
  ) {
    return "wait";
  }
  return lives > 0 ? "respawn" : "defeat";
}

export function stepBrawlAttackMomentum({
  airborneAttack,
  stepSeconds,
  vx,
  vy,
}: {
  airborneAttack: boolean;
  stepSeconds: number;
  vx: number;
  vy: number;
}) {
  if (!airborneAttack) {
    return { deltaX: 0, deltaY: 0, nextVx: 0, nextVy: 0 };
  }
  const resolvedStepSeconds = Number.isFinite(stepSeconds)
    ? Math.max(0, stepSeconds)
    : 0;
  const resolvedVx = Number.isFinite(vx) ? vx : 0;
  const resolvedVy = Number.isFinite(vy) ? vy : 0;
  const decay = Math.exp(
    -BRAWL_AIR_ATTACK_MOMENTUM_DECAY_PER_SECOND * resolvedStepSeconds,
  );
  const distanceScale =
    (1 - decay) / BRAWL_AIR_ATTACK_MOMENTUM_DECAY_PER_SECOND;
  return {
    deltaX: resolvedVx * distanceScale,
    deltaY: resolvedVy * distanceScale,
    nextVx: resolvedVx * decay,
    nextVy: resolvedVy * decay,
  };
}

export function clampBrawlPostSeparationPosition({
  heroMaximumX,
  heroMinimumX,
  laneBottom,
  laneTop,
  role,
  x,
  y,
}: {
  heroMaximumX: number;
  heroMinimumX: number;
  laneBottom: number;
  laneTop: number;
  role: "boss" | "enemy" | "hero";
  x: number;
  y: number;
}) {
  const clampedY = Math.max(laneTop, Math.min(laneBottom, y));
  if (role !== "hero") return { x, y: clampedY };
  const resolvedMaximumX = Math.max(heroMinimumX, heroMaximumX);
  return {
    x: Math.max(heroMinimumX, Math.min(resolvedMaximumX, x)),
    y: clampedY,
  };
}
