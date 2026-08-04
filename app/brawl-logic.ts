export const BRAWL_WORLD_LENGTH = 3_560;
export const BRAWL_HERO_START_X = 92;
export const BRAWL_HERO_SCREEN_MARGIN = 34;
export const BRAWL_CAMERA_FOLLOW_OFFSET = 204;
export const BRAWL_CAMERA_EASING = 0.075;
export const BRAWL_HERO_STARTING_LIVES = 3;
export const BRAWL_HERO_MAX_HEALTH = 100;
export const BRAWL_BOSS_MAX_HEALTH = 220;
export const BRAWL_BOSS_PHASE_TWO_HEALTH_RATIO = 0.5;
export const BRAWL_MAX_ENEMIES = 8;
export const BRAWL_LANE_TOP = 296;
export const BRAWL_LANE_BOTTOM = 446;
export const BRAWL_HERO_SPEED = 102;
export const BRAWL_AI_DECISION_MS = 115;
export const BRAWL_AI_LOOKAHEAD_STEPS = 3;
export const BRAWL_AI_BEAM_WIDTH = 8;
export const BRAWL_HIT_INVULNERABILITY_MS = 230;
export const BRAWL_LIGHT_HIT_IMPACT_END_MS = 67;
export const BRAWL_LIGHT_HIT_RECOIL_END_MS = 150;
export const BRAWL_LIGHT_HIT_DURATION_MS = 233;
export const BRAWL_KNOCKDOWN_IMPACT_END_MS = 67;
// Knockdown recovery timings are measured from the actual landing, not from
// the original hit. A long throw therefore receives the same readable ground
// and get-up sequence as a short kick.
export const BRAWL_KNOCKDOWN_RISE_PREP_START_MS = 380;
export const BRAWL_KNOCKDOWN_GROUND_END_MS = 445;
export const BRAWL_KNOCKDOWN_ROLL_END_MS = 610;
export const BRAWL_KNOCKDOWN_GET_UP_END_MS = 735;
export const BRAWL_KNOCKDOWN_DURATION_MS = 800;
export const BRAWL_COMBO_WINDOW_MS = 460;
export const BRAWL_GRAB_RANGE = 38;
export const BRAWL_GRAB_DEPTH = 20;
export const BRAWL_GRAB_GROUND_HEIGHT = 8;
export const BRAWL_GRAB_BREAK_DISTANCE = 58;
export const BRAWL_GRAB_BREAK_DEPTH = 38;
export const BRAWL_GRAB_MAX_HOLD_MS = 1_600;
export const BRAWL_GRAB_MAX_HELD_STRIKES = 2;
export const BRAWL_GRAB_HELD_STRIKE_DAMAGE = 7;
export const BRAWL_GRAB_THROW_DAMAGE = 16;
export const BRAWL_GRAB_THROW_KNOCKBACK = 74;
export const BRAWL_BOSS_PROJECTILE_COOLDOWN_MS = 1_850;
export const BRAWL_BOSS_PROJECTILE_SPEED = 255;
export const BRAWL_BOSS_PROJECTILE_MAX_DISTANCE = 430;
export const BRAWL_BOSS_PROJECTILE_MIN_TARGET_DISTANCE = 118;
export const BRAWL_BOSS_PROJECTILE_DAMAGE = 18;
export const BRAWL_BOSS_PROJECTILE_DEPTH = 22;
export const BRAWL_BOSS_PROJECTILE_HEIGHT_TOLERANCE = 26;
export const BRAWL_BOSS_PROJECTILE_HIT_RADIUS = 10;

export type BrawlArchetype =
  | "hero"
  | "striker"
  | "bruiser"
  | "acrobat"
  | "enforcer"
  | "boss";

export type BrawlEntrySide = "left" | "right";

export type BrawlAttackId =
  | "jab"
  | "combo-cross"
  | "finisher-kick"
  | "long-kick"
  | "rising-strike"
  | "air-kick"
  | "grab-strike"
  | "heavy-hook"
  | "boss-hammer"
  | "boss-charge"
  | "boss-chain-shot"
  | "boss-rising-strike"
  | "boss-air-drop";

export type BrawlFighterState =
  | "idle"
  | "walk"
  | "jump"
  | "attack"
  | "hit"
  | "knockdown"
  | "dead";

export type BrawlDamagePosePhase =
  | "impact"
  | "recoil"
  | "airborne"
  | "grounded"
  | "get-up"
  | "neutral";

export type BrawlDamagePose = {
  column: 0 | 2 | 6 | 7;
  phase: BrawlDamagePosePhase;
};

export type BrawlDamageTransform = {
  angle: number;
  offsetX: number;
  offsetY: number;
  scaleY: number;
};

export type BrawlJumpPosePhase =
  | "takeoff"
  | "rise"
  | "apex"
  | "fall"
  | "landing";

export type BrawlJumpPose = {
  column: 0 | 2;
  offsetY: number;
  phase: BrawlJumpPosePhase;
  scaleY: number;
  texture: "fighters" | "jump";
};

export type BrawlBossPhase = 1 | 2;

export type BrawlRole = "hero" | "enemy" | "boss";

export type BrawlGrabParticipant = {
  facing: -1 | 1;
  role: BrawlRole;
  state: BrawlFighterState;
  x: number;
  y: number;
  z: number;
};

export type BrawlGrabBreakReason =
  | "released"
  | "grabber-disabled"
  | "target-disabled"
  | "target-protected"
  | "airborne"
  | "separated"
  | "expired";

export type BrawlGrabFollowUp =
  | {
      damage: 0;
      direction: 0;
      endsGrab: false;
      heldStrikeCount: number;
      kind: "hold";
      knockback: 0;
      knockdown: false;
    }
  | {
      damage: 0;
      direction: 0;
      endsGrab: true;
      heldStrikeCount: number;
      kind: "release";
      knockback: 0;
      knockdown: false;
    }
  | {
      damage: number;
      direction: -1 | 1;
      endsGrab: false;
      heldStrikeCount: number;
      kind: "held-strike";
      knockback: 0;
      knockdown: false;
    }
  | {
      damage: number;
      direction: -1 | 1;
      endsGrab: true;
      heldStrikeCount: number;
      kind: "throw";
      knockback: number;
      knockdown: true;
    };

export type BrawlBossProjectileSnapshot = {
  active: boolean;
  direction: -1 | 1;
  distanceTravelled: number;
  id: number;
  previousX: number;
  x: number;
  y: number;
  z: number;
};

export type BrawlBossPhaseMultipliers = {
  attackDurationMultiplier: number;
  damageMultiplier: number;
  speedMultiplier: number;
};

export const BRAWL_BOSS_PHASE_MULTIPLIERS = {
  1: {
    attackDurationMultiplier: 1,
    damageMultiplier: 1,
    speedMultiplier: 1,
  },
  2: {
    attackDurationMultiplier: 0.8,
    damageMultiplier: 1.25,
    speedMultiplier: 1.2,
  },
} as const satisfies Record<BrawlBossPhase, BrawlBossPhaseMultipliers>;

export function getBrawlBossPhase(
  hp: number,
  maxHp = BRAWL_BOSS_MAX_HEALTH,
): BrawlBossPhase {
  const resolvedMaxHp =
    Number.isFinite(maxHp) && maxHp > 0 ? maxHp : BRAWL_BOSS_MAX_HEALTH;
  const resolvedHp = Number.isFinite(hp) ? hp : resolvedMaxHp;
  return resolvedHp <=
    resolvedMaxHp * BRAWL_BOSS_PHASE_TWO_HEALTH_RATIO
    ? 2
    : 1;
}

export function getBrawlBossPhaseMultipliers(phase: BrawlBossPhase) {
  return BRAWL_BOSS_PHASE_MULTIPLIERS[phase];
}

export function getBrawlBossProjectileDamage(phase: BrawlBossPhase) {
  return Math.round(
    BRAWL_BOSS_PROJECTILE_DAMAGE *
      getBrawlBossPhaseMultipliers(phase).damageMultiplier,
  );
}

export type BrawlAttackSpec = {
  activeEndMs: number;
  activeStartMs: number;
  damage: number;
  depth: number;
  durationMs: number;
  frame: number;
  id: BrawlAttackId;
  knockdown: boolean;
  knockback: number;
  lunge: number;
  range: number;
};

export type BrawlEncounter = {
  archetypes: readonly BrawlArchetype[];
  gateX: number;
  id: number;
  label: string;
  triggerX: number;
};

export type BrawlAttackContext = {
  airborne: boolean;
  archetype: BrawlArchetype;
  bossProjectileCooldownRemainingMs?: number;
  comboAvailable: boolean;
  comboStep: number;
  descending: boolean;
  movingTowardTarget: boolean;
  targetDistance: number;
  targetStunned: boolean;
};

