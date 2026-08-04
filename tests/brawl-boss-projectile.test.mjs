import assert from "node:assert/strict";
import test from "node:test";
import {
  BRAWL_BOSS_PROJECTILE_COOLDOWN_MS,
  BRAWL_BOSS_PROJECTILE_DAMAGE,
  BRAWL_BOSS_PROJECTILE_DEPTH,
  BRAWL_BOSS_PROJECTILE_HEIGHT_TOLERANCE,
  BRAWL_BOSS_PROJECTILE_HIT_RADIUS,
  BRAWL_BOSS_PROJECTILE_MAX_DISTANCE,
  BRAWL_BOSS_PROJECTILE_MIN_TARGET_DISTANCE,
  BRAWL_BOSS_PROJECTILE_SPEED,
  getBrawlAttackSpec,
  getBrawlBossProjectileCooldownRemainingMs,
  getBrawlBossProjectileDamage,
  getBrawlBossProjectileThreatSnapshot,
  isBrawlBossProjectileHit,
  resolveBrawlBossContextAttack,
  resolveBrawlContextAttack,
} from "../app/brawl-logic.ts";

const projectile = {
  active: true,
  direction: -1,
  distanceTravelled: 100,
  id: -701,
  previousX: 230,
  x: 210,
  y: 410,
  z: 0,
};

const courier = {
  role: "hero",
  state: "walk",
  x: 220,
  y: 410,
  z: 0,
};

test("King Vex projectile cooldown is deterministic and initially ready", () => {
  assert.equal(getBrawlBossProjectileCooldownRemainingMs(4_000, -Infinity), 0);
  assert.equal(
    getBrawlBossProjectileCooldownRemainingMs(4_300, 4_000),
    BRAWL_BOSS_PROJECTILE_COOLDOWN_MS - 300,
  );
  assert.equal(
    getBrawlBossProjectileCooldownRemainingMs(
      4_000 + BRAWL_BOSS_PROJECTILE_COOLDOWN_MS,
      4_000,
    ),
    0,
  );
});

test("King Vex's projectile inherits the boss phase damage multiplier", () => {
  assert.equal(getBrawlBossProjectileDamage(1), BRAWL_BOSS_PROJECTILE_DAMAGE);
  assert.equal(
    getBrawlBossProjectileDamage(2),
    Math.round(BRAWL_BOSS_PROJECTILE_DAMAGE * 1.25),
  );
  assert.equal(
    getBrawlBossProjectileThreatSnapshot(projectile, 2)?.attackDamage,
    getBrawlBossProjectileDamage(2),
    "the courier must plan against the same phase-two damage the hit applies",
  );
});

test("King Vex chooses the chain shot only at useful range when cooled down", () => {
  assert.equal(
    resolveBrawlBossContextAttack({
      movingTowardTarget: true,
      projectileCooldownRemainingMs: 0,
      targetDistance: BRAWL_BOSS_PROJECTILE_MIN_TARGET_DISTANCE,
    }),
    "boss-chain-shot",
  );
  assert.equal(
    resolveBrawlBossContextAttack({
      movingTowardTarget: true,
      projectileCooldownRemainingMs: 0,
      targetDistance: BRAWL_BOSS_PROJECTILE_MAX_DISTANCE,
    }),
    "boss-chain-shot",
  );
  assert.equal(
    resolveBrawlBossContextAttack({
      movingTowardTarget: false,
      projectileCooldownRemainingMs: 1,
      targetDistance: 180,
    }),
    "boss-hammer",
  );
  assert.equal(
    resolveBrawlBossContextAttack({
      movingTowardTarget: true,
      projectileCooldownRemainingMs: 0,
      targetDistance: BRAWL_BOSS_PROJECTILE_MAX_DISTANCE + 1,
    }),
    "boss-charge",
  );
  assert.equal(
    resolveBrawlBossContextAttack({
      movingTowardTarget: true,
      projectileCooldownRemainingMs: 0,
      targetDistance: BRAWL_BOSS_PROJECTILE_MIN_TARGET_DISTANCE - 1,
    }),
    "boss-charge",
  );
});

