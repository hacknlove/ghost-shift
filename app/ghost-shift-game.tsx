"use client";

import { useEffect, useRef, useState } from "react";
import type Phaser from "phaser";
import { RetroAudio } from "./retro-audio";
import {
  COLS,
  DIRECTIONS,
  HOUSE_GATE,
  HOUSE_RESCUE_TILE,
  HOUSE_SLOTS,
  MAZE,
  ROWS,
  TUNNEL_ROW,
  decideGhostSequenceMove,
  getNeighbor,
  keyFor,
  nextGhostIndex,
  planRunnerMove,
  previousGhostIndex,
  regenerateMaze,
  shouldAutoReleaseGhosts,
  type DirectionName,
  type GridPoint,
} from "./game-logic";

const TILE_SIZE = 22;
const BOARD_WIDTH = COLS * TILE_SIZE;
const BOARD_HEIGHT = ROWS * TILE_SIZE;
const POWER_DURATION_MS = 9_000;
type GamePhase = "playing" | "won" | "lost";

type HudState = {
  jailed: number;
  muted: boolean;
  phase: GamePhase;
  powerRatio: number;
  powered: boolean;
  remaining: number;
  selectedGhost: number;
  sequences: string[][];
  total: number;
};

type Mover = {
  direction: DirectionName;
  kind: "ghost" | "runner";
  nextX: number;
  nextY: number;
  progress: number;
  renderX: number;
  renderY: number;
  speed: number;
  tileX: number;
  tileY: number;
  visual: Phaser.GameObjects.Graphics;
};

type GhostMover = Mover & {
  color: number;
  houseRoute: GridPoint[];
  jailed: boolean;
  leavingHouse: boolean;
  releaseAtMs: number;
};

const ghostStarts = [
  {
    x: 7,
    y: 11,
    direction: "left",
    color: 0xffd928,
    cssColor: "#ffd928",
    slot: "1",
    name: "YELLOW",
  },
  {
    x: 10,
    y: 11,
    direction: "up",
    color: 0x3972ff,
    cssColor: "#3972ff",
    slot: "2",
    name: "BLUE",
  },
  {
    x: 12,
    y: 11,
    direction: "up",
    color: 0xff3158,
    cssColor: "#ff3158",
    slot: "3",
    name: "RED",
  },
  {
    x: 15,
    y: 11,
    direction: "right",
    color: 0x3bd477,
    cssColor: "#3bd477",
    slot: "4",
    name: "GREEN",
  },
] satisfies Array<
  GridPoint & {
    direction: DirectionName;
    color: number;
    cssColor: string;
    slot: string;
    name: string;
  }
>;

const runnerStart = { x: 11, y: 3, direction: "right" } as const;

const touchDirections = [
  { direction: "up", symbol: "↑" },
  { direction: "left", symbol: "←" },
  { direction: "down", symbol: "↓" },
  { direction: "right", symbol: "→" },
] satisfies Array<{ direction: DirectionName; symbol: string }>;