export type BrawlThreatSnapshot = {
  action: BrawlFighterState;
  attackActiveInMs: number;
  attackDamage: number;
  attackDepth: number;
  attackRange: number;
  facing: -1 | 1;
  hp: number;
  id: number;
  kind?: "fighter" | "projectile";
  selected: boolean;
  vx: number;
  vy: number;
  x: number;
  y: number;
};

export type BrawlHeroSnapshot = {
  airborne: boolean;
  comboStep: number;
  hp: number;
  x: number;
  y: number;
};

export type BrawlHeroIntent = {
  attack: boolean;
  jump: boolean;
  label: string;
  moveX: -1 | 0 | 1;
  moveY: -1 | 0 | 1;
};

export type BrawlHeroPlan = {
  alternatives: Array<{ intent: BrawlHeroIntent; score: number }>;
  intent: BrawlHeroIntent;
};

export type BrawlGangDirectiveMode =
  | "engage"
  | "attack"
  | "recover"
  | "hold";

/**
 * The scene deliberately provides only simulation data here. Keeping Phaser
 * objects and input state out of this snapshot makes gang turns reproducible
 * in tests and at the fixed simulation step.
 */
export type BrawlGangAgentSnapshot = {
  archetype: BrawlArchetype;
  autoReadyAtMs: number;
  facing: -1 | 1;
  id: number;
  pendingDeath: boolean;
  present: boolean;
  selected: boolean;
  state: BrawlFighterState;
  x: number;
  y: number;
};

export type BrawlGangTargetSnapshot = {
  state: BrawlFighterState;
  x: number;
  y: number;
};

export type BrawlGangDirectorState = {
  committedId: number | null;
  lastAttackerId: number | null;
};

export type BrawlGangDirective = {
  actorId: number;
  attack: boolean;
  facing: -1 | 1;
  jump: boolean;
  mode: BrawlGangDirectiveMode;
  moveX: -1 | 0 | 1;
  moveY: -1 | 0 | 1;
  targetX: number;
  targetY: number;
};

export type BrawlGangDirectorPlan = {
  directives: BrawlGangDirective[];
  state: BrawlGangDirectorState;
};

export type BrawlGangEngagementProfile = {
  attackDepth: number;
  maximumAttackDistance: number;
  minimumAttackDistance: number;
  preferredDistance: number;
  usesJumpAttack: boolean;
};

export const BRAWL_GANG_REPEAT_ATTACKER_PENALTY = 240;

export const BRAWL_GANG_ENGAGEMENT_PROFILES = {
  hero: {
    attackDepth: 14,
    maximumAttackDistance: 50,
    minimumAttackDistance: 40,
    preferredDistance: 44,
    usesJumpAttack: false,
  },
  striker: {
    attackDepth: 14,
    maximumAttackDistance: 50,
    minimumAttackDistance: 40,
    preferredDistance: 44,
    usesJumpAttack: false,
  },
  bruiser: {
    attackDepth: 14,
    maximumAttackDistance: 50,
    minimumAttackDistance: 40,
    preferredDistance: 44,
    usesJumpAttack: false,
  },
  acrobat: {
    attackDepth: 18,
    maximumAttackDistance: 94,
    minimumAttackDistance: 54,
    preferredDistance: 76,
    usesJumpAttack: true,
  },
  enforcer: {
    attackDepth: 18,
    maximumAttackDistance: 62,
    minimumAttackDistance: 0,
    preferredDistance: 58,
    usesJumpAttack: false,
  },
  boss: {
    attackDepth: 22,
    maximumAttackDistance: 74,
    minimumAttackDistance: 0,
    preferredDistance: 70,
    usesJumpAttack: false,
  },
} as const satisfies Record<BrawlArchetype, BrawlGangEngagementProfile>;

export const BRAWL_ENCOUNTERS = [
  {
    archetypes: ["striker"],
    gateX: 540,
    id: 1,
    label: "FIRST CONTACT",
    triggerX: 300,
  },
  {
    archetypes: ["striker", "acrobat"],
    gateX: 980,
    id: 2,
    label: "SIDE STREET",
    triggerX: 710,
  },
  {
    archetypes: ["bruiser", "striker", "enforcer"],
    gateX: 1_410,
    id: 3,
    label: "WAREHOUSE ROW",
    triggerX: 1_120,
  },
  {
    archetypes: ["acrobat", "striker", "bruiser", "striker"],
    gateX: 1_835,
    id: 4,
    label: "NEON CROSSING",
    triggerX: 1_550,
  },
  {
    archetypes: [
      "enforcer",
      "bruiser",
      "striker",
      "acrobat",
      "striker",
      "enforcer",
    ],
    gateX: 2_300,
    id: 5,
    label: "THE AMBUSH",
    triggerX: 1_980,
  },
  {
    archetypes: [
      "striker",
      "bruiser",
      "acrobat",
      "enforcer",
      "striker",
      "acrobat",
      "bruiser",
      "enforcer",
    ],
    gateX: 2_825,
    id: 6,
    label: "EIGHT AGAINST ONE",
    triggerX: 2_440,
  },
  {
    archetypes: ["boss"],
    gateX: 3_500,
    id: 7,
    label: "FINAL BOSS",
    triggerX: 3_020,
  },
] as const satisfies readonly BrawlEncounter[];

const ATTACKS: Record<BrawlAttackId, BrawlAttackSpec> = {
  jab: {
    activeEndMs: 155,
    activeStartMs: 80,
    damage: 9,
    depth: 24,
    durationMs: 285,
    frame: 3,
    id: "jab",
    knockdown: false,
    knockback: 18,
    lunge: 5,
    range: 49,
  },
  "combo-cross": {
    activeEndMs: 175,
    activeStartMs: 90,
    damage: 11,
    depth: 25,
    durationMs: 310,
    frame: 3,
    id: "combo-cross",
    knockdown: false,
    knockback: 23,
    lunge: 9,
    range: 53,
  },
  "finisher-kick": {
    activeEndMs: 230,
    activeStartMs: 120,
    damage: 17,
    depth: 27,
    durationMs: 430,
    frame: 4,
    id: "finisher-kick",
    knockdown: true,
    knockback: 50,
    lunge: 18,
    range: 69,
  },
  "long-kick": {
    activeEndMs: 215,
    activeStartMs: 110,
    damage: 13,
    depth: 25,
    durationMs: 400,
    frame: 4,
    id: "long-kick",
    knockdown: false,
    knockback: 34,
    lunge: 20,
    range: 72,
  },
  "rising-strike": {
    activeEndMs: 190,
    activeStartMs: 85,
    damage: 12,
    depth: 27,
    durationMs: 360,
    frame: 3,
    id: "rising-strike",
    knockdown: false,
    knockback: 27,
    lunge: 14,
    range: 58,
  },
  "air-kick": {
    activeEndMs: 330,
    activeStartMs: 90,
    damage: 18,
    depth: 30,
    durationMs: 450,
    frame: 5,
    id: "air-kick",
    knockdown: true,
    knockback: 46,
    lunge: 26,
    range: 75,
  },
  "grab-strike": {
    activeEndMs: 265,
    activeStartMs: 145,
    damage: 19,
    depth: 21,
    durationMs: 510,
    frame: 3,
    id: "grab-strike",
    knockdown: true,
    knockback: 62,
    lunge: 5,
    range: 36,
  },
  "heavy-hook": {
    activeEndMs: 240,
    activeStartMs: 115,
    damage: 20,
    depth: 28,
    durationMs: 460,
    frame: 4,
    id: "heavy-hook",
    knockdown: true,
    knockback: 54,
    lunge: 11,
    range: 62,
  },
  "boss-hammer": {
    activeEndMs: 285,
    activeStartMs: 150,
    damage: 22,
    depth: 34,
    durationMs: 540,
    frame: 3,
    id: "boss-hammer",
    knockdown: true,
    knockback: 67,
    lunge: 10,
    range: 74,
  },
  "boss-charge": {
    activeEndMs: 330,
    activeStartMs: 130,
    damage: 25,
    depth: 31,
    durationMs: 600,
    frame: 4,
    id: "boss-charge",
    knockdown: true,
    knockback: 82,
    lunge: 42,
    range: 105,
  },
  "boss-chain-shot": {
    activeEndMs: 480,
    activeStartMs: 420,
    damage: 0,
    depth: 0,
    durationMs: 700,
    frame: 4,
    id: "boss-chain-shot",
    knockdown: false,
    knockback: 0,
    lunge: 0,
    range: 0,
  },
  "boss-rising-strike": {
    activeEndMs: 230,
    activeStartMs: 100,
    damage: 21,
    depth: 34,
    durationMs: 440,
    frame: 3,
    id: "boss-rising-strike",
    knockdown: true,
    knockback: 55,
    lunge: 18,
    range: 68,
  },
  "boss-air-drop": {
    activeEndMs: 410,
    activeStartMs: 150,
    damage: 28,
    depth: 38,
    durationMs: 640,
    frame: 5,
    id: "boss-air-drop",
    knockdown: true,
    knockback: 76,
    lunge: 30,
    range: 82,
  },
};