test("the generic contextual resolver opts into the boss projectile explicitly", () => {
  const context = {
    airborne: false,
    archetype: "boss",
    comboAvailable: false,
    comboStep: 0,
    descending: false,
    movingTowardTarget: true,
    targetDistance: 180,
    targetStunned: false,
  };
  assert.equal(resolveBrawlContextAttack(context), "boss-charge");
  assert.equal(
    resolveBrawlContextAttack({
      ...context,
      bossProjectileCooldownRemainingMs: 0,
    }),
    "boss-chain-shot",
  );
  const projectileAttack = getBrawlAttackSpec("boss-chain-shot");
  assert.equal(projectileAttack.damage, 0);
  assert.equal(projectileAttack.frame, 4);
  assert.ok(projectileAttack.activeStartMs >= 350);
  assert.ok(
    projectileAttack.activeEndMs - projectileAttack.activeStartMs <= 80,
  );
});

test("the swept projectile hits through a frame segment at valid depth and height", () => {
  assert.equal(isBrawlBossProjectileHit({ projectile, target: courier }), true);
  assert.equal(
    isBrawlBossProjectileHit({
      projectile,
      target: {
        ...courier,
        x: Math.min(projectile.x, projectile.previousX) -
          BRAWL_BOSS_PROJECTILE_HIT_RADIUS,
      },
    }),
    true,
  );
  assert.equal(
    isBrawlBossProjectileHit({
      projectile,
      target: { ...courier, y: projectile.y + BRAWL_BOSS_PROJECTILE_DEPTH },
    }),
    true,
  );
  assert.equal(
    isBrawlBossProjectileHit({
      projectile,
      target: {
        ...courier,
        z: projectile.z + BRAWL_BOSS_PROJECTILE_HEIGHT_TOLERANCE,
      },
    }),
    true,
  );
});

test("the projectile misses outside its segment, lane, height or lifetime", () => {
  const misses = [
    {
      projectile,
      target: {
        ...courier,
        x:
          Math.max(projectile.x, projectile.previousX) +
          BRAWL_BOSS_PROJECTILE_HIT_RADIUS +
          0.01,
      },
    },
    {
      projectile,
      target: {
        ...courier,
        y: projectile.y + BRAWL_BOSS_PROJECTILE_DEPTH + 0.01,
      },
    },
    {
      projectile,
      target: {
        ...courier,
        z: projectile.z + BRAWL_BOSS_PROJECTILE_HEIGHT_TOLERANCE + 0.01,
      },
    },
    { projectile: { ...projectile, active: false }, target: courier },
    {
      projectile: {
        ...projectile,
        distanceTravelled: BRAWL_BOSS_PROJECTILE_MAX_DISTANCE + 0.01,
      },
      target: courier,
    },
  ];
  for (const miss of misses) {
    assert.equal(isBrawlBossProjectileHit(miss), false);
  }
});

test("the projectile never damages the courier while knocked down", () => {
  assert.equal(
    isBrawlBossProjectileHit({
      projectile,
      target: { ...courier, state: "knockdown" },
    }),
    false,
  );
});

test("an active projectile becomes a moving threat for the courier AI", () => {
  assert.deepEqual(getBrawlBossProjectileThreatSnapshot(projectile), {
    action: "attack",
    attackActiveInMs: 0,
    attackDamage: BRAWL_BOSS_PROJECTILE_DAMAGE,
    attackDepth: BRAWL_BOSS_PROJECTILE_DEPTH,
    attackRange: BRAWL_BOSS_PROJECTILE_HIT_RADIUS,
    facing: -1,
    hp: 1,
    id: projectile.id,
    kind: "projectile",
    selected: false,
    vx: -BRAWL_BOSS_PROJECTILE_SPEED,
    vy: 0,
    x: projectile.x,
    y: projectile.y,
  });
  assert.equal(
    getBrawlBossProjectileThreatSnapshot({ ...projectile, active: false }),
    null,
  );
  assert.equal(
    getBrawlBossProjectileThreatSnapshot({
      ...projectile,
      distanceTravelled: BRAWL_BOSS_PROJECTILE_MAX_DISTANCE + 1,
    }),
    null,
  );
});
