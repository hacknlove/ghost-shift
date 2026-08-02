import assert from "node:assert/strict";
import test from "node:test";
import {
  DIRECTION_NAMES,
  MAZE,
  OPPOSITE,
  decideGhostMove,
  decideGhostSequenceMove,
  getAvailableDirections,
  getNeighbor,
  keyFor,
  nextGhostIndex,
  planRunnerMove,
  previousGhostIndex,
  regenerateMaze,
  shouldAutoReleaseGhosts,
} from "../app/game-logic.ts";

const ghostStarts = [
  { x: 7, y: 11, direction: "left" },
  { x: 10, y: 11, direction: "up" },
  { x: 12, y: 11, direction: "up" },
  { x: 15, y: 11, direction: "right" },
];
const runnerStart = { x: 11, y: 3, direction: "right" };

function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1_664_525) + 1_013_904_223) >>> 0;
    return state / 4_294_967_296;
  };
}

test("procedural mazes are varied, symmetric, connected and playable", () => {
  const layouts = new Set();

  for (let seed = 1; seed <= 12; seed += 1) {
    const maze = regenerateMaze(seededRandom(seed));
    layouts.add(maze.join("\n"));

    assert.equal(maze.length, 25);
    assert.ok(maze.every((row) => row.length === 23));
    assert.equal(maze.join("").split("o").length - 1, 4);

    for (const row of maze) {
      assert.equal(row, [...row].reverse().join(""));
    }

    for (const spawn of [runnerStart, ...ghostStarts]) {
      assert.notEqual(maze[spawn.y][spawn.x], "#");
      assert.notEqual(maze[spawn.y][spawn.x], "h");
      assert.notEqual(maze[spawn.y][spawn.x], "g");
    }

    const walkable = [];
    for (let y = 0; y < maze.length; y += 1) {
      for (let x = 0; x < maze[0].length; x += 1) {
        if (maze[y][x] === "." || maze[y][x] === "o") walkable.push({ x, y });
      }
    }

    const reached = new Set([keyFor(walkable[0].x, walkable[0].y)]);
    const queue = [walkable[0]];
    for (let index = 0; index < queue.length; index += 1) {
      const point = queue[index];
      for (const direction of DIRECTION_NAMES) {
        const neighbor = getNeighbor(point.x, point.y, direction);
        if (!neighbor) continue;
        const key = keyFor(neighbor.x, neighbor.y);
        if (reached.has(key)) continue;
        reached.add(key);
        queue.push(neighbor);
      }
    }
    assert.equal(reached.size, walkable.length);
  }

  assert.ok(layouts.size >= 10);
});

test("ghosts keep going straight whenever the path ahead is open", () => {
  for (let y = 0; y < MAZE.length; y += 1) {
    for (let x = 0; x < MAZE[0].length; x += 1) {
      for (const direction of DIRECTION_NAMES) {
        if (!getNeighbor(x, y, direction)) continue;
        const decision = decideGhostMove({ x, y, direction }, null, () => 0.99);
        assert.equal(decision.direction, direction);
        assert.equal(decision.obeyedCommand, false);
      }
    }
  }
});

test("Tab cycles through all four ghosts and wraps around", () => {
  assert.equal(nextGhostIndex(0), 1);
  assert.equal(nextGhostIndex(1), 2);
  assert.equal(nextGhostIndex(2), 3);
  assert.equal(nextGhostIndex(3), 0);
  assert.equal(previousGhostIndex(0), 3);
  assert.equal(previousGhostIndex(3), 2);
});

test("the house opens automatically only when every ghost is jailed", () => {
  assert.equal(
    shouldAutoReleaseGhosts([
      { jailed: true },
      { jailed: true },
      { jailed: true },
      { jailed: true },
    ]),
    true,
  );
  assert.equal(
    shouldAutoReleaseGhosts([
      { jailed: true },
      { jailed: true },
      { jailed: false },
      { jailed: true },
    ]),
    false,
  );
});

test("an explicit command may reverse a ghost", () => {
  const decision = decideGhostSequenceMove(
    { x: 11, y: 11, direction: "right" },
    ["left", "up"],
  );
  assert.equal(decision.direction, "left");
  assert.equal(decision.obeyedCommand, true);
  assert.deepEqual(decision.remainingSequence, ["up"]);
});