export function getBrawlAttackSpec(attackId: BrawlAttackId) {
  return ATTACKS[attackId];
}

export function getBrawlArchetypeStats(archetype: BrawlArchetype) {
  switch (archetype) {
    case "hero":
      return { damageScale: 1.2, maxHp: BRAWL_HERO_MAX_HEALTH, speed: 102 };
    case "striker":
      return { damageScale: 0.82, maxHp: 38, speed: 82 };
    case "bruiser":
      return { damageScale: 1.08, maxHp: 58, speed: 63 };
    case "acrobat":
      return { damageScale: 0.9, maxHp: 42, speed: 91 };
    case "enforcer":
      return { damageScale: 1.05, maxHp: 50, speed: 70 };
    case "boss":
      return { damageScale: 1.22, maxHp: BRAWL_BOSS_MAX_HEALTH, speed: 68 };
  }
}

export function getBrawlBossProjectileCooldownRemainingMs(
  nowMs: number,
  lastFiredAtMs: number,
) {
  if (!Number.isFinite(lastFiredAtMs)) return 0;
  const resolvedNowMs = Number.isFinite(nowMs) ? nowMs : lastFiredAtMs;
  return Math.max(
    0,
    lastFiredAtMs + BRAWL_BOSS_PROJECTILE_COOLDOWN_MS - resolvedNowMs,
  );
}

/** Selects King Vex's grounded action without changing non-boss behavior. */
export function resolveBrawlBossContextAttack({
  movingTowardTarget,
  projectileCooldownRemainingMs,
  targetDistance,
}: {
  movingTowardTarget: boolean;
  projectileCooldownRemainingMs: number;
  targetDistance: number;
}): Extract<
  BrawlAttackId,
  "boss-chain-shot" | "boss-charge" | "boss-hammer"
> {
  const resolvedDistance = Number.isFinite(targetDistance)
    ? Math.max(0, targetDistance)
    : 0;
  const projectileReady =
    Number.isFinite(projectileCooldownRemainingMs) &&
    projectileCooldownRemainingMs <= 0;
  if (
    projectileReady &&
    resolvedDistance >= BRAWL_BOSS_PROJECTILE_MIN_TARGET_DISTANCE &&
    resolvedDistance <= BRAWL_BOSS_PROJECTILE_MAX_DISTANCE
  ) {
    return "boss-chain-shot";
  }
  return movingTowardTarget && resolvedDistance > 54
    ? "boss-charge"
    : "boss-hammer";
}

export function resolveBrawlContextAttack(
  context: BrawlAttackContext,
): BrawlAttackId {
  if (context.airborne) {
    if (context.archetype === "boss") {
      return context.descending ? "boss-air-drop" : "boss-rising-strike";
    }
    return context.descending ? "air-kick" : "rising-strike";
  }
  if (context.archetype === "boss") {
    return resolveBrawlBossContextAttack({
      movingTowardTarget: context.movingTowardTarget,
      projectileCooldownRemainingMs:
        context.bossProjectileCooldownRemainingMs ?? Number.POSITIVE_INFINITY,
      targetDistance: context.targetDistance,
    });
  }
  if (context.archetype === "enforcer") return "heavy-hook";
  if (context.targetStunned && context.targetDistance <= 36) {
    return "grab-strike";
  }
  if (context.comboAvailable && context.comboStep === 2) {
    return "finisher-kick";
  }
  if (context.comboAvailable && context.comboStep === 1) {
    return "combo-cross";
  }
  if (context.targetDistance > 50 || context.movingTowardTarget) {
    return "long-kick";
  }
  return "jab";
}

export function isBrawlAttackHit({
  attacker,
  attack,
  target,
}: {
  attacker: { facing: -1 | 1; x: number; y: number; z: number };
  attack: BrawlAttackSpec;
  target: { x: number; y: number; z: number };
}) {
  const forwardDistance = (target.x - attacker.x) * attacker.facing;
  const verticalDifference = Math.abs(target.y - attacker.y);
  const heightDifference = Math.abs(target.z - attacker.z);
  return (
    forwardDistance >= -8 &&
    forwardDistance <= attack.range &&
    verticalDifference <= attack.depth &&
    heightDifference <=
      (attack.id.includes("air") || attack.id.includes("rising") ? 38 : 24)
  );
}

/**
 * Swept collision for King Vex's linear projectile. The segment check avoids
 * tunnelling between frames; depth and jump height remain valid dodge axes.
 */
export function isBrawlBossProjectileHit({
  projectile,
  target,
}: {
  projectile: BrawlBossProjectileSnapshot;
  target: Pick<BrawlGrabParticipant, "role" | "state" | "x" | "y" | "z">;
}) {
  if (!projectile.active) return false;
  if (
    !Number.isFinite(projectile.distanceTravelled) ||
    projectile.distanceTravelled < 0 ||
    projectile.distanceTravelled > BRAWL_BOSS_PROJECTILE_MAX_DISTANCE
  ) {
    return false;
  }
  if (!canBrawlTargetReceiveHit(target)) return false;
  const segmentMinimumX = Math.min(projectile.previousX, projectile.x);
  const segmentMaximumX = Math.max(projectile.previousX, projectile.x);
  return (
    target.x >= segmentMinimumX - BRAWL_BOSS_PROJECTILE_HIT_RADIUS &&
    target.x <= segmentMaximumX + BRAWL_BOSS_PROJECTILE_HIT_RADIUS &&
    Math.abs(target.y - projectile.y) <= BRAWL_BOSS_PROJECTILE_DEPTH &&
    Math.abs(target.z - projectile.z) <=
      BRAWL_BOSS_PROJECTILE_HEIGHT_TOLERANCE
  );
}

/** Exposes an active projectile to the courier's existing beam-search AI. */
export function getBrawlBossProjectileThreatSnapshot(
  projectile: BrawlBossProjectileSnapshot,
  bossPhase: BrawlBossPhase = 1,
): BrawlThreatSnapshot | null {
  if (
    !projectile.active ||
    !Number.isFinite(projectile.distanceTravelled) ||
    projectile.distanceTravelled < 0 ||
    projectile.distanceTravelled > BRAWL_BOSS_PROJECTILE_MAX_DISTANCE
  ) {
    return null;
  }
  return {
    action: "attack",
    attackActiveInMs: 0,
    attackDamage: getBrawlBossProjectileDamage(bossPhase),
    attackDepth: BRAWL_BOSS_PROJECTILE_DEPTH,
    attackRange: BRAWL_BOSS_PROJECTILE_HIT_RADIUS,
    facing: projectile.direction,
    hp: 1,
    id: projectile.id,
    kind: "projectile",
    selected: false,
    vx: projectile.direction * BRAWL_BOSS_PROJECTILE_SPEED,
    vy: 0,
    x: projectile.x,
    y: projectile.y,
  };
}

export function canBrawlTargetReceiveHit({
  role,
  state,
}: {
  role: BrawlRole;
  state: BrawlFighterState;
}) {
  const protectedKnockdown =
    state === "knockdown" && (role === "hero" || role === "boss");
  return state !== "dead" && !protectedKnockdown;
}

export function shouldFinalizeBrawlDefeat({
  groundedElapsedMs,
  pendingDeath,
  state,
  z,
}: {
  groundedElapsedMs: number;
  pendingDeath: boolean;
  state: BrawlFighterState;
  z: number;
}) {
  return (
    pendingDeath &&
    state === "knockdown" &&
    Number.isFinite(z) &&
    z <= 0 &&
    Number.isFinite(groundedElapsedMs) &&
    groundedElapsedMs >= BRAWL_KNOCKDOWN_GROUND_END_MS
  );
}

/**
 * Selects a complete, full-body damage pose from elapsed combat time. The
 * returned atlas column is intentionally the only rendering instruction: the
 * caller must not fade or crop a fighter while they are hurt or downed.
 */
