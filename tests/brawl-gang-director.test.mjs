import assert from "node:assert/strict";
import test from "node:test";

import {
  BRAWL_GANG_ENGAGEMENT_PROFILES,
  planBrawlGangDirector,
} from "../app/brawl-logic.ts";

const hero = {
  state: "idle",
  x: 500,
  y: 420,
};

function agent(overrides = {}) {
  return {
    archetype: "striker",
    autoReadyAtMs: 0,
    facing: 1,
    id: 1,
    pendingDeath: false,
    present: true,
    selected: false,
    state: "idle",
    x: 456,
    y: 420,
    ...overrides,
  };
}

function plan(agents, director = { committedId: null, lastAttackerId: null }, overrides = {}) {
  return planBrawlGangDirector({
    agents,
    director,
    hero: overrides.hero ?? hero,
    nowMs: overrides.nowMs ?? 1_000,
  });
}

function directive(result, actorId) {
  return result.directives.find((candidate) => candidate.actorId === actorId);
}

test("the director commits exactly one valid autonomous fighter", () => {
  const result = plan([
    agent({ id: 1, selected: true }),
    agent({ id: 2, pendingDeath: true }),
    agent({ id: 3, present: false }),
    agent({ id: 4, state: "hit" }),
    agent({ id: 5 }),
    agent({ id: 6, x: 680 }),
  ]);

  assert.deepEqual(result.directives.map(({ actorId }) => actorId), [5, 6]);
  assert.equal(result.state.committedId, 5);
  assert.equal(
    result.directives.filter(({ mode }) => mode === "attack").length,
    1,
  );
  assert.deepEqual(directive(result, 5), {
    actorId: 5,
    attack: true,
    facing: 1,
    jump: false,
    mode: "attack",
    moveX: 0,
    moveY: 0,
    targetX: 456,
    targetY: 420,
  });
});

test("an existing commitment survives approach and the active attack", () => {
  const approaching = plan(
    [agent({ id: 2, x: 720, y: 470 }), agent({ id: 3 })],
    { committedId: 2, lastAttackerId: 1 },
  );

  assert.equal(approaching.state.committedId, 2);
  assert.equal(directive(approaching, 2)?.mode, "engage");
  assert.equal(directive(approaching, 3)?.mode, "hold");

  const striking = plan(
    [
      agent({
        autoReadyAtMs: 2_000,
        id: 2,
        state: "attack",
        x: 456,
      }),
      agent({ id: 3 }),
    ],
    { committedId: 2, lastAttackerId: 1 },
  );

  assert.equal(striking.state.committedId, 2);
  assert.equal(directive(striking, 2)?.mode, "attack");
  assert.equal(directive(striking, 2)?.attack, false);
});

test("selecting or disabling the committed fighter hands its token back", () => {
  for (const unavailable of [
    { selected: true },
    { pendingDeath: true },
    { present: false },
    { state: "knockdown" },
  ]) {
    const result = plan(
      [agent({ id: 2, ...unavailable }), agent({ id: 3 })],
      { committedId: 2, lastAttackerId: 1 },
    );

    assert.equal(result.state.committedId, 3);
    assert.equal(result.state.lastAttackerId, 2);
    assert.equal(directive(result, 2), undefined);
  }
});

test("recovery releases the turn and rotates it to another fighter", () => {
  const result = plan(
    [
      agent({ autoReadyAtMs: 2_000, id: 2, x: 470, y: 400 }),
      agent({ id: 3 }),
      agent({ id: 4, x: 700 }),
    ],
    { committedId: 2, lastAttackerId: 1 },
  );

  assert.deepEqual(result.state, {
    committedId: 3,
    lastAttackerId: 2,
  });
  assert.deepEqual(directive(result, 2), {
    actorId: 2,
    attack: false,
    facing: 1,
    jump: false,
    mode: "recover",
    moveX: -1,
    moveY: -1,
    targetX: 388,
    targetY: 352,
  });
  assert.equal(directive(result, 3)?.mode, "attack");
  assert.equal(directive(result, 4)?.mode, "hold");
});

test("the last attacker pays a strong repeat penalty but remains a fallback", () => {
  const rotated = plan(
    [agent({ id: 1, x: 490 }), agent({ id: 2, x: 400 })],
    { committedId: null, lastAttackerId: 1 },
  );
  assert.equal(rotated.state.committedId, 2);

  const onlyChoice = plan([agent({ id: 1, x: 490 })], {
    committedId: null,
    lastAttackerId: 1,
  });
  assert.equal(onlyChoice.state.committedId, 1);
});

test("engagement windows produce contextual strike and jump directives", () => {
  const cases = [
    {
      agent: agent({ archetype: "striker", id: 1, x: 456 }),
      attack: true,
      jump: false,
      profile: BRAWL_GANG_ENGAGEMENT_PROFILES.striker,
    },
    {
      agent: agent({ archetype: "enforcer", id: 2, x: 442 }),
      attack: true,
      jump: false,
      profile: BRAWL_GANG_ENGAGEMENT_PROFILES.enforcer,
    },
    {
      agent: agent({ archetype: "acrobat", id: 3, x: 424 }),
      attack: false,
      jump: true,
      profile: BRAWL_GANG_ENGAGEMENT_PROFILES.acrobat,
    },
  ];

  for (const entry of cases) {
    const result = plan([entry.agent]);
    const action = directive(result, entry.agent.id);
    assert.equal(action?.mode, "attack");
    assert.equal(action?.attack, entry.attack);
    assert.equal(action?.jump, entry.jump);
    assert.equal(
      Math.abs(action.targetX - hero.x),
      entry.profile.preferredDistance,
    );
  }
});

test("the engager aligns depth before closing horizontally", () => {
  const result = plan([agent({ id: 7, x: 456, y: 460 })]);
  const action = directive(result, 7);

  assert.equal(action?.mode, "engage");
  assert.equal(action?.attack, false);
  assert.equal(action?.moveX, 0);
  assert.equal(action?.moveY, -1);
});

test("waiting positions rotate deterministically after each attacker", () => {
  const agents = [
    agent({ id: 1, state: "attack" }),
    agent({ id: 2, x: 700 }),
    agent({ id: 3, x: 720 }),
  ];
  const forward = plan(agents, { committedId: 1, lastAttackerId: 4 });
  const reversed = plan(agents.toReversed(), {
    committedId: 1,
    lastAttackerId: 4,
  });

  assert.deepEqual(forward, reversed);
  assert.deepEqual(
    forward.directives
      .filter(({ mode }) => mode === "hold")
      .map(({ targetX, targetY }) => ({ targetX, targetY })),
    [
      { targetX: 612, targetY: 378 },
      { targetX: 612, targetY: 446 },
    ],
  );
});

test("all autonomous fighters hold while the courier is down", () => {
  for (const state of ["knockdown", "dead"]) {
    const result = plan(
      [agent({ id: 1 }), agent({ autoReadyAtMs: 2_000, id: 2 })],
      { committedId: 1, lastAttackerId: 8 },
      { hero: { ...hero, state } },
    );

    assert.deepEqual(result.state, {
      committedId: null,
      lastAttackerId: 1,
    });
    assert.ok(
      result.directives.every(
        ({ attack, jump, mode, moveX, moveY }) =>
          mode === "hold" &&
          !attack &&
          !jump &&
          moveX === 0 &&
          moveY === 0,
      ),
    );
  }
});
