export const ROAD_LANES = 3;
export const ROAD_MAX_TRAFFIC = 6;
export const ROAD_TRAFFIC_COOLDOWN_MS = 2_000;
export const ROAD_INITIAL_TIME_MS = 60_000;
export const ROAD_CHECKPOINT_BONUS_MS = 30_000;
export const ROAD_PERFECT_CHECKPOINT_MS = 30_000;
export const ROAD_CHECKPOINT_PAR_MS = ROAD_PERFECT_CHECKPOINT_MS;
export const ROAD_MAX_SPEED_KPH = 300;
export const ROAD_STRAIGHT_CHECKPOINT_DISTANCE_M = Math.round(
  (ROAD_MAX_SPEED_KPH / 3.6) * (ROAD_PERFECT_CHECKPOINT_MS / 1_000),
);
export const ROAD_CURVE_SEGMENT_M = 320;
export const ROAD_MAX_CURVE_LEVEL = 3;
export const ROAD_VIEW_DISTANCE_M = 900;
export const ROAD_VISUAL_SPEED_MULTIPLIER = 20;
export const ROAD_TRAFFIC_CLOSING_MULTIPLIER = 4;
export const ROAD_TRAFFIC_SPAWN_MIN_M = 430;
export const ROAD_TRAFFIC_SPAWN_MAX_M = 520;
export const ROAD_CRASH_RECOVERY_MS = 850;

export type RoadDirection = -1 | 0 | 1;

export type RoadTrafficThreat = {
  distanceAheadM: number;
  lane: number;
};

type RoadTrafficSpawnOptions = {
  activeTraffic: number;
  lane: number;
  lastSpawnAtMs: readonly number[];
  nowMs: number;
};

type RoadCheckpointState = {
  checkpoints: number;
  courseParMs: number;
  nextCheckpointParMs: number;
  timeRemainingMs: number;
};

export function clampRoadCurve(value: number) {
  return Math.max(
    -ROAD_MAX_CURVE_LEVEL,
    Math.min(ROAD_MAX_CURVE_LEVEL, Math.round(value)),
  );
}

export function adjustPendingRoadCurve(
  currentCurve: number,
  direction: RoadDirection,
) {
  if (direction === 0) return 0;
  return clampRoadCurve(currentCurve + direction);
}

export function getRoadCurveLabel(curve: number) {
  const normalized = clampRoadCurve(curve);
  if (normalized === 0) return "STRAIGHT";
  return `${normalized < 0 ? "LEFT" : "RIGHT"} ×${Math.abs(normalized)}`;
}

export function getSafeRoadCurveSpeedKph(curve: number) {
  const speeds = [ROAD_MAX_SPEED_KPH, 250, 190, 138] as const;
  const magnitude = Math.max(
    0,
    Math.min(ROAD_MAX_CURVE_LEVEL, Math.abs(curve)),
  );
  const lowerLevel = Math.floor(magnitude);
  const upperLevel = Math.ceil(magnitude);
  const blend = magnitude - lowerLevel;
  return (
    speeds[lowerLevel] +
    (speeds[upperLevel] - speeds[lowerLevel]) * blend
  );
}

export function getRoadSteeringRate(speedKph: number) {
  const speedRatio = Math.max(0, Math.min(1, speedKph / ROAD_MAX_SPEED_KPH));
  return 2.7 - speedRatio * 1.15;
}

export function getRoadCurveStress(speedKph: number, curve: number) {
  const safeSpeed = getSafeRoadCurveSpeedKph(curve);
  if (speedKph <= safeSpeed || curve === 0) return 0;
  return Math.min(1.5, (speedKph - safeSpeed) / safeSpeed);
}

export function getRoadTrafficCooldownRatio(
  nowMs: number,
  lastSpawnAtMs: number,
) {
  if (!Number.isFinite(lastSpawnAtMs)) return 0;
  const remaining = Math.max(
    0,
    ROAD_TRAFFIC_COOLDOWN_MS - (nowMs - lastSpawnAtMs),
  );
  return Math.min(1, remaining / ROAD_TRAFFIC_COOLDOWN_MS);
}

export function canSpawnRoadTraffic({
  activeTraffic,
  lane,
  lastSpawnAtMs,
  nowMs,
}: RoadTrafficSpawnOptions) {
  if (lane < 0 || lane >= ROAD_LANES) return false;
  if (activeTraffic >= ROAD_MAX_TRAFFIC) return false;
  return nowMs - (lastSpawnAtMs[lane] ?? Number.NEGATIVE_INFINITY) >=
    ROAD_TRAFFIC_COOLDOWN_MS;
}

