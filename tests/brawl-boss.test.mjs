import assert from "node:assert/strict";
import test from "node:test";

import {
  BRAWL_BOSS_MAX_HEALTH,
  BRAWL_BOSS_PHASE_MULTIPLIERS,
  BRAWL_BOSS_PHASE_TWO_HEALTH_RATIO,
  canBrawlTargetReceiveHit,
  getBrawlArchetypeStats,
  getBrawlAttackSpec,
  getBrawlBossPhase,
  getBrawlBossPhaseMultipliers,
  isBrawlAttackHit,
} from "../app/brawl-logic.ts";

test("King Vex enters phase two deterministically at half health", () => {
  const halfHealth = BRAWL_BOSS_MAX_HEALTH * BRAWL_BOSS_PHASE_TWO_HEALTH_RATIO;

  assert.equal(getBrawlBossPhase(BRAWL_BOSS_MAX_HEALTH), 1);
  assert.equal(getBrawlBossPhase(halfHealth + 1), 1);
  assert.equal(getBrawlBossPhase(halfHealth), 2);
  assert.equal(getBrawlBossPhase(halfHealth - 1), 2);
  assert.equal(getBrawlBossPhase(0), 2);
});

test("King Vex phase calculation supports an explicit maximum health", () => {
  assert.equal(getBrawlBossPhase(151, 300), 1);
  assert.equal(getBrawlBossPhase(150, 300), 2);
});

test("phase two is faster, stronger and has shorter attacks", () => {
  assert.deepEqual(getBrawlBossPhaseMultipliers(1), {
    attackDurationMultiplier: 1,
    damageMultiplier: 1,
    speedMultiplier: 1,
  });
  assert.deepEqual(getBrawlBossPhaseMultipliers(2), {
    attackDurationMultiplier: 0.8,
    damageMultiplier: 1.25,
    speedMultiplier: 1.2,
  });
  assert.equal(
    getBrawlBossPhaseMultipliers(2),
    BRAWL_BOSS_PHASE_MULTIPLIERS[2],
  );
});

test("phase helpers leave the existing boss baseline unchanged", () => {
  assert.deepEqual(getBrawlArchetypeStats("boss"), {
    damageScale: 1.22,
    maxHp: BRAWL_BOSS_MAX_HEALTH,
    speed: 68,
  });
  assert.equal(getBrawlAttackSpec("boss-hammer").damage, 22);
  assert.equal(getBrawlAttackSpec("boss-hammer").durationMs, 540);
});

test("King Vex cannot be stun-locked during his knockdown recovery", () => {
  const boss = {
    role: "boss",
    state: "knockdown",
    x: 156,
    y: 410,
    z: 0,
  };

  assert.equal(
    isBrawlAttackHit({
      attacker: { facing: 1, x: 100, y: 410, z: 0 },
      attack: getBrawlAttackSpec("long-kick"),
      target: boss,
    }),
    true,
    "the overlapping attack still reaches the boss geometrically",
  );
  assert.equal(
    canBrawlTargetReceiveHit(boss),
    false,
    "target selection must reject King Vex until he gets back up",
  );
  assert.equal(
    canBrawlTargetReceiveHit({ role: "boss", state: "idle" }),
    true,
  );
  assert.equal(
    canBrawlTargetReceiveHit({ role: "enemy", state: "knockdown" }),
    true,
    "ordinary gang fighters keep their existing knockdown behavior",
  );
});