test("an impossible first direction stays at the front of its sequence", () => {
  const decision = decideGhostSequenceMove(
    { x: 11, y: 11, direction: "right" },
    ["down", "left"],
  );
  assert.equal(decision.direction, "right");
  assert.equal(decision.obeyedCommand, false);
  assert.deepEqual(decision.remainingSequence, ["down", "left"]);
});

test("ghosts reverse only at a dead end", () => {
  let checkedDeadEnd = false;

  for (let y = 0; y < MAZE.length; y += 1) {
    for (let x = 0; x < MAZE[0].length; x += 1) {
      const available = getAvailableDirections(x, y);
      if (available.length !== 1) continue;
      const exit = available[0];
      const incoming = OPPOSITE[exit];
      const decision = decideGhostMove({ x, y, direction: incoming }, null);
      assert.equal(decision.direction, exit);
      checkedDeadEnd = true;
    }
  }

  assert.equal(checkedDeadEnd, true);
});

test("the house and its gate are closed to normal maze movement", () => {
  assert.equal(getNeighbor(11, 11, "down"), null);
  assert.equal(getNeighbor(10, 12, "down"), null);
  assert.equal(getNeighbor(12, 12, "down"), null);
});

test("powered PAC-AI hunts a nearby ghost when there is enough time", () => {
  const direction = planRunnerMove({
    runner: { x: 11, y: 3, direction: "left" },
    ghosts: [{ x: 15, y: 3, direction: "left", progress: 0 }],
    pellets: new Set([keyFor(1, 21)]),
    runnerSpeed: 4.15,
    ghostSpeed: 3.85,
    powerStepsRemaining: 30,
  });

  assert.equal(direction, "right");
});

test("PAC-AI clears the maze without help from uncommanded ghosts", () => {
  const random = seededRandom(1);
  const pellets = new Set();
  const visits = new Map([[keyFor(runnerStart.x, runnerStart.y), 1]]);
  let ghosts = structuredClone(ghostStarts);
  let runner = { ...runnerStart };
  let ghostProgress = 0;
  let stepsSincePellet = 0;
  let caught = false;

  for (let y = 0; y < MAZE.length; y += 1) {
    for (let x = 0; x < MAZE[0].length; x += 1) {
      if (MAZE[y][x] === "." || MAZE[y][x] === "o") {
        pellets.add(keyFor(x, y));
      }
    }
  }
  for (const spawn of [runner, ...ghosts]) {
    pellets.delete(keyFor(spawn.x, spawn.y));
  }

  for (let step = 0; step < 1_400 && pellets.size > 0 && !caught; step += 1) {
    const direction = planRunnerMove({
      runner: { ...runner, progress: 0 },
      ghosts: ghosts.map((ghost) => ({ ...ghost, progress: ghostProgress })),
      pellets,
      runnerSpeed: 4.15,
      ghostSpeed: 3.85,
      visitCounts: visits,
      stepsSincePellet,
    });
    const previousRunner = { ...runner };
    const previousGhosts = structuredClone(ghosts);
    runner = { ...getNeighbor(runner.x, runner.y, direction), direction };

    const runnerKey = keyFor(runner.x, runner.y);
    visits.set(runnerKey, (visits.get(runnerKey) ?? 0) + 1);
    stepsSincePellet += 1;
    if (pellets.delete(runnerKey)) stepsSincePellet = 0;

    ghostProgress += 3.85 / 4.15;
    if (ghostProgress >= 1) {
      ghostProgress -= 1;
      ghosts = ghosts.map((ghost) => {
        const ghostDirection = decideGhostMove(ghost, null, random).direction;
        return {
          ...getNeighbor(ghost.x, ghost.y, ghostDirection),
          direction: ghostDirection,
        };
      });
    }

    caught = ghosts.some(
      (ghost, index) =>
        (ghost.x === runner.x && ghost.y === runner.y) ||
        (previousGhosts[index].x === runner.x &&
          previousGhosts[index].y === runner.y &&
          ghost.x === previousRunner.x &&
          ghost.y === previousRunner.y),
    );
  }

  assert.equal(caught, false);
  assert.equal(pellets.size, 0);
});
