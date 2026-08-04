import assert from "node:assert/strict";
import test from "node:test";
import {
  BRAWL_KNOCKDOWN_DURATION_MS,
  BRAWL_KNOCKDOWN_GET_UP_END_MS,
  BRAWL_KNOCKDOWN_GROUND_END_MS,
  BRAWL_KNOCKDOWN_IMPACT_END_MS,
  BRAWL_KNOCKDOWN_RISE_PREP_START_MS,
  BRAWL_KNOCKDOWN_ROLL_END_MS,
  BRAWL_LIGHT_HIT_DURATION_MS,
  BRAWL_LIGHT_HIT_IMPACT_END_MS,
  BRAWL_LIGHT_HIT_RECOIL_END_MS,
  canBrawlTargetReceiveHit,
  getBrawlDamagePose,
  getBrawlDamageTransform,
  getBrawlJumpPose,
  shouldFinalizeBrawlDefeat,
} from "../app/brawl-logic.ts";

test("a neutral jump has takeoff, airborne and landing silhouettes", () => {
  assert.deepEqual(getBrawlJumpPose({ elapsedMs: 0, vz: 225, z: 1 }), {
    column: 2,
    offsetY: 4,
    phase: "takeoff",
    scaleY: 0.92,
    texture: "fighters",
  });
  assert.equal(
    getBrawlJumpPose({ elapsedMs: 120, vz: 120, z: 22 }).phase,
    "rise",
  );
  assert.equal(
    getBrawlJumpPose({ elapsedMs: 390, vz: 0, z: 45 }).phase,
    "apex",
  );
  assert.equal(
    getBrawlJumpPose({ elapsedMs: 620, vz: -120, z: 24 }).phase,
    "fall",
  );
  assert.deepEqual(getBrawlJumpPose({ elapsedMs: 760, vz: -190, z: 8 }), {
    column: 0,
    offsetY: 1,
    phase: "landing",
    scaleY: 0.92,
    texture: "jump",
  });
});

function pose(state, elapsedMs, z = 0, landedAtMs = null) {
  return getBrawlDamagePose({ elapsedMs, landedAtMs, state, z });
}

test("a light hit advances from a brief impact through recoil to neutral", () => {
  assert.deepEqual(pose("hit", 0), { column: 6, phase: "impact" });
  assert.deepEqual(pose("hit", BRAWL_LIGHT_HIT_IMPACT_END_MS - 0.01), {
    column: 6,
    phase: "impact",
  });
  assert.deepEqual(pose("hit", BRAWL_LIGHT_HIT_IMPACT_END_MS), {
    column: 2,
    phase: "recoil",
  });
  assert.deepEqual(pose("hit", BRAWL_LIGHT_HIT_RECOIL_END_MS - 0.01), {
    column: 2,
    phase: "recoil",
  });
  assert.deepEqual(pose("hit", BRAWL_LIGHT_HIT_RECOIL_END_MS), {
    column: 0,
    phase: "neutral",
  });
  assert.deepEqual(pose("hit", BRAWL_LIGHT_HIT_DURATION_MS - 0.01), {
    column: 0,
    phase: "neutral",
  });
});

test("a knockdown holds a complete airborne, ground and get-up timeline", () => {
  const landing = 380;
  assert.deepEqual(pose("knockdown", 0, 4), {
    column: 6,
    phase: "impact",
  });
  assert.deepEqual(pose("knockdown", BRAWL_KNOCKDOWN_IMPACT_END_MS, 4), {
    column: 6,
    phase: "airborne",
  });
  assert.deepEqual(
    pose("knockdown", landing + BRAWL_KNOCKDOWN_DURATION_MS, 20, null),
    { column: 6, phase: "airborne" },
  );
  assert.deepEqual(
    pose(
      "knockdown",
      landing + BRAWL_KNOCKDOWN_GROUND_END_MS - 0.01,
      0,
      landing,
    ),
    { column: 7, phase: "grounded" },
  );
  assert.deepEqual(
    pose(
      "knockdown",
      landing + BRAWL_KNOCKDOWN_GROUND_END_MS,
      0,
      landing,
    ),
    { column: 6, phase: "get-up" },
  );
  assert.deepEqual(
    pose(
      "knockdown",
      landing + BRAWL_KNOCKDOWN_ROLL_END_MS,
      0,
      landing,
    ),
    { column: 2, phase: "get-up" },
  );
  assert.deepEqual(
    pose(
      "knockdown",
      landing + BRAWL_KNOCKDOWN_GET_UP_END_MS - 0.01,
      0,
      landing,
    ),
    { column: 2, phase: "get-up" },
  );
  assert.deepEqual(
    pose(
      "knockdown",
      landing + BRAWL_KNOCKDOWN_GET_UP_END_MS,
      0,
      landing,
    ),
    { column: 0, phase: "neutral" },
  );
  assert.deepEqual(
    pose(
      "knockdown",
      landing + BRAWL_KNOCKDOWN_DURATION_MS - 0.01,
      0,
      landing,
    ),
    { column: 0, phase: "neutral" },
  );
});