export function GhostShiftGame() {
  const clearSequenceRef = useRef<(() => void) | null>(null);
  const gameContainerRef = useRef<HTMLDivElement>(null);
  const issueCommandRef = useRef<((direction: DirectionName) => void) | null>(
    null,
  );
  const restartRef = useRef<(() => void) | null>(null);
  const selectGhostRef = useRef<((index: number) => void) | null>(null);
  const soundToggleRef = useRef<(() => void) | null>(null);
  const [hud, setHud] = useState<HudState>({
    jailed: 0,
    muted: false,
    phase: "playing",
    powerRatio: 0,
    powered: false,
    remaining: 0,
    selectedGhost: 0,
    sequences: [[], [], [], []],
    total: 0,
  });

  useEffect(() => {
    let game: Phaser.Game | undefined;
    let disposed = false;
    const retroAudio = new RetroAudio();

    async function bootGame() {
      const PhaserLib = (await import("phaser")).default;

      if (disposed || !gameContainerRef.current) return;

      class GhostShiftScene extends PhaserLib.Scene {
        private commandSequences: DirectionName[][] = [[], [], [], []];
        private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
        private elapsedMs = 0;
        private ghosts: GhostMover[] = [];
        private lastHudUpdate = 0;
        private muteKey!: Phaser.Input.Keyboard.Key;
        private numberKeys: Phaser.Input.Keyboard.Key[] = [];
        private pellets = new Map<string, Phaser.GameObjects.Arc>();
        private phase: GamePhase = "playing";
        private powerRemainingMs = 0;
        private runner!: Mover;
        private runnerVisits = new Map<string, number>();
        private selectedGhost = 0;
        private stepsSincePellet = 0;
        private tabKey!: Phaser.Input.Keyboard.Key;
        private totalPellets = 0;

        constructor() {
          super("ghost-shift");
        }

        create() {
          regenerateMaze();
          this.commandSequences = [[], [], [], []];
          this.elapsedMs = 0;
          this.ghosts = [];
          this.lastHudUpdate = 0;
          this.pellets = new Map();
          this.phase = "playing";
          this.powerRemainingMs = 0;
          this.runnerVisits = new Map();
          this.selectedGhost = 0;
          this.stepsSincePellet = 0;

          this.cameras.main.setBackgroundColor("#02030b");
          this.drawMaze();
          this.createPellets();
          this.createMovers();

          const keyboard = this.input.keyboard;
          if (keyboard) {
            this.cursors = keyboard.createCursorKeys();
            this.tabKey = keyboard.addKey(
              PhaserLib.Input.Keyboard.KeyCodes.TAB,
            );
            this.numberKeys = [
              PhaserLib.Input.Keyboard.KeyCodes.ONE,
              PhaserLib.Input.Keyboard.KeyCodes.TWO,
              PhaserLib.Input.Keyboard.KeyCodes.THREE,
              PhaserLib.Input.Keyboard.KeyCodes.FOUR,
            ].map((keyCode) => keyboard.addKey(keyCode));
            this.muteKey = keyboard.addKey(
              PhaserLib.Input.Keyboard.KeyCodes.M,
            );
            keyboard.addCapture([
              PhaserLib.Input.Keyboard.KeyCodes.UP,
              PhaserLib.Input.Keyboard.KeyCodes.DOWN,
              PhaserLib.Input.Keyboard.KeyCodes.LEFT,
              PhaserLib.Input.Keyboard.KeyCodes.RIGHT,
              PhaserLib.Input.Keyboard.KeyCodes.SPACE,
              PhaserLib.Input.Keyboard.KeyCodes.TAB,
              PhaserLib.Input.Keyboard.KeyCodes.SHIFT,
              PhaserLib.Input.Keyboard.KeyCodes.ONE,
              PhaserLib.Input.Keyboard.KeyCodes.TWO,
              PhaserLib.Input.Keyboard.KeyCodes.THREE,
              PhaserLib.Input.Keyboard.KeyCodes.FOUR,
              PhaserLib.Input.Keyboard.KeyCodes.M,
            ]);
            keyboard.once("keydown", () => retroAudio.unlock());
          }

          restartRef.current = () => {
            retroAudio.unlock();
            retroAudio.play("start");
            this.scene.restart();
          };
          soundToggleRef.current = () => {
            retroAudio.toggleMuted();
            this.publishHud();
          };
          issueCommandRef.current = (direction) => {
            retroAudio.unlock();
            this.issueCommand(direction);
          };
          selectGhostRef.current = (index) => {
            retroAudio.unlock();
            this.selectGhost(index);
          };
          clearSequenceRef.current = () => {
            retroAudio.unlock();
            this.clearSelectedSequence();
          };
          this.publishHud();
        }

        update(_time: number, delta: number) {
          if (this.phase !== "playing") return;

          this.readCommand();
          const safeDelta = Math.min(delta, 34);
          this.elapsedMs += safeDelta;
          const wasPowered = this.powerRemainingMs > 0;
          this.powerRemainingMs = Math.max(0, this.powerRemainingMs - safeDelta);
          if (wasPowered && this.powerRemainingMs === 0) this.publishHud();

          this.advanceMover(this.runner, (safeDelta / 1000) * this.runner.speed);
          for (const ghost of this.ghosts) {
            if (!ghost.jailed && ghost.releaseAtMs <= this.elapsedMs) {
              this.advanceMover(ghost, (safeDelta / 1000) * ghost.speed);
            }
          }

          this.checkCollision();
          this.drawRunner();
          for (const ghost of this.ghosts) this.drawGhost(ghost);

          if (this.elapsedMs - this.lastHudUpdate > 250) {
            this.lastHudUpdate = this.elapsedMs;
            this.publishHud();
          }
        }

        private readCommand() {
          if (!this.cursors) return;

          if (PhaserLib.Input.Keyboard.JustDown(this.muteKey)) {
            retroAudio.toggleMuted();
            this.publishHud();
            return;
          }

          const directSelection = this.numberKeys.findIndex((key) =>
            PhaserLib.Input.Keyboard.JustDown(key),
          );
          if (directSelection >= 0 && directSelection < this.ghosts.length) {
            this.selectGhost(directSelection);
            return;
          }

          if (PhaserLib.Input.Keyboard.JustDown(this.tabKey)) {
            this.selectGhost(
              this.cursors.shift.isDown
                ? previousGhostIndex(this.selectedGhost, this.ghosts.length)
                : nextGhostIndex(this.selectedGhost, this.ghosts.length),
            );
            return;
          }

          if (PhaserLib.Input.Keyboard.JustDown(this.cursors.space)) {
            this.clearSelectedSequence();
          } else if (PhaserLib.Input.Keyboard.JustDown(this.cursors.up)) {
            this.issueCommand("up");
          } else if (PhaserLib.Input.Keyboard.JustDown(this.cursors.down)) {
            this.issueCommand("down");
          } else if (PhaserLib.Input.Keyboard.JustDown(this.cursors.left)) {
            this.issueCommand("left");
          } else if (PhaserLib.Input.Keyboard.JustDown(this.cursors.right)) {
            this.issueCommand("right");
          }
        }

        private selectGhost(index: number) {
          if (
            this.phase !== "playing" ||
            index < 0 ||
            index >= this.ghosts.length
          ) {
            return;
          }

          this.selectedGhost = index;
          retroAudio.play("select", this.selectedGhost);
          this.publishHud();
        }

        private clearSelectedSequence() {
          if (this.phase !== "playing") return;

          const hadCommands =
            this.commandSequences[this.selectedGhost].length > 0;
          this.commandSequences[this.selectedGhost] = [];
          if (hadCommands) retroAudio.play("clear");
          this.publishHud();
        }

        private issueCommand(direction: DirectionName) {
          if (this.phase !== "playing") return;

          const sequence = this.commandSequences[this.selectedGhost];
          const wasEmpty = sequence.length === 0;
          sequence.push(direction);
          retroAudio.play(
            "queue",
            (["up", "right", "down", "left"] as DirectionName[]).indexOf(
              direction,
            ),
          );
          const ghost = this.ghosts[this.selectedGhost];
          if (ghost && wasEmpty) {
            this.executeFirstCommandImmediatelyWhenPossible(
              ghost,
              this.selectedGhost,
            );
          }
          this.publishHud();
        }

        private executeFirstCommandImmediatelyWhenPossible(
          ghost: GhostMover,
          ghostIndex: number,
        ) {
          const sequence = this.commandSequences[ghostIndex];
          const direction = sequence[0];
          if (!direction) return;

          const oppositeDirection =
            DIRECTIONS[direction].x === -DIRECTIONS[ghost.direction].x &&
            DIRECTIONS[direction].y === -DIRECTIONS[ghost.direction].y;
          if (
            ghost.jailed ||
            ghost.leavingHouse ||
            ghost.releaseAtMs > this.elapsedMs
          ) {
            return;
          }

          const isMoving =
            ghost.progress > 0 &&
            (ghost.tileX !== ghost.nextX || ghost.tileY !== ghost.nextY);

          if (direction === ghost.direction && isMoving) {
            sequence.shift();
            return;
          }

          if (oppositeDirection && isMoving) {
            const oldTile = { x: ghost.tileX, y: ghost.tileY };
            ghost.tileX = ghost.nextX;
            ghost.tileY = ghost.nextY;
            ghost.nextX = oldTile.x;
            ghost.nextY = oldTile.y;
            ghost.progress = 1 - ghost.progress;
          } else {
            if (isMoving) return;
            const next = getNeighbor(ghost.tileX, ghost.tileY, direction);
            if (!next) return;
            ghost.progress = 0;
            ghost.nextX = next.x;
            ghost.nextY = next.y;
          }

          ghost.direction = direction;
          sequence.shift();
          this.positionVisual(ghost);
        }

        private drawMaze() {
          const wallFill = this.add.graphics();
          const wallGlow = this.add.graphics();
          const wallLine = this.add.graphics();

          wallFill.fillStyle(0x060a2d, 1);
          wallGlow.lineStyle(6, 0x1737ff, 0.2);
          wallLine.lineStyle(2, 0x325cff, 1);

          for (let y = 0; y < ROWS; y += 1) {
            for (let x = 0; x < COLS; x += 1) {
              if (MAZE[y][x] !== "#") continue;

              const px = x * TILE_SIZE;
              const py = y * TILE_SIZE;
              wallFill.fillRect(px, py, TILE_SIZE, TILE_SIZE);

              const sides = [
                { dx: 0, dy: -1, x1: px, y1: py, x2: px + TILE_SIZE, y2: py },
                {
                  dx: 1,
                  dy: 0,
                  x1: px + TILE_SIZE,
                  y1: py,
                  x2: px + TILE_SIZE,
                  y2: py + TILE_SIZE,
                },
                {
                  dx: 0,
                  dy: 1,
                  x1: px,
                  y1: py + TILE_SIZE,
                  x2: px + TILE_SIZE,
                  y2: py + TILE_SIZE,
                },
                { dx: -1, dy: 0, x1: px, y1: py, x2: px, y2: py + TILE_SIZE },
              ];

              for (const side of sides) {
                const neighborX = x + side.dx;
                const neighborY = y + side.dy;
                const outside =
                  neighborX < 0 ||
                  neighborX >= COLS ||
                  neighborY < 0 ||
                  neighborY >= ROWS;
                const bordersPath =
                  outside || MAZE[neighborY]?.[neighborX] !== "#";

                if (bordersPath) {
                  wallGlow.lineBetween(side.x1, side.y1, side.x2, side.y2);
                  wallLine.lineBetween(side.x1, side.y1, side.x2, side.y2);
                }
              }
            }
          }

          const house = this.add.graphics();
          const left = 9 * TILE_SIZE;
          const right = 14 * TILE_SIZE;
          const top = 12 * TILE_SIZE;
          const bottom = 14 * TILE_SIZE;
          house.fillStyle(0x03051a, 1);
          house.fillRect(left, top, right - left, bottom - top);
          house.lineStyle(5, 0x1737ff, 0.2);
          house.lineBetween(left, top, 11 * TILE_SIZE, top);
          house.lineBetween(12 * TILE_SIZE, top, right, top);
          house.lineBetween(left, top, left, bottom);
          house.lineBetween(right, top, right, bottom);
          house.lineBetween(left, bottom, right, bottom);
          house.lineStyle(2, 0x325cff, 1);
          house.lineBetween(left, top, 11 * TILE_SIZE, top);
          house.lineBetween(12 * TILE_SIZE, top, right, top);
          house.lineBetween(left, top, left, bottom);
          house.lineBetween(right, top, right, bottom);
          house.lineBetween(left, bottom, right, bottom);
          house.lineStyle(3, 0xff72d0, 0.95);
          house.lineBetween(11 * TILE_SIZE, top, 12 * TILE_SIZE, top);
        }

        private createPellets() {
          const spawnKeys = new Set([
            keyFor(runnerStart.x, runnerStart.y),
            ...ghostStarts.map((ghost) => keyFor(ghost.x, ghost.y)),
          ]);

          for (let y = 0; y < ROWS; y += 1) {
            for (let x = 0; x < COLS; x += 1) {
              const cell = MAZE[y][x];
              if ((cell !== "." && cell !== "o") || spawnKeys.has(keyFor(x, y))) {
                continue;
              }

              const isBig = cell === "o";
              const pellet = this.add.circle(
                (x + 0.5) * TILE_SIZE,
                (y + 0.5) * TILE_SIZE,
                isBig ? 4.8 : 2.15,
                0xfff4cf,
              );
              this.pellets.set(keyFor(x, y), pellet);

              if (isBig) {
                this.tweens.add({
                  targets: pellet,
                  scaleX: 1.28,
                  scaleY: 1.28,
                  alpha: 0.68,
                  duration: 420,
                  yoyo: true,
                  repeat: -1,
                });
              }
            }
          }

          this.totalPellets = this.pellets.size;
        }

        private createMovers() {
          this.runner = this.makeMover(
            runnerStart.x,
            runnerStart.y,
            runnerStart.direction,
            "runner",
            4.15,
          );
          this.runnerVisits.set(keyFor(runnerStart.x, runnerStart.y), 1);

          this.ghosts = ghostStarts.map((start) => {
            const mover = this.makeMover(
              start.x,
              start.y,
              start.direction,
              "ghost",
              3.85,
            ) as GhostMover;
            mover.color = start.color;
            mover.houseRoute = [];
            mover.jailed = false;
            mover.leavingHouse = false;
            mover.releaseAtMs = 0;
            return mover;
          });

          this.drawRunner();
          for (const ghost of this.ghosts) this.drawGhost(ghost);
        }

        private makeMover(
          x: number,
          y: number,
          direction: DirectionName,
          kind: Mover["kind"],
          speed: number,
        ): Mover {
          const visual = this.add.graphics();
          const neighbor = getNeighbor(x, y, direction) ?? { x, y };
          const mover: Mover = {
            direction,
            kind,
            nextX: neighbor.x,
            nextY: neighbor.y,
            progress: 0,
            renderX: x,
            renderY: y,
            speed,
            tileX: x,
            tileY: y,
            visual,
          };
          this.positionVisual(mover);
          return mover;
        }

        private advanceMover(mover: Mover, distance: number) {
          let distanceLeft = distance;

          while (distanceLeft > 0 && this.phase === "playing") {
            const step = Math.min(1 - mover.progress, distanceLeft);
            mover.progress += step;
            distanceLeft -= step;

            if (mover.progress >= 0.999999) {
              mover.tileX = mover.nextX;
              mover.tileY = mover.nextY;
              mover.progress = 0;

              if (mover.kind === "runner") {
                const arrivalKey = keyFor(mover.tileX, mover.tileY);
                this.runnerVisits.set(
                  arrivalKey,
                  (this.runnerVisits.get(arrivalKey) ?? 0) + 1,
                );
                this.stepsSincePellet += 1;
                this.eatPellet(mover.tileX, mover.tileY);
              }
              if (this.phase !== "playing") break;

              const ghost = mover.kind === "ghost" ? (mover as GhostMover) : null;
              let direction: DirectionName;
              let next: GridPoint | null;

              if (ghost?.leavingHouse && ghost.houseRoute.length > 0) {
                next = ghost.houseRoute.shift() ?? null;
                direction = next
                  ? this.directionBetween(ghost.tileX, ghost.tileY, next)
                  : ghost.direction;
              } else {
                if (ghost?.leavingHouse) ghost.leavingHouse = false;
                if (
                  ghost &&
                  ghost.tileX === HOUSE_RESCUE_TILE.x &&
                  ghost.tileY === HOUSE_RESCUE_TILE.y
                ) {
                  this.releaseJailedGhosts();
                }
                direction = ghost
                  ? this.chooseGhostDirection(ghost)
                  : this.chooseRunnerDirection(mover);
                next = getNeighbor(mover.tileX, mover.tileY, direction);
              }

              if (next) {
                mover.direction = direction;
                mover.nextX = next.x;
                mover.nextY = next.y;
              }
            }
          }

          this.positionVisual(mover);
        }

        private directionBetween(x: number, y: number, next: GridPoint) {
          if (next.x > x) return "right" as const;
          if (next.x < x) return "left" as const;
          if (next.y > y) return "down" as const;
          return "up" as const;
        }

        private positionVisual(mover: Mover) {
          const direction = DIRECTIONS[mover.direction];
          let renderX = mover.tileX + direction.x * mover.progress;
          const renderY = mover.tileY + direction.y * mover.progress;

          if (mover.tileY === TUNNEL_ROW && mover.nextX === COLS - 1 && mover.tileX === 0) {
            renderX = -mover.progress;
          } else if (
            mover.tileY === TUNNEL_ROW &&
            mover.nextX === 0 &&
            mover.tileX === COLS - 1
          ) {
            renderX = COLS - 1 + mover.progress;
          }

          mover.renderX = renderX;
          mover.renderY = renderY;
          mover.visual.setPosition(
            (renderX + 0.5) * TILE_SIZE,
            (renderY + 0.5) * TILE_SIZE,
          );
        }

        private chooseGhostDirection(ghost: GhostMover): DirectionName {
          const ghostIndex = this.ghosts.indexOf(ghost);
          const decision = decideGhostSequenceMove(
            {
              x: ghost.tileX,
              y: ghost.tileY,
              direction: ghost.direction,
            },
            this.commandSequences[ghostIndex] ?? [],
          );

          this.commandSequences[ghostIndex] = decision.remainingSequence;
          if (decision.obeyedCommand) this.publishHud();

          return decision.direction;
        }

        private chooseRunnerDirection(runner: Mover): DirectionName {
          const activeGhosts = this.ghosts.filter(
            (ghost) =>
              !ghost.jailed &&
              !ghost.leavingHouse &&
              ghost.releaseAtMs <= this.elapsedMs,
          );
          return planRunnerMove({
            runner: {
              x: runner.tileX,
              y: runner.tileY,
              direction: runner.direction,
              progress: runner.progress,
            },
            ghosts: activeGhosts.map((ghost) => ({
              x: ghost.tileX,
              y: ghost.tileY,
              direction: ghost.direction,
              progress: ghost.progress,
            })),
            pellets: new Set(this.pellets.keys()),
            runnerSpeed: runner.speed,
            ghostSpeed: this.ghosts[0]?.speed ?? 3.85,
            visitCounts: this.runnerVisits,
            stepsSincePellet: this.stepsSincePellet,
            powerStepsRemaining:
              (this.powerRemainingMs / 1000) * runner.speed,
          });
        }

        private eatPellet(x: number, y: number) {
          const key = keyFor(x, y);
          const pellet = this.pellets.get(key);
          if (!pellet) return;

          this.tweens.killTweensOf(pellet);
          pellet.destroy();
          this.pellets.delete(key);
          this.stepsSincePellet = 0;

          if (MAZE[y][x] === "o") {
            this.powerRemainingMs = POWER_DURATION_MS;
            retroAudio.play("power");
            this.cameras.main.flash(150, 120, 160, 255, false);
          } else {
            retroAudio.play("pellet");
          }

          if (this.pellets.size === 0) {
            this.finish("lost");
          } else {
            this.publishHud();
          }
        }

        private checkCollision() {
          for (const ghost of this.ghosts) {
            if (
              ghost.jailed ||
              ghost.leavingHouse ||
              ghost.releaseAtMs > this.elapsedMs
            ) {
              continue;
            }
            const ghostX = ((ghost.renderX % COLS) + COLS) % COLS;
            const runnerX = ((this.runner.renderX % COLS) + COLS) % COLS;
            const rawXDistance = Math.abs(ghostX - runnerX);
            const xDistance = Math.min(rawXDistance, COLS - rawXDistance);
            const yDistance = Math.abs(ghost.renderY - this.runner.renderY);

            if (Math.hypot(xDistance, yDistance) < 0.62) {
              if (this.powerRemainingMs > 0) {
                this.captureGhost(ghost);
              } else {
                this.finish("won");
              }
              return;
            }
          }
        }

        private captureGhost(ghost: GhostMover) {
          const index = this.ghosts.indexOf(ghost);
          const slot = HOUSE_SLOTS[Math.max(0, index)] ?? HOUSE_SLOTS[0];
          ghost.jailed = true;
          ghost.leavingHouse = false;
          ghost.houseRoute = [];
          ghost.releaseAtMs = Number.POSITIVE_INFINITY;
          ghost.tileX = slot.x;
          ghost.tileY = slot.y;
          ghost.nextX = slot.x;
          ghost.nextY = slot.y;
          ghost.progress = 0;
          ghost.direction = "up";
          this.positionVisual(ghost);
          retroAudio.play("capture", index);
          this.cameras.main.flash(90, 75, 115, 255, false);
          if (shouldAutoReleaseGhosts(this.ghosts)) {
            this.releaseJailedGhosts();
          } else {
            this.publishHud();
          }
        }

        private releaseJailedGhosts() {
          const jailed = this.ghosts.filter((ghost) => ghost.jailed);
          if (jailed.length === 0) return;
          retroAudio.play("rescue", jailed.length - 1);

          jailed.forEach((ghost, releaseIndex) => {
            ghost.jailed = false;
            ghost.leavingHouse = true;
            ghost.releaseAtMs = this.elapsedMs + releaseIndex * 230;
            ghost.houseRoute = this.buildHouseExitRoute(ghost.tileX, ghost.tileY);
            const firstTarget = ghost.houseRoute.shift();
            if (firstTarget) {
              ghost.direction = this.directionBetween(
                ghost.tileX,
                ghost.tileY,
                firstTarget,
              );
              ghost.nextX = firstTarget.x;
              ghost.nextY = firstTarget.y;
            }
          });

          this.cameras.main.flash(100, 49, 91, 255, false);
          this.publishHud();
        }

        private buildHouseExitRoute(x: number, y: number) {
          const route: GridPoint[] = [];
          let cursorX = x;

          while (cursorX !== 11) {
            cursorX += cursorX < 11 ? 1 : -1;
            route.push({ x: cursorX, y });
          }

          route.push({ ...HOUSE_GATE });
          route.push({ ...HOUSE_RESCUE_TILE });
          return route;
        }

        private finish(phase: Exclude<GamePhase, "playing">) {
          if (this.phase !== "playing") return;
          this.phase = phase;
          retroAudio.play(phase === "won" ? "win" : "loss");
          if (phase === "won") {
            this.cameras.main.shake(190, 0.004);
            this.cameras.main.flash(130, 255, 255, 255, false);
          }
          this.publishHud();
        }

        private drawRunner() {
          const graphics = this.runner.visual;
          const directionAngle: Record<DirectionName, number> = {
            right: 0,
            down: Math.PI / 2,
            left: Math.PI,
            up: -Math.PI / 2,
          };
          const mouth = 0.18 + Math.abs(Math.sin(this.elapsedMs / 105)) * 0.3;

          graphics.clear();
          if (this.powerRemainingMs > 0) {
            graphics.fillStyle(0xa9b8ff, 0.18);
            graphics.fillCircle(0, 0, 13);
          }
          graphics.fillStyle(0xffdc1c, 1);
          graphics.beginPath();
          graphics.moveTo(0, 0);
          graphics.arc(0, 0, 9.2, mouth, Math.PI * 2 - mouth, false);
          graphics.closePath();
          graphics.fillPath();
          graphics.rotation = directionAngle[this.runner.direction];
        }

        private drawGhost(ghost: GhostMover) {
          const graphics = ghost.visual;
          const radius = 9.2;
          const eyeDirection = DIRECTIONS[ghost.direction];
          const frightened =
            this.powerRemainingMs > 0 &&
            !ghost.jailed &&
            !ghost.leavingHouse &&
            ghost.releaseAtMs <= this.elapsedMs;
          const flashing =
            frightened &&
            this.powerRemainingMs < 2_100 &&
            Math.floor(this.elapsedMs / 170) % 2 === 0;
          const bodyColor = frightened
            ? flashing
              ? 0xf7f8ff
              : 0x315bff
            : ghost.color;
          const isSelected = this.ghosts.indexOf(ghost) === this.selectedGhost;

          graphics.clear();
          if (isSelected) {
            const pulse = 0.68 + Math.sin(this.elapsedMs / 115) * 0.2;
            graphics.lineStyle(2.2, ghost.color, pulse);
            graphics.strokeCircle(0, 0, 14.5);
            graphics.fillStyle(ghost.color, 0.12);
            graphics.fillCircle(0, 0, 13.7);
          }
          graphics.fillStyle(bodyColor, ghost.jailed ? 0.1 : 0.18);
          graphics.fillCircle(0, 0, 12.8);
          graphics.fillStyle(bodyColor, ghost.jailed ? 0.82 : 1);
          graphics.beginPath();
          graphics.moveTo(-radius, 8);
          graphics.lineTo(-radius, -0.5);
          graphics.arc(0, -0.5, radius, Math.PI, 0, false);
          graphics.lineTo(radius, 8);
          graphics.lineTo(5.9, 5.1);
          graphics.lineTo(2.9, 8.2);
          graphics.lineTo(0, 5.1);
          graphics.lineTo(-2.9, 8.2);
          graphics.lineTo(-5.9, 5.1);
          graphics.closePath();
          graphics.fillPath();

          for (const eyeX of [-3.6, 3.6]) {
            graphics.fillStyle(0xffffff, 1);
            graphics.fillEllipse(eyeX, -1.2, 5.2, 6.5);
            graphics.fillStyle(0x172c8a, 1);
            graphics.fillCircle(
              eyeX + eyeDirection.x * 1.25,
              -1.2 + eyeDirection.y * 1.25,
              1.55,
            );
          }

          if (ghost.jailed) {
            graphics.lineStyle(1.2, 0xff72d0, 0.9);
            graphics.lineBetween(-7, -10, -7, 9);
            graphics.lineBetween(0, -10, 0, 9);
            graphics.lineBetween(7, -10, 7, 9);
          }

          if (isSelected) {
            graphics.fillStyle(0xffffff, 0.95);
            graphics.fillTriangle(-3.2, -16.5, 3.2, -16.5, 0, -12.7);
          }
        }

        private publishHud() {
          if (disposed) return;
          setHud({
            jailed: this.ghosts.filter((ghost) => ghost.jailed).length,
            muted: retroAudio.muted,
            phase: this.phase,
            powerRatio: this.powerRemainingMs / POWER_DURATION_MS,
            powered: this.powerRemainingMs > 0,
            remaining: this.pellets.size,
            selectedGhost: this.selectedGhost,
            sequences: this.commandSequences.map((sequence) =>
              sequence.map((direction) => DIRECTIONS[direction].symbol),
            ),
            total: this.totalPellets,
          });
        }
      }

      game = new PhaserLib.Game({
        type: PhaserLib.AUTO,
        parent: gameContainerRef.current,
        width: BOARD_WIDTH,
        height: BOARD_HEIGHT,
        backgroundColor: "#02030b",
        render: {
          antialias: true,
          roundPixels: true,
        },
        scale: {
          mode: PhaserLib.Scale.FIT,
          autoCenter: PhaserLib.Scale.CENTER_BOTH,
          width: BOARD_WIDTH,
          height: BOARD_HEIGHT,
        },
        scene: GhostShiftScene,
      });
    }

    void bootGame();

    return () => {
      disposed = true;
      clearSequenceRef.current = null;
      issueCommandRef.current = null;
      restartRef.current = null;
      selectGhostRef.current = null;
      soundToggleRef.current = null;
      game?.destroy(true);
      retroAudio.close();
    };
  }, []);

  const progress = hud.total > 0 ? hud.remaining / hud.total : 1;
  const activeGhost = ghostStarts[hud.selectedGhost] ?? ghostStarts[0];
  const activeSequence = hud.sequences[hud.selectedGhost] ?? [];
  const activeSequenceLabel =
    activeSequence.length > 0 ? activeSequence.join(" ") : "—";

  return (
    <main className="game-page">
      <div className="ambient-grid" aria-hidden="true" />

      <header className="hero">
        <div className="hero-copy">
          <p className="eyebrow">REVERSE ARCADE · 1 PLAYER</p>
          <h1>
            GHOST <span>SHIFT</span>
          </h1>
          <p className="tagline">This time, the maze is yours.</p>
        </div>
        <div className="ghost-squad" aria-label="Your squad of four ghosts">
          {ghostStarts.map((ghost, index) => (
            <span
              className="mini-ghost"
              data-selected={hud.selectedGhost === index}
              key={ghost.name}
              style={{ color: ghost.cssColor }}
            />
          ))}
        </div>
      </header>

      <section className="arcade-layout" aria-label="Ghost Shift">
        <div className="cabinet">
          <div className="cabinet-topbar">
            <div className="hud-block">
              <span className="hud-label">PELLETS</span>
              <strong>
                {hud.remaining.toString().padStart(3, "0")}
                <small> / {hud.total.toString().padStart(3, "0")}</small>
              </strong>
            </div>
            <div
              className="live-status"
              data-phase={hud.phase}
              data-powered={hud.powered}
              style={{ "--power-ratio": hud.powerRatio } as React.CSSProperties}
            >
              <span />
              {hud.phase === "playing"
                ? hud.powered
                  ? "POWER MODE"
                  : "IN PLAY"
                : hud.phase === "won"
                  ? "CAUGHT"
                  : "ESCAPED"}
            </div>
            <div className="hud-block align-right">
              <span className="hud-label">IN HOUSE</span>
              <strong>{hud.jailed} / 4</strong>
            </div>
          </div>

          <div className="board-frame">
            <div
              ref={gameContainerRef}
              className="game-canvas"
              role="img"
              aria-label="Game maze. Select a ghost and extend its sequence with the arrow keys or touch controls."
            />

            <div className="mobile-controls" aria-label="Touch controls">
              <div className="touch-cluster touch-dpad" role="group" aria-label="Direction pad">
                {touchDirections.map(({ direction, symbol }) => (
                  <button
                    key={direction}
                    className={`touch-button touch-${direction}`}
                    type="button"
                    disabled={hud.phase !== "playing" || hud.total === 0}
                    onClick={() => issueCommandRef.current?.(direction)}
                    aria-label={`Queue ${direction} for ${activeGhost.name.toLowerCase()} ghost`}
                  >
                    <span aria-hidden="true">{symbol}</span>
                  </button>
                ))}
                <button
                  className="touch-button touch-clear"
                  type="button"
                  disabled={hud.phase !== "playing" || hud.total === 0}
                  onClick={() => clearSequenceRef.current?.()}
                  aria-label={`Clear ${activeGhost.name.toLowerCase()} ghost sequence`}
                  title="Clear sequence"
                >
                  <span aria-hidden="true">×</span>
                </button>
              </div>

              <div className="touch-cluster touch-ghosts" role="group" aria-label="Select a ghost">
                {ghostStarts.map((ghost, index) => (
                  <button
                    key={ghost.name}
                    className="touch-button touch-ghost"
                    type="button"
                    disabled={hud.phase !== "playing" || hud.total === 0}
                    data-selected={hud.selectedGhost === index}
                    onClick={() => selectGhostRef.current?.(index)}
                    aria-label={`Select ${ghost.name.toLowerCase()} ghost`}
                    aria-pressed={hud.selectedGhost === index}
                    style={{ "--ghost-color": ghost.cssColor } as React.CSSProperties}
                  >
                    <i aria-hidden="true" />
                    <span>{ghost.slot}</span>
                  </button>
                ))}
              </div>
            </div>

            {hud.phase !== "playing" && (
              <div className="result-overlay" role="dialog" aria-live="assertive">
                <span className="result-kicker">
                  {hud.phase === "won" ? "MISSION COMPLETE" : "HUNT OVER"}
                </span>
                <h2>{hud.phase === "won" ? "CAUGHT!" : "PAC-AI ESCAPED"}</h2>
                <p>
                  {hud.phase === "won"
                    ? `You caught it with ${hud.remaining} pellets still in the maze.`
                    : "It ate the final pellet. The ghosts lose this round."}
                </p>
                <button type="button" onClick={() => restartRef.current?.()}>
                  PLAY AGAIN
                </button>
              </div>
            )}
          </div>

          <div className="progress-track" aria-hidden="true">
            <span style={{ transform: `scaleX(${progress})` }} />
          </div>
        </div>

        <aside className="control-panel">
          <div className="command-card">
            <div>
              <span className="panel-kicker">SEQUENCE · {activeGhost.name}</span>
              <strong
                className="command-display"
                style={{ color: activeGhost.cssColor }}
                title={activeSequenceLabel}
              >
                {activeSequenceLabel}
              </strong>
            </div>
            <div className="command-actions">
              <button
                className="sound-button"
                type="button"
                onClick={() => soundToggleRef.current?.()}
                aria-label={hud.muted ? "Turn sound on" : "Mute sound"}
                aria-pressed={!hud.muted}
                title={hud.muted ? "Sound off — turn on" : "Sound on — mute"}
              >
                {hud.muted ? "×" : "♪"}
              </button>
              <button
                className="restart-button"
                type="button"
                onClick={() => restartRef.current?.()}
                aria-label="Generate another maze and restart the game"
                title="New maze"
              >
                ↻
              </button>
            </div>
          </div>

          <div className="ghost-selector" aria-label="Sequences for all four ghosts">
            {ghostStarts.map((ghost, index) => (
              <div
                className="ghost-choice"
                data-selected={hud.selectedGhost === index}
                key={ghost.name}
                style={{ "--ghost-color": ghost.cssColor } as React.CSSProperties}
              >
                <i />
                <strong>{ghost.slot}</strong>
                <span>{ghost.name}</span>
                <b title={(hud.sequences[index] ?? []).join(" ")}>
                  {(hud.sequences[index] ?? []).length > 0
                    ? (hud.sequences[index] ?? []).slice(0, 3).join("") +
                      ((hud.sequences[index] ?? []).length > 3
                        ? `+${(hud.sequences[index] ?? []).length - 3}`
                        : "")
                    : "—"}
                </b>
              </div>
            ))}
          </div>

          <div className="keyboard-control-guide">
            <div className="tab-control" aria-label="Tab moves forward; Shift and Tab move backward">
              <span>TAB · ⇧TAB</span>
              <small>NEXT · PREVIOUS</small>
            </div>
            <div className="number-control" aria-label="Number keys one through four: direct selection">
              <span>1 · 2 · 3 · 4</span>
              <small>DIRECT SELECT</small>
            </div>

            <div className="keys" aria-label="Controls: arrow keys">
              <span className="key up">↑</span>
              <span className="key left">←</span>
              <span className="key down">↓</span>
              <span className="key right">→</span>
            </div>
            <div className="space-control" aria-label="Space: clear the selected ghost sequence">
              <span>SPACE</span>
              <small>CLEAR ITS SEQUENCE</small>
            </div>
            <p className="control-hint">
              Tab moves forward, Shift+Tab moves back, and 1–4 jump directly. Arrow keys extend the sequence; M toggles sound.
            </p>
          </div>
          <p className="control-hint touch-hint">
            Tap a ghost, then use the translucent pad to extend its sequence. The center × clears it.
          </p>

          <ol className="rules-list">
            <li>
              <span>01</span>
              <div>
                <strong>GHOST SELECTOR</strong>
                <p>Use Tab, Shift+Tab, 1–4, or the four touch buttons. The halo marks the active ghost.</p>
              </div>
            </li>
            <li>
              <span>02</span>
              <div>
                <strong>INDIVIDUAL SEQUENCE</strong>
                <p>Arrow keys or the touch pad build each ghost&apos;s queue. Space or the center × clears only the selected queue.</p>
              </div>
            </li>
            <li>
              <span>03</span>
              <div>
                <strong>POWER PELLET</strong>
                <p>After a power pellet, PAC-AI decides whether to hunt ghosts or keep clearing pellets.</p>
              </div>
            </li>
            <li>
              <span>04</span>
              <div>
                <strong>THE HOUSE</strong>
                <p>Another ghost rescues prisoners. If PAC-AI eats all four, the house releases them automatically.</p>
              </div>
            </li>
            <li>
              <span>05</span>
              <div>
                <strong>PROCEDURAL MAZE</strong>
                <p>Every round generates a new symmetric, connected map. Restart to build another one.</p>
              </div>
            </li>
          </ol>
        </aside>
      </section>

      <footer>
        <span>GHOST SHIFT / BUILD 01</span>
        <span>FOUR SEQUENCES · FOUR HUNTERS</span>
        <a
          href="https://otrestres.com/"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Visit otrestres.com"
        >
          OTRESTRES.COM ↗
        </a>
      </footer>
    </main>
  );
}
