import assert from "node:assert/strict";
import test from "node:test";

import {
  clampBrawlPostSeparationPosition,
  getBrawlCourierKnockoutTransition,
  stepBrawlAttackMomentum,
} from "../app/brawl-motion.ts";
import {
  BRAWL_HERO_SCREEN_MARGIN,
  BRAWL_KNOCKDOWN_GROUND_END_MS,
  BRAWL_LANE_BOTTOM,
  BRAWL_LANE_TOP,
  canBrawlTargetReceiveHit,
} from "../app/brawl-logic.ts";

test("an airborne attack carries horizontal and depth momentum with smooth decay", () => {
  let vx = 84;
  let vy = -42;
  let travelledX = 0;
  let travelledY = 0;

  for (let frame = 0; frame < 27; frame += 1) {
    const step = stepBrawlAttackMomentum({
      airborneAttack: true,
      stepSeconds: 1 / 60,
      vx,
      vy,
    });
    travelledX += step.deltaX;
    travelledY += step.deltaY;
    vx = step.nextVx;
    vy = step.nextVy;
  }

  assert.ok(travelledX > 20 && travelledX < 30);
  assert.ok(travelledY < -10 && travelledY > -15);
  assert.ok(vx > 0 && vx < 42);
  assert.ok(vy < 0 && Math.abs(vy) < 21);
});

test("a grounded attack receives no airborne momentum", () => {
  assert.deepEqual(
    stepBrawlAttackMomentum({
      airborneAttack: false,
      stepSeconds: 1 / 60,
      vx: 84,
      vy: -42,
    }),
    { deltaX: 0, deltaY: 0, nextVx: 0, nextVy: 0 },
  );
});

test("post-separation bounds keep the courier inside the camera gate and every fighter in lane", () => {
  const cameraX = 400;
  const heroMaximumX = 878;
  const minimumHeroX = cameraX + BRAWL_HERO_SCREEN_MARGIN;

  assert.deepEqual(
    clampBrawlPostSeparationPosition({
      heroMaximumX,
      heroMinimumX: minimumHeroX,
      laneBottom: BRAWL_LANE_BOTTOM,
      laneTop: BRAWL_LANE_TOP,
      role: "hero",
      x: minimumHeroX - 22,
      y: BRAWL_LANE_TOP - 18,
    }),
    { x: minimumHeroX, y: BRAWL_LANE_TOP },
  );
  assert.deepEqual(
    clampBrawlPostSeparationPosition({
      heroMaximumX,
      heroMinimumX: minimumHeroX,
      laneBottom: BRAWL_LANE_BOTTOM,
      laneTop: BRAWL_LANE_TOP,
      role: "hero",
      x: heroMaximumX + 22,
      y: BRAWL_LANE_BOTTOM + 18,
    }),
    { x: heroMaximumX, y: BRAWL_LANE_BOTTOM },
  );
  assert.deepEqual(
    clampBrawlPostSeparationPosition({
      heroMaximumX,
      heroMinimumX: minimumHeroX,
      laneBottom: BRAWL_LANE_BOTTOM,
      laneTop: BRAWL_LANE_TOP,
      role: "enemy",
      x: cameraX - 80,
      y: BRAWL_LANE_BOTTOM + 18,
    }),
    { x: cameraX - 80, y: BRAWL_LANE_BOTTOM },
  );
});

test("a courier knockout waits for the full fall and grounded pause before resolving", () => {
  const transition = (overrides = {}) =>
    getBrawlCourierKnockoutTransition({
      groundedElapsedMs: BRAWL_KNOCKDOWN_GROUND_END_MS,
      groundPauseMs: BRAWL_KNOCKDOWN_GROUND_END_MS,
      lives: 2,
      pendingKnockout: true,
      state: "knockdown",
      z: 0,
      ...overrides,
    });

  assert.equal(transition({ pendingKnockout: false }), "none");
  assert.equal(transition({ z: 4 }), "wait");
  assert.equal(
    transition({
      groundedElapsedMs: BRAWL_KNOCKDOWN_GROUND_END_MS - 1,
    }),
    "wait",
  );
  assert.equal(transition(), "respawn");
  assert.equal(transition({ lives: 0 }), "defeat");
});

test("the courier remains untargetable while the knockout transition is grounded", () => {
  assert.equal(
    canBrawlTargetReceiveHit({ role: "hero", state: "knockdown" }),
    false,
  );
});
