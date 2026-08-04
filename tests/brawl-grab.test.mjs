import assert from "node:assert/strict";
import test from "node:test";
import {
  BRAWL_GRAB_BREAK_DEPTH,
  BRAWL_GRAB_BREAK_DISTANCE,
  BRAWL_GRAB_DEPTH,
  BRAWL_GRAB_HELD_STRIKE_DAMAGE,
  BRAWL_GRAB_MAX_HELD_STRIKES,
  BRAWL_GRAB_MAX_HOLD_MS,
  BRAWL_GRAB_RANGE,
  BRAWL_GRAB_THROW_DAMAGE,
  BRAWL_GRAB_THROW_KNOCKBACK,
  canStartBrawlGrab,
  getBrawlGrabBreakReason,
  resolveBrawlGrabFollowUp,
} from "../app/brawl-logic.ts";

const grabber = {
  facing: 1,
  role: "enemy",
  state: "idle",
  x: 100,
  y: 410,
  z: 0,
};

const courier = {
  facing: -1,
  role: "hero",
  state: "hit",
  x: 100 + BRAWL_GRAB_RANGE,
  y: 410 + BRAWL_GRAB_DEPTH,
  z: 0,
};

test("a brawl grab starts only against a close, grounded opponent in front", () => {
  assert.equal(canStartBrawlGrab({ grabber, target: courier }), true);
  assert.equal(
    canStartBrawlGrab({
      grabber,
      target: { ...courier, x: 100 + BRAWL_GRAB_RANGE + 0.01 },
    }),
    false,
  );
  assert.equal(
    canStartBrawlGrab({
      grabber,
      target: { ...courier, x: 94 },
    }),
    false,
  );
  assert.equal(
    canStartBrawlGrab({
      grabber,
      target: { ...courier, y: 410 + BRAWL_GRAB_DEPTH + 0.01 },
    }),
    false,
  );
  assert.equal(
    canStartBrawlGrab({ grabber, target: { ...courier, z: 9 } }),
    false,
  );
});

test("a brawl grab rejects allies, disabled grabbers and invalid targets", () => {
  assert.equal(
    canStartBrawlGrab({
      grabber,
      target: { ...courier, role: "enemy" },
    }),
    false,
  );
  for (const state of ["attack", "hit", "jump", "knockdown", "dead"]) {
    assert.equal(
      canStartBrawlGrab({ grabber: { ...grabber, state }, target: courier }),
      false,
      `grabber state ${state}`,
    );
  }
  for (const state of ["attack", "jump", "knockdown", "dead"]) {
    assert.equal(
      canStartBrawlGrab({ grabber, target: { ...courier, state } }),
      false,
      `target state ${state}`,
    );
  }
});

test("a valid hold breaks deterministically on release, interruption or separation", () => {
  assert.equal(
    getBrawlGrabBreakReason({ elapsedMs: 0, grabber, target: courier }),
    null,
  );
  assert.equal(
    getBrawlGrabBreakReason({
      elapsedMs: 0,
      grabber,
      released: true,
      target: courier,
    }),
    "released",
  );
  assert.equal(
    getBrawlGrabBreakReason({
      elapsedMs: 0,
      grabber: { ...grabber, state: "hit" },
      target: courier,
    }),
    "grabber-disabled",
  );
  assert.equal(
    getBrawlGrabBreakReason({
      elapsedMs: 0,
      grabber,
      target: { ...courier, state: "attack" },
    }),
    "target-disabled",
  );
  assert.equal(
    getBrawlGrabBreakReason({
      elapsedMs: 0,
      grabber,
      target: { ...courier, x: grabber.x + BRAWL_GRAB_BREAK_DISTANCE + 0.01 },
    }),
    "separated",
  );
  assert.equal(
    getBrawlGrabBreakReason({
      elapsedMs: 0,
      grabber,
      target: { ...courier, y: grabber.y + BRAWL_GRAB_BREAK_DEPTH + 0.01 },
    }),
    "separated",
  );
  assert.equal(
    getBrawlGrabBreakReason({
      elapsedMs: BRAWL_GRAB_MAX_HOLD_MS,
      grabber,
      target: courier,
    }),
    "expired",
  );
});

test("neutral attacks strike a held target twice, then the next attack throws", () => {
  const target = { role: "hero", state: "hit" };
  const first = resolveBrawlGrabFollowUp({
    attackPressed: true,
    facing: 1,
    heldStrikeCount: 0,
    jumpPressed: false,
    moveX: 0,
    target,
  });
  assert.deepEqual(first, {
    damage: BRAWL_GRAB_HELD_STRIKE_DAMAGE,
    direction: 1,
    endsGrab: false,
    heldStrikeCount: 1,
    kind: "held-strike",
    knockback: 0,
    knockdown: false,
  });

  const second = resolveBrawlGrabFollowUp({
    attackPressed: true,
    facing: 1,
    heldStrikeCount: first.heldStrikeCount,
    jumpPressed: false,
    moveX: 0,
    target,
  });
  assert.equal(second.kind, "held-strike");
  assert.equal(second.heldStrikeCount, BRAWL_GRAB_MAX_HELD_STRIKES);

  const thrown = resolveBrawlGrabFollowUp({
    attackPressed: true,
    facing: 1,
    heldStrikeCount: second.heldStrikeCount,
    jumpPressed: false,
    moveX: 0,
    target,
  });
  assert.deepEqual(thrown, {
    damage: BRAWL_GRAB_THROW_DAMAGE,
    direction: 1,
    endsGrab: true,
    heldStrikeCount: BRAWL_GRAB_MAX_HELD_STRIKES,
    kind: "throw",
    knockback: BRAWL_GRAB_THROW_KNOCKBACK,
    knockdown: true,
  });
});

test("directional attack or jump throws in the requested direction", () => {
  const target = { role: "hero", state: "hit" };
  const backwardThrow = resolveBrawlGrabFollowUp({
    attackPressed: true,
    facing: 1,
    heldStrikeCount: 0,
    jumpPressed: false,
    moveX: -1,
    target,
  });
  assert.equal(backwardThrow.kind, "throw");
  assert.equal(backwardThrow.direction, -1);

  const jumpThrow = resolveBrawlGrabFollowUp({
    attackPressed: false,
    facing: -1,
    heldStrikeCount: 1,
    jumpPressed: true,
    moveX: 0,
    target,
  });
  assert.equal(jumpThrow.kind, "throw");
  assert.equal(jumpThrow.direction, -1);
});

test("a knocked-down courier is released without strike or throw damage", () => {
  assert.equal(
    getBrawlGrabBreakReason({
      elapsedMs: 0,
      grabber,
      target: { ...courier, state: "knockdown" },
    }),
    "target-protected",
  );
  assert.deepEqual(
    resolveBrawlGrabFollowUp({
      attackPressed: true,
      facing: 1,
      heldStrikeCount: 1,
      jumpPressed: false,
      moveX: -1,
      target: { role: "hero", state: "knockdown" },
    }),
    {
      damage: 0,
      direction: 0,
      endsGrab: true,
      heldStrikeCount: 1,
      kind: "release",
      knockback: 0,
      knockdown: false,
    },
  );
});
