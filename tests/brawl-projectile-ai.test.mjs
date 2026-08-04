import assert from "node:assert/strict";
import test from "node:test";
import {
  BRAWL_BOSS_PROJECTILE_DAMAGE,
  BRAWL_BOSS_PROJECTILE_DEPTH,
  BRAWL_BOSS_PROJECTILE_HIT_RADIUS,
  BRAWL_BOSS_PROJECTILE_SPEED,
  BRAWL_HERO_MAX_HEALTH,
  BRAWL_LANE_BOTTOM,
  BRAWL_LANE_TOP,
  planBrawlHeroAction,
} from "../app/brawl-logic.ts";

const hero = {
  airborne: false,
  comboStep: 0,
  hp: BRAWL_HERO_MAX_HEALTH,
  x: 500,
  y: (BRAWL_LANE_TOP + BRAWL_LANE_BOTTOM) / 2,
};

function projectile({
  id = -801,
  vx = -BRAWL_BOSS_PROJECTILE_SPEED,
  x,
  y = hero.y,
}) {
  return {
    action: "attack",
    attackActiveInMs: 0,
    attackDamage: BRAWL_BOSS_PROJECTILE_DAMAGE,
    attackDepth: BRAWL_BOSS_PROJECTILE_DEPTH,
    attackRange: BRAWL_BOSS_PROJECTILE_HIT_RADIUS,
    facing: vx < 0 ? -1 : 1,
    hp: 1,
    id,
    kind: "projectile",
    selected: false,
    vx,
    vy: 0,
    x,
    y,
  };
}

test("the courier dodges a fast projectile that crosses between planning samples", () => {
  const plan = planBrawlHeroAction({
    enemies: [projectile({ x: 590 })],
    gateX: 900,
    hero,
  });

  assert.equal(plan.intent.label, "JUMP THROUGH");
  assert.equal(plan.intent.attack, false);
  assert.equal(plan.intent.jump, true);
});

test("the three-step horizon anticipates a projectile before its final sample", () => {
  const plan = planBrawlHeroAction({
    enemies: [projectile({ x: 800 })],
    gateX: 900,
    hero,
  });

  assert.equal(plan.intent.label, "ADVANCE HIGH");
  assert.notEqual(plan.intent.moveY, 0);
  assert.equal(plan.intent.attack, false);
});

test("projectiles in another lane or behind and moving away do not distract the courier", () => {
  const otherLanePlan = planBrawlHeroAction({
    enemies: [projectile({ x: 700, y: BRAWL_LANE_BOTTOM - 5 })],
    gateX: 900,
    hero,
  });
  const passedShotPlan = planBrawlHeroAction({
    enemies: [projectile({ x: 440 })],
    gateX: 900,
    hero,
  });

  assert.equal(otherLanePlan.intent.label, "ADVANCE");
  assert.equal(passedShotPlan.intent.label, "ADVANCE");
});

test("a nearby projectile is a hazard, never an attack target or body blocker", () => {
  const plan = planBrawlHeroAction({
    enemies: [
      projectile({
        vx: BRAWL_BOSS_PROJECTILE_SPEED,
        x: 540,
      }),
    ],
    gateX: 900,
    hero,
  });

  assert.equal(plan.intent.label, "ADVANCE");
  assert.equal(plan.intent.attack, false);
});