export function getBrawlDamagePose({
  elapsedMs,
  landedAtMs = null,
  state,
  z,
}: {
  elapsedMs: number;
  landedAtMs?: number | null;
  state: Extract<BrawlFighterState, "hit" | "knockdown">;
  z: number;
}): BrawlDamagePose {
  const resolvedElapsedMs = Number.isFinite(elapsedMs)
    ? Math.max(0, elapsedMs)
    : 0;
  const resolvedHeight = Number.isFinite(z) ? Math.max(0, z) : 0;

  if (state === "hit") {
    if (resolvedElapsedMs < BRAWL_LIGHT_HIT_IMPACT_END_MS) {
      return { column: 6, phase: "impact" };
    }
    if (resolvedElapsedMs < BRAWL_LIGHT_HIT_RECOIL_END_MS) {
      return { column: 2, phase: "recoil" };
    }
    return { column: 0, phase: "neutral" };
  }

  if (resolvedElapsedMs < BRAWL_KNOCKDOWN_IMPACT_END_MS) {
    return { column: 6, phase: "impact" };
  }
  if (resolvedHeight > 0) {
    return { column: 6, phase: "airborne" };
  }
  const resolvedLandedAtMs =
    landedAtMs !== null && Number.isFinite(landedAtMs)
      ? Math.max(0, landedAtMs)
      : 0;
  const groundedElapsedMs = Math.max(
    0,
    resolvedElapsedMs - resolvedLandedAtMs,
  );
  if (groundedElapsedMs < BRAWL_KNOCKDOWN_GROUND_END_MS) {
    return { column: 7, phase: "grounded" };
  }
  if (groundedElapsedMs < BRAWL_KNOCKDOWN_ROLL_END_MS) {
    return { column: 6, phase: "get-up" };
  }
  if (groundedElapsedMs < BRAWL_KNOCKDOWN_GET_UP_END_MS) {
    return { column: 2, phase: "get-up" };
  }
  return { column: 0, phase: "neutral" };
}

/**
 * Gives a neutral jump a readable arcade silhouette: compressed takeoff,
 * compact airborne body and compressed landing. The combat simulation still
 * owns the arc; this helper changes presentation only.
 */
export function getBrawlJumpPose({
  elapsedMs,
  vz,
  z,
}: {
  elapsedMs: number;
  vz: number;
  z: number;
}): BrawlJumpPose {
  const resolvedElapsedMs = Number.isFinite(elapsedMs)
    ? Math.max(0, elapsedMs)
    : 0;
  const resolvedHeight = Number.isFinite(z) ? Math.max(0, z) : 0;
  const resolvedVerticalSpeed = Number.isFinite(vz) ? vz : 0;
  if (resolvedElapsedMs < 70 && resolvedVerticalSpeed > 0) {
    return {
      column: 2,
      offsetY: 4,
      phase: "takeoff",
      scaleY: 0.92,
      texture: "fighters",
    };
  }
  if (resolvedVerticalSpeed > 45) {
    return {
      column: 0,
      offsetY: 0,
      phase: "rise",
      scaleY: 1,
      texture: "jump",
    };
  }
  if (resolvedVerticalSpeed >= -45) {
    return {
      column: 0,
      offsetY: -1,
      phase: "apex",
      scaleY: 1,
      texture: "jump",
    };
  }
  if (resolvedHeight > 14) {
    return {
      column: 0,
      offsetY: 1,
      phase: "fall",
      scaleY: 1,
      texture: "jump",
    };
  }
  return {
    column: 0,
    offsetY: 1,
    phase: "landing",
    scaleY: 0.92,
    texture: "jump",
  };
}

function clampUnit(value: number) {
  return Math.max(0, Math.min(1, value));
}

/**
 * Adds restrained arcade motion between the available full-body poses. The
 * feet remain anchored because the sprite origin is already registered near
 * the ground line; there is deliberately no alpha or crop animation.
 */
export function getBrawlDamageTransform({
  elapsedMs,
  facing,
  landedAtMs,
  phase,
  renderScale = 0.5,
  z = 0,
}: {
  elapsedMs: number;
  facing: -1 | 1;
  landedAtMs: number | null;
  phase: BrawlDamagePosePhase;
  renderScale?: number;
  z?: number;
}): BrawlDamageTransform {
  const resolvedElapsedMs = Number.isFinite(elapsedMs)
    ? Math.max(0, elapsedMs)
    : 0;
  const resolvedLandedAtMs =
    landedAtMs !== null && Number.isFinite(landedAtMs)
      ? Math.max(0, landedAtMs)
      : null;
  const groundedElapsedMs = Math.max(
    0,
    resolvedElapsedMs - (resolvedLandedAtMs ?? 0),
  );
  const resolvedRenderScale =
    Number.isFinite(renderScale) && renderScale > 0 ? renderScale : 0.5;
  const resolvedHeight = Number.isFinite(z) ? Math.max(0, z) : 0;

  if (phase === "impact") {
    const progress = clampUnit(
      resolvedElapsedMs / BRAWL_LIGHT_HIT_IMPACT_END_MS,
    );
    return {
      angle: -facing * (6 - progress * 4),
      offsetX: -facing * (4 - progress * 2),
      offsetY: -2 * (1 - progress),
      scaleY: 0.97 + progress * 0.03,
    };
  }
  if (phase === "recoil") {
    const progress = clampUnit(
      (resolvedElapsedMs - BRAWL_LIGHT_HIT_IMPACT_END_MS) /
        (BRAWL_LIGHT_HIT_RECOIL_END_MS -
          BRAWL_LIGHT_HIT_IMPACT_END_MS),
    );
    return {
      angle: -facing * 2 * (1 - progress),
      offsetX: -facing * 2 * (1 - progress),
      offsetY: 0,
      scaleY: 1,
    };
  }
  if (phase === "airborne") {
    const fallProgress = clampUnit(
      (resolvedElapsedMs - BRAWL_KNOCKDOWN_IMPACT_END_MS) / 353,
    );
    const angleMagnitude = 18 + fallProgress * 44;
    return {
      angle: -facing * angleMagnitude,
      offsetX:
        facing * resolvedRenderScale * (8 + fallProgress * 46),
      offsetY: -Math.max(
        0,
        angleMagnitude * 0.58 * resolvedRenderScale - resolvedHeight,
      ),
      scaleY: 1,
    };
  }
  if (phase === "grounded") {
    const landingProgress =
      resolvedLandedAtMs === null
        ? 1
        : clampUnit((resolvedElapsedMs - resolvedLandedAtMs) / 60);
    const risePreparation = clampUnit(
      (groundedElapsedMs - BRAWL_KNOCKDOWN_RISE_PREP_START_MS) /
        (BRAWL_KNOCKDOWN_GROUND_END_MS -
          BRAWL_KNOCKDOWN_RISE_PREP_START_MS),
    );
    return {
      angle: 0,
      offsetX:
        facing * resolvedRenderScale * 2 * risePreparation,
      offsetY: 0,
      scaleY:
        (0.88 + landingProgress * 0.12) *
        (1 - risePreparation * 0.04),
    };
  }
  if (phase === "get-up") {
    if (groundedElapsedMs < BRAWL_KNOCKDOWN_ROLL_END_MS) {
      const progress = clampUnit(
        (groundedElapsedMs - BRAWL_KNOCKDOWN_GROUND_END_MS) /
          (BRAWL_KNOCKDOWN_ROLL_END_MS -
            BRAWL_KNOCKDOWN_GROUND_END_MS),
      );
      const angleMagnitude = 62 - progress * 50;
      return {
        angle: -facing * angleMagnitude,
        offsetX:
          facing * resolvedRenderScale * (54 - progress * 44),
        offsetY: -angleMagnitude * 0.58 * resolvedRenderScale,
        scaleY: 0.96 + progress * 0.04,
      };
    }
    const progress = clampUnit(
      (groundedElapsedMs - BRAWL_KNOCKDOWN_ROLL_END_MS) /
        (BRAWL_KNOCKDOWN_GET_UP_END_MS -
          BRAWL_KNOCKDOWN_ROLL_END_MS),
    );
    return {
      angle: -facing * 6 * (1 - progress),
      offsetX: facing * resolvedRenderScale * 5 * (1 - progress),
      offsetY: -resolvedRenderScale * 4 * (1 - progress),
      scaleY: 0.94 + progress * 0.06,
    };
  }
  return { angle: 0, offsetX: 0, offsetY: 0, scaleY: 1 };
}

function areBrawlOpponents(first: BrawlRole, second: BrawlRole) {
  return (first === "hero") !== (second === "hero");
}

/**
 * A grab starts only from a grounded, neutral approach in front of an opponent.
 * The target may be neutral or stunned, but never attacking, airborne, downed,
 * dead, or protected by a hero/boss knockdown rule.
 */
export function canStartBrawlGrab({
  grabber,
  target,
}: {
  grabber: BrawlGrabParticipant;
  target: BrawlGrabParticipant;
}) {
  if (!areBrawlOpponents(grabber.role, target.role)) return false;
  if (grabber.state !== "idle" && grabber.state !== "walk") return false;
  if (
    target.state !== "idle" &&
    target.state !== "walk" &&
    target.state !== "hit"
  ) {
    return false;
  }
  if (!canBrawlTargetReceiveHit(target)) return false;
  if (
    grabber.z > BRAWL_GRAB_GROUND_HEIGHT ||
    target.z > BRAWL_GRAB_GROUND_HEIGHT
  ) {
    return false;
  }

  const forwardDistance = (target.x - grabber.x) * grabber.facing;
  return (
    forwardDistance >= -4 &&
    forwardDistance <= BRAWL_GRAB_RANGE &&
    Math.abs(target.y - grabber.y) <= BRAWL_GRAB_DEPTH &&
    Math.abs(target.z - grabber.z) <= BRAWL_GRAB_GROUND_HEIGHT
  );
}