test("damage poses remain full-body selections without alpha or crop data", () => {
  for (const result of [
    pose("hit", 0),
    pose("hit", BRAWL_LIGHT_HIT_IMPACT_END_MS),
    pose("knockdown", 0, 12),
    pose("knockdown", 300, 0),
    pose("knockdown", BRAWL_KNOCKDOWN_GROUND_END_MS, 0),
  ]) {
    assert.deepEqual(Object.keys(result).sort(), ["column", "phase"]);
  }
});

test("the courier remains untouchable for every grounded knockdown pose", () => {
  for (const elapsedMs of [
    0,
    BRAWL_KNOCKDOWN_GROUND_END_MS - 0.01,
    BRAWL_KNOCKDOWN_GROUND_END_MS,
    BRAWL_KNOCKDOWN_GET_UP_END_MS,
    BRAWL_KNOCKDOWN_DURATION_MS - 0.01,
  ]) {
    assert.equal(
      canBrawlTargetReceiveHit({ role: "hero", state: "knockdown" }),
      false,
      `courier was vulnerable at ${elapsedMs} ms (${pose("knockdown", elapsedMs).phase})`,
    );
  }
  assert.equal(canBrawlTargetReceiveHit({ role: "hero", state: "idle" }), true);
});

test("invalid negative timing is clamped to the first readable pose", () => {
  assert.deepEqual(pose("hit", -100), { column: 6, phase: "impact" });
  assert.deepEqual(pose("knockdown", Number.NaN, -4), {
    column: 6,
    phase: "impact",
  });
});

test("damage transforms prepare the prone body and rise without fading it", () => {
  const landing = 380;
  const prone = getBrawlDamageTransform({
    elapsedMs: landing + BRAWL_KNOCKDOWN_RISE_PREP_START_MS,
    facing: 1,
    landedAtMs: landing,
    phase: "grounded",
  });
  const prepared = getBrawlDamageTransform({
    elapsedMs: landing + BRAWL_KNOCKDOWN_GROUND_END_MS,
    facing: 1,
    landedAtMs: landing,
    phase: "grounded",
  });
  const rising = getBrawlDamageTransform({
    elapsedMs:
      landing +
      (BRAWL_KNOCKDOWN_ROLL_END_MS +
        BRAWL_KNOCKDOWN_GET_UP_END_MS) /
        2,
    facing: 1,
    landedAtMs: landing,
    phase: "get-up",
  });
  assert.deepEqual(prone, {
    angle: 0,
    offsetX: 0,
    offsetY: 0,
    scaleY: 1,
  });
  assert.equal(prepared.angle, 0);
  assert.equal(prepared.offsetX, 1);
  assert.equal(prepared.scaleY, 0.96);
  assert.ok(rising.scaleY > 0.94 && rising.scaleY < 1);
  assert.ok(rising.angle < 0 && rising.angle > -6);
  assert.deepEqual(Object.keys(rising).sort(), [
    "angle",
    "offsetX",
    "offsetY",
    "scaleY",
  ]);
});

test("a lethal enemy finishes its fall before becoming a defeated body", () => {
  assert.equal(
    shouldFinalizeBrawlDefeat({
      groundedElapsedMs: BRAWL_KNOCKDOWN_GROUND_END_MS + 500,
      pendingDeath: true,
      state: "knockdown",
      z: 12,
    }),
    false,
  );
  assert.equal(
    shouldFinalizeBrawlDefeat({
      groundedElapsedMs: BRAWL_KNOCKDOWN_GROUND_END_MS - 0.01,
      pendingDeath: true,
      state: "knockdown",
      z: 0,
    }),
    false,
  );
  assert.equal(
    shouldFinalizeBrawlDefeat({
      groundedElapsedMs: BRAWL_KNOCKDOWN_GROUND_END_MS,
      pendingDeath: true,
      state: "knockdown",
      z: 0,
    }),
    true,
  );
});