export function chooseAutonomousRoadLane(
  traffic: readonly RoadTrafficThreat[],
  currentLane: number,
) {
  const normalizedLane = Math.max(0, Math.min(ROAD_LANES - 1, currentLane));
  const currentLaneIndex = Math.round(normalizedLane);
  const clearances = Array.from({ length: ROAD_LANES }, (_, lane) => {
    const nearest = traffic
      .filter(
        (vehicle) =>
          vehicle.lane === lane &&
          vehicle.distanceAheadM > -8 &&
          vehicle.distanceAheadM < ROAD_VIEW_DISTANCE_M,
      )
      .reduce(
        (distance, vehicle) => Math.min(distance, vehicle.distanceAheadM),
        ROAD_VIEW_DISTANCE_M,
      );

    // Holding a safe lane is preferable to weaving for a marginal advantage.
    const stabilityBonus = lane === currentLaneIndex ? 32 : 0;
    const travelPenalty = Math.abs(lane - normalizedLane) * 8;
    return nearest + stabilityBonus - travelPenalty;
  });

  return clearances.reduce((bestLane, clearance, lane) => {
    if (clearance > clearances[bestLane] + 0.001) return lane;
    if (Math.abs(clearance - clearances[bestLane]) > 0.001) return bestLane;
    return Math.abs(lane - normalizedLane) <
      Math.abs(bestLane - normalizedLane)
      ? lane
      : bestLane;
  }, currentLaneIndex);
}

export function getNearestRoadTrafficGap(
  traffic: readonly RoadTrafficThreat[],
  lanePosition: number,
) {
  return traffic.reduce((nearest, vehicle) => {
    if (Math.abs(vehicle.lane - lanePosition) > 0.48) return nearest;
    if (vehicle.distanceAheadM <= 0) return nearest;
    return Math.min(nearest, vehicle.distanceAheadM);
  }, Number.POSITIVE_INFINITY);
}

export function getRoadTrafficDistanceDeltaM(
  driverSpeedKph: number,
  trafficSpeedKph: number,
  deltaSeconds: number,
  frozen = false,
) {
  if (frozen || deltaSeconds <= 0) return 0;
  return (
    ((trafficSpeedKph - driverSpeedKph) / 3.6) *
    deltaSeconds *
    ROAD_TRAFFIC_CLOSING_MULTIPLIER
  );
}

export function getRoadTargetSpeedKph({
  currentCurve,
  nearestTrafficGapM,
  upcomingCurve,
}: {
  currentCurve: number;
  nearestTrafficGapM: number;
  upcomingCurve: number;
}) {
  const currentSafeSpeed = getSafeRoadCurveSpeedKph(currentCurve);
  const upcomingSafeSpeed = getSafeRoadCurveSpeedKph(upcomingCurve);
  const plannedCurveSpeed = Math.min(
    currentSafeSpeed,
    upcomingSafeSpeed + (currentSafeSpeed - upcomingSafeSpeed) * 0.2,
  );

  if (nearestTrafficGapM < 35) return Math.min(plannedCurveSpeed, 75);
  if (nearestTrafficGapM < 70) return Math.min(plannedCurveSpeed, 125);
  if (nearestTrafficGapM < 120) return Math.min(plannedCurveSpeed, 180);
  return plannedCurveSpeed;
}

export function advanceRoadCheckpoints({
  checkpoints,
  courseParMs,
  nextCheckpointParMs,
  timeRemainingMs,
}: RoadCheckpointState) {
  let resolvedCheckpoints = checkpoints;
  let resolvedNextCheckpointParMs = nextCheckpointParMs;
  let resolvedTimeRemainingMs = timeRemainingMs;
  let checkpointsReached = 0;

  while (courseParMs >= resolvedNextCheckpointParMs) {
    resolvedCheckpoints += 1;
    checkpointsReached += 1;
    resolvedNextCheckpointParMs += ROAD_CHECKPOINT_PAR_MS;
    resolvedTimeRemainingMs += ROAD_CHECKPOINT_BONUS_MS;
  }

  return {
    checkpoints: resolvedCheckpoints,
    checkpointsReached,
    nextCheckpointParMs: resolvedNextCheckpointParMs,
    timeRemainingMs: resolvedTimeRemainingMs,
  };
}

export function getRoadCheckpointProgress(
  courseParMs: number,
  nextCheckpointParMs: number,
) {
  const checkpointStartParMs = nextCheckpointParMs - ROAD_CHECKPOINT_PAR_MS;
  return Math.max(
    0,
    Math.min(
      1,
      (courseParMs - checkpointStartParMs) / ROAD_CHECKPOINT_PAR_MS,
    ),
  );
}

export function getRoadParTimeDeltaMs(
  distanceDeltaM: number,
  curve: number,
) {
  if (distanceDeltaM <= 0) return 0;
  const idealMetersPerSecond = getSafeRoadCurveSpeedKph(curve) / 3.6;
  return (distanceDeltaM / idealMetersPerSecond) * 1_000;
}

export function getProjectedRoadCheckpointDistanceM(
  remainingParMs: number,
  curve: number,
) {
  const idealMetersPerSecond = getSafeRoadCurveSpeedKph(curve) / 3.6;
  return idealMetersPerSecond * (Math.max(0, remainingParMs) / 1_000);
}