/**
 * Returns null while a hold remains valid, otherwise the single reason that
 * should end it. Ordering is intentional so protected/downed couriers are
 * released before any follow-up can deal damage.
 */
export function getBrawlGrabBreakReason({
  elapsedMs,
  grabber,
  released = false,
  target,
}: {
  elapsedMs: number;
  grabber: BrawlGrabParticipant;
  released?: boolean;
  target: BrawlGrabParticipant;
}): BrawlGrabBreakReason | null {
  if (released) return "released";
  if (
    grabber.state === "hit" ||
    grabber.state === "jump" ||
    grabber.state === "knockdown" ||
    grabber.state === "dead"
  ) {
    return "grabber-disabled";
  }
  if (target.role === "hero" && target.state === "knockdown") {
    return "target-protected";
  }
  if (
    target.state === "attack" ||
    target.state === "jump" ||
    target.state === "knockdown" ||
    target.state === "dead"
  ) {
    return "target-disabled";
  }
  if (
    grabber.z > BRAWL_GRAB_GROUND_HEIGHT ||
    target.z > BRAWL_GRAB_GROUND_HEIGHT ||
    Math.abs(target.z - grabber.z) > BRAWL_GRAB_GROUND_HEIGHT
  ) {
    return "airborne";
  }
  if (
    Math.abs(target.x - grabber.x) > BRAWL_GRAB_BREAK_DISTANCE ||
    Math.abs(target.y - grabber.y) > BRAWL_GRAB_BREAK_DEPTH
  ) {
    return "separated";
  }
  if (
    Number.isFinite(elapsedMs) &&
    Math.max(0, elapsedMs) >= BRAWL_GRAB_MAX_HOLD_MS
  ) {
    return "expired";
  }
  return null;
}

/**
 * Resolves the two-button contextual follow-up while somebody is held:
 * neutral attack performs up to two retained strikes; a direction + attack,
 * jump, or a third neutral attack throws. A protected courier is only released.
 */
export function resolveBrawlGrabFollowUp({
  attackPressed,
  facing,
  heldStrikeCount,
  jumpPressed,
  moveX,
  target,
}: {
  attackPressed: boolean;
  facing: -1 | 1;
  heldStrikeCount: number;
  jumpPressed: boolean;
  moveX: -1 | 0 | 1;
  target: Pick<BrawlGrabParticipant, "role" | "state">;
}): BrawlGrabFollowUp {
  const resolvedStrikeCount = Number.isFinite(heldStrikeCount)
    ? Math.max(0, Math.floor(heldStrikeCount))
    : 0;
  if (!canBrawlTargetReceiveHit(target)) {
    return {
      damage: 0,
      direction: 0,
      endsGrab: true,
      heldStrikeCount: resolvedStrikeCount,
      kind: "release",
      knockback: 0,
      knockdown: false,
    };
  }
  if (!attackPressed && !jumpPressed) {
    return {
      damage: 0,
      direction: 0,
      endsGrab: false,
      heldStrikeCount: resolvedStrikeCount,
      kind: "hold",
      knockback: 0,
      knockdown: false,
    };
  }

  const throwRequested =
    jumpPressed ||
    (attackPressed && moveX !== 0) ||
    resolvedStrikeCount >= BRAWL_GRAB_MAX_HELD_STRIKES;
  if (throwRequested) {
    return {
      damage: BRAWL_GRAB_THROW_DAMAGE,
      direction: moveX === 0 ? facing : moveX,
      endsGrab: true,
      heldStrikeCount: resolvedStrikeCount,
      kind: "throw",
      knockback: BRAWL_GRAB_THROW_KNOCKBACK,
      knockdown: true,
    };
  }
  return {
    damage: BRAWL_GRAB_HELD_STRIKE_DAMAGE,
    direction: facing,
    endsGrab: false,
    heldStrikeCount: resolvedStrikeCount + 1,
    kind: "held-strike",
    knockback: 0,
    knockdown: false,
  };
}

const BRAWL_GANG_HOLD_OFFSETS = [
  { x: 86, y: -68 },
  { x: 86, y: 68 },
  { x: -86, y: -68 },
  { x: -86, y: 68 },
  { x: 112, y: -42 },
  { x: 112, y: 42 },
  { x: -112, y: -42 },
  { x: -112, y: 42 },
] as const;

function isBrawlGangAgentValid(agent: BrawlGangAgentSnapshot) {
  return (
    agent.present &&
    !agent.selected &&
    !agent.pendingDeath &&
    agent.state !== "dead" &&
    agent.state !== "hit" &&
    agent.state !== "knockdown"
  );
}

function isBrawlGangAgentRecovering(
  agent: BrawlGangAgentSnapshot,
  nowMs: number,
) {
  return (
    (agent.state === "idle" || agent.state === "walk") &&
    agent.autoReadyAtMs > nowMs
  );
}

function isBrawlGangCandidateReady(
  agent: BrawlGangAgentSnapshot,
  nowMs: number,
) {
  return (
    (agent.state === "idle" || agent.state === "walk") &&
    agent.autoReadyAtMs <= nowMs
  );
}

function getBrawlGangFacing(
  agent: BrawlGangAgentSnapshot,
  hero: BrawlGangTargetSnapshot,
): -1 | 1 {
  if (hero.x === agent.x) return agent.facing;
  return hero.x > agent.x ? 1 : -1;
}

function getBrawlGangMove(
  agent: BrawlGangAgentSnapshot,
  targetX: number,
  targetY: number,
  xDeadZone = 8,
  yDeadZone = 8,
) {
  return {
    moveX: (Math.abs(targetX - agent.x) <= xDeadZone
      ? 0
      : Math.sign(targetX - agent.x)) as -1 | 0 | 1,
    moveY: (Math.abs(targetY - agent.y) <= yDeadZone
      ? 0
      : Math.sign(targetY - agent.y)) as -1 | 0 | 1,
  };
}

function clampBrawlGangX(x: number) {
  return Math.max(20, Math.min(BRAWL_WORLD_LENGTH - 20, x));
}

function clampBrawlGangY(y: number) {
  return Math.max(BRAWL_LANE_TOP, Math.min(BRAWL_LANE_BOTTOM, y));
}

export function getBrawlGangEngagementProfile(archetype: BrawlArchetype) {
  return BRAWL_GANG_ENGAGEMENT_PROFILES[archetype];
}

function getBrawlGangEngagementDirective(
  agent: BrawlGangAgentSnapshot,
  hero: BrawlGangTargetSnapshot,
): BrawlGangDirective {
  const profile = getBrawlGangEngagementProfile(agent.archetype);
  const side =
    agent.x < hero.x
      ? -1
      : agent.x > hero.x
        ? 1
        : agent.facing > 0
          ? -1
          : 1;
  const targetX = clampBrawlGangX(
    hero.x + side * profile.preferredDistance,
  );
  const targetY = clampBrawlGangY(hero.y);
  const horizontalDistance = Math.abs(hero.x - agent.x);
  const depthDistance = Math.abs(hero.y - agent.y);
  const inAttackWindow =
    (agent.state === "idle" || agent.state === "walk") &&
    horizontalDistance >= profile.minimumAttackDistance &&
    horizontalDistance <= profile.maximumAttackDistance &&
    depthDistance <= profile.attackDepth;
  const facing = getBrawlGangFacing(agent, hero);

  if (inAttackWindow) {
    return {
      actorId: agent.id,
      attack: !profile.usesJumpAttack,
      facing,
      jump: profile.usesJumpAttack,
      mode: "attack",
      moveX: 0,
      moveY: 0,
      targetX,
      targetY,
    };
  }

  const movement = getBrawlGangMove(agent, targetX, targetY, 6, 6);
  // Depth alignment happens before the final horizontal commitment. This
  // prevents diagonal drive-by attacks and makes the wind-up readable.
  if (Math.abs(targetY - agent.y) > profile.attackDepth) {
    movement.moveX = 0;
  }
  return {
    actorId: agent.id,
    attack: false,
    facing,
    jump: false,
    mode: "engage",
    ...movement,
    targetX,
    targetY,
  };
}

function getBrawlGangRecoveryDirective(
  agent: BrawlGangAgentSnapshot,
  hero: BrawlGangTargetSnapshot,
): BrawlGangDirective {
  const horizontalSide =
    agent.x < hero.x ? -1 : agent.x > hero.x ? 1 : agent.id % 2 === 0 ? -1 : 1;
  const verticalSide =
    agent.y < hero.y ? -1 : agent.y > hero.y ? 1 : agent.id % 2 === 0 ? 1 : -1;
  const targetX = clampBrawlGangX(hero.x + horizontalSide * 112);
  const targetY = clampBrawlGangY(hero.y + verticalSide * 68);
  return {
    actorId: agent.id,
    attack: false,
    facing: getBrawlGangFacing(agent, hero),
    jump: false,
    mode: "recover",
    ...getBrawlGangMove(agent, targetX, targetY),
    targetX,
    targetY,
  };
}

function getBrawlGangHoldDirective(
  agent: BrawlGangAgentSnapshot,
  hero: BrawlGangTargetSnapshot,
  offset: (typeof BRAWL_GANG_HOLD_OFFSETS)[number],
): BrawlGangDirective {
  const targetX = clampBrawlGangX(hero.x + offset.x);
  const targetY = clampBrawlGangY(hero.y + offset.y);
  return {
    actorId: agent.id,
    attack: false,
    facing: getBrawlGangFacing(agent, hero),
    jump: false,
    mode: "hold",
    ...getBrawlGangMove(agent, targetX, targetY, 10, 9),
    targetX,
    targetY,
  };
}

/**
 * Plans one arcade-style gang turn. Exactly one autonomous fighter owns the
 * engagement token; everybody else either recovers outward or holds a moving
 * perimeter position. The selected fighter is omitted so player input remains
 * authoritative.
 */
export function planBrawlGangDirector({
  agents,
  director,
  hero,
  nowMs,
}: {
  agents: readonly BrawlGangAgentSnapshot[];
  director: BrawlGangDirectorState;
  hero: BrawlGangTargetSnapshot;
  nowMs: number;
}): BrawlGangDirectorPlan {
  const resolvedNowMs = Number.isFinite(nowMs) ? Math.max(0, nowMs) : 0;
  const autonomous = agents
    .filter(isBrawlGangAgentValid)
    .slice()
    .sort((left, right) => left.id - right.id);
  let committedId = director.committedId;
  let lastAttackerId = director.lastAttackerId;

  const heroUnavailable =
    hero.state === "knockdown" || hero.state === "dead";
  if (heroUnavailable) {
    if (committedId !== null) lastAttackerId = committedId;
    return {
      directives: autonomous.map((agent) => ({
        actorId: agent.id,
        attack: false,
        facing: getBrawlGangFacing(agent, hero),
        jump: false,
        mode: "hold" as const,
        moveX: 0,
        moveY: 0,
        targetX: agent.x,
        targetY: agent.y,
      })),
      state: { committedId: null, lastAttackerId },
    };
  }

  const current = autonomous.find((agent) => agent.id === committedId);
  const currentCanContinue = Boolean(
    current &&
      (current.state === "attack" ||
        current.state === "jump" ||
        isBrawlGangCandidateReady(current, resolvedNowMs)),
  );
  if (!currentCanContinue && committedId !== null) {
    lastAttackerId = committedId;
    committedId = null;
  }

  if (committedId === null) {
    const alreadyCommitted = autonomous.find(
      (agent) => agent.state === "attack" || agent.state === "jump",
    );
    if (alreadyCommitted) {
      committedId = alreadyCommitted.id;
    } else {
      const ready = autonomous
        .filter((agent) => isBrawlGangCandidateReady(agent, resolvedNowMs))
        .map((agent) => ({
          agent,
          score:
            Math.hypot(agent.x - hero.x, (agent.y - hero.y) * 1.35) +
            (agent.id === lastAttackerId
              ? BRAWL_GANG_REPEAT_ATTACKER_PENALTY
              : 0),
        }))
        .sort(
          (left, right) =>
            left.score - right.score || left.agent.id - right.agent.id,
        );
      committedId = ready[0]?.agent.id ?? null;
    }
  }

  const holdingAgents = autonomous.filter(
    (agent) =>
      agent.id !== committedId &&
      !isBrawlGangAgentRecovering(agent, resolvedNowMs) &&
      agent.state !== "attack" &&
      agent.state !== "jump",
  );
  const holdRotation =
    lastAttackerId === null
      ? 0
      : Math.abs(Math.trunc(lastAttackerId)) % BRAWL_GANG_HOLD_OFFSETS.length;
  const holdOffsets = new Map<number, (typeof BRAWL_GANG_HOLD_OFFSETS)[number]>();
  holdingAgents.forEach((agent, index) => {
    const offset =
      BRAWL_GANG_HOLD_OFFSETS[
        (index + holdRotation) % BRAWL_GANG_HOLD_OFFSETS.length
      ] ?? BRAWL_GANG_HOLD_OFFSETS[0];
    holdOffsets.set(agent.id, offset);
  });

  const directives = autonomous.map((agent) => {
    if (agent.id === committedId) {
      if (agent.state === "attack" || agent.state === "jump") {
        return {
          actorId: agent.id,
          attack: false,
          facing: getBrawlGangFacing(agent, hero),
          jump: false,
          mode: "attack" as const,
          moveX: 0 as const,
          moveY: 0 as const,
          targetX: hero.x,
          targetY: hero.y,
        };
      }
      return getBrawlGangEngagementDirective(agent, hero);
    }
    if (isBrawlGangAgentRecovering(agent, resolvedNowMs)) {
      return getBrawlGangRecoveryDirective(agent, hero);
    }
    const offset = holdOffsets.get(agent.id);
    if (offset) return getBrawlGangHoldDirective(agent, hero, offset);
    return {
      actorId: agent.id,
      attack: false,
      facing: getBrawlGangFacing(agent, hero),
      jump: false,
      mode: "hold" as const,
      moveX: 0 as const,
      moveY: 0 as const,
      targetX: agent.x,
      targetY: agent.y,
    };
  });

  return {
    directives,
    state: { committedId, lastAttackerId },
  };
}

export function getBrawlEncounter(index: number) {
  return BRAWL_ENCOUNTERS[index] ?? null;
}

export function getBrawlTriggeredEncounterIndex(
  heroX: number,
  nextEncounterIndex: number,
) {
  const encounter = getBrawlEncounter(nextEncounterIndex);
  return encounter && heroX >= encounter.triggerX ? nextEncounterIndex : null;
}

export function getBrawlSpawnLayout(encounterIndex: number, heroX: number) {
  const encounter = getBrawlEncounter(encounterIndex);
  if (!encounter) return [];
  const laneCenter = (BRAWL_LANE_TOP + BRAWL_LANE_BOTTOM) / 2;
  const arrivalDelays = [0, 480, 960, 1_440, 240, 720, 1_200, 1_680] as const;
  const spawnOffsets = [
    { x: 245, y: -58 },
    { x: 315, y: 5 },
    { x: 270, y: 58 },
    { x: 350, y: -34 },
    { x: 220, y: 32 },
    { x: 380, y: 70 },
    { x: 300, y: -76 },
    { x: 405, y: 20 },
  ] as const;
  const entrySides = [
    "right",
    "left",
    "right",
    "left",
    "right",
    "left",
    "right",
    "left",
  ] as const satisfies readonly BrawlEntrySide[];
  return encounter.archetypes.map((archetype, slot) => ({
    archetype,
    delayMs: archetype === "boss" ? 0 : (arrivalDelays[slot] ?? 0),
    entrySide:
      archetype === "boss" ? ("right" as const) : (entrySides[slot] ?? "right"),
    slot,
    x:
      archetype === "boss"
        ? encounter.gateX - 95
        : Math.max(heroX, encounter.triggerX) +
          (spawnOffsets[slot]?.x ?? 245),
    y: Math.max(
      BRAWL_LANE_TOP + 8,
      Math.min(
        BRAWL_LANE_BOTTOM - 8,
        laneCenter + (spawnOffsets[slot]?.y ?? 0),
      ),
    ),
  }));
}

export function getBrawlPendingEntryX(
  currentX: number,
  cameraX: number,
  entryOffsetX: number,
  viewportWidth = 512,
  entrySide: BrawlEntrySide = "right",
) {
  if (entrySide === "left") {
    return cameraX - Math.max(0, entryOffsetX);
  }
  return Math.max(
    currentX,
    cameraX + viewportWidth + Math.max(0, entryOffsetX),
  );
}

/**
 * Keeps a selected entrant moving until their complete silhouette is visible.
 * Selected actors are intentionally excluded from gang AI, so this short
 * automatic hand-off prevents them from becoming stranded beyond the edge.
 */
export function getBrawlEntryMoveX(
  actorX: number,
  cameraX: number,
  entrySide: BrawlEntrySide,
  viewportWidth = 512,
  visibleInset = 52,
): -1 | 0 | 1 {
  const resolvedViewportWidth = Math.max(0, viewportWidth);
  const resolvedInset = Math.max(
    0,
    Math.min(visibleInset, resolvedViewportWidth / 2),
  );
  if (entrySide === "left" && actorX < cameraX + resolvedInset) return 1;
  if (
    entrySide === "right" &&
    actorX > cameraX + resolvedViewportWidth - resolvedInset
  ) {
    return -1;
  }
  return 0;
}

export function getNextBrawlSlot(
  activeSlots: readonly boolean[],
  currentSlot: number,
  direction: -1 | 1,
) {
  if (!activeSlots.some(Boolean)) return -1;
  for (let offset = 1; offset <= activeSlots.length; offset += 1) {
    const candidate =
      (currentSlot + direction * offset + activeSlots.length * 2) %
      activeSlots.length;
    if (activeSlots[candidate]) return candidate;
  }
  return -1;
}

const clamp = (value: number, minimum: number, maximum: number) =>
  Math.max(minimum, Math.min(maximum, value));

const HERO_ACTIONS: readonly BrawlHeroIntent[] = [
  { attack: false, jump: false, label: "ADVANCE", moveX: 1, moveY: 0 },
  { attack: false, jump: false, label: "ADVANCE HIGH", moveX: 1, moveY: -1 },
  { attack: false, jump: false, label: "ADVANCE LOW", moveX: 1, moveY: 1 },
  { attack: false, jump: false, label: "SIDESTEP HIGH", moveX: 0, moveY: -1 },
  { attack: false, jump: false, label: "SIDESTEP LOW", moveX: 0, moveY: 1 },
  { attack: false, jump: false, label: "RETREAT", moveX: -1, moveY: 0 },
  { attack: true, jump: false, label: "STRIKE", moveX: 0, moveY: 0 },
  { attack: true, jump: false, label: "PRESS + STRIKE", moveX: 1, moveY: 0 },
  { attack: false, jump: true, label: "JUMP THROUGH", moveX: 1, moveY: 0 },
  { attack: true, jump: true, label: "FLYING KICK", moveX: 1, moveY: 0 },
];

type PlanningNode = {
  airborne: boolean;
  comboStep: number;
  firstIntent: BrawlHeroIntent;
  hp: number;
  score: number;
  timeSeconds: number;
  x: number;
  y: number;
};

export function getBrawlPlanningMovementScale(intent: BrawlHeroIntent) {
  if (intent.jump) return 0.82;
  if (intent.attack) return 0.34;
  return 1;
}

function getThreatPressure(
  startX: number,
  startY: number,
  endX: number,
  endY: number,
  threat: BrawlThreatSnapshot,
  intent: BrawlHeroIntent,
  startSeconds: number,
  endSeconds: number,
) {
  if (threat.kind === "projectile") {
    const threatStartX = threat.x + threat.vx * startSeconds;
    const threatStartY = threat.y + threat.vy * startSeconds;
    const threatEndX = threat.x + threat.vx * endSeconds;
    const threatEndY = threat.y + threat.vy * endSeconds;
    const relativeStartX = threatStartX - startX;
    const relativeStartY = threatStartY - startY;
    const relativeEndX = threatEndX - endX;
    const relativeEndY = threatEndY - endY;
    const relativeDeltaX = relativeEndX - relativeStartX;
    const relativeDeltaY = relativeEndY - relativeStartY;
    const relativeTravelSquared =
      relativeDeltaX * relativeDeltaX + relativeDeltaY * relativeDeltaY;
    const closestTime =
      relativeTravelSquared > 0.0001
        ? clamp(
            -(
              relativeStartX * relativeDeltaX +
              relativeStartY * relativeDeltaY
            ) / relativeTravelSquared,
            0,
            1,
          )
        : 0;
    const closestHorizontalDistance = Math.abs(
      relativeStartX + relativeDeltaX * closestTime,
    );
    const closestDepthDistance = Math.abs(
      relativeStartY + relativeDeltaY * closestTime,
    );
    const movingAwayHorizontally =
      relativeStartX * relativeDeltaX >= 0 &&
      Math.abs(relativeEndX) >= Math.abs(relativeStartX);

    // Once a shot has passed the courier, it should not make the planner dodge
    // an impact that can no longer occur. A segment/closest-approach test keeps
    // fast incoming shots dangerous even when they cross between plan samples.
    if (
      movingAwayHorizontally &&
      Math.abs(relativeStartX) > threat.attackRange + 12
    ) {
      return 0;
    }

    const horizontalFactor = clamp(
      1 -
        closestHorizontalDistance / Math.max(22, threat.attackRange + 16),
      0,
      1,
    );
    const depthFactor = clamp(
      1 - closestDepthDistance / Math.max(36, threat.attackDepth + 14),
      0,
      1,
    );
    const aerialSafety = intent.jump ? 0.12 : 1;
    return (
      threat.attackDamage *
      horizontalFactor *
      depthFactor *
      aerialSafety *
      1.25
    );
  }

  if (
    threat.action === "hit" ||
    threat.action === "knockdown" ||
    threat.action === "dead"
  ) {
    return 0;
  }

  const threatX = threat.x + threat.vx * endSeconds;
  const threatY = threat.y + threat.vy * endSeconds;
  const horizontalDistance = Math.abs(threatX - endX);
  const depthDistance = Math.abs(threatY - endY);
  const horizontalFactor = clamp(
    1 - horizontalDistance / Math.max(58, threat.attackRange + 28),
    0,
    1,
  );
  const depthFactor = clamp(
    1 - depthDistance / Math.max(34, threat.attackDepth + 18),
    0,
    1,
  );
  const attackFacesHero = (endX - threatX) * threat.facing >= -8;
  const imminentAttack =
    threat.action === "attack" &&
    threat.attackActiveInMs <= 360 &&
    attackFacesHero;
  const attackLikelihood =
    threat.action === "attack" && attackFacesHero
      ? imminentAttack
        ? 1
        : 0.72
      : 0.38;
  const aerialSafety = intent.jump ? 0.34 : 1;
  return (
    threat.attackDamage *
    horizontalFactor *
    depthFactor *
    attackLikelihood *
    aerialSafety
  );
}

function getOpenOptionCount(
  x: number,
  y: number,
  enemies: readonly BrawlThreatSnapshot[],
) {
  const samples = [
    { x: x + 48, y },
    { x: x - 48, y },
    { x, y: y - 42 },
    { x, y: y + 42 },
  ];
  return samples.filter(
    (sample) =>
      sample.x >= 0 &&
      sample.x <= BRAWL_WORLD_LENGTH &&
      sample.y >= BRAWL_LANE_TOP &&
      sample.y <= BRAWL_LANE_BOTTOM &&
      enemies.every(
        (enemy) =>
          Math.hypot(enemy.x - sample.x, (enemy.y - sample.y) * 1.25) > 42,
      ),
  ).length;
}

function simulatePlanningStep({
  enemies,
  gateX,
  intent,
  node,
}: {
  enemies: readonly BrawlThreatSnapshot[];
  gateX: number;
  intent: BrawlHeroIntent;
  node: PlanningNode;
}) {
  const stepSeconds = 0.32;
  const endSeconds = node.timeSeconds + stepSeconds;
  const diagonalScale = intent.moveX !== 0 && intent.moveY !== 0 ? 0.72 : 1;
  const movementScale = getBrawlPlanningMovementScale(intent);
  const x = clamp(
    node.x +
      intent.moveX *
        BRAWL_HERO_SPEED *
        stepSeconds *
        diagonalScale *
        movementScale,
    20,
    gateX,
  );
  const y = clamp(
    node.y +
      intent.moveY *
        BRAWL_HERO_SPEED *
        stepSeconds *
        diagonalScale,
    BRAWL_LANE_TOP,
    BRAWL_LANE_BOTTOM,
  );
  const combatEnemies = enemies.filter(
    (enemy) => enemy.kind !== "projectile",
  );
  const nearest = combatEnemies
    .map((enemy) => ({
      enemy,
      distance: Math.hypot(enemy.x - x, (enemy.y - y) * 1.3),
    }))
    .sort((left, right) => left.distance - right.distance)[0];
  const plannedAttack = intent.attack
    ? getBrawlAttackSpec(intent.jump ? "air-kick" : "long-kick")
    : null;
  const dealt =
    plannedAttack &&
    nearest &&
    Math.abs(nearest.enemy.y - y) <= plannedAttack.depth &&
    nearest.distance <= (intent.jump ? 82 : 72)
      ? intent.jump
        ? 17
        : 13
      : 0;
  const received = enemies.reduce(
    (total, threat) =>
      total +
      getThreatPressure(
        node.x,
        node.y,
        x,
        y,
        threat,
        intent,
        node.timeSeconds,
        endSeconds,
      ),
    0,
  );
  const leftThreats = combatEnemies.filter(
    (enemy) => enemy.x < x && Math.abs(enemy.x - x) < 92,
  ).length;
  const rightThreats = combatEnemies.filter(
    (enemy) => enemy.x >= x && Math.abs(enemy.x - x) < 92,
  ).length;
  const surroundedPenalty = leftThreats > 0 && rightThreats > 0 ? 13 : 0;
  const openOptions = getOpenOptionCount(x, y, combatEnemies);
  const progress = x - node.x;
  const movementDistance = Math.hypot(x - node.x, y - node.y);
  const requestedMovementBlocked =
    (intent.moveX !== 0 || intent.moveY !== 0) && movementDistance <= 0.001;
  const requestedHorizontalBlocked =
    intent.moveX !== 0 && Math.abs(x - node.x) <= 0.001;
  const blockedMovementPenalty =
    combatEnemies.length === 0
      ? 0
      : requestedMovementBlocked
        ? 6
        : requestedHorizontalBlocked
          ? 3
          : 0;
  const depthAlignmentProgress =
    nearest && node.x >= gateX - 0.001
      ? Math.abs(nearest.enemy.y - node.y) - Math.abs(nearest.enemy.y - y)
      : 0;
  const engagementRange = getBrawlAttackSpec("long-kick").range;
  const pursuitTargetBehind =
    nearest &&
    nearest.enemy.x < node.x &&
    Math.abs(nearest.enemy.x - node.x) > engagementRange &&
    !(
      nearest.enemy.action === "attack" &&
      nearest.enemy.attackActiveInMs <= 360 &&
      (node.x - nearest.enemy.x) * nearest.enemy.facing >= -8
    );
  // Score the remaining separation at every look-ahead node, rather than only
  // the total distance closed. This makes closing now better than sidestepping
  // first, and prevents receding-horizon ties that never begin the pursuit.
  const horizontalSeparationPenalty = pursuitTargetBehind
    ? Math.max(0, Math.abs(nearest.enemy.x - x) - engagementRange) * 0.14
    : 0;
  const retreatClosesOnTarget =
    pursuitTargetBehind && intent.moveX < 0 && x < node.x;
  const singlePassiveTarget =
    combatEnemies.length === 1 &&
    nearest !== undefined &&
    nearest.enemy.action !== "attack";
  const repeatedFlyingKickPenalty =
    intent.label === "FLYING KICK" && !node.airborne && singlePassiveTarget
      ? 7
      : 0;
  const comboContinuationBonus =
    node.comboStep > 0 &&
    !node.airborne &&
    intent.attack &&
    !intent.jump
      ? 2 + node.comboStep * 2
      : 0;
  const airborneAttackCoherenceBonus =
    node.airborne && intent.attack && intent.jump ? 2 : 0;
  const immediateProjectileThreat = enemies.some((enemy) => {
    if (enemy.kind !== "projectile") return false;
    const projectileX = enemy.x + enemy.vx * node.timeSeconds;
    const projectileY = enemy.y + enemy.vy * node.timeSeconds;
    const relativeX = projectileX - node.x;
    if (relativeX * enemy.vx >= 0 || Math.abs(enemy.vx) < 0.001) return false;
    return (
      Math.abs(relativeX) / Math.abs(enemy.vx) <= 0.45 &&
      Math.abs(projectileY - node.y) <= enemy.attackDepth + 14
    );
  });
  const projectileJumpBonus =
    intent.jump && immediateProjectileThreat && node.timeSeconds <= 0.001
      ? 10
      : 0;
  const whiffPenalty = intent.attack && dealt === 0 ? 5 : 0;
  const hp = node.hp - received;
  const survivalPenalty = hp <= 0 ? 180 : hp < 25 ? (25 - hp) * 1.8 : 0;
  const score =
    node.score +
    progress * 0.085 +
    dealt * 1.25 -
    received * 1.5 +
    openOptions * 2.4 -
    surroundedPenalty -
    blockedMovementPenalty +
    depthAlignmentProgress * 0.16 -
    horizontalSeparationPenalty -
    repeatedFlyingKickPenalty +
    comboContinuationBonus +
    airborneAttackCoherenceBonus +
    projectileJumpBonus -
    whiffPenalty -
    survivalPenalty +
    (intent.jump ? -4.5 : 0) +
    (intent.label === "RETREAT" && !retreatClosesOnTarget ? -2.5 : 0);

  return {
    airborne: node.airborne || intent.jump,
    comboStep:
      intent.attack && !intent.jump && !node.airborne
        ? node.comboStep === 0
          ? 1
          : node.comboStep === 1
            ? 2
            : 0
        : intent.attack
          ? 0
          : node.comboStep,
    firstIntent: node.firstIntent,
    hp,
    score,
    timeSeconds: endSeconds,
    x,
    y,
  };
}

export function planBrawlHeroAction({
  enemies,
  gateX,
  hero,
}: {
  enemies: readonly BrawlThreatSnapshot[];
  gateX: number;
  hero: BrawlHeroSnapshot;
}): BrawlHeroPlan {
  if (enemies.length === 0) {
    const intent = HERO_ACTIONS[0] as BrawlHeroIntent;
    return { alternatives: [{ intent, score: 1 }], intent };
  }

  const projectileThreats = enemies.filter(
    (enemy) => enemy.kind === "projectile",
  );
  const relevantFighters = enemies
    .filter((enemy) => enemy.kind !== "projectile")
    .sort((left, right) => {
      const leftScore =
        Math.hypot(left.x - hero.x, (left.y - hero.y) * 1.25) -
        (left.action === "attack" ? 65 : 0);
      const rightScore =
        Math.hypot(right.x - hero.x, (right.y - hero.y) * 1.25) -
        (right.action === "attack" ? 65 : 0);
      return leftScore - rightScore;
    })
    .slice(0, 6);
  // Projectiles are uncommon and short-lived, so retain every visible shot;
  // otherwise a crowded encounter could accidentally prune the urgent hazard.
  const relevantEnemies = [...projectileThreats, ...relevantFighters];

  let beam: PlanningNode[] = HERO_ACTIONS.map((intent) =>
    simulatePlanningStep({
      enemies: relevantEnemies,
      gateX,
      intent,
      node: {
        airborne: hero.airborne,
        comboStep: hero.comboStep,
        firstIntent: intent,
        hp: hero.hp,
        score: 0,
        timeSeconds: 0,
        x: hero.x,
        y: hero.y,
      },
    }),
  )
    .sort((left, right) => right.score - left.score)
    .slice(0, BRAWL_AI_BEAM_WIDTH);

  for (let depth = 1; depth < BRAWL_AI_LOOKAHEAD_STEPS; depth += 1) {
    beam = beam
      .flatMap((node) =>
        HERO_ACTIONS.map((intent) =>
          simulatePlanningStep({
            enemies: relevantEnemies,
            gateX,
            intent,
            node,
          }),
        ),
      )
      .sort((left, right) => right.score - left.score)
      .slice(0, BRAWL_AI_BEAM_WIDTH);
  }

  const alternatives = beam
    .map((node) => ({ intent: node.firstIntent, score: node.score }))
    .filter(
      (candidate, index, candidates) =>
        candidates.findIndex(
          (other) => other.intent.label === candidate.intent.label,
        ) === index,
    )
    .sort((left, right) => right.score - left.score);
  const intent = alternatives[0]?.intent ?? (HERO_ACTIONS[0] as BrawlHeroIntent);
  return { alternatives, intent };
}

export function chooseBrawlHeroIntent(input: {
  enemies: readonly BrawlThreatSnapshot[];
  gateX: number;
  hero: BrawlHeroSnapshot;
}) {
  return planBrawlHeroAction(input).intent;
}

export function getBrawlProgress(heroX: number) {
  return clamp(
    (heroX - BRAWL_HERO_START_X) /
      (BRAWL_WORLD_LENGTH - BRAWL_HERO_START_X),
    0,
    1,
  );
}

export function advanceBrawlCameraX(
  currentCameraX: number,
  heroX: number,
  viewportWidth = 512,
) {
  const maximumCameraX = Math.max(0, BRAWL_WORLD_LENGTH - viewportWidth);
  const current = clamp(currentCameraX, 0, maximumCameraX);
  const target = clamp(
    heroX - BRAWL_CAMERA_FOLLOW_OFFSET,
    0,
    maximumCameraX,
  );
  if (target <= current) return current;
  return current + (target - current) * BRAWL_CAMERA_EASING;
}

export function getBrawlHeroMinimumX(cameraX: number) {
  return Math.max(BRAWL_HERO_SCREEN_MARGIN, cameraX + BRAWL_HERO_SCREEN_MARGIN);
}

export function getBrawlCombatGateX(
  encounterGateX: number,
  cameraX: number,
  viewportWidth = 512,
) {
  return Math.min(
    encounterGateX,
    cameraX + viewportWidth - BRAWL_HERO_SCREEN_MARGIN,
  );
}
