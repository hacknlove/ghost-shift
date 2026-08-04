"use client";

import {
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import type Phaser from "phaser";
import {
  BRAWL_BOSS_MAX_HEALTH,
  BRAWL_ENCOUNTERS,
  BRAWL_HERO_MAX_HEALTH,
  BRAWL_HERO_STARTING_LIVES,
  BRAWL_MAX_ENEMIES,
} from "./brawl-logic";
import {
  BRAWL_BOARD_HEIGHT,
  BRAWL_BOARD_WIDTH,
  createBrawlShiftScene,
  type BrawlDirection,
  type BrawlSceneControls,
  type BrawlSlotHud,
} from "./brawl-scene";
import { RetroAudio } from "./retro-audio";
import {
  CLIMB_AI_REPLAN_MS,
  CLIMB_DRAG_POINT,
  CLIMB_GORILLA_X,
  CLIMB_LADDERS,
  CLIMB_LAUNCH_POINT,
  CLIMB_NPC_CLIMB_SPEED,
  CLIMB_NPC_JUMP_GRAVITY,
  CLIMB_NPC_JUMP_VELOCITY,
  CLIMB_NPC_SPEED,
  CLIMB_NPC_STARTING_LIVES,
  CLIMB_PLATFORMS,
  CLIMB_PROJECTILE_CAP,
  CLIMB_PROJECTILE_COOLDOWN_MS,
  CLIMB_PROJECTILE_GRAVITY,
  canClimberEnterLadder,
  canFireClimbProjectile,
  chooseClimbLadder,
  getClimbAimDisplayDegrees,
  getClimbCooldownRemainingMs,
  getClimbDragThrow,
  getClimbDodgeDecision,
  getClimbDownhillDirection,
  getClimbProgress,
  getClimbPlatformY,
  getClimbProjectileRollVelocity,
  getClimbShotVelocity,
  isClimbProjectileHit,
  type ClimbHazard,
  type ClimbLadder,
  type ClimbControlStage,
} from "./climb-logic";
import {
  CROSS_FROG_RADIUS,
  CROSS_FROG_STARTING_LIVES,
  CROSS_GOALS_TO_WIN,
  CROSS_HOME_X,
  CROSS_HOP_DURATION_MS,
  CROSS_LANES,
  CROSS_MAX_HAZARDS,
  CROSS_RIVER_ESCAPE_HORIZON_MS,
  CROSS_ROW_Y,
  CROSS_TURTLE_ESCAPE_HORIZON_MS,
  CROSS_TURTLE_SAFE_LANDING_MS,
  CROSS_TURTLE_SUBMERGED_START_MS,
  canSpawnCrossHazard,
  chooseCrossHome,
  chooseCrossRiverTarget,
  chooseCrossRoadTarget,
  createCrossRiverPlatformRow,
  getCrossCooldownRatio,
  getCrossHopHazardClearance,
  getCrossLaneForRow,
  getCrossPlatformLateralTargets,
  getCrossPredictedPlatformX,
  getCrossProgress,
  getCrossTurtleCyclePosition,
  getCrossTurtleDepth,
  getCrossTurtleState,
  getCrossWrappedX,
  isCrossTurtleSafeThrough,
  type CrossHazardKind,
  type CrossMovingHazard,
  type CrossRiverPlatformKind,
  type CrossRiverPlatform,
} from "./cross-logic";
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
import {
  ARCADE_LEVEL_ORDER,
  ARCADE_ORIGINAL_RELEASE_YEAR,
  DEFENDER_FIRE_COOLDOWN_MS,
  DEFENDER_RESPAWN_MS,
  DEFENDER_STARTING_LIVES,
  INVADER_COLUMNS,
  INVADER_FORMATION_DROP,
  INVADER_MAX_SHOTS,
  INVADER_ROWS,
  canDefenderFire,
  canFireAlienColumn,
  chooseDefenderFiringOpportunity,
  chooseDefenderTarget,
  createDefenderStrategy,
  getAdjacentLivingColumn,
  getInvaderFormationSpeed,
  getColumnCooldownRatio,
  getLowestAliveAlienRow,
  getReplacementLivingColumn,
  getArcadeWaveNumber,
  getNextArcadeLevel,
  getRequestedLevel,
  getShelterDamageCells,
  isVerticalShotPathBlocked,
  resolveDefenderHit,
  shouldDefenderPrioritizeBottomRow,
  type ArcadeLevel,
  type DefenderStrategy,
  type ShotTravelDirection,
} from "./invader-logic";
import {
  ROAD_CHECKPOINT_PAR_MS,
  ROAD_CRASH_RECOVERY_MS,
  ROAD_CURVE_SEGMENT_M,
  ROAD_INITIAL_TIME_MS,
  ROAD_LANES,
  ROAD_MAX_SPEED_KPH,
  ROAD_MAX_TRAFFIC,
  ROAD_TRAFFIC_COOLDOWN_MS,
  ROAD_TRAFFIC_SPAWN_MAX_M,
  ROAD_TRAFFIC_SPAWN_MIN_M,
  ROAD_VIEW_DISTANCE_M,
  ROAD_VISUAL_SPEED_MULTIPLIER,
  adjustPendingRoadCurve,
  advanceRoadCheckpoints,
  canSpawnRoadTraffic,
  chooseAutonomousRoadLane,
  getNearestRoadTrafficGap,
  getRoadCheckpointProgress,
  getRoadCurveLabel,
  getRoadCurveStress,
  getRoadParTimeDeltaMs,
  getRoadSteeringRate,
  getRoadTargetSpeedKph,
  getRoadTrafficDistanceDeltaM,
  getRoadTrafficCooldownRatio,
  type RoadDirection,
} from "./road-logic";
import {
  METEOR_BOARD_HEIGHT,
  METEOR_BOARD_WIDTH,
  METEOR_COOLDOWN_MS,
  METEOR_HIT_SPEED_RETENTION,
  METEOR_LAUNCHER_COUNT,
  METEOR_MAX_DRAG,
  METEOR_PRIMARY_CAP,
  METEOR_RUN_DURATION_MS,
  METEOR_SHIP_FIRE_INTERVAL_MS,
  METEOR_SHIP_LASER_RANGE,
  METEOR_SHIP_LASER_SPEED,
  METEOR_SHIP_STARTING_LIVES,
  METEOR_TOTAL_CAP,
  canBeginMeteorDrag,
  chooseMeteorShipForwardTarget,
  chooseMeteorShipVelocity,
  createMeteorLaunchPoints,
  getMeteorCooldownRemainingMs,
  getMeteorDragLaunch,
  getMeteorFragmentVelocities,
  getMeteorHitVelocity,
  getReadyMeteorLaunchIndices,
  getMeteorRunProgress,
  getMeteorWrappedCoordinate,
  getMeteorWrappedDelta,
  getMeteorWrappedDistance,
  type MeteorLaunch,
} from "./meteor-logic";

const TILE_SIZE = 22;
const BOARD_WIDTH = COLS * TILE_SIZE;
const BOARD_HEIGHT = ROWS * TILE_SIZE;
const ROAD_HORIZON_Y = 286;
const POWER_DURATION_MS = 9_000;
const INVADER_COLUMN_LABELS = [
  "1",
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
  "0",
];
const INVADER_COLUMN_STEP = 46;
const INVADER_START_X = 46;
const INVADER_INITIAL_COLUMN = 4;
const DEFENDER_SHOT_SPEED = 420;
const SHELTER_BLOCK_SIZE = 6;
const SHELTER_COLUMNS = 11;
const SHELTER_ROWS = 5;
const SHELTER_TOP_Y = BOARD_HEIGHT - 104;
const SHELTER_CENTERS = [96, BOARD_WIDTH / 2, BOARD_WIDTH - 96];
const CLIMB_GORILLA_PICKUP_MS = 250;
const CLIMB_GORILLA_THROW_MS = 250;
const CLIMB_GORILLA_RELEASE_DELAY_MS = 165;
type GameMode = ArcadeLevel;
type GamePhase = "playing" | "won" | "lost";
const ARCADE_SCENE_KEY: Record<ArcadeLevel, string> = {
  invaders: "invader-shift",
  meteor: "meteor-shift",
  maze: "ghost-shift",
  cross: "cross-shift",
  climb: "climb-shift",
  road: "road-shift",
  brawl: "brawl-shift",
};

function startNextArcadeScene(scene: Phaser.Scene, level: ArcadeLevel) {
  const nextLevel = getNextArcadeLevel(level);
  if (!nextLevel) return;
  if (nextLevel === "brawl") {
    scene.scale.resize(BRAWL_BOARD_WIDTH, BRAWL_BOARD_HEIGHT);
  }
  scene.scene.start(ARCADE_SCENE_KEY[nextLevel]);
}

type GorillaAnimationState = "ready" | "throwing" | "cooldown" | "pickup";
type ClimbPointerAction = {
  type: "start" | "move" | "end" | "cancel";
  x: number;
  y: number;
};

type HudState = {
  activeColumn: number;
  activeShots: number;
  availableColumns: boolean[];
  brawlActiveCount?: number;
  brawlBossHealth?: number;
  brawlBossMaxHealth?: number;
  brawlEncounter?: number;
  brawlHeroHealth?: number;
  brawlHeroLives?: number;
  brawlIntent?: string;
  brawlProgress?: number;
  brawlSelectedSlot?: number;
  brawlSlots?: BrawlSlotHud[];
  columnCooldowns: number[];
  climbAimDegrees: number;
  climbCooldownMs: number;
  climbControlStage: ClimbControlStage;
  climbNpcLives: number;
  climbPowerRatio: number;
  climbProgress: number;
  climbProjectiles: number;
  defenderLives: number;
  jailed: number;
  mode: GameMode;
  meteorAngleDegrees?: number;
  meteorCooldownMs?: number;
  meteorDragActive?: boolean;
  meteorFragments?: number;
  meteorReadyCount?: number;
  meteorSpeed?: number;
  muted: boolean;
  phase: GamePhase;
  powerRatio: number;
  powered: boolean;
  remaining: number;
  roadCheckpointProgress: number;
  roadCheckpoints: number;
  roadCrashed: boolean;
  roadCurrentCurve: number;
  roadDistanceM: number;
  roadNextCurve: number;
  roadSpeedKph: number;
  roadTimeMs: number;
  roadTrafficCooldowns: number[];
  roadTrafficCount: number;
  selectedGhost: number;
  sequences: string[][];
  shotLimit: number;
  total: number;
  victoryMarch: boolean;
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

type AlienUnit = {
  alive: boolean;
  baseX: number;
  baseY: number;
  column: number;
  row: number;
  visual: Phaser.GameObjects.Graphics;
};

type LaserShot = {
  active: boolean;
  visual: Phaser.GameObjects.Rectangle;
  x: number;
  y: number;
};

type ShelterBlock = {
  active: boolean;
  column: number;
  row: number;
  shelter: number;
  visual: Phaser.GameObjects.Rectangle;
  x: number;
  y: number;
};

type RoadTrafficVehicle = {
  color: number;
  distanceAheadM: number;
  id: number;
  lane: number;
  speedKph: number;
};

type ClimbProjectile = {
  id: number;
  platformIndex: number | null;
  rolling: boolean;
  visual: Phaser.GameObjects.Graphics;
  vx: number;
  vy: number;
  x: number;
  y: number;
};

type CrossHazardUnit = CrossMovingHazard & {
  id: number;
  kind: CrossHazardKind;
  visual: Phaser.GameObjects.Graphics;
  y: number;
};

type CrossPlatformUnit = CrossRiverPlatform & {
  kind: CrossRiverPlatformKind;
  sinkOffsetMs: number;
  slot: number;
  visual: Phaser.GameObjects.Graphics;
  y: number;
};

type CrossHop = {
  fromRow: number;
  fromX: number;
  progress: number;
  targetPlatformId: number | null;
  toRow: number;
  toX: number;
};

type MeteorUnit = {
  aiming: boolean;
  generation: 0 | 1 | 2;
  hp: number;
  id: number;
  primary: boolean;
  radius: number;
  rotation: number;
  rotationSpeed: number;
  shape: number[];
  visual: Phaser.GameObjects.Graphics;
  vx: number;
  vy: number;
  x: number;
  y: number;
};

type MeteorLaser = {
  distanceRemaining: number;
  id: number;
  visual: Phaser.GameObjects.Graphics;
  vx: number;
  vy: number;
  x: number;
  y: number;
};

type MeteorDrag = {
  anchorIndex: number;
  pointerX: number;
  pointerY: number;
};

type MeteorStar = {
  brightness: number;
  color: number;
  depth: number;
  phase: number;
  radius: number;
  x: number;
  y: number;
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
  const brawlControlsRef = useRef<BrawlSceneControls | null>(null);
  const climbActionRef = useRef<((action: ClimbPointerAction) => void) | null>(
    null,
  );
  const clearSequenceRef = useRef<(() => void) | null>(null);
  const fireActiveColumnRef = useRef<(() => void) | null>(null);
  const fireColumnRef = useRef<((column: number) => void) | null>(null);
  const gameContainerRef = useRef<HTMLDivElement>(null);
  const issueCommandRef = useRef<((direction: DirectionName) => void) | null>(
    null,
  );
  const restartRef = useRef<(() => void) | null>(null);
  const selectInvaderColumnRef = useRef<
    ((direction: -1 | 1) => void) | null
  >(null);
  const selectGhostRef = useRef<((index: number) => void) | null>(null);
  const setRoadCurveRef = useRef<
    ((direction: RoadDirection) => void) | null
  >(null);
  const soundToggleRef = useRef<(() => void) | null>(null);
  const spawnCrossHazardRef = useRef<((lane: number) => void) | null>(null);
  const spawnRoadTrafficRef = useRef<((lane: number) => void) | null>(null);
  const [hud, setHud] = useState<HudState>({
    activeColumn: INVADER_INITIAL_COLUMN,
    activeShots: 0,
    availableColumns: Array.from({ length: INVADER_COLUMNS }, () => true),
    brawlActiveCount: 0,
    brawlBossHealth: 0,
    brawlBossMaxHealth: BRAWL_BOSS_MAX_HEALTH,
    brawlEncounter: 1,
    brawlHeroHealth: BRAWL_HERO_MAX_HEALTH,
    brawlHeroLives: BRAWL_HERO_STARTING_LIVES,
    brawlIntent: "ADVANCE",
    brawlProgress: 0,
    brawlSelectedSlot: -1,
    brawlSlots: Array.from({ length: BRAWL_MAX_ENEMIES }, () => ({
      active: false,
      archetype: null,
      color: "#3d3a4b",
      healthRatio: 0,
      name: "EMPTY",
    })),
    columnCooldowns: Array.from({ length: INVADER_COLUMNS }, () => 0),
    climbAimDegrees: 0,
    climbCooldownMs: 0,
    climbControlStage: "aim",
    climbNpcLives: CLIMB_NPC_STARTING_LIVES,
    climbPowerRatio: 0,
    climbProgress: 0,
    climbProjectiles: 0,
    defenderLives: DEFENDER_STARTING_LIVES,
    jailed: 0,
    mode: ARCADE_LEVEL_ORDER[0],
    meteorAngleDegrees: 0,
    meteorCooldownMs: 0,
    meteorDragActive: false,
    meteorFragments: 0,
    meteorReadyCount: METEOR_LAUNCHER_COUNT,
    meteorSpeed: 0,
    muted: false,
    phase: "playing",
    powerRatio: 0,
    powered: false,
    remaining: 0,
    roadCheckpointProgress: 0,
    roadCheckpoints: 0,
    roadCrashed: false,
    roadCurrentCurve: 0,
    roadDistanceM: 0,
    roadNextCurve: 0,
    roadSpeedKph: ROAD_MAX_SPEED_KPH,
    roadTimeMs: ROAD_INITIAL_TIME_MS,
    roadTrafficCooldowns: Array.from({ length: ROAD_LANES }, () => 0),
    roadTrafficCount: 0,
    selectedGhost: 0,
    sequences: [[], [], [], []],
    shotLimit: INVADER_MAX_SHOTS,
    total: 0,
    victoryMarch: false,
  });

  useEffect(() => {
    let game: Phaser.Game | undefined;
    let disposed = false;
    const retroAudio = new RetroAudio();

    async function bootGame() {
      const PhaserLib = (await import("phaser")).default;

      if (disposed || !gameContainerRef.current) return;

      const BrawlShiftScene = createBrawlShiftScene(PhaserLib, {
        audio: retroAudio,
        isDisposed: () => disposed,
        onControls: (controls) => {
          brawlControlsRef.current = controls;
          if (!controls) return;
          climbActionRef.current = null;
          clearSequenceRef.current = null;
          fireActiveColumnRef.current = null;
          fireColumnRef.current = null;
          issueCommandRef.current = null;
          selectGhostRef.current = null;
          selectInvaderColumnRef.current = null;
          setRoadCurveRef.current = null;
          spawnCrossHazardRef.current = null;
          spawnRoadTrafficRef.current = null;
          restartRef.current = controls.restart;
          soundToggleRef.current = controls.toggleSound;
        },
        onHud: (snapshot) => {
          if (disposed) return;
          setHud((current) => ({
            ...current,
            activeColumn: Math.max(0, snapshot.selectedSlot),
            activeShots: snapshot.activeCount,
            availableColumns: snapshot.slots.map((slot) => slot.active),
            brawlActiveCount: snapshot.activeCount,
            brawlBossHealth: snapshot.bossHealth,
            brawlBossMaxHealth: snapshot.bossMaxHealth,
            brawlEncounter: snapshot.encounter,
            brawlHeroHealth: snapshot.heroHealth,
            brawlHeroLives: snapshot.heroLives,
            brawlIntent: snapshot.intent,
            brawlProgress: snapshot.progress,
            brawlSelectedSlot: snapshot.selectedSlot,
            brawlSlots: snapshot.slots,
            mode: "brawl",
            muted: retroAudio.muted,
            phase: snapshot.phase,
            powerRatio: snapshot.progress,
            powered: true,
            remaining: snapshot.heroLives,
            selectedGhost: Math.max(0, snapshot.selectedSlot),
            sequences: [[snapshot.intent], [], [], []],
            shotLimit: BRAWL_MAX_ENEMIES,
            total: BRAWL_HERO_STARTING_LIVES,
          }));
        },
      });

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
          climbActionRef.current = null;
          fireActiveColumnRef.current = null;
          fireColumnRef.current = null;
          selectInvaderColumnRef.current = null;
          setRoadCurveRef.current = null;
          spawnCrossHazardRef.current = null;
          spawnRoadTrafficRef.current = null;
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

          if (phase === "won") {
            this.time.delayedCall(1_100, () => {
              if (!disposed) startNextArcadeScene(this, "maze");
            });
          }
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
            activeColumn: INVADER_INITIAL_COLUMN,
            activeShots: 0,
            availableColumns: Array.from(
              { length: INVADER_COLUMNS },
              () => false,
            ),
            columnCooldowns: Array.from(
              { length: INVADER_COLUMNS },
              () => 0,
            ),
            climbAimDegrees: 0,
            climbCooldownMs: 0,
            climbControlStage: "aim",
            climbNpcLives: CLIMB_NPC_STARTING_LIVES,
            climbPowerRatio: 0,
            climbProgress: 0,
            climbProjectiles: 0,
            defenderLives: DEFENDER_STARTING_LIVES,
            jailed: this.ghosts.filter((ghost) => ghost.jailed).length,
            mode: "maze",
            muted: retroAudio.muted,
            phase: this.phase,
            powerRatio: this.powerRemainingMs / POWER_DURATION_MS,
            powered: this.powerRemainingMs > 0,
            remaining: this.pellets.size,
            roadCheckpointProgress: 0,
            roadCheckpoints: 0,
            roadCrashed: false,
            roadCurrentCurve: 0,
            roadDistanceM: 0,
            roadNextCurve: 0,
            roadSpeedKph: ROAD_MAX_SPEED_KPH,
            roadTimeMs: ROAD_INITIAL_TIME_MS,
            roadTrafficCooldowns: Array.from(
              { length: ROAD_LANES },
              () => 0,
            ),
            roadTrafficCount: 0,
            selectedGhost: this.selectedGhost,
            sequences: this.commandSequences.map((sequence) =>
              sequence.map((direction) => DIRECTIONS[direction].symbol),
            ),
            shotLimit: INVADER_MAX_SHOTS,
            total: this.totalPellets,
            victoryMarch: false,
          });
        }
      }

      class InvaderShiftScene extends PhaserLib.Scene {
        private activeColumn = INVADER_INITIAL_COLUMN;
        private activeColumnIndicator!: Phaser.GameObjects.Graphics;
        private aliens: AlienUnit[] = [];
        private alienShots: LaserShot[] = [];
        private columnLabels: Phaser.GameObjects.Text[] = [];
        private defenderDirection = 1;
        private defenderLives = DEFENDER_STARTING_LIVES;
        private defenderRespawnUntil = 0;
        private defenderShots: LaserShot[] = [];
        private defenderStrategy: DefenderStrategy = createDefenderStrategy();
        private defenderVisual!: Phaser.GameObjects.Graphics;
        private defenderX = BOARD_WIDTH / 2;
        private readonly defenderY = BOARD_HEIGHT - 34;
        private digitKeys: Phaser.Input.Keyboard.Key[] = [];
        private elapsedMs = 0;
        private formationDirection = 1;
        private formationX = 0;
        private formationY = 0;
        private lastColumnShotAt = Array.from(
          { length: INVADER_COLUMNS },
          () => Number.NEGATIVE_INFINITY,
        );
        private lastHudUpdate = 0;
        private leftColumnKey!: Phaser.Input.Keyboard.Key;
        private muteKey!: Phaser.Input.Keyboard.Key;
        private nextDefenderShotAt = DEFENDER_FIRE_COOLDOWN_MS;
        private phase: GamePhase = "playing";
        private rightColumnKey!: Phaser.Input.Keyboard.Key;
        private shelterBlocks: ShelterBlock[] = [];
        private spaceFireKey!: Phaser.Input.Keyboard.Key;
        private victoryMarch = false;

        constructor() {
          super("invader-shift");
        }

        create() {
          this.activeColumn = INVADER_INITIAL_COLUMN;
          this.aliens = [];
          this.alienShots = [];
          this.columnLabels = [];
          this.defenderDirection = 1;
          this.defenderLives = DEFENDER_STARTING_LIVES;
          this.defenderRespawnUntil = 0;
          this.defenderShots = [];
          this.defenderStrategy = createDefenderStrategy();
          this.defenderX = BOARD_WIDTH / 2;
          this.elapsedMs = 0;
          this.formationDirection = 1;
          this.formationX = 0;
          this.formationY = 0;
          this.lastColumnShotAt = Array.from(
            { length: INVADER_COLUMNS },
            () => Number.NEGATIVE_INFINITY,
          );
          this.lastHudUpdate = 0;
          this.nextDefenderShotAt = DEFENDER_FIRE_COOLDOWN_MS;
          this.phase = "playing";
          this.shelterBlocks = [];
          this.victoryMarch = false;

          this.cameras.main.setBackgroundColor("#02030b");
          this.drawInvaderField();
          this.createAliens();
          this.createActiveColumnIndicator();
          this.createShelters();
          this.createDefender();

          const keyboard = this.input.keyboard;
          if (keyboard) {
            const digitCodes = [
              PhaserLib.Input.Keyboard.KeyCodes.ONE,
              PhaserLib.Input.Keyboard.KeyCodes.TWO,
              PhaserLib.Input.Keyboard.KeyCodes.THREE,
              PhaserLib.Input.Keyboard.KeyCodes.FOUR,
              PhaserLib.Input.Keyboard.KeyCodes.FIVE,
              PhaserLib.Input.Keyboard.KeyCodes.SIX,
              PhaserLib.Input.Keyboard.KeyCodes.SEVEN,
              PhaserLib.Input.Keyboard.KeyCodes.EIGHT,
              PhaserLib.Input.Keyboard.KeyCodes.NINE,
              PhaserLib.Input.Keyboard.KeyCodes.ZERO,
            ];
            this.digitKeys = digitCodes.map((keyCode) =>
              keyboard.addKey(keyCode),
            );
            this.muteKey = keyboard.addKey(
              PhaserLib.Input.Keyboard.KeyCodes.M,
            );
            this.leftColumnKey = keyboard.addKey(
              PhaserLib.Input.Keyboard.KeyCodes.LEFT,
            );
            this.rightColumnKey = keyboard.addKey(
              PhaserLib.Input.Keyboard.KeyCodes.RIGHT,
            );
            this.spaceFireKey = keyboard.addKey(
              PhaserLib.Input.Keyboard.KeyCodes.SPACE,
            );
            keyboard.addCapture([
              ...digitCodes,
              PhaserLib.Input.Keyboard.KeyCodes.LEFT,
              PhaserLib.Input.Keyboard.KeyCodes.RIGHT,
              PhaserLib.Input.Keyboard.KeyCodes.SPACE,
              PhaserLib.Input.Keyboard.KeyCodes.M,
            ]);
            keyboard.once("keydown", () => retroAudio.unlock());
          }

          clearSequenceRef.current = null;
          climbActionRef.current = null;
          issueCommandRef.current = null;
          selectGhostRef.current = null;
          fireActiveColumnRef.current = () => {
            retroAudio.unlock();
            this.fireActiveColumn();
          };
          fireColumnRef.current = (column) => {
            retroAudio.unlock();
            this.fireColumn(column);
          };
          selectInvaderColumnRef.current = (direction) => {
            retroAudio.unlock();
            this.selectAdjacentColumn(direction);
          };
          setRoadCurveRef.current = null;
          spawnCrossHazardRef.current = null;
          spawnRoadTrafficRef.current = null;
          restartRef.current = () => {
            retroAudio.unlock();
            retroAudio.play("start");
            this.scene.restart();
          };
          soundToggleRef.current = () => {
            retroAudio.toggleMuted();
            this.publishHud();
          };

          retroAudio.play("start");
          this.publishHud();
        }

        update(_time: number, delta: number) {
          if (this.phase !== "playing") return;

          const safeDelta = Math.min(delta, 34);
          this.elapsedMs += safeDelta;
          this.readCommand();
          this.updateFormation(safeDelta / 1_000);
          if (this.phase !== "playing") return;
          if (!this.victoryMarch) {
            this.updateDefender(safeDelta / 1_000);
          }
          this.updateShots(safeDelta / 1_000);
          this.updateActiveColumnIndicator();
          this.updateColumnLabels();

          if (this.elapsedMs - this.lastHudUpdate > 90) {
            this.lastHudUpdate = this.elapsedMs;
            this.publishHud();
          }
        }

        private readCommand() {
          if (this.muteKey && PhaserLib.Input.Keyboard.JustDown(this.muteKey)) {
            retroAudio.toggleMuted();
            this.publishHud();
            return;
          }

          if (
            this.leftColumnKey &&
            PhaserLib.Input.Keyboard.JustDown(this.leftColumnKey)
          ) {
            this.selectAdjacentColumn(-1);
            return;
          }
          if (
            this.rightColumnKey &&
            PhaserLib.Input.Keyboard.JustDown(this.rightColumnKey)
          ) {
            this.selectAdjacentColumn(1);
            return;
          }
          if (
            this.spaceFireKey &&
            PhaserLib.Input.Keyboard.JustDown(this.spaceFireKey)
          ) {
            this.fireActiveColumn();
            return;
          }

          const column = this.digitKeys.findIndex((key) =>
            PhaserLib.Input.Keyboard.JustDown(key),
          );
          if (column >= 0) this.fireColumn(column);
        }

        private getAvailableColumns() {
          return Array.from({ length: INVADER_COLUMNS }, (_, column) =>
            this.aliens.some(
              (alien) => alien.alive && alien.column === column,
            ),
          );
        }

        private selectAdjacentColumn(direction: -1 | 1) {
          const nextColumn = getAdjacentLivingColumn(
            this.getAvailableColumns(),
            this.activeColumn,
            direction,
          );
          if (nextColumn === null || nextColumn === this.activeColumn) return;

          this.activeColumn = nextColumn;
          retroAudio.play("select", this.activeColumn);
          this.updateColumnLabels();
          this.publishHud();
        }

        private fireActiveColumn() {
          this.ensureActiveColumn();
          this.fireColumn(this.activeColumn);
        }

        private ensureActiveColumn() {
          const availableColumns = this.getAvailableColumns();
          if (availableColumns[this.activeColumn]) return;

          const columnXs = Array.from(
            { length: INVADER_COLUMNS },
            (_, column) =>
              INVADER_START_X +
              column * INVADER_COLUMN_STEP +
              this.formationX,
          );
          const replacement = getReplacementLivingColumn(
            availableColumns,
            this.activeColumn,
            this.defenderX,
            columnXs,
          );
          if (replacement === null) return;

          this.activeColumn = replacement;
          retroAudio.play("select", this.activeColumn);
          this.updateColumnLabels();
          this.publishHud();
        }

        private drawInvaderField() {
          const stars = this.add.graphics();
          for (let index = 0; index < 72; index += 1) {
            const x = (index * 83 + 29) % BOARD_WIDTH;
            const y = (index * 47 + 41) % BOARD_HEIGHT;
            const alpha = 0.16 + (index % 5) * 0.08;
            stars.fillStyle(index % 7 === 0 ? 0xa8b8ff : 0xffffff, alpha);
            stars.fillCircle(x, y, index % 9 === 0 ? 1.4 : 0.75);
          }

          const horizon = this.add.graphics();
          horizon.lineStyle(1, 0x315bff, 0.34);
          horizon.lineBetween(16, this.defenderY + 19, BOARD_WIDTH - 16, this.defenderY + 19);
        }

        private createAliens() {
          const colors = [
            0xff5aa5,
            0xff5aa5,
            0x69d7ff,
            0x69d7ff,
            0xffdc2b,
            0xffdc2b,
          ];
          const rowStep = 36;
          const startY = 66;

          for (let column = 0; column < INVADER_COLUMNS; column += 1) {
            const label = this.add
              .text(
                INVADER_START_X + column * INVADER_COLUMN_STEP,
                22,
                INVADER_COLUMN_LABELS[column],
                {
                  color: "#ffdd18",
                  fontFamily: "monospace",
                  fontSize: "13px",
                  fontStyle: "bold",
                },
              )
              .setOrigin(0.5);
            this.columnLabels.push(label);

            for (let row = 0; row < INVADER_ROWS; row += 1) {
              const baseX =
                INVADER_START_X + column * INVADER_COLUMN_STEP;
              const baseY = startY + row * rowStep;
              const visual = this.add.graphics();
              this.drawAlien(visual, colors[row] ?? 0xffffff, row);
              visual.setPosition(baseX, baseY).setDepth(4);
              this.aliens.push({
                alive: true,
                baseX,
                baseY,
                column,
                row,
                visual,
              });
            }
          }
        }

        private createActiveColumnIndicator() {
          this.activeColumnIndicator = this.add.graphics().setDepth(3);
          this.updateActiveColumnIndicator();
        }

        private updateActiveColumnIndicator() {
          const indicator = this.activeColumnIndicator;
          if (!indicator) return;

          indicator.clear();
          const livingColumn = this.aliens.filter(
            (alien) => alien.alive && alien.column === this.activeColumn,
          );
          if (livingColumn.length === 0) return;

          const x = livingColumn[0].baseX + this.formationX;
          const topY =
            Math.min(...livingColumn.map((alien) => alien.baseY)) +
            this.formationY;
          const bottomY =
            Math.max(...livingColumn.map((alien) => alien.baseY)) +
            this.formationY;
          const pulse = 0.72 + Math.sin(this.elapsedMs / 135) * 0.16;
          const frameTop = topY - 18;
          const frameHeight = bottomY - topY + 36;

          indicator.fillStyle(0xffdd18, 0.035);
          indicator.fillRoundedRect(x - 18, frameTop, 36, frameHeight, 10);
          indicator.lineStyle(1.25, 0xffdd18, 0.28);
          indicator.strokeRoundedRect(x - 18, frameTop, 36, frameHeight, 10);

          indicator.lineStyle(2, 0xffdd18, pulse);
          indicator.strokeCircle(x, bottomY, 18);
          indicator.lineStyle(1, 0x69d7ff, pulse * 0.58);
          indicator.strokeCircle(x, bottomY, 22);
          indicator.fillStyle(0xffdd18, pulse);
          indicator.fillTriangle(
            x - 5,
            bottomY + 26,
            x + 5,
            bottomY + 26,
            x,
            bottomY + 19,
          );
        }

        private createShelters() {
          SHELTER_CENTERS.forEach((centerX, shelter) => {
            const leftX =
              centerX - ((SHELTER_COLUMNS - 1) * SHELTER_BLOCK_SIZE) / 2;

            for (let row = 0; row < SHELTER_ROWS; row += 1) {
              for (let column = 0; column < SHELTER_COLUMNS; column += 1) {
                const clippedTop =
                  (row === 0 && (column < 2 || column > 8)) ||
                  (row === 1 && (column < 1 || column > 9));
                const doorway = row >= 3 && column >= 4 && column <= 6;
                if (clippedTop || doorway) continue;

                const x = leftX + column * SHELTER_BLOCK_SIZE;
                const y =
                  SHELTER_TOP_Y +
                  row * SHELTER_BLOCK_SIZE +
                  SHELTER_BLOCK_SIZE / 2;
                const visual = this.add
                  .rectangle(
                    x,
                    y,
                    SHELTER_BLOCK_SIZE + 0.35,
                    SHELTER_BLOCK_SIZE + 0.35,
                    0x65f2ad,
                    0.92 - row * 0.035,
                  )
                  .setDepth(5);
                this.shelterBlocks.push({
                  active: true,
                  column,
                  row,
                  shelter,
                  visual,
                  x,
                  y,
                });
              }
            }
          });
        }

        private drawAlien(
          graphics: Phaser.GameObjects.Graphics,
          color: number,
          row: number,
        ) {
          graphics.clear();
          graphics.fillStyle(color, 0.16);
          graphics.fillCircle(0, 0, 16);
          graphics.fillStyle(color, 1);
          graphics.fillRect(-10, -7, 20, 13);
          graphics.fillRect(-14, -3, 5, 8);
          graphics.fillRect(9, -3, 5, 8);
          graphics.fillRect(-8, 6, 5, 4 + (row % 2));
          graphics.fillRect(3, 6, 5, 4 + ((row + 1) % 2));
          graphics.fillStyle(0x02030b, 1);
          graphics.fillRect(-6, -3, 3, 3);
          graphics.fillRect(3, -3, 3, 3);
        }

        private createDefender() {
          this.defenderVisual = this.add.graphics();
          this.defenderVisual.fillStyle(0x65f2ad, 0.18);
          this.defenderVisual.fillCircle(0, 0, 19);
          this.defenderVisual.fillStyle(0x65f2ad, 1);
          this.defenderVisual.fillRect(-16, 4, 32, 7);
          this.defenderVisual.fillRect(-10, -2, 20, 8);
          this.defenderVisual.fillRect(-3, -8, 6, 9);
          this.defenderVisual.lineStyle(1.5, 0xd7ffeb, 0.9);
          this.defenderVisual.lineBetween(-12, 2, 12, 2);
          this.defenderVisual.setPosition(this.defenderX, this.defenderY);
        }

        private fireColumn(column: number) {
          if (this.phase !== "playing") return;

          const aliveRows = Array.from({ length: INVADER_ROWS }, (_, row) =>
            this.aliens.some(
              (alien) =>
                alien.alive && alien.column === column && alien.row === row,
            ),
          );
          const shooterRow = getLowestAliveAlienRow(aliveRows);
          const livingAlienCount = aliveRows.filter(Boolean).length;
          const activeShots = this.alienShots.filter(
            (shot) => shot.active,
          ).length;

          if (
            shooterRow === null ||
            !canFireAlienColumn({
              activeShots,
              column,
              hasLivingAlien: true,
              lastShotAtMs: this.lastColumnShotAt,
              livingAlienCount,
              nowMs: this.elapsedMs,
            })
          ) {
            return;
          }

          const shooter = this.aliens.find(
            (alien) =>
              alien.alive &&
              alien.column === column &&
              alien.row === shooterRow,
          );
          if (!shooter) return;

          const x = shooter.baseX + this.formationX;
          const y = shooter.baseY + this.formationY + 14;
          const visual = this.add
            .rectangle(x, y, 4, 15, 0xffdc2b, 1)
            .setDepth(8);
          this.alienShots.push({ active: true, visual, x, y });
          this.lastColumnShotAt[column] = this.elapsedMs;
          retroAudio.play("alien-shot", column);
          this.publishHud();
        }

        private updateFormation(deltaSeconds: number) {
          const living = this.aliens.filter((alien) => alien.alive);
          if (living.length === 0) return;

          const speed = this.getFormationSpeed();
          const minBaseX = Math.min(...living.map((alien) => alien.baseX));
          const maxBaseX = Math.max(...living.map((alien) => alien.baseX));
          const nextX =
            this.formationX + this.formationDirection * speed * deltaSeconds;

          if (minBaseX + nextX < 19 || maxBaseX + nextX > BOARD_WIDTH - 19) {
            this.formationDirection *= -1;
            this.formationY += INVADER_FORMATION_DROP;
            retroAudio.play(
              "invader-step",
              Math.floor(this.formationY / INVADER_FORMATION_DROP),
            );
          } else {
            this.formationX = nextX;
          }

          let lowestY = 0;
          for (const alien of living) {
            const x = alien.baseX + this.formationX;
            const y = alien.baseY + this.formationY;
            alien.visual.setPosition(x, y);
            lowestY = Math.max(lowestY, y);
          }

          if (lowestY + 13 >= SHELTER_TOP_Y) this.crushShelters();
          if (lowestY + 13 >= this.defenderY - 18) this.finish("won");
        }

        private updateDefender(deltaSeconds: number) {
          const respawnProtected = this.elapsedMs < this.defenderRespawnUntil;
          this.defenderVisual.setAlpha(
            respawnProtected
              ? Math.floor(this.elapsedMs / 100) % 2 === 0
                ? 0.22
                : 0.68
              : 1,
          );

          const dangerousShots = this.alienShots
            .filter(
              (shot) =>
                shot.active &&
                shot.y > BOARD_HEIGHT * 0.58 &&
                shot.y < this.defenderY &&
                Math.abs(shot.x - this.defenderX) < 76,
            );
          const target = this.getDefenderTarget();
          const targetX = target ? this.getPredictedTargetX(target) : null;

          this.tryFireAtAvailableAlien();

          if (dangerousShots.length > 0) {
            const leftX = PhaserLib.Math.Clamp(
              this.defenderX - 64,
              21,
              BOARD_WIDTH - 21,
            );
            const rightX = PhaserLib.Math.Clamp(
              this.defenderX + 64,
              21,
              BOARD_WIDTH - 21,
            );
            const safetyAt = (candidateX: number) =>
              Math.min(
                ...dangerousShots.map((shot) =>
                  Math.abs(shot.x - candidateX),
                ),
              );
            this.defenderDirection =
              safetyAt(rightX) > safetyAt(leftX) ? 1 : -1;
          } else if (targetX !== null) {
            const targetDistance = targetX - this.defenderX;
            this.defenderDirection =
              Math.abs(targetDistance) <= 4 ? 0 : Math.sign(targetDistance);
          }

          const defenderSpeed = dangerousShots.length > 0 ? 168 : 128;
          this.defenderX = PhaserLib.Math.Clamp(
            this.defenderX +
              this.defenderDirection * defenderSpeed * deltaSeconds,
            21,
            BOARD_WIDTH - 21,
          );
          this.defenderVisual.setX(this.defenderX);

          this.tryFireAtAvailableAlien();
        }

        private tryFireAtAvailableAlien() {
          const opportunity = chooseDefenderFiringOpportunity(
            this.aliens
              .filter((alien) => alien.alive)
              .map((alien) => ({
                alien,
                pathBlocked: isVerticalShotPathBlocked(
                  this.shelterBlocks,
                  this.defenderX,
                  this.defenderY - 14,
                  alien.baseY + this.formationY,
                  SHELTER_BLOCK_SIZE * 0.9,
                ),
                predictedX: this.getPredictedTargetX(alien),
                targetY: alien.baseY + this.formationY,
              })),
            this.defenderX,
          );
          if (
            canDefenderFire({
              activeShots: this.defenderShots.filter((shot) => shot.active)
                .length,
              aligned: opportunity !== null,
              nextShotAtMs: this.nextDefenderShotAt,
              nowMs: this.elapsedMs,
              pathBlocked: false,
            })
          ) {
            this.fireDefenderShot();
            this.nextDefenderShotAt =
              this.elapsedMs + DEFENDER_FIRE_COOLDOWN_MS;
            return true;
          }

          return false;
        }

        private getFormationSpeed() {
          const livingCount = this.aliens.filter((alien) => alien.alive).length;
          return getInvaderFormationSpeed(livingCount, this.victoryMarch);
        }

        private getDefenderTarget() {
          const livingAliens = this.aliens.filter((alien) => alien.alive);
          const lowestAlienBottomY = Math.max(
            ...livingAliens.map(
              (alien) => alien.baseY + this.formationY + 13,
            ),
          );
          const decision = chooseDefenderTarget(
            livingAliens.map((alien) => ({
              column: alien.column,
              row: alien.row,
            })),
            this.defenderStrategy,
            (this.defenderX - this.formationX - INVADER_START_X) /
              INVADER_COLUMN_STEP,
            shouldDefenderPrioritizeBottomRow(
              lowestAlienBottomY,
              this.defenderY - 18,
            ),
            this.formationDirection,
          );
          this.defenderStrategy = decision.strategy;

          if (!decision.target) return null;
          return (
            this.aliens.find(
              (alien) =>
                alien.alive &&
                alien.column === decision.target?.column &&
                alien.row === decision.target?.row,
            ) ?? null
          );
        }

        private getPredictedTargetX(target: AlienUnit) {
          const targetY = target.baseY + this.formationY;
          const travelSeconds = Math.max(
            0,
            (this.defenderY - 14 - targetY) / DEFENDER_SHOT_SPEED,
          );
          return PhaserLib.Math.Clamp(
            target.baseX + this.predictFormationX(travelSeconds),
            21,
            BOARD_WIDTH - 21,
          );
        }

        private predictFormationX(seconds: number) {
          const living = this.aliens.filter((alien) => alien.alive);
          if (living.length === 0) return this.formationX;

          const minimumX =
            19 - Math.min(...living.map((alien) => alien.baseX));
          const maximumX =
            BOARD_WIDTH -
            19 -
            Math.max(...living.map((alien) => alien.baseX));
          let predictedX = this.formationX;
          let predictedDirection = this.formationDirection;
          let distanceRemaining = this.getFormationSpeed() * seconds;

          for (
            let bounce = 0;
            bounce < 8 && distanceRemaining > 0;
            bounce += 1
          ) {
            const boundary = predictedDirection > 0 ? maximumX : minimumX;
            const distanceToBoundary = Math.abs(boundary - predictedX);
            if (distanceRemaining <= distanceToBoundary) {
              predictedX += predictedDirection * distanceRemaining;
              distanceRemaining = 0;
            } else {
              predictedX = boundary;
              distanceRemaining -= distanceToBoundary;
              predictedDirection *= -1;
            }
          }

          return predictedX;
        }

        private fireDefenderShot() {
          const x = this.defenderX;
          const y = this.defenderY - 14;
          const visual = this.add
            .rectangle(x, y, 3, 13, 0x75f7b6, 1)
            .setDepth(7);
          this.defenderShots.push({ active: true, visual, x, y });
          retroAudio.play("defender-shot");
        }

        private updateShots(deltaSeconds: number) {
          for (const shot of this.alienShots) {
            if (!shot.active) continue;
            shot.y += 245 * deltaSeconds;
            shot.visual.setY(shot.y);
            if (shot.y > BOARD_HEIGHT + 12) this.destroyShot(shot);
          }

          for (const shot of this.defenderShots) {
            if (!shot.active) continue;
            shot.y -= DEFENDER_SHOT_SPEED * deltaSeconds;
            shot.visual.setY(shot.y);
            if (shot.y < -12) this.destroyShot(shot);
          }

          this.checkShotCollisions();
          this.alienShots = this.alienShots.filter((shot) => shot.active);
          this.defenderShots = this.defenderShots.filter(
            (shot) => shot.active,
          );
        }

        private checkShotCollisions() {
          for (const alienShot of this.alienShots) {
            if (!alienShot.active) continue;
            for (const defenderShot of this.defenderShots) {
              if (
                defenderShot.active &&
                Math.abs(alienShot.x - defenderShot.x) < 6 &&
                Math.abs(alienShot.y - defenderShot.y) < 10
              ) {
                this.destroyShot(alienShot);
                this.destroyShot(defenderShot);
                break;
              }
            }
          }

          for (const shot of this.alienShots) {
            if (shot.active) this.erodeShelter(shot, "down");
          }
          for (const shot of this.defenderShots) {
            if (shot.active) this.erodeShelter(shot, "up");
          }

          for (const shot of this.alienShots) {
            if (
              !this.victoryMarch &&
              shot.active &&
              this.elapsedMs >= this.defenderRespawnUntil &&
              Math.abs(shot.x - this.defenderX) < 17 &&
              Math.abs(shot.y - this.defenderY) < 13
            ) {
              this.hitDefender(shot);
              return;
            }
          }

          for (const shot of this.defenderShots) {
            if (!shot.active) continue;
            const alien = this.aliens.find(
              (candidate) =>
                candidate.alive &&
                Math.abs(
                  candidate.baseX + this.formationX - shot.x,
                ) < 15 &&
                Math.abs(
                  candidate.baseY + this.formationY - shot.y,
                ) < 12,
            );
            if (!alien) continue;

            alien.alive = false;
            alien.visual.destroy();
            this.destroyShot(shot);
            retroAudio.play("alien-hit", alien.row);
            this.cameras.main.flash(45, 80, 140, 255, false);

            if (!this.aliens.some((candidate) => candidate.alive)) {
              this.finish("lost");
              return;
            }

            this.ensureActiveColumn();
          }
        }

        private hitDefender(hitShot: LaserShot) {
          this.destroyShot(hitShot);
          const hitOutcome = resolveDefenderHit(this.defenderLives);
          this.defenderLives = hitOutcome.remainingLives;

          if (hitOutcome.defeated) {
            this.beginVictoryMarch();
            return;
          }

          for (const shot of [...this.alienShots, ...this.defenderShots]) {
            this.destroyShot(shot);
          }
          this.defenderX = BOARD_WIDTH / 2;
          this.defenderDirection = 0;
          this.defenderRespawnUntil = this.elapsedMs + DEFENDER_RESPAWN_MS;
          this.nextDefenderShotAt = this.elapsedMs;
          this.defenderVisual
            .setPosition(this.defenderX, this.defenderY)
            .setAlpha(0.22);
          retroAudio.play("alien-hit", this.defenderLives);
          this.cameras.main.shake(140, 0.004);
          this.cameras.main.flash(110, 255, 49, 88, false);
          this.publishHud();
        }

        private beginVictoryMarch() {
          if (this.victoryMarch) return;

          this.victoryMarch = true;
          this.defenderDirection = 0;
          this.defenderVisual.destroy();
          retroAudio.play("alien-hit", 5);
          this.cameras.main.shake(220, 0.006);
          this.cameras.main.flash(160, 255, 221, 24, false);
          this.publishHud();
        }

        private erodeShelter(
          shot: LaserShot,
          travelDirection: ShotTravelDirection,
        ) {
          const impact = this.shelterBlocks
            .filter(
              (block) =>
                block.active &&
                Math.abs(block.x - shot.x) <= SHELTER_BLOCK_SIZE * 0.9 &&
                Math.abs(block.y - shot.y) <= 12,
            )
            .sort((left, right) =>
              travelDirection === "down"
                ? left.y - right.y
                : right.y - left.y,
            )[0];
          if (!impact) return false;

          const damagedCells = getShelterDamageCells(
            impact.column,
            impact.row,
            travelDirection,
          );
          for (const block of this.shelterBlocks) {
            if (
              !block.active ||
              block.shelter !== impact.shelter ||
              !damagedCells.some(
                (cell) =>
                  cell.column === block.column && cell.row === block.row,
              )
            ) {
              continue;
            }
            block.active = false;
            block.visual.destroy();
          }

          this.destroyShot(shot);
          retroAudio.play(
            "alien-hit",
            impact.row + (travelDirection === "down" ? 1 : 3),
          );
          return true;
        }

        private crushShelters() {
          const activeBlocks = this.shelterBlocks.filter(
            (block) => block.active,
          );
          if (activeBlocks.length === 0) return;

          for (const block of activeBlocks) {
            block.active = false;
            block.visual.destroy();
          }
          retroAudio.play("invader-step", 8);
          this.cameras.main.shake(90, 0.0025);
        }

        private destroyShot(shot: LaserShot) {
          if (!shot.active) return;
          shot.active = false;
          shot.visual.destroy();
        }

        private updateColumnLabels() {
          this.columnLabels.forEach((label, column) => {
            const livingAlienCount = this.aliens.filter(
              (alien) => alien.alive && alien.column === column,
            ).length;
            const hasAlien = livingAlienCount > 0;
            const cooldown = getColumnCooldownRatio(
              this.lastColumnShotAt[column],
              this.elapsedMs,
              livingAlienCount,
            );
            label
              .setText(INVADER_COLUMN_LABELS[column])
              .setFontSize("13px")
              .setAlpha(hasAlien ? 1 - cooldown * 0.68 : 0.15)
              .setColor(cooldown > 0 ? "#7781aa" : "#ffdd18")
              .setStroke("#000000", 0);
          });
        }

        private finish(phase: Exclude<GamePhase, "playing">) {
          if (this.phase !== "playing") return;
          this.phase = phase;
          retroAudio.play(phase === "won" ? "win" : "loss");
          if (phase === "won") {
            this.cameras.main.shake(210, 0.005);
            this.cameras.main.flash(150, 255, 221, 24, false);
          }
          this.publishHud();

          if (phase === "won") {
            this.time.delayedCall(1_100, () => {
              if (!disposed) startNextArcadeScene(this, "invaders");
            });
          }
        }

        private publishHud() {
          if (disposed) return;
          const availableColumns = Array.from(
            { length: INVADER_COLUMNS },
            (_, column) =>
              this.aliens.some(
                (alien) => alien.alive && alien.column === column,
              ),
          );
          const livingAliens = this.aliens.filter(
            (alien) => alien.alive,
          ).length;

          setHud({
            activeColumn: this.activeColumn,
            activeShots: this.alienShots.filter((shot) => shot.active).length,
            availableColumns,
            columnCooldowns: this.lastColumnShotAt.map((lastShotAt, column) =>
              getColumnCooldownRatio(
                lastShotAt,
                this.elapsedMs,
                this.aliens.filter(
                  (alien) => alien.alive && alien.column === column,
                ).length,
              ),
            ),
            climbAimDegrees: 0,
            climbCooldownMs: 0,
            climbControlStage: "aim",
            climbNpcLives: CLIMB_NPC_STARTING_LIVES,
            climbPowerRatio: 0,
            climbProgress: 0,
            climbProjectiles: 0,
            defenderLives: this.defenderLives,
            jailed: 0,
            mode: "invaders",
            muted: retroAudio.muted,
            phase: this.phase,
            powerRatio: 0,
            powered: false,
            remaining: livingAliens,
            roadCheckpointProgress: 0,
            roadCheckpoints: 0,
            roadCrashed: false,
            roadCurrentCurve: 0,
            roadDistanceM: 0,
            roadNextCurve: 0,
            roadSpeedKph: ROAD_MAX_SPEED_KPH,
            roadTimeMs: ROAD_INITIAL_TIME_MS,
            roadTrafficCooldowns: Array.from(
              { length: ROAD_LANES },
              () => 0,
            ),
            roadTrafficCount: 0,
            selectedGhost: 0,
            sequences: [[], [], [], []],
            shotLimit: INVADER_MAX_SHOTS,
            total: INVADER_COLUMNS * INVADER_ROWS,
            victoryMarch: this.victoryMarch,
          });
        }
      }

      class RoadShiftScene extends PhaserLib.Scene {
        private carLanePosition = 1;
        private carVisual!: Phaser.GameObjects.Graphics;
        private checkpointBanner!: Phaser.GameObjects.Text;
        private checkpoints = 0;
        private courseParMs = 0;
        private crashUntilMs = 0;
        private currentCurve = 0;
        private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
        private digitKeys: Phaser.Input.Keyboard.Key[] = [];
        private distanceM = 0;
        private elapsedMs = 0;
        private lastEngineAt = 0;
        private lastHudUpdate = 0;
        private lastTrafficSpawnAt = Array.from(
          { length: ROAD_LANES },
          () => Number.NEGATIVE_INFINITY,
        );
        private muteKey!: Phaser.Input.Keyboard.Key;
        private nextCheckpointParMs = ROAD_CHECKPOINT_PAR_MS;
        private nextTrafficId = 1;
        private offroadMs = 0;
        private pendingCurve = 0;
        private phase: GamePhase = "playing";
        private previousCurve = 0;
        private roadInfoText!: Phaser.GameObjects.Text;
        private roadVisual!: Phaser.GameObjects.Graphics;
        private segmentStartDistanceM = 0;
        private speedKph = ROAD_MAX_SPEED_KPH;
        private targetLane = 1;
        private timeRemainingMs = ROAD_INITIAL_TIME_MS;
        private traffic: RoadTrafficVehicle[] = [];

        constructor() {
          super("road-shift");
        }

        create() {
          this.carLanePosition = 1;
          this.checkpoints = 0;
          this.courseParMs = 0;
          this.crashUntilMs = 0;
          this.currentCurve = 0;
          this.distanceM = 0;
          this.elapsedMs = 0;
          this.lastEngineAt = 0;
          this.lastHudUpdate = 0;
          this.lastTrafficSpawnAt = Array.from(
            { length: ROAD_LANES },
            () => Number.NEGATIVE_INFINITY,
          );
          this.nextCheckpointParMs = ROAD_CHECKPOINT_PAR_MS;
          this.nextTrafficId = 1;
          this.offroadMs = 0;
          this.pendingCurve = 0;
          this.phase = "playing";
          this.previousCurve = 0;
          this.segmentStartDistanceM = 0;
          this.speedKph = ROAD_MAX_SPEED_KPH;
          this.targetLane = 1;
          this.timeRemainingMs = ROAD_INITIAL_TIME_MS;
          this.traffic = [];

          this.cameras.main.setBackgroundColor("#199fe8");
          this.drawRoadBackdrop();
          this.roadVisual = this.add.graphics().setDepth(4);
          this.carVisual = this.add.graphics().setDepth(20);
          this.roadInfoText = this.add
            .text(18, 17, "", {
              color: "#ffffff",
              fontFamily: "monospace",
              fontSize: "11px",
              fontStyle: "bold",
              stroke: "#005f9f",
              strokeThickness: 3,
            })
            .setDepth(30);
          this.checkpointBanner = this.add
            .text(BOARD_WIDTH / 2, 150, "CHECKPOINT  +30", {
              align: "center",
              color: "#fff6ae",
              fontFamily: "monospace",
              fontSize: "24px",
              fontStyle: "bold",
              stroke: "#6b173d",
              strokeThickness: 5,
            })
            .setDepth(35)
            .setOrigin(0.5)
            .setAlpha(0);

          const keyboard = this.input.keyboard;
          if (keyboard) {
            this.cursors = keyboard.createCursorKeys();
            this.digitKeys = [
              PhaserLib.Input.Keyboard.KeyCodes.ONE,
              PhaserLib.Input.Keyboard.KeyCodes.TWO,
              PhaserLib.Input.Keyboard.KeyCodes.THREE,
            ].map((keyCode) => keyboard.addKey(keyCode));
            this.muteKey = keyboard.addKey(
              PhaserLib.Input.Keyboard.KeyCodes.M,
            );
            keyboard.addCapture([
              PhaserLib.Input.Keyboard.KeyCodes.UP,
              PhaserLib.Input.Keyboard.KeyCodes.LEFT,
              PhaserLib.Input.Keyboard.KeyCodes.RIGHT,
              PhaserLib.Input.Keyboard.KeyCodes.ONE,
              PhaserLib.Input.Keyboard.KeyCodes.TWO,
              PhaserLib.Input.Keyboard.KeyCodes.THREE,
              PhaserLib.Input.Keyboard.KeyCodes.M,
            ]);
            keyboard.once("keydown", () => retroAudio.unlock());
          }

          clearSequenceRef.current = null;
          climbActionRef.current = null;
          fireActiveColumnRef.current = null;
          fireColumnRef.current = null;
          issueCommandRef.current = null;
          selectGhostRef.current = null;
          selectInvaderColumnRef.current = null;
          spawnCrossHazardRef.current = null;
          setRoadCurveRef.current = (direction) => {
            retroAudio.unlock();
            this.setNextCurve(direction);
          };
          spawnRoadTrafficRef.current = (lane) => {
            retroAudio.unlock();
            this.spawnTraffic(lane);
          };
          restartRef.current = () => {
            retroAudio.unlock();
            retroAudio.play("start");
            this.scene.restart();
          };
          soundToggleRef.current = () => {
            retroAudio.toggleMuted();
            this.publishHud();
          };

          this.drawRoad();
          this.drawDriver();
          retroAudio.play("start");
          this.publishHud();
        }

        update(_time: number, delta: number) {
          if (this.phase !== "playing") return;

          const safeDelta = Math.min(delta, 34);
          const deltaSeconds = safeDelta / 1_000;
          this.elapsedMs += safeDelta;
          this.timeRemainingMs = Math.max(
            0,
            this.timeRemainingMs - safeDelta,
          );
          this.readCommand();

          const distanceBefore = this.distanceM;
          this.updateDriver(deltaSeconds, safeDelta);
          const distanceDeltaM = this.distanceM - distanceBefore;
          this.courseParMs += getRoadParTimeDeltaMs(
            distanceDeltaM,
            this.currentCurve,
          );
          this.updateTraffic(deltaSeconds);
          this.commitCurveSegments();
          this.resolveCheckpoints();

          this.drawRoad();
          this.drawDriver();

          if (
            this.elapsedMs >= this.lastEngineAt &&
            this.elapsedMs >= this.crashUntilMs
          ) {
            this.lastEngineAt = this.elapsedMs + 190;
            retroAudio.play(
              "road-engine",
              Math.round(this.speedKph / 24),
            );
          }

          if (this.timeRemainingMs <= 0) {
            this.finishRun();
            return;
          }

          if (this.elapsedMs - this.lastHudUpdate > 80) {
            this.lastHudUpdate = this.elapsedMs;
            this.publishHud();
          }
        }

        private readCommand() {
          if (this.muteKey && PhaserLib.Input.Keyboard.JustDown(this.muteKey)) {
            retroAudio.toggleMuted();
            this.publishHud();
            return;
          }
          if (!this.cursors) return;

          if (PhaserLib.Input.Keyboard.JustDown(this.cursors.left)) {
            this.setNextCurve(-1);
            return;
          }
          if (PhaserLib.Input.Keyboard.JustDown(this.cursors.up)) {
            this.setNextCurve(0);
            return;
          }
          if (PhaserLib.Input.Keyboard.JustDown(this.cursors.right)) {
            this.setNextCurve(1);
            return;
          }

          const lane = this.digitKeys.findIndex((key) =>
            PhaserLib.Input.Keyboard.JustDown(key),
          );
          if (lane >= 0) this.spawnTraffic(lane);
        }

        private setNextCurve(direction: RoadDirection) {
          if (this.phase !== "playing") return;
          const nextCurve = adjustPendingRoadCurve(
            this.pendingCurve,
            direction,
          );
          if (nextCurve === this.pendingCurve && direction !== 0) return;

          this.pendingCurve = nextCurve;
          retroAudio.play("road-curve", direction + 1);
          this.publishHud();
        }

        private spawnTraffic(lane: number) {
          if (
            this.phase !== "playing" ||
            !canSpawnRoadTraffic({
              activeTraffic: this.traffic.length,
              lane,
              lastSpawnAtMs: this.lastTrafficSpawnAt,
              nowMs: this.elapsedMs,
            })
          ) {
            return;
          }

          const colors = [
            0x43d7ff,
            0xffe052,
            0xf7f5ef,
            0x7cf48c,
            0xc678ff,
            0xff794d,
          ];
          const id = this.nextTrafficId;
          this.nextTrafficId += 1;
          this.traffic.push({
            color: colors[(id + lane * 2) % colors.length],
            distanceAheadM: PhaserLib.Math.Between(
              ROAD_TRAFFIC_SPAWN_MIN_M,
              ROAD_TRAFFIC_SPAWN_MAX_M,
            ),
            id,
            lane,
            speedKph: 42 + ((id * 19 + lane * 13) % 23),
          });
          this.lastTrafficSpawnAt[lane] = this.elapsedMs;
          retroAudio.play("road-traffic", lane);
          this.publishHud();
        }

        private updateDriver(deltaSeconds: number, deltaMs: number) {
          if (this.elapsedMs < this.crashUntilMs) {
            this.speedKph = 0;
            return;
          }

          const threats = this.traffic.map((vehicle) => ({
            distanceAheadM: vehicle.distanceAheadM,
            lane: vehicle.lane,
          }));
          this.targetLane = chooseAutonomousRoadLane(
            threats,
            this.carLanePosition,
          );

          const nearestTrafficGapM = getNearestRoadTrafficGap(
            threats,
            this.carLanePosition,
          );
          const segmentRemainingM = Math.max(
            0,
            this.segmentStartDistanceM +
              ROAD_CURVE_SEGMENT_M -
              this.distanceM,
          );
          const upcomingCurve =
            segmentRemainingM < 180 ? this.pendingCurve : this.currentCurve;
          let targetSpeedKph = getRoadTargetSpeedKph({
            currentCurve: this.currentCurve,
            nearestTrafficGapM,
            upcomingCurve,
          });
          const isOffroad =
            this.carLanePosition < -0.03 || this.carLanePosition > 2.03;
          if (isOffroad) targetSpeedKph = Math.min(targetSpeedKph, 88);

          const speedDifference = targetSpeedKph - this.speedKph;
          const acceleration = speedDifference >= 0 ? 68 : 124;
          const speedStep = acceleration * deltaSeconds;
          this.speedKph = PhaserLib.Math.Clamp(
            this.speedKph +
              PhaserLib.Math.Clamp(speedDifference, -speedStep, speedStep),
            0,
            ROAD_MAX_SPEED_KPH,
          );

          const steeringStep =
            getRoadSteeringRate(this.speedKph) * deltaSeconds;
          const laneDifference = this.targetLane - this.carLanePosition;
          this.carLanePosition += PhaserLib.Math.Clamp(
            laneDifference,
            -steeringStep,
            steeringStep,
          );

          const effectiveCurve = this.getEffectiveCurve();
          const curveStress = getRoadCurveStress(
            this.speedKph,
            effectiveCurve,
          );
          if (curveStress > 0) {
            const outwardDirection = -Math.sign(effectiveCurve);
            this.carLanePosition +=
              outwardDirection *
              curveStress *
              (0.5 + this.speedKph / ROAD_MAX_SPEED_KPH) *
              deltaSeconds;
          }

          const nowOffroad =
            this.carLanePosition < -0.08 || this.carLanePosition > 2.08;
          this.offroadMs = nowOffroad
            ? this.offroadMs + deltaMs
            : Math.max(0, this.offroadMs - deltaMs * 2);

          if (
            this.carLanePosition < -0.48 ||
            this.carLanePosition > 2.48 ||
            (this.offroadMs > 780 && this.speedKph > 62)
          ) {
            this.triggerCrash();
            return;
          }

          this.distanceM += (this.speedKph / 3.6) * deltaSeconds;
        }

        private updateTraffic(deltaSeconds: number) {
          let collisionId: number | null = null;

          for (const vehicle of this.traffic) {
            vehicle.distanceAheadM +=
              getRoadTrafficDistanceDeltaM(
                this.speedKph,
                vehicle.speedKph,
                deltaSeconds,
                this.elapsedMs < this.crashUntilMs,
              );
            if (
              this.elapsedMs >= this.crashUntilMs &&
              vehicle.distanceAheadM > 1 &&
              vehicle.distanceAheadM < 10.5 &&
              Math.abs(vehicle.lane - this.carLanePosition) < 0.38
            ) {
              collisionId = vehicle.id;
              break;
            }
          }

          if (collisionId !== null) this.triggerCrash(collisionId);
          this.traffic = this.traffic.filter(
            (vehicle) =>
              vehicle.id !== collisionId &&
              vehicle.distanceAheadM > -52 &&
              vehicle.distanceAheadM < ROAD_VIEW_DISTANCE_M + 165,
          );
        }

        private triggerCrash(vehicleId?: number) {
          if (
            this.phase !== "playing" ||
            this.elapsedMs < this.crashUntilMs
          ) {
            return;
          }

          if (vehicleId !== undefined) {
            this.traffic = this.traffic.filter(
              (vehicle) => vehicle.id !== vehicleId,
            );
          }
          this.speedKph = 0;
          this.crashUntilMs = this.elapsedMs + ROAD_CRASH_RECOVERY_MS;
          this.carLanePosition = PhaserLib.Math.Clamp(
            this.carLanePosition,
            -0.18,
            2.18,
          );
          this.targetLane = PhaserLib.Math.Clamp(
            Math.round(this.carLanePosition),
            0,
            ROAD_LANES - 1,
          );
          this.offroadMs = 0;
          retroAudio.play("road-crash");
          this.cameras.main.shake(290, 0.012);
          this.cameras.main.flash(170, 255, 94, 62, false);
          this.publishHud();
        }

        private commitCurveSegments() {
          while (
            this.distanceM >=
            this.segmentStartDistanceM + ROAD_CURVE_SEGMENT_M
          ) {
            this.segmentStartDistanceM += ROAD_CURVE_SEGMENT_M;
            this.previousCurve = this.currentCurve;
            this.currentCurve = this.pendingCurve;
            this.pendingCurve = 0;
          }
        }

        private resolveCheckpoints() {
          const resolution = advanceRoadCheckpoints({
            checkpoints: this.checkpoints,
            courseParMs: this.courseParMs,
            nextCheckpointParMs: this.nextCheckpointParMs,
            timeRemainingMs: this.timeRemainingMs,
          });
          if (resolution.checkpointsReached === 0) return;

          this.checkpoints = resolution.checkpoints;
          this.nextCheckpointParMs = resolution.nextCheckpointParMs;
          this.timeRemainingMs = resolution.timeRemainingMs;
          retroAudio.play("road-checkpoint", this.checkpoints);
          this.cameras.main.flash(160, 255, 241, 109, false);
          this.showCheckpointBanner();
          this.publishHud();
        }

        private showCheckpointBanner() {
          this.tweens.killTweensOf(this.checkpointBanner);
          this.checkpointBanner
            .setText(`CHECKPOINT ${this.checkpoints}  +30`)
            .setPosition(BOARD_WIDTH / 2, 150)
            .setScale(0.82)
            .setAlpha(1);
          this.tweens.add({
            targets: this.checkpointBanner,
            alpha: 0,
            duration: 920,
            ease: "Cubic.Out",
            scale: 1.12,
            y: 130,
          });
        }

        private getEffectiveCurve() {
          const segmentProgress = PhaserLib.Math.Clamp(
            (this.distanceM - this.segmentStartDistanceM) /
              ROAD_CURVE_SEGMENT_M,
            0,
            1,
          );
          const transition = PhaserLib.Math.Clamp(
            segmentProgress / 0.28,
            0,
            1,
          );
          const smoothTransition = transition * transition * (3 - 2 * transition);
          return PhaserLib.Math.Linear(
            this.previousCurve,
            this.currentCurve,
            smoothTransition,
          );
        }

        private drawRoadBackdrop() {
          const backdrop = this.add.graphics().setDepth(0);
          backdrop.fillStyle(0x149ee9, 1);
          backdrop.fillRect(0, 0, BOARD_WIDTH, ROAD_HORIZON_Y - 22);
          backdrop.fillStyle(0x37b9ef, 1);
          backdrop.fillRect(0, 112, BOARD_WIDTH, ROAD_HORIZON_Y - 134);

          this.drawCloud(backdrop, 67, 69, 1.05);
          this.drawCloud(backdrop, 323, 48, 0.82);
          this.drawCloud(backdrop, 442, 117, 0.58);
          this.drawCloud(backdrop, 190, 151, 0.48);

          backdrop.fillStyle(0x9be8f2, 1);
          backdrop.fillRect(0, ROAD_HORIZON_Y - 35, BOARD_WIDTH, 16);
          backdrop.fillStyle(0x13b9cf, 1);
          backdrop.fillRect(0, ROAD_HORIZON_Y - 19, BOARD_WIDTH, 20);
          backdrop.fillStyle(0x087fa9, 0.7);
          for (let wave = 0; wave < 13; wave += 1) {
            backdrop.fillRect(
              (wave * 47 + 11) % BOARD_WIDTH,
              ROAD_HORIZON_Y - 15 + (wave % 3) * 5,
              23 + (wave % 4) * 7,
              2,
            );
          }

          backdrop.fillStyle(0xf2d27f, 1);
          backdrop.fillRect(
            0,
            ROAD_HORIZON_Y + 1,
            BOARD_WIDTH,
            BOARD_HEIGHT - ROAD_HORIZON_Y,
          );
          backdrop.fillStyle(0x55b84b, 1);
          backdrop.fillRect(0, ROAD_HORIZON_Y - 3, BOARD_WIDTH, 10);
          backdrop.fillStyle(0x257a38, 1);
          backdrop.fillRect(0, ROAD_HORIZON_Y - 5, BOARD_WIDTH, 4);

          for (let index = 0; index < 9; index += 1) {
            const x = 18 + index * 61 + (index % 2) * 13;
            this.drawPalm(backdrop, x, ROAD_HORIZON_Y + 5, 0.34 + (index % 3) * 0.04);
          }

          backdrop.fillStyle(0xfff3c2, 1);
          backdrop.fillRect(14, ROAD_HORIZON_Y - 16, 35, 17);
          backdrop.fillStyle(0xf15b58, 1);
          backdrop.fillTriangle(10, ROAD_HORIZON_Y - 16, 32, ROAD_HORIZON_Y - 30, 54, ROAD_HORIZON_Y - 16);
          backdrop.fillStyle(0x176b9b, 1);
          backdrop.fillRect(21, ROAD_HORIZON_Y - 9, 8, 10);
        }

        private drawCloud(
          graphics: Phaser.GameObjects.Graphics,
          x: number,
          y: number,
          scale: number,
        ) {
          graphics.fillStyle(0xffffff, 0.96);
          graphics.fillEllipse(x, y, 68 * scale, 20 * scale);
          graphics.fillCircle(x - 18 * scale, y - 7 * scale, 14 * scale);
          graphics.fillCircle(x + 4 * scale, y - 12 * scale, 18 * scale);
          graphics.fillCircle(x + 25 * scale, y - 5 * scale, 12 * scale);
          graphics.fillStyle(0xcaf1f7, 0.8);
          graphics.fillRect(
            x - 34 * scale,
            y + 3 * scale,
            68 * scale,
            5 * scale,
          );
        }

        private drawPalm(
          graphics: Phaser.GameObjects.Graphics,
          x: number,
          groundY: number,
          scale: number,
        ) {
          const crownY = groundY - 51 * scale;
          graphics.lineStyle(Math.max(1, 7 * scale), 0x9b592f, 1);
          graphics.lineBetween(x, groundY + 2 * scale, x + 4 * scale, crownY);
          graphics.lineStyle(Math.max(1, 2 * scale), 0xf0a45a, 0.8);
          graphics.lineBetween(x + 1 * scale, groundY, x + 5 * scale, crownY);
          graphics.lineStyle(Math.max(1, 7 * scale), 0x17743c, 1);
          graphics.lineBetween(x + 4 * scale, crownY, x - 25 * scale, crownY - 7 * scale);
          graphics.lineBetween(x + 4 * scale, crownY, x + 32 * scale, crownY - 8 * scale);
          graphics.lineBetween(x + 4 * scale, crownY, x - 19 * scale, crownY + 9 * scale);
          graphics.lineBetween(x + 4 * scale, crownY, x + 24 * scale, crownY + 11 * scale);
          graphics.lineBetween(x + 4 * scale, crownY, x - 10 * scale, crownY - 20 * scale);
          graphics.lineBetween(x + 4 * scale, crownY, x + 16 * scale, crownY - 20 * scale);
          graphics.fillStyle(0x2fad4d, 1);
          graphics.fillCircle(x + 4 * scale, crownY, 6 * scale);
        }

        private drawRoadsidePost(
          graphics: Phaser.GameObjects.Graphics,
          x: number,
          groundY: number,
          scale: number,
        ) {
          const width = Math.max(1, 4 * scale);
          const height = Math.max(2, 18 * scale);
          graphics.fillStyle(0x25343b, 0.28);
          graphics.fillEllipse(x, groundY + 1, width * 2.4, width * 0.9);
          graphics.fillStyle(0xffffff, 1);
          graphics.fillRect(x - width / 2, groundY - height, width, height);
          graphics.fillStyle(0xe63e45, 1);
          graphics.fillRect(
            x - width / 2,
            groundY - height,
            width,
            height * 0.42,
          );
        }

        private drawRoad() {
          const graphics = this.roadVisual;
          graphics.clear();
          const slices = 58;
          const visualDistanceM =
            this.distanceM * ROAD_VISUAL_SPEED_MULTIPLIER;

          for (let index = 0; index < slices; index += 1) {
            const farDistance =
              ROAD_VIEW_DISTANCE_M * Math.pow(1 - index / slices, 2);
            const nearDistance =
              ROAD_VIEW_DISTANCE_M *
              Math.pow(1 - (index + 1) / slices, 2);
            const far = this.projectRoadDistance(farDistance);
            const near = this.projectRoadDistance(nearDistance);
            const band = Math.floor(
              (visualDistanceM + nearDistance) / 60,
            );

            this.fillQuad(
              graphics,
              band % 2 === 0 ? 0xe7c56f : 0xf0d47e,
              1,
              0,
              far.y,
              BOARD_WIDTH,
              far.y,
              BOARD_WIDTH,
              near.y,
              0,
              near.y,
            );

            const shoulderColor = band % 2 === 0 ? 0xfff7dc : 0xe74747;
            this.fillQuad(
              graphics,
              shoulderColor,
              1,
              far.centerX - far.halfWidth - far.shoulderWidth,
              far.y,
              far.centerX - far.halfWidth,
              far.y,
              near.centerX - near.halfWidth,
              near.y,
              near.centerX - near.halfWidth - near.shoulderWidth,
              near.y,
            );
            this.fillQuad(
              graphics,
              shoulderColor,
              1,
              far.centerX + far.halfWidth,
              far.y,
              far.centerX + far.halfWidth + far.shoulderWidth,
              far.y,
              near.centerX + near.halfWidth + near.shoulderWidth,
              near.y,
              near.centerX + near.halfWidth,
              near.y,
            );

            this.fillQuad(
              graphics,
              band % 2 === 0 ? 0x68686e : 0x616268,
              1,
              far.centerX - far.halfWidth,
              far.y,
              far.centerX + far.halfWidth,
              far.y,
              near.centerX + near.halfWidth,
              near.y,
              near.centerX - near.halfWidth,
              near.y,
            );

            if (band % 4 >= 2) continue;
            for (const laneBoundary of [-1 / 3, 1 / 3]) {
              const farX = far.centerX + far.halfWidth * laneBoundary;
              const nearX = near.centerX + near.halfWidth * laneBoundary;
              const farMarkerWidth = Math.max(0.5, far.shoulderWidth * 0.18);
              const nearMarkerWidth = Math.max(0.8, near.shoulderWidth * 0.16);
              this.fillQuad(
                graphics,
                0xffffff,
                0.94,
                farX - farMarkerWidth,
                far.y,
                farX + farMarkerWidth,
                far.y,
                nearX + nearMarkerWidth,
                near.y,
                nearX - nearMarkerWidth,
                near.y,
              );
            }
          }

          const postSpacingM = 160;
          const firstPostDistanceM =
            postSpacingM - (visualDistanceM % postSpacingM);
          const roadsidePosts = Array.from({ length: 22 }, (_, index) =>
            firstPostDistanceM + index * postSpacingM,
          )
            .filter(
              (distanceAheadM) =>
                distanceAheadM > 24 &&
                distanceAheadM < ROAD_VIEW_DISTANCE_M,
            )
            .sort((left, right) => right - left);

          for (const distanceAheadM of roadsidePosts) {
            const projection = this.projectRoadDistance(distanceAheadM);
            const scale = 0.08 + projection.proximity * 1.08;
            for (const side of [-1, 1]) {
              const x =
                projection.centerX +
                side *
                  (projection.halfWidth +
                    projection.shoulderWidth +
                    8 +
                    scale * 7);
              this.drawRoadsidePost(graphics, x, projection.y + 1, scale);
            }
          }

          const palmSpacingM = 420;
          const firstPalmDistanceM =
            palmSpacingM - (visualDistanceM % palmSpacingM);
          const palms = Array.from({ length: 8 }, (_, index) => ({
            distanceAheadM: firstPalmDistanceM + index * palmSpacingM,
            index:
              Math.floor(visualDistanceM / palmSpacingM) + index + 1,
          }))
            .filter(
              ({ distanceAheadM }) =>
                distanceAheadM > 48 &&
                distanceAheadM < ROAD_VIEW_DISTANCE_M,
            )
            .sort(
              (left, right) =>
                right.distanceAheadM - left.distanceAheadM,
            );

          for (const palm of palms) {
            const projection = this.projectRoadDistance(
              palm.distanceAheadM,
            );
            const scale = 0.12 + projection.proximity * 1.02;
            const side = palm.index % 2 === 0 ? -1 : 1;
            const x =
              projection.centerX +
              side *
                (projection.halfWidth +
                  projection.shoulderWidth +
                  17 +
                  scale * 17);
            this.drawPalm(graphics, x, projection.y + 3, scale);
          }

          for (const vehicle of [...this.traffic].sort(
            (left, right) => right.distanceAheadM - left.distanceAheadM,
          )) {
            if (
              vehicle.distanceAheadM <= 3 ||
              vehicle.distanceAheadM > ROAD_VIEW_DISTANCE_M
            ) {
              continue;
            }
            const projection = this.projectRoadDistance(
              vehicle.distanceAheadM,
            );
            const x =
              projection.centerX +
              (vehicle.lane - 1) * projection.halfWidth * 0.63;
            this.drawTrafficCar(
              graphics,
              x,
              projection.y - 2,
              0.09 + projection.proximity * 0.94,
              vehicle.color,
            );
          }

          this.roadInfoText.setText(
            `CURRENT · ${getRoadCurveLabel(this.currentCurve)}\nNEXT    · ${getRoadCurveLabel(this.pendingCurve)}`,
          );
        }

        private projectRoadDistance(distanceAheadM: number) {
          const distance = PhaserLib.Math.Clamp(
            distanceAheadM,
            0,
            ROAD_VIEW_DISTANCE_M,
          );
          const proximity =
            1 - Math.sqrt(distance / ROAD_VIEW_DISTANCE_M);
          const y =
            ROAD_HORIZON_Y +
            Math.pow(proximity, 1.42) *
              (BOARD_HEIGHT - ROAD_HORIZON_Y + 18);
          const halfWidth = 8 + Math.pow(proximity, 1.08) * 260;
          const shoulderWidth = 2 + proximity * 16;
          const normalizedDistance = distance / ROAD_VIEW_DISTANCE_M;
          const effectiveCurve = this.getEffectiveCurve();
          const curveShift =
            effectiveCurve * 54 * Math.pow(normalizedDistance, 0.9);
          const centerX = PhaserLib.Math.Clamp(
            BOARD_WIDTH / 2 + curveShift,
            58,
            BOARD_WIDTH - 58,
          );

          return {
            centerX,
            halfWidth,
            proximity,
            shoulderWidth,
            y,
          };
        }

        private fillQuad(
          graphics: Phaser.GameObjects.Graphics,
          color: number,
          alpha: number,
          x1: number,
          y1: number,
          x2: number,
          y2: number,
          x3: number,
          y3: number,
          x4: number,
          y4: number,
        ) {
          graphics.fillStyle(color, alpha);
          graphics.beginPath();
          graphics.moveTo(x1, y1);
          graphics.lineTo(x2, y2);
          graphics.lineTo(x3, y3);
          graphics.lineTo(x4, y4);
          graphics.closePath();
          graphics.fillPath();
        }

        private drawTrafficCar(
          graphics: Phaser.GameObjects.Graphics,
          x: number,
          y: number,
          scale: number,
          color: number,
        ) {
          const width = 82 * scale;
          const height = 54 * scale;
          graphics.fillStyle(0x02030b, 0.42);
          graphics.fillEllipse(
            x,
            y + height * 0.34,
            width * 1.12,
            height * 0.42,
          );
          graphics.fillStyle(0x090a11, 1);
          graphics.fillRoundedRect(
            x - width * 0.54,
            y - height * 0.1,
            width * 0.18,
            height * 0.58,
            Math.max(1, 3 * scale),
          );
          graphics.fillRoundedRect(
            x + width * 0.36,
            y - height * 0.1,
            width * 0.18,
            height * 0.58,
            Math.max(1, 3 * scale),
          );
          graphics.fillStyle(color, 1);
          graphics.fillRoundedRect(
            x - width / 2,
            y - height * 0.34,
            width,
            height * 0.72,
            Math.max(1, 4 * scale),
          );
          graphics.fillStyle(0x18213b, 1);
          graphics.fillRoundedRect(
            x - width * 0.33,
            y - height * 0.58,
            width * 0.66,
            height * 0.36,
            Math.max(1, 3 * scale),
          );
          graphics.fillStyle(0x76d7e8, 0.72);
          graphics.fillRect(
            x - width * 0.25,
            y - height * 0.5,
            width * 0.5,
            Math.max(1, height * 0.1),
          );
          graphics.fillStyle(0xff4b52, 1);
          graphics.fillRect(
            x - width * 0.4,
            y + height * 0.08,
            width * 0.18,
            Math.max(1, height * 0.12),
          );
          graphics.fillRect(
            x + width * 0.22,
            y + height * 0.08,
            width * 0.18,
            Math.max(1, height * 0.12),
          );
          graphics.fillStyle(0xcad4df, 0.88);
          graphics.fillRect(
            x - width * 0.12,
            y + height * 0.12,
            width * 0.24,
            Math.max(1, height * 0.09),
          );
        }

        private drawDriver() {
          const graphics = this.carVisual;
          const projection = this.projectRoadDistance(12);
          const x = PhaserLib.Math.Clamp(
            projection.centerX +
              (this.carLanePosition - 1) * projection.halfWidth * 0.63,
            62,
            BOARD_WIDTH - 62,
          );
          const y = BOARD_HEIGHT - 47;
          const crashing = this.elapsedMs < this.crashUntilMs;

          graphics.clear();
          graphics.fillStyle(0x05030a, 0.46);
          graphics.fillEllipse(0, 21, 132, 27);
          graphics.fillStyle(0x07080c, 1);
          graphics.fillRoundedRect(-57, -2, 15, 37, 5);
          graphics.fillRoundedRect(42, -2, 15, 37, 5);
          graphics.fillStyle(0xff3158, 0.2);
          graphics.fillCircle(0, 6, 67);
          graphics.fillStyle(0xc91f3f, 1);
          graphics.fillRoundedRect(-55, -11, 110, 43, 11);
          graphics.fillStyle(0xf73d5f, 1);
          graphics.fillTriangle(-55, -3, 55, -3, 42, -25);
          graphics.fillStyle(0x181928, 1);
          graphics.fillRoundedRect(-39, -32, 78, 29, 10);
          graphics.fillStyle(0x6dd7e7, 0.78);
          graphics.fillRect(-40, -35, 80, 5);
          graphics.fillStyle(0xf6c49a, 1);
          graphics.fillCircle(-16, -25, 7);
          graphics.fillCircle(16, -25, 7);
          graphics.fillStyle(0x5a271f, 1);
          graphics.fillRect(-22, -32, 12, 4);
          graphics.fillStyle(0xf5d13f, 1);
          graphics.fillRect(10, -32, 12, 4);
          graphics.fillStyle(0xffef91, 1);
          graphics.fillRect(-43, 7, 17, 8);
          graphics.fillRect(26, 7, 17, 8);
          graphics.fillStyle(0x8e1732, 1);
          graphics.fillRect(-16, 21, 32, 5);
          graphics.lineStyle(3, 0xffb3c0, 0.82);
          graphics.lineBetween(-45, 1, 45, 1);
          graphics.setPosition(x, y);

          if (crashing) {
            const crashProgress =
              1 - (this.crashUntilMs - this.elapsedMs) / ROAD_CRASH_RECOVERY_MS;
            graphics.setRotation(crashProgress * Math.PI * 2.4);
            graphics.setAlpha(Math.floor(this.elapsedMs / 65) % 2 ? 0.42 : 1);
          } else {
            graphics.setRotation(
              -this.getEffectiveCurve() * 0.018 +
                (this.targetLane - this.carLanePosition) * 0.035,
            );
            graphics.setAlpha(1);
          }
        }

        private finishRun() {
          if (this.phase !== "playing") return;
          this.phase = "won";
          this.timeRemainingMs = 0;
          retroAudio.play("win");
          this.cameras.main.shake(180, 0.004);
          this.publishHud();

          this.time.delayedCall(1_100, () => {
            if (!disposed) startNextArcadeScene(this, "road");
          });
        }

        private publishHud() {
          if (disposed) return;
          setHud({
            activeColumn: 0,
            activeShots: this.traffic.length,
            availableColumns: Array.from(
              { length: INVADER_COLUMNS },
              () => false,
            ),
            columnCooldowns: Array.from(
              { length: INVADER_COLUMNS },
              () => 0,
            ),
            climbAimDegrees: 0,
            climbCooldownMs: 0,
            climbControlStage: "aim",
            climbNpcLives: CLIMB_NPC_STARTING_LIVES,
            climbPowerRatio: 0,
            climbProgress: 0,
            climbProjectiles: 0,
            defenderLives: 0,
            jailed: 0,
            mode: "road",
            muted: retroAudio.muted,
            phase: this.phase,
            powerRatio: 0,
            powered: false,
            remaining: 0,
            roadCheckpointProgress: getRoadCheckpointProgress(
              this.courseParMs,
              this.nextCheckpointParMs,
            ),
            roadCheckpoints: this.checkpoints,
            roadCrashed: this.elapsedMs < this.crashUntilMs,
            roadCurrentCurve: this.currentCurve,
            roadDistanceM: this.distanceM,
            roadNextCurve: this.pendingCurve,
            roadSpeedKph: this.speedKph,
            roadTimeMs: this.timeRemainingMs,
            roadTrafficCooldowns: this.lastTrafficSpawnAt.map(
              (lastSpawnAtMs) =>
                getRoadTrafficCooldownRatio(
                  this.elapsedMs,
                  lastSpawnAtMs,
                ),
            ),
            roadTrafficCount: this.traffic.length,
            selectedGhost: 0,
            sequences: [[], [], [], []],
            shotLimit: ROAD_MAX_TRAFFIC,
            total: 0,
            victoryMarch: false,
          });
        }
      }

      class ClimbShiftScene extends PhaserLib.Scene {
        private aimAngle = 0;
        private aimVisual!: Phaser.GameObjects.Graphics;
        private aiText!: Phaser.GameObjects.Text;
        private climberDecisionAtMs = 0;
        private climberIntent = "SCANNING";
        private climberIntentUntilMs = 0;
        private climberJumpCooldownUntilMs = 0;
        private climberJumpOffset = 0;
        private climberJumpVelocity = 0;
        private climberLadderProgress = 0;
        private climberClimbingLadderId: string | null = null;
        private climberPlatformIndex = 0;
        private climberRespawnUntilMs = 0;
        private climberRetreatDirection: -1 | 0 | 1 = 0;
        private climberRetreatUntilMs = 0;
        private climberTargetLadderId: string | null = null;
        private climberVisual!: Phaser.GameObjects.Sprite;
        private climberWalkDirection: -1 | 1 = 1;
        private climberX = 48;
        private climberY = getClimbPlatformY(0, 48) - 14;
        private controlStage: ClimbControlStage = "aim";
        private dragActive = false;
        private dragStartX = 0;
        private dragStartY = 0;
        private dragValid = false;
        private elapsedMs = 0;
        private gorillaAnimationState: GorillaAnimationState = "ready";
        private gorillaStateUntilMs = 0;
        private gorillaVisual!: Phaser.GameObjects.Sprite;
        private lastHudUpdate = 0;
        private lastProjectileAtMs = -CLIMB_PROJECTILE_COOLDOWN_MS;
        private lockedAimAngle = 0;
        private lockedPowerRatio = 0;
        private muteKey!: Phaser.Input.Keyboard.Key;
        private nextProjectileId = 1;
        private npcLives = CLIMB_NPC_STARTING_LIVES;
        private phase: GamePhase = "playing";
        private powerRatio = 0;
        private projectiles: ClimbProjectile[] = [];
        private stageText!: Phaser.GameObjects.Text;

        constructor() {
          super("climb-shift");
        }

        preload() {
          this.load.spritesheet(
            "climb-gorilla-actions",
            "/sprites/gorilla-actions.png",
            {
              frameHeight: 192,
              frameWidth: 320,
            },
          );
          this.load.spritesheet(
            "climb-runner-walk",
            "/sprites/climber-walk.png",
            {
              frameHeight: 224,
              frameWidth: 168,
            },
          );
        }

        create() {
          this.aimAngle = 0;
          this.climberDecisionAtMs = 0;
          this.climberIntent = "SCANNING";
          this.climberIntentUntilMs = 0;
          this.climberJumpCooldownUntilMs = 0;
          this.climberJumpOffset = 0;
          this.climberJumpVelocity = 0;
          this.climberLadderProgress = 0;
          this.climberClimbingLadderId = null;
          this.climberPlatformIndex = 0;
          this.climberRespawnUntilMs = 0;
          this.climberRetreatDirection = 0;
          this.climberRetreatUntilMs = 0;
          this.climberTargetLadderId = null;
          this.climberWalkDirection = 1;
          this.climberX = 48;
          this.climberY = getClimbPlatformY(0, 48) - 14;
          this.controlStage = "aim";
          this.dragActive = false;
          this.dragStartX = 0;
          this.dragStartY = 0;
          this.dragValid = false;
          this.elapsedMs = 0;
          this.gorillaAnimationState = "ready";
          this.gorillaStateUntilMs = 0;
          this.lastHudUpdate = 0;
          this.lastProjectileAtMs = -CLIMB_PROJECTILE_COOLDOWN_MS;
          this.lockedAimAngle = 0;
          this.lockedPowerRatio = 0;
          this.nextProjectileId = 1;
          this.npcLives = CLIMB_NPC_STARTING_LIVES;
          this.phase = "playing";
          this.powerRatio = 0;
          this.projectiles = [];

          this.cameras.main.setBackgroundColor("#00000d");
          this.drawClimbStage();

          if (!this.anims.exists("climb-gorilla-pickup")) {
            this.anims.create({
              key: "climb-gorilla-pickup",
              frames: this.anims.generateFrameNumbers(
                "climb-gorilla-actions",
                { start: 0, end: 3 },
              ),
              frameRate: 16,
              repeat: 0,
            });
          }
          if (!this.anims.exists("climb-gorilla-throw")) {
            this.anims.create({
              key: "climb-gorilla-throw",
              frames: this.anims.generateFrameNumbers(
                "climb-gorilla-actions",
                { start: 4, end: 6 },
              ),
              frameRate: 12,
              repeat: 0,
            });
          }
          if (!this.anims.exists("climb-gorilla-chest-beat")) {
            this.anims.create({
              key: "climb-gorilla-chest-beat",
              frames: this.anims.generateFrameNumbers(
                "climb-gorilla-actions",
                { frames: [7, 8, 9, 8] },
              ),
              frameRate: 8,
              repeat: -1,
            });
          }
          this.gorillaVisual = this.add
            .sprite(CLIMB_GORILLA_X, 74, "climb-gorilla-actions", 3)
            .setDepth(12)
            .setDisplaySize(150, 90);

          if (!this.anims.exists("climb-runner-walk-cycle")) {
            this.anims.create({
              key: "climb-runner-walk-cycle",
              frames: this.anims.generateFrameNumbers("climb-runner-walk", {
                start: 0,
                end: 3,
              }),
              frameRate: 9,
              repeat: -1,
            });
          }
          this.climberVisual = this.add
            .sprite(0, 0, "climb-runner-walk", 0)
            .setDepth(16)
            .setDisplaySize(35, 47)
            .play("climb-runner-walk-cycle");
          this.aimVisual = this.add.graphics().setDepth(22);
          this.stageText = this.add
            .text(488, 35, "", {
              align: "right",
              color: "#ffffff",
              fontFamily: "monospace",
              fontSize: "10px",
              fontStyle: "bold",
              stroke: "#00000d",
              strokeThickness: 4,
            })
            .setDepth(24)
            .setOrigin(1, 0);
          this.aiText = this.add
            .text(488, 55, "", {
              align: "right",
              color: "#62e7ff",
              fontFamily: "monospace",
              fontSize: "9px",
              fontStyle: "bold",
              stroke: "#00000d",
              strokeThickness: 4,
            })
            .setDepth(24)
            .setOrigin(1, 0);

          const keyboard = this.input.keyboard;
          if (keyboard) {
            this.muteKey = keyboard.addKey(
              PhaserLib.Input.Keyboard.KeyCodes.M,
            );
            keyboard.addCapture([PhaserLib.Input.Keyboard.KeyCodes.M]);
            keyboard.once("keydown", () => retroAudio.unlock());
          }

          this.input.on("pointerdown", (pointer: Phaser.Input.Pointer) => {
            retroAudio.unlock();
            this.startClimbDrag(pointer.x, pointer.y);
          });
          this.input.on("pointermove", (pointer: Phaser.Input.Pointer) => {
            if (pointer.isDown) this.updateClimbDrag(pointer.x, pointer.y);
          });
          this.input.on("pointerup", (pointer: Phaser.Input.Pointer) =>
            this.endClimbDrag(pointer.x, pointer.y),
          );
          this.input.on("pointerupoutside", (pointer: Phaser.Input.Pointer) =>
            this.endClimbDrag(pointer.x, pointer.y),
          );

          clearSequenceRef.current = null;
          fireActiveColumnRef.current = null;
          fireColumnRef.current = null;
          issueCommandRef.current = null;
          selectGhostRef.current = null;
          selectInvaderColumnRef.current = null;
          setRoadCurveRef.current = null;
          spawnCrossHazardRef.current = null;
          spawnRoadTrafficRef.current = null;
          climbActionRef.current = (action) => {
            retroAudio.unlock();
            if (action.type === "start") {
              this.startClimbDrag(action.x, action.y);
            } else if (action.type === "move") {
              this.updateClimbDrag(action.x, action.y);
            } else if (action.type === "end") {
              this.endClimbDrag(action.x, action.y);
            } else {
              this.cancelClimbDrag();
            }
          };
          restartRef.current = () => {
            retroAudio.unlock();
            retroAudio.play("start");
            this.scene.restart();
          };
          soundToggleRef.current = () => {
            retroAudio.toggleMuted();
            this.publishHud();
          };

          this.drawClimber();
          this.drawOneButtonControl();
          retroAudio.play("start");
          this.publishHud();
        }

        update(_time: number, delta: number) {
          if (this.phase !== "playing") return;

          const safeDelta = Math.min(delta, 34);
          const deltaSeconds = safeDelta / 1_000;
          this.elapsedMs += safeDelta;
          this.readCommand();

          this.updateClimber(deltaSeconds);
          this.updateProjectiles(deltaSeconds);
          this.updateGorillaAnimation();

          if (
            this.controlStage === "ready" &&
            this.gorillaAnimationState === "ready" &&
            canFireClimbProjectile(
              this.projectiles.length,
              this.elapsedMs,
              this.lastProjectileAtMs,
            )
          ) {
            this.controlStage = "aim";
          }

          this.drawClimber();
          this.drawOneButtonControl();

          if (this.elapsedMs - this.lastHudUpdate > 70) {
            this.lastHudUpdate = this.elapsedMs;
            this.publishHud();
          }
        }

        private readCommand() {
          if (this.muteKey && PhaserLib.Input.Keyboard.JustDown(this.muteKey)) {
            retroAudio.toggleMuted();
            this.publishHud();
          }
        }

        private updateGorillaAnimation() {
          const cooldownRemainingMs = getClimbCooldownRemainingMs(
            this.elapsedMs,
            this.lastProjectileAtMs,
          );
          const hasProjectileSlot =
            this.projectiles.length < CLIMB_PROJECTILE_CAP;

          if (this.gorillaAnimationState === "throwing") {
            if (this.elapsedMs < this.gorillaStateUntilMs) return;
            this.startGorillaChestBeat();
          }

          if (!hasProjectileSlot) {
            this.startGorillaChestBeat();
            return;
          }

          if (cooldownRemainingMs > CLIMB_GORILLA_PICKUP_MS) {
            this.startGorillaChestBeat();
            return;
          }

          if (cooldownRemainingMs > 0) {
            if (this.gorillaAnimationState !== "pickup") {
              this.startGorillaPickup(cooldownRemainingMs);
            }
            return;
          }

          if (this.gorillaAnimationState === "pickup") {
            if (this.elapsedMs >= this.gorillaStateUntilMs) {
              this.setGorillaReady();
            }
            return;
          }

          if (this.gorillaAnimationState !== "ready") {
            this.startGorillaPickup(CLIMB_GORILLA_PICKUP_MS);
          }
        }

        private startGorillaChestBeat() {
          if (this.gorillaAnimationState === "cooldown") return;
          this.gorillaAnimationState = "cooldown";
          this.gorillaStateUntilMs = 0;
          this.gorillaVisual.play("climb-gorilla-chest-beat", true);
        }

        private startGorillaPickup(durationMs: number) {
          this.gorillaAnimationState = "pickup";
          this.gorillaStateUntilMs = this.elapsedMs + Math.max(1, durationMs);
          this.gorillaVisual.play("climb-gorilla-pickup", true);
        }

        private setGorillaReady() {
          this.gorillaAnimationState = "ready";
          this.gorillaStateUntilMs = 0;
          this.gorillaVisual.stop().setFrame(3);
        }

        private startClimbDrag(x: number, y: number) {
          if (this.phase !== "playing" || this.controlStage !== "aim") return;
          if (
            !canFireClimbProjectile(
              this.projectiles.length,
              this.elapsedMs,
              this.lastProjectileAtMs,
            )
          ) {
            this.controlStage = "ready";
            retroAudio.play("clear");
            this.publishHud();
            return;
          }

          this.dragActive = true;
          this.dragStartX = x;
          this.dragStartY = y;
          this.dragValid = false;
          this.lockedAimAngle = 0;
          this.aimAngle = 0;
          this.controlStage = "power";
          this.powerRatio = 0;
          this.lockedPowerRatio = 0;
          retroAudio.play("select", 1);

          this.drawOneButtonControl();
          this.publishHud();
        }

        private updateClimbDrag(x: number, y: number) {
          if (!this.dragActive || this.controlStage !== "power") return;
          const dragThrow = getClimbDragThrow({
            currentX: x,
            currentY: y,
            startX: this.dragStartX,
            startY: this.dragStartY,
          });
          this.lockedAimAngle = dragThrow.angle;
          this.aimAngle = dragThrow.angle;
          this.powerRatio = dragThrow.powerRatio;
          this.lockedPowerRatio = dragThrow.powerRatio;
          this.dragValid = dragThrow.valid;
        }

        private endClimbDrag(x: number, y: number) {
          if (this.phase !== "playing" || !this.dragActive) return;
          this.updateClimbDrag(x, y);
          this.dragActive = false;

          if (
            this.dragValid &&
            canFireClimbProjectile(
              this.projectiles.length,
              this.elapsedMs,
              this.lastProjectileAtMs,
            )
          ) {
            this.fireProjectile();
            this.controlStage = "ready";
          } else {
            this.controlStage = "aim";
            if (this.dragValid) retroAudio.play("clear");
          }
          this.powerRatio = 0;
          this.dragValid = false;

          this.drawOneButtonControl();
          this.publishHud();
        }

        private cancelClimbDrag() {
          if (!this.dragActive) return;
          this.dragActive = false;
          this.dragValid = false;
          this.controlStage = "aim";
          this.powerRatio = 0;
          this.drawOneButtonControl();
          this.publishHud();
        }

        private fireProjectile() {
          this.lastProjectileAtMs = this.elapsedMs;
          const velocity = getClimbShotVelocity(
            this.lockedAimAngle,
            this.lockedPowerRatio,
          );
          this.gorillaAnimationState = "throwing";
          this.gorillaStateUntilMs =
            this.elapsedMs + CLIMB_GORILLA_THROW_MS;
          this.gorillaVisual.play("climb-gorilla-throw", true);
          this.time.delayedCall(CLIMB_GORILLA_RELEASE_DELAY_MS, () => {
            if (this.phase === "playing") this.launchProjectile(velocity);
          });
        }

        private launchProjectile(velocity: { vx: number; vy: number }) {
          const launchX = CLIMB_LAUNCH_POINT.x;
          const launchY = CLIMB_LAUNCH_POINT.y;
          const visual = this.add.graphics().setDepth(14);
          visual.fillStyle(0x5a2a18, 1);
          visual.fillCircle(0, 0, 9);
          visual.lineStyle(2, 0xffa23e, 1);
          visual.strokeCircle(0, 0, 8);
          visual.lineBetween(-7, -4, 7, -4);
          visual.lineBetween(-7, 4, 7, 4);
          visual.fillStyle(0xffd15b, 1);
          visual.fillCircle(-5, 0, 1.5);
          visual.fillCircle(5, 0, 1.5);

          this.projectiles.push({
            id: this.nextProjectileId,
            platformIndex: null,
            rolling: false,
            visual,
            vx: velocity.vx,
            vy: velocity.vy,
            x: launchX,
            y: launchY,
          });
          this.nextProjectileId += 1;
          visual.setPosition(launchX, launchY);
          retroAudio.play("alien-shot", this.nextProjectileId);
        }

        private updateClimber(deltaSeconds: number) {
          if (this.elapsedMs < this.climberRespawnUntilMs) return;
          const climbingLadder = this.climberClimbingLadderId
            ? CLIMB_LADDERS.find(
                (ladder) => ladder.id === this.climberClimbingLadderId,
              )
            : undefined;

          if (climbingLadder) {
            const bottomY = getClimbPlatformY(
              climbingLadder.from,
              climbingLadder.x,
            ) - 14;
            const topY = getClimbPlatformY(
              climbingLadder.to,
              climbingLadder.x,
            ) - 14;
            const ladderHeight = Math.max(1, bottomY - topY);
            this.climberLadderProgress = Math.min(
              1,
              this.climberLadderProgress +
                (CLIMB_NPC_CLIMB_SPEED * deltaSeconds) / ladderHeight,
            );
            this.climberX = climbingLadder.x;
            this.climberY =
              bottomY + (topY - bottomY) * this.climberLadderProgress;

            if (this.climberLadderProgress >= 1) {
              this.climberPlatformIndex = climbingLadder.to;
              this.climberClimbingLadderId = null;
              this.climberLadderProgress = 0;
              this.climberTargetLadderId = null;
              this.climberDecisionAtMs = 0;
              this.climberY =
                getClimbPlatformY(
                  this.climberPlatformIndex,
                  this.climberX,
                ) - 14;
              this.setClimberIntent("LEVEL CLEARED", 700);
            }
            return;
          }

          const jumpWasActive =
            this.climberJumpOffset < 0 || this.climberJumpVelocity < 0;
          if (jumpWasActive) {
            this.climberJumpVelocity +=
              CLIMB_NPC_JUMP_GRAVITY * deltaSeconds;
            this.climberJumpOffset +=
              this.climberJumpVelocity * deltaSeconds;
            if (this.climberJumpOffset >= 0) {
              this.climberJumpOffset = 0;
              this.climberJumpVelocity = 0;
            }
          }

          const hazards = this.getClimbHazards();
          const dodge = getClimbDodgeDecision({
            hazards,
            jumpReady:
              this.climberJumpOffset === 0 &&
              this.elapsedMs >= this.climberJumpCooldownUntilMs,
            platformIndex: this.climberPlatformIndex,
            x: this.climberX,
            y: this.climberY,
          });

          if (!jumpWasActive && dodge.action === "jump") {
            this.climberJumpVelocity = CLIMB_NPC_JUMP_VELOCITY;
            this.climberJumpCooldownUntilMs = this.elapsedMs + 940;
            this.setClimberIntent("JUMP!", 620);
          } else if (!jumpWasActive && dodge.action === "retreat") {
            this.climberRetreatDirection = dodge.direction;
            this.climberRetreatUntilMs = this.elapsedMs + 520;
            this.climberDecisionAtMs = 0;
            this.setClimberIntent("DODGE BACK", 620);
          } else if (dodge.action === "replan") {
            this.climberDecisionAtMs = 0;
            this.setClimberIntent("REROUTING", 520);
          }

          const finalPlatformIndex = CLIMB_PLATFORMS.length - 1;
          let targetX = CLIMB_GORILLA_X;
          if (this.climberPlatformIndex < finalPlatformIndex) {
            if (
              !this.climberTargetLadderId ||
              this.elapsedMs >= this.climberDecisionAtMs
            ) {
              const chosenLadder = chooseClimbLadder({
                currentLadderId: this.climberTargetLadderId,
                hazards,
                platformIndex: this.climberPlatformIndex,
                x: this.climberX,
              });
              if (chosenLadder) {
                if (chosenLadder.id !== this.climberTargetLadderId) {
                  this.setClimberIntent(
                    chosenLadder.x < this.climberX
                      ? "SAFER LADDER ←"
                      : "SAFER LADDER →",
                    700,
                  );
                }
                this.climberTargetLadderId = chosenLadder.id;
              }
              this.climberDecisionAtMs =
                this.elapsedMs + CLIMB_AI_REPLAN_MS;
            }
            const targetLadder = CLIMB_LADDERS.find(
              (ladder) => ladder.id === this.climberTargetLadderId,
            );
            if (targetLadder) targetX = targetLadder.x;
          }

          if (this.elapsedMs < this.climberRetreatUntilMs) {
            targetX =
              this.climberX + this.climberRetreatDirection * 88;
          } else {
            this.climberRetreatDirection = 0;
          }

          const platform = CLIMB_PLATFORMS[this.climberPlatformIndex];
          targetX = Math.max(
            platform.leftX + 10,
            Math.min(platform.rightX - 10, targetX),
          );
          const distanceToTarget = targetX - this.climberX;
          if (Math.abs(distanceToTarget) > 2) {
            this.climberWalkDirection = distanceToTarget < 0 ? -1 : 1;
            this.climberX +=
              this.climberWalkDirection *
              Math.min(
                Math.abs(distanceToTarget),
                CLIMB_NPC_SPEED * deltaSeconds,
              );
          }

          this.climberY =
            getClimbPlatformY(
              this.climberPlatformIndex,
              this.climberX,
            ) -
            14 +
            this.climberJumpOffset;

          if (
            this.climberPlatformIndex === finalPlatformIndex &&
            Math.abs(this.climberX - CLIMB_GORILLA_X) < 17
          ) {
            this.finish("lost");
            return;
          }

          const ladder = CLIMB_LADDERS.find(
            (candidate) => candidate.id === this.climberTargetLadderId,
          );
          if (
            this.climberPlatformIndex < finalPlatformIndex &&
            canClimberEnterLadder({
              jumping:
                this.climberJumpOffset !== 0 ||
                this.climberJumpVelocity !== 0,
              ladder,
              platformIndex: this.climberPlatformIndex,
              retreating: this.elapsedMs < this.climberRetreatUntilMs,
              x: this.climberX,
            })
          ) {
            this.climberClimbingLadderId = ladder!.id;
            this.climberLadderProgress = 0;
            this.climberRetreatDirection = 0;
            this.setClimberIntent("CLIMBING", 700);
          }
        }

        private getClimbHazards(): ClimbHazard[] {
          return this.projectiles.map((projectile) => ({
            platformIndex: projectile.platformIndex,
            vx: projectile.vx,
            vy: projectile.vy,
            x: projectile.x,
            y: projectile.y,
          }));
        }

        private setClimberIntent(intent: string, durationMs: number) {
          if (
            this.elapsedMs < this.climberIntentUntilMs &&
            this.climberIntent === "JUMP!" &&
            intent !== "LEVEL CLEARED"
          ) {
            return;
          }
          this.climberIntent = intent;
          this.climberIntentUntilMs = this.elapsedMs + durationMs;
        }

        private updateProjectiles(deltaSeconds: number) {
          const survivors: ClimbProjectile[] = [];

          for (const projectile of this.projectiles) {
            if (projectile.rolling && projectile.platformIndex !== null) {
              const platform = CLIMB_PLATFORMS[projectile.platformIndex];
              const downhillDirection = getClimbDownhillDirection(
                projectile.platformIndex,
              );
              projectile.vx = getClimbProjectileRollVelocity(
                projectile.vx,
                projectile.platformIndex,
              );
              projectile.x += projectile.vx * deltaSeconds;
              projectile.y =
                getClimbPlatformY(
                  projectile.platformIndex,
                  projectile.x,
                ) - 9;

              const passedEdge =
                downhillDirection > 0
                  ? projectile.x >= platform.rightX - 2
                  : projectile.x <= platform.leftX + 2;
              if (passedEdge) {
                if (projectile.platformIndex === 0) {
                  projectile.visual.destroy();
                  continue;
                }
                projectile.x =
                  downhillDirection > 0
                    ? platform.rightX - 3
                    : platform.leftX + 3;
                projectile.y =
                  getClimbPlatformY(
                    projectile.platformIndex,
                    projectile.x,
                  ) + 3;
                projectile.vx = -downhillDirection * 26;
                projectile.vy = 92;
                projectile.platformIndex = null;
                projectile.rolling = false;
              }
            } else {
              const previousY = projectile.y;
              projectile.x += projectile.vx * deltaSeconds;
              projectile.y += projectile.vy * deltaSeconds;
              projectile.vy += CLIMB_PROJECTILE_GRAVITY * deltaSeconds;

              for (
                let index = CLIMB_PLATFORMS.length - 1;
                index >= 0;
                index -= 1
              ) {
                const platform = CLIMB_PLATFORMS[index];
                if (
                  projectile.x < platform.leftX ||
                  projectile.x > platform.rightX
                ) {
                  continue;
                }
                const platformY = getClimbPlatformY(index, projectile.x);
                if (
                  projectile.vy >= 0 &&
                  previousY + 9 <= platformY &&
                  projectile.y + 9 >= platformY
                ) {
                  projectile.y = platformY - 9;
                  projectile.vy = 0;
                  projectile.vx = getClimbProjectileRollVelocity(
                    projectile.vx,
                    index,
                  );
                  projectile.platformIndex = index;
                  projectile.rolling = true;
                  break;
                }
              }
            }

            projectile.visual
              .setPosition(projectile.x, projectile.y)
              .setRotation(
                projectile.visual.rotation +
                  deltaSeconds * (projectile.vx >= 0 ? 7 : -7),
              );

            if (
              this.elapsedMs >= this.climberRespawnUntilMs &&
              isClimbProjectileHit(projectile, {
                x: this.climberX,
                y: this.climberY,
              })
            ) {
              this.hitClimber();
              return;
            }

            if (
              projectile.y > BOARD_HEIGHT + 45 ||
              projectile.y < -70 ||
              projectile.x < -55 ||
              projectile.x > BOARD_WIDTH + 55
            ) {
              projectile.visual.destroy();
              continue;
            }

            survivors.push(projectile);
          }

          this.projectiles = survivors;
        }

        private hitClimber() {
          if (
            this.phase !== "playing" ||
            this.elapsedMs < this.climberRespawnUntilMs
          ) {
            return;
          }

          this.npcLives = Math.max(0, this.npcLives - 1);
          retroAudio.play("alien-hit", this.npcLives);
          this.cameras.main.shake(180, 0.009);
          this.cameras.main.flash(90, 255, 175, 55, false);

          for (const projectile of this.projectiles) {
            projectile.visual.destroy();
          }
          this.projectiles = [];

          if (this.npcLives === 0) {
            this.finish("won");
            return;
          }

          this.climberX = 48;
          this.climberY = getClimbPlatformY(0, 48) - 14;
          this.climberPlatformIndex = 0;
          this.climberClimbingLadderId = null;
          this.climberLadderProgress = 0;
          this.climberTargetLadderId = null;
          this.climberDecisionAtMs = 0;
          this.climberJumpOffset = 0;
          this.climberJumpVelocity = 0;
          this.climberRetreatDirection = 0;
          this.climberRetreatUntilMs = 0;
          this.climberRespawnUntilMs = this.elapsedMs + 760;
          this.setClimberIntent("RESPAWNING", 760);
          this.publishHud();
        }

        private drawClimbStage() {
          const graphics = this.add.graphics().setDepth(0);
          graphics.fillStyle(0x00000d, 1);
          graphics.fillRect(0, 0, BOARD_WIDTH, BOARD_HEIGHT);
          graphics.fillStyle(0x07112c, 0.72);
          for (let y = 76; y < BOARD_HEIGHT; y += 28) {
            for (let x = (y / 28) % 2 === 0 ? 8 : 22; x < BOARD_WIDTH; x += 54) {
              graphics.fillRect(x, y, 18, 2);
            }
          }

          this.add
            .text(20, 8, "1-PLAYER", {
              color: "#ff4f7a",
              fontFamily: "monospace",
              fontSize: "10px",
              fontStyle: "bold",
            })
            .setDepth(3);
          this.add
            .text(27, 21, "000000", {
              color: "#f4f5ff",
              fontFamily: "monospace",
              fontSize: "11px",
              fontStyle: "bold",
            })
            .setDepth(3);
          this.add
            .text(201, 8, "HIGH SCORE", {
              color: "#62e7ff",
              fontFamily: "monospace",
              fontSize: "10px",
              fontStyle: "bold",
            })
            .setDepth(3);
          this.add
            .text(216, 21, "042000", {
              color: "#f4f5ff",
              fontFamily: "monospace",
              fontSize: "11px",
              fontStyle: "bold",
            })
            .setDepth(3);
          this.add
            .text(445, 11, "25 M", {
              color: "#ff4f7a",
              fontFamily: "monospace",
              fontSize: "12px",
              fontStyle: "bold",
            })
            .setDepth(3);

          for (const platform of CLIMB_PLATFORMS) {
            graphics.fillStyle(0xef3f71, 1);
            graphics.fillTriangle(
              platform.leftX,
              platform.leftY,
              platform.rightX,
              platform.rightY,
              platform.rightX,
              platform.rightY + 9,
            );
            graphics.fillTriangle(
              platform.leftX,
              platform.leftY,
              platform.leftX,
              platform.leftY + 9,
              platform.rightX,
              platform.rightY + 9,
            );
            graphics.lineStyle(3, 0xffa43a, 1);
            graphics.lineBetween(
              platform.leftX,
              platform.leftY,
              platform.rightX,
              platform.rightY,
            );
            graphics.lineStyle(3, 0xa62856, 1);
            graphics.lineBetween(
              platform.leftX,
              platform.leftY + 23,
              platform.rightX,
              platform.rightY + 23,
            );
            for (
              let x = platform.leftX + 4;
              x < platform.rightX - 18;
              x += 29
            ) {
              const x2 = Math.min(platform.rightX - 2, x + 24);
              const y1 = getClimbPlatformY(platform.id, x) + 9;
              const y2 = getClimbPlatformY(platform.id, x2) + 9;
              graphics.lineBetween(x, y1, x2, y2 + 14);
              graphics.lineBetween(x, y1 + 14, x2, y2);
            }
            graphics.fillStyle(0xffd05a, 1);
            graphics.fillCircle(platform.leftX + 3, platform.leftY + 4, 2);
            graphics.fillCircle(platform.rightX - 3, platform.rightY + 4, 2);
          }

          const drawLadderSegment = (
            ladder: ClimbLadder,
            top: number,
            bottom: number,
          ) => {
            graphics.lineStyle(3, 0x56d9ed, 1);
            graphics.lineBetween(ladder.x - 7, top, ladder.x - 7, bottom);
            graphics.lineBetween(ladder.x + 7, top, ladder.x + 7, bottom);
            graphics.lineStyle(2, 0xb8f7fb, 1);
            for (let y = top + 5; y < bottom - 2; y += 10) {
              graphics.lineBetween(ladder.x - 6, y, ladder.x + 6, y);
            }
          };

          for (const ladder of CLIMB_LADDERS) {
            const bottom = getClimbPlatformY(ladder.from, ladder.x);
            const top = getClimbPlatformY(ladder.to, ladder.x) + 8;
            if (ladder.complete) {
              drawLadderSegment(ladder, top, bottom);
              continue;
            }
            const gapTop = top + (bottom - top) * 0.36;
            const gapBottom = top + (bottom - top) * 0.64;
            drawLadderSegment(ladder, top, gapTop);
            drawLadderSegment(ladder, gapBottom, bottom);
          }

          graphics.fillStyle(0x74452d, 1);
          for (let row = 0; row < 3; row += 1) {
            for (let column = 0; column < 3 - row; column += 1) {
              const x = 42 + column * 19 + row * 9;
              const y = 96 - row * 16;
              graphics.fillCircle(x, y, 8);
              graphics.lineStyle(2, 0xffa43a, 1);
              graphics.strokeCircle(x, y, 7);
              graphics.lineBetween(x - 6, y - 2, x + 6, y - 2);
              graphics.lineBetween(x - 6, y + 3, x + 6, y + 3);
            }
          }

          graphics.fillStyle(0x1f83b8, 1);
          graphics.fillRect(10, 474, 31, 28);
          graphics.fillStyle(0x62e7ff, 1);
          graphics.fillRect(10, 474, 31, 4);
          graphics.fillRect(14, 485, 23, 3);
          graphics.fillStyle(0xff4e28, 1);
          graphics.fillTriangle(14, 474, 25, 450, 31, 474);
          graphics.fillTriangle(24, 474, 34, 456, 39, 474);
          graphics.fillStyle(0xffd54f, 1);
          graphics.fillTriangle(21, 474, 28, 459, 34, 474);
        }

        private drawClimber() {
          const respawning = this.elapsedMs < this.climberRespawnUntilMs;
          const climbing = this.climberClimbingLadderId !== null;
          const motion = Math.sin(this.elapsedMs / 86);

          if (respawning && this.climberVisual.anims.isPlaying) {
            this.climberVisual.anims.pause();
          } else if (!respawning && !this.climberVisual.anims.isPlaying) {
            this.climberVisual.anims.resume();
          }
          this.climberVisual.anims.timeScale = climbing
            ? CLIMB_NPC_CLIMB_SPEED / CLIMB_NPC_SPEED
            : 1;

          this.climberVisual
            .setPosition(this.climberX, this.climberY - 5)
            .setFlipX(!climbing && this.climberWalkDirection < 0)
            .setAngle(climbing ? motion * 2.5 : 0)
            .setAlpha(
              respawning && Math.floor(this.elapsedMs / 70) % 2 === 0
              ? 0.2
              : 1,
            );
        }

        private drawOneButtonControl() {
          const graphics = this.aimVisual;
          const dragOriginX = CLIMB_DRAG_POINT.x;
          const dragOriginY = CLIMB_DRAG_POINT.y;
          const power =
            this.controlStage === "power"
              ? this.powerRatio
              : 0;
          const color =
            this.controlStage === "aim"
              ? 0x69e8ff
              : this.controlStage === "power"
                ? this.dragValid
                  ? 0xffdd3d
                  : 0xff8a49
                : 0xff5a6c;

          graphics.clear();

          if (this.controlStage === "power") {
            const dragAngle = this.lockedAimAngle;
            const dragPullLength = 12 + power * 48;
            const dragX =
              dragOriginX - Math.cos(dragAngle) * dragPullLength;
            const dragY =
              dragOriginY - Math.sin(dragAngle) * dragPullLength;
            const perpendicularX = -Math.sin(dragAngle) * 5;
            const perpendicularY = Math.cos(dragAngle) * 5;

            graphics.lineStyle(3, color, 0.72);
            graphics.lineBetween(
              dragOriginX + perpendicularX,
              dragOriginY + perpendicularY,
              dragX,
              dragY,
            );
            graphics.lineBetween(
              dragOriginX - perpendicularX,
              dragOriginY - perpendicularY,
              dragX,
              dragY,
            );
            graphics.fillStyle(color, 0.92);
            graphics.fillCircle(dragX, dragY, 5);
            graphics.lineStyle(1, 0xffffff, 0.68);
            graphics.strokeCircle(dragX, dragY, 7);
          }

          if (this.controlStage === "power") {
            graphics.fillStyle(0x030711, 0.84);
            graphics.fillRoundedRect(482, 78, 14, 105, 3);
            graphics.fillStyle(color, 1);
            graphics.fillRoundedRect(
              485,
              180 - 98 * power,
              8,
              98 * power,
              2,
            );
            graphics.lineStyle(1, 0xffffff, 0.38);
            graphics.strokeRoundedRect(482, 78, 14, 105, 3);
          }

          let stageCopy = "5 LIVE · WAIT FOR A SLOT";
          if (this.controlStage === "aim") {
            stageCopy = "PRESS · DRAG BACK";
          } else if (this.controlStage === "power") {
            stageCopy = this.dragValid
              ? "RELEASE · THROW"
              : "PULL LEFT · AIM + POWER";
          } else if (this.gorillaAnimationState === "throwing") {
            stageCopy = "THROWING";
          } else if (this.gorillaAnimationState === "pickup") {
            stageCopy = "GRABBING NEXT BARREL";
          } else if (
            getClimbCooldownRemainingMs(
              this.elapsedMs,
              this.lastProjectileAtMs,
            ) > 0
          ) {
            stageCopy = "RELOADING · CHEST BEAT";
          }
          this.stageText
            .setText(stageCopy)
            .setColor(`#${color.toString(16).padStart(6, "0")}`);

          const defaultIntent =
            this.elapsedMs < this.climberRespawnUntilMs
              ? "RESPAWNING"
              : this.climberClimbingLadderId
                ? "CLIMBING"
                : this.climberPlatformIndex === CLIMB_PLATFORMS.length - 1
                  ? "CLOSING IN"
                  : "PATHFINDING";
          this.aiText.setText(
            `AI · ${
              this.elapsedMs < this.climberIntentUntilMs
                ? this.climberIntent
                : defaultIntent
            }`,
          );
        }

        private finish(phase: Exclude<GamePhase, "playing">) {
          if (this.phase !== "playing") return;
          this.phase = phase;
          retroAudio.play(phase === "won" ? "win" : "loss");
          this.cameras.main.shake(phase === "won" ? 240 : 320, 0.007);
          if (phase === "won") {
            this.cameras.main.flash(150, 255, 211, 61, false);
            this.time.delayedCall(1_100, () => {
              if (!disposed) startNextArcadeScene(this, "climb");
            });
          }
          this.publishHud();
        }

        private publishHud() {
          if (disposed) return;
          setHud({
            activeColumn: 0,
            activeShots: this.projectiles.length,
            availableColumns: Array.from(
              { length: INVADER_COLUMNS },
              () => false,
            ),
            columnCooldowns: Array.from(
              { length: INVADER_COLUMNS },
              () => 0,
            ),
            climbAimDegrees: Math.round(
              getClimbAimDisplayDegrees(
                this.controlStage === "aim"
                  ? this.aimAngle
                  : this.lockedAimAngle,
              ),
            ),
            climbCooldownMs: getClimbCooldownRemainingMs(
              this.elapsedMs,
              this.lastProjectileAtMs,
            ),
            climbControlStage: this.controlStage,
            climbNpcLives: this.npcLives,
            climbPowerRatio:
              this.controlStage === "power"
                ? this.powerRatio
                : 0,
            climbProgress: getClimbProgress(
              this.climberPlatformIndex,
              this.climberClimbingLadderId
                ? this.climberLadderProgress
                : 0,
            ),
            climbProjectiles: this.projectiles.length,
            defenderLives: 0,
            jailed: 0,
            mode: "climb",
            muted: retroAudio.muted,
            phase: this.phase,
            powerRatio: 0,
            powered: false,
            remaining: this.npcLives,
            roadCheckpointProgress: 0,
            roadCheckpoints: 0,
            roadCrashed: false,
            roadCurrentCurve: 0,
            roadDistanceM: 0,
            roadNextCurve: 0,
            roadSpeedKph: ROAD_MAX_SPEED_KPH,
            roadTimeMs: ROAD_INITIAL_TIME_MS,
            roadTrafficCooldowns: Array.from(
              { length: ROAD_LANES },
              () => 0,
            ),
            roadTrafficCount: 0,
            selectedGhost: 0,
            sequences: [[], [], [], []],
            shotLimit: CLIMB_PROJECTILE_CAP,
            total: CLIMB_NPC_STARTING_LIVES,
            victoryMarch: false,
          });
        }
      }

      class CrossShiftScene extends PhaserLib.Scene {
        private currentPlatformId: number | null = null;
        private digitKeys: Phaser.Input.Keyboard.Key[] = [];
        private elapsedMs = 0;
        private frogHop: CrossHop | null = null;
        private frogIntent = "PRESS A LANE TO START";
        private frogLives = CROSS_FROG_STARTING_LIVES;
        private frogRow = 0;
        private frogVisual!: Phaser.GameObjects.Graphics;
        private frogX = BOARD_WIDTH / 2;
        private frogY = CROSS_ROW_Y[0];
        private goals = 0;
        private hazards: CrossHazardUnit[] = [];
        private homeFilled = Array.from(
          { length: CROSS_HOME_X.length },
          () => false,
        );
        private homeVisuals: Phaser.GameObjects.Graphics[] = [];
        private lastHudUpdate = 0;
        private lastSpawnAt = Array.from(
          { length: CROSS_LANES.length },
          () => Number.NEGATIVE_INFINITY,
        );
        private muteKey!: Phaser.Input.Keyboard.Key;
        private nextDecisionAtMs = 0;
        private nextHazardId = 1;
        private phase: GamePhase = "playing";
        private platforms: CrossPlatformUnit[] = [];
        private respawnUntilMs = 0;
        private riverHazardReady = true;
        private started = false;
        private targetHomeIndex: number | null = null;

        constructor() {
          super("cross-shift");
        }

        preload() {
          this.load.image(
            "cross-shift-arena",
            "/sprites/cross-shift-arena.png?v=4",
          );
        }

        create() {
          this.currentPlatformId = null;
          this.elapsedMs = 0;
          this.frogHop = null;
          this.frogIntent = "PRESS A LANE TO START";
          this.frogLives = CROSS_FROG_STARTING_LIVES;
          this.frogRow = 0;
          this.frogX = BOARD_WIDTH / 2;
          this.frogY = CROSS_ROW_Y[0];
          this.goals = 0;
          this.hazards = [];
          this.homeFilled = Array.from(
            { length: CROSS_HOME_X.length },
            () => false,
          );
          this.homeVisuals = [];
          this.lastHudUpdate = 0;
          this.lastSpawnAt = Array.from(
            { length: CROSS_LANES.length },
            () => Number.NEGATIVE_INFINITY,
          );
          this.nextDecisionAtMs = 420;
          this.nextHazardId = 1;
          this.phase = "playing";
          this.platforms = [];
          this.respawnUntilMs = 0;
          this.riverHazardReady = true;
          this.started = false;
          this.targetHomeIndex = null;

          this.cameras.main.setBackgroundColor("#03151c");
          this.drawCrossStage();
          this.createRiverPlatforms();
          this.createFrog();

          const keyboard = this.input.keyboard;
          if (keyboard) {
            const digitCodes = [
              PhaserLib.Input.Keyboard.KeyCodes.ONE,
              PhaserLib.Input.Keyboard.KeyCodes.TWO,
              PhaserLib.Input.Keyboard.KeyCodes.THREE,
              PhaserLib.Input.Keyboard.KeyCodes.FOUR,
              PhaserLib.Input.Keyboard.KeyCodes.FIVE,
              PhaserLib.Input.Keyboard.KeyCodes.SIX,
              PhaserLib.Input.Keyboard.KeyCodes.SEVEN,
              PhaserLib.Input.Keyboard.KeyCodes.EIGHT,
              PhaserLib.Input.Keyboard.KeyCodes.NINE,
            ];
            this.digitKeys = digitCodes.map((keyCode) =>
              keyboard.addKey(keyCode),
            );
            this.muteKey = keyboard.addKey(
              PhaserLib.Input.Keyboard.KeyCodes.M,
            );
            keyboard.addCapture([
              ...digitCodes,
              PhaserLib.Input.Keyboard.KeyCodes.M,
            ]);
            keyboard.once("keydown", () => retroAudio.unlock());
          }

          clearSequenceRef.current = null;
          climbActionRef.current = null;
          fireActiveColumnRef.current = null;
          fireColumnRef.current = null;
          issueCommandRef.current = null;
          selectGhostRef.current = null;
          selectInvaderColumnRef.current = null;
          setRoadCurveRef.current = null;
          spawnRoadTrafficRef.current = null;
          spawnCrossHazardRef.current = (lane) => {
            retroAudio.unlock();
            this.spawnHazard(lane);
          };
          restartRef.current = () => {
            retroAudio.unlock();
            retroAudio.play("start");
            this.scene.restart();
          };
          soundToggleRef.current = () => {
            retroAudio.toggleMuted();
            this.publishHud();
          };

          retroAudio.play("start");
          this.publishHud();
        }

        update(_time: number, delta: number) {
          if (this.phase !== "playing") return;
          const safeDelta = Math.min(delta, 34);
          const deltaSeconds = safeDelta / 1_000;
          this.elapsedMs += safeDelta;

          this.readCommand();
          this.updateRiverPlatforms(deltaSeconds);
          this.updateHazards(deltaSeconds);
          this.updateFrog(safeDelta);
          this.drawFrog();

          if (this.elapsedMs - this.lastHudUpdate > 80) {
            this.lastHudUpdate = this.elapsedMs;
            this.publishHud();
          }
        }

        private readCommand() {
          if (this.muteKey && PhaserLib.Input.Keyboard.JustDown(this.muteKey)) {
            retroAudio.toggleMuted();
            this.publishHud();
          }
          for (let lane = 0; lane < this.digitKeys.length; lane += 1) {
            if (PhaserLib.Input.Keyboard.JustDown(this.digitKeys[lane])) {
              this.spawnHazard(lane);
            }
          }
        }

        private spawnHazard(laneIndex: number) {
          const lane = CROSS_LANES[laneIndex];
          if (
            !lane ||
            this.phase !== "playing" ||
            !canSpawnCrossHazard({
              activeHazards: this.hazards.length,
              lane: laneIndex,
              lastSpawnAtMs: this.lastSpawnAt,
              nowMs: this.elapsedMs,
              riverHazardReady: this.riverHazardReady,
            })
          ) {
            retroAudio.play("clear");
            return;
          }

          const visual = this.add.graphics().setDepth(18);
          this.drawCrossHazard(visual, lane.hazardKind, lane.width, laneIndex);
          visual.setScale(lane.direction, 1);
          const x =
            lane.direction > 0
              ? -lane.width / 2 - 8
              : BOARD_WIDTH + lane.width / 2 + 8;
          const hazard: CrossHazardUnit = {
            id: this.nextHazardId,
            kind: lane.hazardKind,
            lane: laneIndex,
            velocityX: lane.direction * lane.speed,
            visual,
            width: lane.width,
            x,
            y: lane.y,
          };
          this.nextHazardId += 1;
          this.lastSpawnAt[laneIndex] = this.elapsedMs;
          if (lane.kind === "river") this.riverHazardReady = false;
          this.hazards.push(hazard);
          if (!this.started) {
            this.started = true;
            this.frogIntent = "READING THE FIRST LANE";
            this.nextDecisionAtMs = this.elapsedMs + 650;
          }
          visual.setPosition(x, lane.y);
          retroAudio.play("cross-deploy", laneIndex);
          this.publishHud();
        }

        private updateHazards(deltaSeconds: number) {
          const survivors: CrossHazardUnit[] = [];
          for (const hazard of this.hazards) {
            hazard.x += hazard.velocityX * deltaSeconds;
            hazard.visual.setPosition(hazard.x, hazard.y);
            if (hazard.kind === "speedboat") {
              hazard.visual.setY(
                hazard.y + Math.sin(this.elapsedMs / 90 + hazard.id) * 1.5,
              );
            }

            const outside =
              hazard.velocityX > 0
                ? hazard.x - hazard.width / 2 > BOARD_WIDTH + 18
                : hazard.x + hazard.width / 2 < -18;
            if (outside) {
              hazard.visual.destroy();
              continue;
            }
            survivors.push(hazard);
          }
          this.hazards = survivors;

          if (this.elapsedMs < this.respawnUntilMs) return;
          const collision = this.hazards.some(
            (hazard) =>
              Math.abs(hazard.y - this.frogY) < 19 &&
              Math.abs(hazard.x - this.frogX) <
                hazard.width / 2 + CROSS_FROG_RADIUS,
          );
          if (collision) this.hitFrog("TRAFFIC READ THE HOP");
        }

        private createRiverPlatforms() {
          let id = 1;
          for (const lane of CROSS_LANES.filter(
            (candidate) => candidate.kind === "river",
          )) {
            for (const platformSpec of createCrossRiverPlatformRow(lane)) {
              const visual = this.add.graphics().setDepth(8);
              this.drawRiverPlatform(
                visual,
                platformSpec.kind,
                platformSpec.width,
                platformSpec.slot,
                platformSpec.velocityX < 0 ? -1 : 1,
              );
              visual.setPosition(platformSpec.x, lane.y);
              this.platforms.push({
                id,
                ...platformSpec,
                visual,
                y: lane.y,
              });
              id += 1;
            }
          }
        }

        private updateRiverPlatforms(deltaSeconds: number) {
          let carrierWrapped = false;
          let turtlesDivedUnderFrog = false;
          for (const platform of this.platforms) {
            const rawX = platform.x + platform.velocityX * deltaSeconds;
            const wrappedX = getCrossWrappedX(rawX, platform.width / 2);
            if (
              this.currentPlatformId === platform.id &&
              !this.frogHop &&
              Math.abs(wrappedX - rawX) > BOARD_WIDTH / 2
            ) {
              carrierWrapped = true;
            }
            platform.x = wrappedX;
            const turtleState =
              platform.kind === "turtles"
                ? getCrossTurtleState(
                    this.elapsedMs,
                    platform.sinkOffsetMs,
                  )
                : "surface";
            const turtleDepth =
              platform.kind === "turtles"
                ? getCrossTurtleDepth(
                    this.elapsedMs,
                    platform.sinkOffsetMs,
                  )
                : 0;
            const warningPulse =
              0.68 + Math.sin(this.elapsedMs / 85 + platform.slot) * 0.22;
            const alpha =
              turtleState === "submerged"
                ? 0.08
                : turtleState === "warning"
                  ? warningPulse
                  : turtleState === "rising"
                    ? 0.2 + (1 - turtleDepth) * 0.8
                    : 1;
            platform.visual
              .setPosition(platform.x, platform.y + turtleDepth * 11)
              .setScale(1, 1 - turtleDepth * 0.28)
              .setAlpha(alpha);
            if (this.currentPlatformId === platform.id && !this.frogHop) {
              this.frogX += platform.velocityX * deltaSeconds;
              this.frogY = platform.y + turtleDepth * 11;
              if (turtleState === "warning") {
                this.frogIntent = "TURTLES DIVING";
                this.nextDecisionAtMs = Math.min(
                  this.nextDecisionAtMs,
                  this.elapsedMs,
                );
              } else if (turtleState === "submerged") {
                turtlesDivedUnderFrog = true;
              }
            }
          }

          if (turtlesDivedUnderFrog) {
            this.hitFrog("TURTLES DIVED");
            return;
          }

          if (
            carrierWrapped ||
            (!this.frogHop &&
              this.frogRow >= 7 &&
              this.frogRow <= 10 &&
              (this.frogX < 14 || this.frogX > BOARD_WIDTH - 14))
          ) {
            this.hitFrog("SWEPT DOWNRIVER");
          }
        }

        private updateFrog(deltaMs: number) {
          if (!this.started || this.elapsedMs < this.respawnUntilMs) return;

          if (this.frogHop) {
            this.frogHop.progress = Math.min(
              1,
              this.frogHop.progress + deltaMs / CROSS_HOP_DURATION_MS,
            );
            const eased =
              0.5 - Math.cos(this.frogHop.progress * Math.PI) / 2;
            this.frogX =
              this.frogHop.fromX +
              (this.frogHop.toX - this.frogHop.fromX) * eased;
            this.frogY =
              (CROSS_ROW_Y[this.frogHop.fromRow] ?? this.frogY) +
              ((CROSS_ROW_Y[this.frogHop.toRow] ?? this.frogY) -
                (CROSS_ROW_Y[this.frogHop.fromRow] ?? this.frogY)) *
                eased;

            if (this.frogHop.progress >= 1) {
              const completedHop = this.frogHop;
              this.frogHop = null;
              this.frogRow = completedHop.toRow;
              this.currentPlatformId = completedHop.targetPlatformId;
              this.frogY = CROSS_ROW_Y[this.frogRow] ?? this.frogY;
              this.nextDecisionAtMs = this.elapsedMs + 90;
              if (this.frogRow === CROSS_ROW_Y.length - 1) {
                this.reachHome();
                return;
              }
            }
            return;
          }

          if (this.elapsedMs < this.nextDecisionAtMs) return;
          this.chooseFrogMove();
        }

        private chooseFrogMove() {
          const nextRow = this.frogRow + 1;
          if (nextRow >= CROSS_ROW_Y.length) return;

          if (nextRow === CROSS_ROW_Y.length - 1) {
            const home = this.getPriorityCrossHome();
            if (
              home &&
              Math.abs(home.x - this.frogX) <= 20 &&
              this.getFrogHopClearance(nextRow) > 8
            ) {
              this.targetHomeIndex = home.index;
              this.beginFrogHop(
                nextRow,
                this.frogX,
                null,
                "HOME IN SIGHT",
              );
              return;
            }
            if (this.tryRiverLateralReposition(nextRow)) return;
            if (this.isRiverEscapeUrgent() && this.tryRiverRetreat()) {
              return;
            }
            this.waitForGap("RIDING TOWARD HOME");
            return;
          }

          if (nextRow === 6) {
            if (this.getFrogHopClearance(nextRow) > 8) {
              this.beginFrogHop(
                nextRow,
                this.frogX,
                null,
                "MEDIAN REACHED",
              );
              return;
            }
          }

          const nextLane = getCrossLaneForRow(nextRow);
          if (nextLane?.kind === "road") {
            const forwardClearance = this.getFrogHopClearance(nextRow);
            if (forwardClearance > 8) {
              this.beginFrogHop(
                nextRow,
                this.frogX,
                null,
                "THREADING TRAFFIC",
              );
              return;
            }

            if (this.frogRow === 0 || this.frogRow === 6) {
              const lateralTarget = chooseCrossRoadTarget({
                currentX: this.frogX,
                fromRow: this.frogRow,
                hazards: this.hazards,
                lane: nextLane.id,
                toRow: nextRow,
              });
              if (
                lateralTarget &&
                lateralTarget.clearance > 12 &&
                Math.abs(lateralTarget.x - this.frogX) > 8
              ) {
                this.beginFrogHop(
                  this.frogRow,
                  lateralTarget.x,
                  null,
                  "LINING UP",
                );
                return;
              }
            }
          } else if (nextLane?.kind === "river") {
            if (this.tryRiverHop(nextRow, "CALCULATED LEAP")) return;
            if (this.tryRiverLateralReposition(nextRow)) return;
          }

          const currentLane = getCrossLaneForRow(this.frogRow);
          if (currentLane?.kind === "road") {
            const evasiveTarget = chooseCrossRoadTarget({
              currentX: this.frogX,
              fromRow: this.frogRow,
              hazards: this.hazards,
              lane: currentLane.id,
              toRow: this.frogRow,
            });
            if (
              evasiveTarget &&
              evasiveTarget.clearance > 8 &&
              Math.abs(evasiveTarget.x - this.frogX) > 8
            ) {
              this.beginFrogHop(
                this.frogRow,
                evasiveTarget.x,
                null,
                "SIDE-STEP",
              );
              return;
            }

            if (
              this.getCurrentThreatClearance() <= 12 &&
              this.tryRoadRetreat()
            ) {
              return;
            }
          } else if (
            currentLane?.kind === "river" &&
            this.isRiverEscapeUrgent() &&
            this.tryRiverRetreat()
          ) {
            return;
          }

          this.waitForGap("WAITING FOR GAP");
        }

        private getFrogHopClearance(
          toRow: number,
          toX = this.frogX,
        ) {
          return getCrossHopHazardClearance({
            fromRow: this.frogRow,
            fromX: this.frogX,
            hazards: this.hazards,
            toRow,
            toX,
          });
        }

        private getPriorityCrossHome(currentX = this.frogX) {
          const topRiverLane = getCrossLaneForRow(
            CROSS_ROW_Y.length - 2,
          );
          return chooseCrossHome(
            this.homeFilled,
            currentX,
            topRiverLane?.direction,
          );
        }

        private getCurrentThreatClearance(horizonMs = 650) {
          const carrier = this.platforms.find(
            (platform) => platform.id === this.currentPlatformId,
          );
          const driftX = carrier
            ? carrier.velocityX * (horizonMs / 1_000)
            : 0;
          return getCrossHopHazardClearance({
            durationMs: horizonMs,
            fromRow: this.frogRow,
            fromX: this.frogX,
            hazards: this.hazards,
            toRow: this.frogRow,
            toX: this.frogX + driftX,
          });
        }

        private tryRiverHop(
          toRow: number,
          intent: string,
          minimumClearance = 6,
        ) {
          const lane = getCrossLaneForRow(toRow);
          if (lane?.kind !== "river") return false;

          const landingAtMs = this.elapsedMs + CROSS_HOP_DURATION_MS;
          const target = chooseCrossRiverTarget({
            currentX: this.frogX,
            fromRow: this.frogRow,
            hazards: this.hazards,
            lane: lane.id,
            platforms: this.getSafeRiverPlatformsAt(landingAtMs),
            toRow,
          });
          const routeClearance = this.getFrogHopClearance(toRow);
          if (
            !target ||
            Math.min(target.clearance, routeClearance) <= minimumClearance
          ) {
            return false;
          }
          const targetPlatform = this.platforms.find(
            (platform) => platform.id === target.platformId,
          );
          if (
            toRow === CROSS_ROW_Y.length - 2 &&
            (!targetPlatform ||
              !this.canCarrierReachPriorityHome(
                targetPlatform,
                this.frogX,
                landingAtMs,
              ))
          ) {
            return false;
          }

          this.beginFrogHop(
            toRow,
            this.frogX,
            target.platformId,
            intent,
          );
          return true;
        }

        private getSafeRiverPlatformsAt(landingAtMs: number) {
          return this.platforms.filter(
            (platform) =>
              platform.kind === "log" ||
              isCrossTurtleSafeThrough(
                landingAtMs,
                CROSS_TURTLE_SAFE_LANDING_MS,
                platform.sinkOffsetMs,
              ),
          );
        }

        private tryRiverLateralReposition(toRow: number) {
          const currentLane = getCrossLaneForRow(this.frogRow);
          if (currentLane?.kind !== "river") return false;
          const carrier = this.platforms.find(
            (platform) => platform.id === this.currentPlatformId,
          );
          if (!carrier) return false;
          if (
            carrier.kind === "turtles" &&
            !isCrossTurtleSafeThrough(
              this.elapsedMs,
              CROSS_HOP_DURATION_MS + 120,
              carrier.sinkOffsetMs,
            )
          ) {
            return false;
          }

          const hopSeconds = CROSS_HOP_DURATION_MS / 1_000;
          const futureLandingAtMs =
            this.elapsedMs + CROSS_HOP_DURATION_MS * 2;
          const safeFuturePlatforms =
            this.getSafeRiverPlatformsAt(futureLandingAtMs);
          const nextLane = getCrossLaneForRow(toRow);
          let desiredXs: number[] = [];
          if (toRow === CROSS_ROW_Y.length - 1) {
            const priorityHome = this.getPriorityCrossHome();
            if (priorityHome) desiredXs = [priorityHome.x];
          } else if (nextLane?.kind === "river") {
            desiredXs = safeFuturePlatforms
              .filter((platform) => platform.lane === nextLane.id)
              .map((platform) =>
                getCrossPredictedPlatformX(
                  platform,
                  hopSeconds * 2,
                ),
              );
            if (toRow === CROSS_ROW_Y.length - 2) {
              const priorityHome = this.getPriorityCrossHome();
              if (priorityHome) desiredXs.unshift(priorityHome.x);
            }
          }
          const candidates = getCrossPlatformLateralTargets({
            currentX: this.frogX,
            desiredXs,
            platform: carrier,
          });
          const futureCarrierX = getCrossPredictedPlatformX(
            carrier,
            hopSeconds,
          );
          const carriedX =
            this.frogX + carrier.velocityX * hopSeconds;

          const best = candidates
            .map((x) => {
              if (Math.abs(x - carriedX) <= 6) return null;
              const lateralClearance = getCrossHopHazardClearance({
                fromRow: this.frogRow,
                fromX: this.frogX,
                hazards: this.hazards,
                toRow: this.frogRow,
                toX: x,
              });
              const supportClearance =
                carrier.width / 2 -
                CROSS_FROG_RADIUS -
                Math.abs(futureCarrierX - x);
              if (Math.min(lateralClearance, supportClearance) <= 4) {
                return null;
              }

              if (toRow === CROSS_ROW_Y.length - 1) {
                const home = this.getPriorityCrossHome(x);
                if (!home) return null;
                const alignment = 20 - Math.abs(home.x - x);
                if (alignment <= 0) return null;
                return {
                  score: alignment * 5 + supportClearance,
                  x,
                };
              }

              if (nextLane?.kind !== "river") return null;
              const target = chooseCrossRiverTarget({
                currentX: x,
                fromRow: this.frogRow,
                hazards: this.hazards,
                lane: nextLane.id,
                platforms: safeFuturePlatforms,
                startDelayMs: CROSS_HOP_DURATION_MS,
                toRow,
              });
              if (!target || target.clearance <= 2) return null;
              return {
                score: target.score + supportClearance * 2,
                x,
              };
            })
            .filter(
              (candidate): candidate is { score: number; x: number } =>
                candidate !== null,
            )
            .sort((left, right) => right.score - left.score)[0];
          if (!best) return false;

          this.beginFrogHop(
            this.frogRow,
            best.x,
            carrier.id,
            carrier.kind === "log"
              ? "SHIFTING ON LOG"
              : "SHIFTING ON TURTLES",
          );
          return true;
        }

        private isRiverEscapeUrgent() {
          const currentLane = getCrossLaneForRow(this.frogRow);
          if (currentLane?.kind !== "river") return false;
          const carrier = this.platforms.find(
            (platform) => platform.id === this.currentPlatformId,
          );
          if (!carrier) return true;

          const turtleState =
            carrier.kind === "turtles"
              ? getCrossTurtleState(
                  this.elapsedMs,
                  carrier.sinkOffsetMs,
                )
              : "surface";
          const projectedX =
            this.frogX +
            carrier.velocityX *
              (CROSS_RIVER_ESCAPE_HORIZON_MS / 1_000);
          const homeReachable = this.canCurrentCarrierReachHome(carrier);
          const approachingPriorityHome =
            this.isUpperLogApproachingPriorityHome(carrier);
          const turtleNeedsExit =
            carrier.kind === "turtles" &&
            !isCrossTurtleSafeThrough(
              this.elapsedMs,
              CROSS_TURTLE_ESCAPE_HORIZON_MS,
              carrier.sinkOffsetMs,
            );
          return (
            turtleState === "submerged" ||
            turtleState === "rising" ||
            (!homeReachable &&
              (turtleState === "warning" ||
                turtleNeedsExit ||
                ((!approachingPriorityHome && projectedX < 22) ||
                  (!approachingPriorityHome &&
                    projectedX > BOARD_WIDTH - 22)))) ||
            this.getCurrentThreatClearance() <= 12
          );
        }

        private canCurrentCarrierReachHome(
          carrier: CrossPlatformUnit,
        ) {
          if (this.frogRow !== CROSS_ROW_Y.length - 2) return false;
          return this.canCarrierReachPriorityHome(
            carrier,
            this.frogX,
            this.elapsedMs,
          );
        }

        private canCarrierReachPriorityHome(
          carrier: CrossPlatformUnit,
          frogX: number,
          elapsedMs: number,
        ) {
          const speed = Math.abs(carrier.velocityX);
          if (speed <= 0) return false;
          const direction = carrier.velocityX < 0 ? -1 : 1;
          const timeToEdgeMs =
            ((direction > 0
              ? BOARD_WIDTH - 14 - frogX
              : frogX - 14) /
              speed) *
            1_000;
          const turtleTimeMs =
            carrier.kind === "turtles"
              ? CROSS_TURTLE_SUBMERGED_START_MS -
                getCrossTurtleCyclePosition(
                  elapsedMs,
                  carrier.sinkOffsetMs,
                )
              : Number.POSITIVE_INFINITY;
          const usableTravelMs = Math.max(
            0,
            Math.min(timeToEdgeMs, turtleTimeMs) -
              CROSS_HOP_DURATION_MS,
          );
          const lateralReach = Math.max(
            0,
            carrier.width / 2 - CROSS_FROG_RADIUS - 5,
          );
          const forwardReach =
            speed * (usableTravelMs / 1_000) + lateralReach + 20;
          const home = this.getPriorityCrossHome(frogX);
          if (!home) return false;
          const signedDistance = (home.x - frogX) * direction;
          return signedDistance >= -20 && signedDistance <= forwardReach;
        }

        private isUpperLogApproachingPriorityHome(
          carrier: CrossPlatformUnit,
        ) {
          if (
            this.frogRow !== CROSS_ROW_Y.length - 3 ||
            carrier.kind !== "log"
          ) {
            return false;
          }
          const home = this.getPriorityCrossHome();
          if (!home) return false;
          const direction = carrier.velocityX < 0 ? -1 : 1;
          const signedDistance = (home.x - this.frogX) * direction;
          return signedDistance > 45 && signedDistance < 280;
        }

        private tryRiverRetreat() {
          const previousRow = this.frogRow - 1;
          if (previousRow < 6) return false;
          if (previousRow === 6) {
            if (this.getFrogHopClearance(previousRow) <= 6) return false;
            this.beginFrogHop(
              previousRow,
              this.frogX,
              null,
              "RETREATING TO BANK",
            );
            return true;
          }
          return this.tryRiverHop(
            previousRow,
            "ESCAPING THE CURRENT",
            0,
          );
        }

        private tryRoadRetreat() {
          const previousRow = this.frogRow - 1;
          if (previousRow < 0) return false;
          if (this.getFrogHopClearance(previousRow) <= 8) return false;
          this.beginFrogHop(
            previousRow,
            this.frogX,
            null,
            "FALLING BACK",
          );
          return true;
        }

        private beginFrogHop(
          toRow: number,
          toX: number,
          targetPlatformId: number | null,
          intent: string,
        ) {
          this.frogHop = {
            fromRow: this.frogRow,
            fromX: this.frogX,
            progress: 0,
            targetPlatformId,
            toRow,
            toX,
          };
          this.currentPlatformId = null;
          this.riverHazardReady = true;
          this.frogIntent = intent;
          retroAudio.play("cross-hop", toRow);
        }

        private waitForGap(intent: string) {
          this.frogIntent = intent;
          this.nextDecisionAtMs = this.elapsedMs + 80;
        }

        private reachHome() {
          if (
            this.targetHomeIndex !== null &&
            !this.homeFilled[this.targetHomeIndex]
          ) {
            this.homeFilled[this.targetHomeIndex] = true;
            this.drawHomeMarker(this.targetHomeIndex);
          }
          this.goals = this.homeFilled.filter(Boolean).length;
          this.targetHomeIndex = null;
          retroAudio.play("cross-home", this.goals);
          this.cameras.main.flash(120, 112, 255, 162, false);
          if (this.goals >= CROSS_GOALS_TO_WIN) {
            this.finish("lost");
            return;
          }
          this.resetFrog(680, "HOME FILLED");
        }

        private hitFrog(intent: string) {
          if (
            this.phase !== "playing" ||
            this.elapsedMs < this.respawnUntilMs
          ) {
            return;
          }
          this.frogLives = Math.max(0, this.frogLives - 1);
          this.frogIntent = intent;
          retroAudio.play("cross-hit", this.frogLives);
          this.cameras.main.shake(180, 0.009);
          this.cameras.main.flash(100, 255, 72, 105, false);
          if (this.frogLives === 0) {
            this.finish("won");
            return;
          }
          this.resetFrog(820, intent);
        }

        private resetFrog(delayMs: number, intent: string) {
          this.frogHop = null;
          this.frogRow = 0;
          this.frogX = BOARD_WIDTH / 2;
          this.frogY = CROSS_ROW_Y[0];
          this.currentPlatformId = null;
          this.riverHazardReady = true;
          this.targetHomeIndex = null;
          this.frogIntent = intent;
          this.respawnUntilMs = this.elapsedMs + delayMs;
          this.nextDecisionAtMs = this.respawnUntilMs + 180;
          this.publishHud();
        }

        private finish(phase: Exclude<GamePhase, "playing">) {
          if (this.phase !== "playing") return;
          this.phase = phase;
          retroAudio.play(phase === "won" ? "win" : "loss");
          this.cameras.main.shake(phase === "won" ? 260 : 320, 0.008);
          if (phase === "won") {
            this.cameras.main.flash(150, 102, 255, 226, false);
            this.time.delayedCall(1_100, () => {
              if (!disposed) startNextArcadeScene(this, "cross");
            });
          }
          this.publishHud();
        }

        private drawCrossStage() {
          this.add
            .image(BOARD_WIDTH / 2, BOARD_HEIGHT / 2, "cross-shift-arena")
            .setDisplaySize(BOARD_WIDTH, BOARD_HEIGHT)
            .setDepth(0);

          const overlay = this.add.graphics().setDepth(1);
          overlay.fillStyle(0x020912, 0.08);
          overlay.fillRect(0, 0, BOARD_WIDTH, BOARD_HEIGHT);

          overlay.fillStyle(0xf2f4df, 0.92);
          for (const y of [305, 345, 385, 425]) {
            for (let x = 32; x < BOARD_WIDTH - 8; x += 54) {
              overlay.fillRect(x, y - 2, 24, 4);
            }
          }

          for (const lane of CROSS_LANES) {
            const badge = this.add.graphics().setDepth(22);
            badge.fillStyle(lane.kind === "road" ? 0xff9257 : 0x37e7e0, 0.9);
            badge.fillCircle(15, lane.y, 10);
            badge.lineStyle(2, 0x020711, 0.95);
            badge.strokeCircle(15, lane.y, 10);
            this.add
              .text(15, lane.y, `${lane.id + 1}`, {
                color: "#020711",
                fontFamily: "monospace",
                fontSize: "10px",
                fontStyle: "bold",
              })
              .setOrigin(0.5)
              .setDepth(23);
          }

          this.homeVisuals = CROSS_HOME_X.map((_x, index) => {
            const visual = this.add.graphics().setDepth(12);
            this.drawHomeMarker(index, visual);
            return visual;
          });
        }

        private drawHomeMarker(
          index: number,
          suppliedVisual?: Phaser.GameObjects.Graphics,
        ) {
          const visual = suppliedVisual ?? this.homeVisuals[index];
          if (!visual) return;
          const x = CROSS_HOME_X[index];
          visual.clear();
          visual.fillStyle(
            this.homeFilled[index] ? 0x72ff9f : 0x03131a,
            this.homeFilled[index] ? 0.72 : 0.38,
          );
          visual.fillCircle(x, 38, 17);
          visual.lineStyle(
            2,
            this.homeFilled[index] ? 0xc8ffd5 : 0x62efff,
            this.homeFilled[index] ? 1 : 0.58,
          );
          visual.strokeCircle(x, 38, 16);
          if (this.homeFilled[index]) {
            visual.fillStyle(0x143d25, 1);
            visual.fillEllipse(x, 39, 18, 12);
            visual.fillStyle(0xd9ff8a, 1);
            visual.fillCircle(x - 5, 33, 3);
            visual.fillCircle(x + 5, 33, 3);
          }
        }

        private createFrog() {
          const visual = this.add.graphics().setDepth(26);
          visual.fillStyle(0x031012, 0.46);
          visual.fillEllipse(0, 9, 30, 12);
          visual.fillStyle(0x236c3c, 1);
          visual.fillEllipse(-13, 8, 16, 8);
          visual.fillEllipse(13, 8, 16, 8);
          visual.fillStyle(0x72ff83, 1);
          visual.fillEllipse(0, 1, 26, 22);
          visual.lineStyle(2, 0xd7ff8e, 0.9);
          visual.strokeEllipse(0, 1, 24, 20);
          visual.fillStyle(0xd7ff8e, 1);
          visual.fillCircle(-7, -8, 6);
          visual.fillCircle(7, -8, 6);
          visual.fillStyle(0x06141b, 1);
          visual.fillCircle(-7, -8, 2.4);
          visual.fillCircle(7, -8, 2.4);
          visual.lineStyle(2, 0x1b6136, 1);
          visual.lineBetween(-5, 5, 5, 5);
          this.frogVisual = visual;
          this.drawFrog();
        }

        private drawFrog() {
          if (!this.frogVisual) return;
          const hopProgress = this.frogHop?.progress ?? 0;
          const leap = Math.sin(hopProgress * Math.PI);
          const blinking =
            this.elapsedMs < this.respawnUntilMs &&
            Math.floor(this.elapsedMs / 90) % 2 === 0;
          this.frogVisual
            .setPosition(this.frogX, this.frogY - leap * 17)
            .setScale(1 + leap * 0.16, 1 - leap * 0.08)
            .setAngle(
              this.frogHop
                ? (this.frogHop.toX - this.frogHop.fromX) * leap * 0.06
                : Math.sin(this.elapsedMs / 210) * 1.2,
            )
            .setAlpha(blinking ? 0.25 : 1);
        }

        private drawRiverPlatform(
          visual: Phaser.GameObjects.Graphics,
          kind: CrossRiverPlatformKind,
          width: number,
          variant: number,
          direction: -1 | 1,
        ) {
          if (kind === "turtles") {
            this.drawTurtleGroup(visual, width, variant, direction);
            return;
          }
          this.drawLogPlatform(visual, width, variant);
        }

        private drawLogPlatform(
          visual: Phaser.GameObjects.Graphics,
          width: number,
          variant: number,
        ) {
          const bodyColor = variant % 2 === 0 ? 0xb66d37 : 0x9d5930;
          const lightColor = variant % 2 === 0 ? 0xf2ad5c : 0xd88c4a;

          visual.fillStyle(0x00101b, 0.46);
          visual.fillEllipse(0, 7, width + 10, 18);
          visual.fillStyle(0x4a291e, 1);
          visual.fillRoundedRect(-width / 2, -8, width, 18, 8);
          visual.fillStyle(bodyColor, 1);
          visual.fillRoundedRect(-width / 2 + 4, -8, width - 8, 15, 6);
          visual.fillStyle(lightColor, 0.95);
          visual.fillRoundedRect(-width / 2 + 9, -6, width - 18, 4, 2);
          visual.fillStyle(0x6d371f, 1);
          visual.fillRect(-width / 2 + 8, 4, width - 16, 3);

          for (const side of [-1, 1]) {
            const endX = side * (width / 2 - 4);
            visual.fillStyle(0xe5a15a, 1);
            visual.fillCircle(endX, -1, 7);
            visual.lineStyle(2, 0x7a4026, 0.9);
            visual.strokeCircle(endX, -1, 4);
            visual.lineStyle(1, 0x5a2d1d, 0.8);
            visual.strokeCircle(endX, -1, 2);
          }

          visual.fillStyle(0x4f2b20, 1);
          for (let x = -width / 2 + 25; x < width / 2 - 18; x += 31) {
            visual.fillEllipse(x, 1 + ((x + variant) % 3), 7, 5);
            visual.fillStyle(lightColor, 0.72);
            visual.fillRect(x - 1, -5, 3, 3);
            visual.fillStyle(0x4f2b20, 1);
          }
        }

        private drawTurtleGroup(
          visual: Phaser.GameObjects.Graphics,
          width: number,
          variant: number,
          direction: -1 | 1,
        ) {
          const groupSize = 3;
          const spacing = (width - 12) / groupSize;
          const startX = -spacing;

          for (let index = 0; index < groupSize; index += 1) {
            const x = startX + index * spacing;
            const bob = (index + variant) % 2 === 0 ? -1 : 1;
            const shellColor = index % 2 === 0 ? 0x49d7c2 : 0x62e38b;

            visual.fillStyle(0x00101b, 0.42);
            visual.fillEllipse(x, 6, 28, 14);
            visual.fillStyle(0x79ee7c, 1);
            visual.fillCircle(x + direction * 12, bob, 5);
            visual.fillCircle(x - 8, -6, 3);
            visual.fillCircle(x + 6, -6, 3);
            visual.fillCircle(x - 8, 6, 3);
            visual.fillCircle(x + 6, 6, 3);
            visual.fillStyle(0x0b5a5b, 1);
            visual.fillEllipse(x, 0, 22, 17);
            visual.fillStyle(shellColor, 1);
            visual.fillEllipse(x, -1, 18, 13);
            visual.lineStyle(2, 0xb6ff87, 0.88);
            visual.strokeEllipse(x, -1, 16, 11);
            visual.lineStyle(1, 0x145d59, 0.9);
            visual.lineBetween(x, -6, x, 5);
            visual.lineBetween(x - 7, -1, x + 7, -1);
            visual.fillStyle(0x081b26, 1);
            visual.fillCircle(x + direction * 14, bob - 1, 1.3);
          }
        }

        private drawCrossHazard(
          visual: Phaser.GameObjects.Graphics,
          kind: CrossHazardKind,
          width: number,
          variant: number,
        ) {
          if (kind === "car" || kind === "truck") {
            const palette = [0xff5468, 0xffca4a, 0x67e8ff, 0xbd7cff];
            const color = palette[variant % palette.length] ?? 0xff5468;
            const height = kind === "truck" ? 25 : 21;
            visual.fillStyle(0x02030b, 0.42);
            visual.fillRoundedRect(-width / 2 - 2, -height / 2 + 5, width + 5, height, 6);
            visual.fillStyle(color, 1);
            visual.fillRoundedRect(-width / 2, -height / 2, width, height, 5);
            visual.fillStyle(0x132d46, 1);
            visual.fillRoundedRect(-width * 0.1, -height / 2 + 3, width * 0.37, height - 6, 3);
            visual.fillStyle(0xdffaff, 0.85);
            visual.fillRect(width / 2 - 4, -height / 2 + 4, 3, 5);
            visual.fillRect(width / 2 - 4, height / 2 - 9, 3, 5);
            visual.fillStyle(0x03060e, 1);
            visual.fillRect(-width * 0.32, -height / 2 - 2, 11, 4);
            visual.fillRect(-width * 0.32, height / 2 - 2, 11, 4);
            visual.fillRect(width * 0.18, -height / 2 - 2, 11, 4);
            visual.fillRect(width * 0.18, height / 2 - 2, 11, 4);
            return;
          }

          if (kind === "speedboat") {
            visual.lineStyle(3, 0x9ff8ff, 0.35);
            visual.lineBetween(-width / 2 - 18, -7, -width / 2, -4);
            visual.lineBetween(-width / 2 - 18, 7, -width / 2, 4);
            visual.fillStyle(0xff6c65, 1);
            visual.fillTriangle(-width / 2, -10, -width / 2, 10, width / 2, 0);
            visual.fillStyle(0x192b52, 1);
            visual.fillRoundedRect(-7, -6, 19, 12, 4);
            visual.fillStyle(0xbff8ff, 0.9);
            visual.fillTriangle(12, -4, 12, 4, width / 2 - 5, 0);
            return;
          }

          visual.fillStyle(0x082516, 0.48);
          visual.fillEllipse(0, 4, width + 6, 18);
          visual.fillStyle(0x5fc84e, 1);
          visual.fillRoundedRect(-width / 2, -8, width, 17, 8);
          visual.fillTriangle(width / 2 - 2, -8, width / 2 + 13, 0, width / 2 - 2, 8);
          visual.fillStyle(0xc8f47d, 1);
          visual.fillCircle(width / 2 - 8, -6, 3);
          visual.fillStyle(0x04120d, 1);
          visual.fillCircle(width / 2 - 7, -6, 1.3);
          visual.lineStyle(2, 0x235f2a, 1);
          for (let x = -width / 2 + 10; x < width / 2 - 13; x += 11) {
            visual.lineBetween(x, -6, x + 5, 6);
          }
        }

        private publishHud() {
          if (disposed) return;
          setHud({
            activeColumn: 0,
            activeShots: this.hazards.length,
            availableColumns: Array.from(
              { length: INVADER_COLUMNS },
              (_, index) => {
                const lane = CROSS_LANES[index];
                return Boolean(
                  lane &&
                    (lane.kind === "road" || this.riverHazardReady),
                );
              },
            ),
            columnCooldowns: CROSS_LANES.map((lane) =>
              lane.kind === "river"
                ? this.riverHazardReady
                  ? 0
                  : 1
                : getCrossCooldownRatio(
                    this.elapsedMs,
                    this.lastSpawnAt[lane.id] ??
                      Number.NEGATIVE_INFINITY,
                  ),
            ),
            climbAimDegrees: 0,
            climbCooldownMs: 0,
            climbControlStage: "aim",
            climbNpcLives: 0,
            climbPowerRatio: 0,
            climbProgress: 0,
            climbProjectiles: 0,
            defenderLives: 0,
            jailed: 0,
            mode: "cross",
            muted: retroAudio.muted,
            phase: this.phase,
            powerRatio: getCrossProgress(this.goals, this.frogRow),
            powered: this.started,
            remaining: this.frogLives,
            roadCheckpointProgress: 0,
            roadCheckpoints: this.goals,
            roadCrashed: false,
            roadCurrentCurve: 0,
            roadDistanceM: 0,
            roadNextCurve: 0,
            roadSpeedKph: 0,
            roadTimeMs: 0,
            roadTrafficCooldowns: [],
            roadTrafficCount: 0,
            selectedGhost: 0,
            sequences: [[this.frogIntent], [], [], []],
            shotLimit: CROSS_MAX_HAZARDS,
            total: CROSS_FROG_STARTING_LIVES,
            victoryMarch: false,
          });
        }
      }

      class MeteorShiftScene extends PhaserLib.Scene {
        private aimVisual!: Phaser.GameObjects.Graphics;
        private drag: MeteorDrag | null = null;
        private elapsedMs = 0;
        private fxVisual!: Phaser.GameObjects.Graphics;
        private lastAim: MeteorLaunch = {
          angleDegrees: -90,
          powerRatio: 0,
          speed: 0,
          vx: 0,
          vy: 0,
        };
        private lastHudUpdateMs = 0;
        private lastLaunchAtMs = Array.from(
          { length: METEOR_LAUNCHER_COUNT },
          () => Number.NEGATIVE_INFINITY,
        );
        private lastReadyCount = 0;
        private launchPoints = createMeteorLaunchPoints();
        private lasers: MeteorLaser[] = [];
        private meteors: MeteorUnit[] = [];
        private muteKey!: Phaser.Input.Keyboard.Key;
        private nextLaserId = 1;
        private nextMeteorId = 1;
        private nextShipDecisionAtMs = 0;
        private nextShipShotAtMs = 0;
        private phase: GamePhase = "playing";
        private previewVisual!: Phaser.GameObjects.Graphics;
        private runStartAtMs = 0;
        private shipIntent = "DRAG A GHOST METEOR TO START";
        private shipInvulnerableUntilMs = 0;
        private shipLives = METEOR_SHIP_STARTING_LIVES;
        private shipTargetVx = 70;
        private shipTargetVy = -110;
        private shipVisual!: Phaser.GameObjects.Graphics;
        private shipVx = 70;
        private shipVy = -110;
        private shipX = METEOR_BOARD_WIDTH / 2;
        private shipY = METEOR_BOARD_HEIGHT / 2 + 45;
        private stageText!: Phaser.GameObjects.Text;
        private starVisual!: Phaser.GameObjects.Graphics;
        private stars: MeteorStar[] = [];
        private started = false;
        private timerText!: Phaser.GameObjects.Text;

        constructor() {
          super("meteor-shift");
        }

        create() {
          this.drag = null;
          this.elapsedMs = 0;
          this.lastAim = {
            angleDegrees: -90,
            powerRatio: 0,
            speed: 0,
            vx: 0,
            vy: 0,
          };
          this.lastHudUpdateMs = 0;
          this.lastLaunchAtMs = Array.from(
            { length: METEOR_LAUNCHER_COUNT },
            () => Number.NEGATIVE_INFINITY,
          );
          this.lastReadyCount = 0;
          this.launchPoints = createMeteorLaunchPoints();
          this.lasers = [];
          this.meteors = [];
          this.nextLaserId = 1;
          this.nextMeteorId = 1;
          this.nextShipDecisionAtMs = 0;
          this.nextShipShotAtMs = 0;
          this.phase = "playing";
          this.runStartAtMs = 0;
          this.shipIntent = "DRAG A GHOST METEOR TO START";
          this.shipInvulnerableUntilMs = 0;
          this.shipLives = METEOR_SHIP_STARTING_LIVES;
          this.shipTargetVx = 70;
          this.shipTargetVy = -110;
          this.shipVx = 70;
          this.shipVy = -110;
          this.shipX = METEOR_BOARD_WIDTH / 2;
          this.shipY = METEOR_BOARD_HEIGHT / 2 + 45;
          this.started = false;

          this.cameras.main.setBackgroundColor("#01040c");
          this.drawMeteorStage();
          this.createStars();
          this.previewVisual = this.add.graphics().setDepth(14);
          this.aimVisual = this.add.graphics().setDepth(31);
          this.fxVisual = this.add.graphics().setDepth(32);
          this.shipVisual = this.add.graphics().setDepth(24);
          this.drawShip();

          this.timerText = this.add
            .text(METEOR_BOARD_WIDTH / 2, 54, "WARP WINDOW · 60.0", {
              color: "#8afcff",
              fontFamily: "monospace",
              fontSize: "10px",
              fontStyle: "bold",
            })
            .setOrigin(0.5, 0)
            .setDepth(35);
          this.stageText = this.add
            .text(
              METEOR_BOARD_WIDTH / 2,
              METEOR_BOARD_HEIGHT - 54,
              "TRANSLUCENT = READY · DRAG INTO SPACE",
              {
                color: "#d3fdff",
                fontFamily: "monospace",
                fontSize: "9px",
                fontStyle: "bold",
              },
            )
            .setOrigin(0.5, 0.5)
            .setDepth(35);

          this.input.setDefaultCursor("crosshair");
          this.input.on(
            "pointerdown",
            (pointer: Phaser.Input.Pointer) => {
              retroAudio.unlock();
              this.startMeteorDrag(pointer.x, pointer.y);
            },
          );
          this.input.on(
            "pointermove",
            (pointer: Phaser.Input.Pointer) => {
              if (pointer.isDown) this.updateMeteorDrag(pointer.x, pointer.y);
            },
          );
          this.input.on(
            "pointerup",
            (pointer: Phaser.Input.Pointer) => {
              this.endMeteorDrag(pointer.x, pointer.y);
            },
          );
          this.input.on(
            "pointerupoutside",
            (pointer: Phaser.Input.Pointer) => {
              this.endMeteorDrag(pointer.x, pointer.y);
            },
          );

          const keyboard = this.input.keyboard;
          if (keyboard) {
            this.muteKey = keyboard.addKey(
              PhaserLib.Input.Keyboard.KeyCodes.M,
            );
            keyboard.addCapture([PhaserLib.Input.Keyboard.KeyCodes.M]);
            keyboard.once("keydown", () => retroAudio.unlock());
          }

          climbActionRef.current = null;
          clearSequenceRef.current = null;
          fireActiveColumnRef.current = null;
          fireColumnRef.current = null;
          issueCommandRef.current = null;
          selectGhostRef.current = null;
          selectInvaderColumnRef.current = null;
          setRoadCurveRef.current = null;
          spawnCrossHazardRef.current = null;
          spawnRoadTrafficRef.current = null;
          restartRef.current = () => {
            retroAudio.unlock();
            retroAudio.play("start");
            this.scene.restart();
          };
          soundToggleRef.current = () => {
            retroAudio.toggleMuted();
            this.publishHud();
          };

          retroAudio.play("start");
          this.drawReadyPreviews();
          this.publishHud();
        }

        update(_time: number, delta: number) {
          const safeDelta = Math.min(delta, 34);
          const deltaSeconds = safeDelta / 1_000;
          this.elapsedMs += safeDelta;

          if (
            this.muteKey &&
            PhaserLib.Input.Keyboard.JustDown(this.muteKey)
          ) {
            retroAudio.toggleMuted();
            this.publishHud();
          }

          this.updateStars(deltaSeconds);
          this.drawReadyPreviews();
          this.drawAimGuide();
          this.fxVisual.clear();

          if (this.phase !== "playing") return;

          if (this.started) {
            this.updateShip(deltaSeconds);
            this.updateMeteors(deltaSeconds);
            this.resolveMeteorCollisions();
            this.updateLasers(deltaSeconds);
            this.resolveShipCollisions();
            this.tryShipFire();

            if (
              this.elapsedMs - this.runStartAtMs >=
              METEOR_RUN_DURATION_MS
            ) {
              this.finish("lost");
            }
          } else {
            this.drawShip();
          }

          this.updateReadouts();
          if (this.elapsedMs - this.lastHudUpdateMs >= 80) {
            this.lastHudUpdateMs = this.elapsedMs;
            this.publishHud();
          }
        }

        private startMeteorDrag(pointerX: number, pointerY: number) {
          if (this.phase !== "playing") return;
          const activePrimaries = this.meteors.filter(
            (meteor) => meteor.primary,
          ).length;
          if (
            this.drag !== null ||
            activePrimaries >= METEOR_PRIMARY_CAP ||
            this.meteors.length >= METEOR_TOTAL_CAP
          ) {
            retroAudio.play("clear");
            return;
          }

          const readyIndices = new Set(
            getReadyMeteorLaunchIndices(this.elapsedMs, this.lastLaunchAtMs),
          );
          const anchorIndex = this.launchPoints
            .flatMap((anchor, index) =>
              readyIndices.has(index)
                ? [{
              distance: Math.hypot(pointerX - anchor.x, pointerY - anchor.y),
              index,
                  }]
                : [],
            )
            .sort((left, right) => left.distance - right.distance)[0];
          if (!anchorIndex || anchorIndex.distance > 39) return;

          if (
            !canBeginMeteorDrag({
              activePrimaries,
              dragging: false,
              lastLaunchAtMs:
                this.lastLaunchAtMs[anchorIndex.index] ??
                Number.NEGATIVE_INFINITY,
              nowMs: this.elapsedMs,
              totalMeteors: this.meteors.length,
            })
          ) {
            return;
          }

          const anchor = this.launchPoints[anchorIndex.index];
          if (!anchor) return;
          this.drag = {
            anchorIndex: anchorIndex.index,
            pointerX,
            pointerY,
          };
          this.lastAim = getMeteorDragLaunch(anchor, {
            x: pointerX,
            y: pointerY,
          });
          if (!this.started) {
            this.started = true;
            this.runStartAtMs = this.elapsedMs;
            this.nextShipDecisionAtMs = this.elapsedMs;
            this.nextShipShotAtMs = this.elapsedMs + 90;
          }
          this.shipIntent = "READING AN ETHEREAL VECTOR";
          retroAudio.play("meteor-ready", anchorIndex.index);
          this.drawReadyPreviews();
          this.publishHud();
        }

        private updateMeteorDrag(pointerX: number, pointerY: number) {
          if (!this.drag || this.phase !== "playing") return;
          this.drag.pointerX = pointerX;
          this.drag.pointerY = pointerY;
          const anchor = this.launchPoints[this.drag.anchorIndex];
          if (!anchor) return;
          this.lastAim = getMeteorDragLaunch(anchor, {
            x: pointerX,
            y: pointerY,
          });
          this.stageText.setText(
            `ETHEREAL · ${Math.round(this.lastAim.speed)} U/S · RELEASE TO MATERIALIZE`,
          );
          this.publishHud();
        }

        private endMeteorDrag(pointerX: number, pointerY: number) {
          if (!this.drag || this.phase !== "playing") return;
          const drag = this.drag;
          const anchor = this.launchPoints[drag.anchorIndex];
          if (!anchor) {
            this.drag = null;
            this.publishHud();
            return;
          }

          this.lastAim = getMeteorDragLaunch(anchor, {
            x: pointerX,
            y: pointerY,
          });
          const meteor = this.createMeteor({
            generation: 0,
            primary: true,
            vx: this.lastAim.vx,
            vy: this.lastAim.vy,
            x: anchor.x,
            y: anchor.y,
          });
          meteor.rotationSpeed += this.lastAim.powerRatio * 1.7;
          this.drag = null;
          this.lastLaunchAtMs[drag.anchorIndex] = this.elapsedMs;
          this.launchPoints = createMeteorLaunchPoints();
          this.shipIntent = "PREDICTING IMPACT VECTOR";
          this.stageText.setText("LAUNCHERS RELOCATED · PER-LAUNCHER COOLDOWN");
          retroAudio.play("meteor-launch", drag.anchorIndex);
          this.drawReadyPreviews();
          this.publishHud();
        }

        private createMeteor({
          generation,
          primary,
          vx,
          vy,
          x,
          y,
        }: {
          generation: 0 | 1 | 2;
          primary: boolean;
          vx: number;
          vy: number;
          x: number;
          y: number;
        }) {
          const id = this.nextMeteorId;
          this.nextMeteorId += 1;
          const radius = generation === 0 ? 27 : generation === 1 ? 16 : 9;
          const shape = Array.from({ length: 11 }, (_, index) =>
            0.78 +
            ((Math.sin(id * 2.17 + index * 4.31) + 1) / 2) * 0.28,
          );
          const meteor: MeteorUnit = {
            aiming: false,
            generation,
            hp: generation === 0 ? 2 : 1,
            id,
            primary,
            radius,
            rotation: (id * 1.73) % (Math.PI * 2),
            rotationSpeed:
              (id % 2 === 0 ? 1 : -1) * (0.6 + generation * 0.38),
            shape,
            visual: this.add.graphics().setDepth(19 + generation),
            vx,
            vy,
            x: getMeteorWrappedCoordinate(x, METEOR_BOARD_WIDTH),
            y: getMeteorWrappedCoordinate(y, METEOR_BOARD_HEIGHT),
          };
          this.meteors.push(meteor);
          this.drawMeteorUnit(meteor);
          return meteor;
        }

        private drawMeteorUnit(meteor: MeteorUnit) {
          const graphics = meteor.visual;
          const outline =
            meteor.generation === 0
              ? 0xffcf67
              : meteor.generation === 1
                ? 0xff7f75
                : 0xc688ff;
          graphics.clear();
          graphics.beginPath();
          meteor.shape.forEach((scale, index) => {
            const angle = (index / meteor.shape.length) * Math.PI * 2;
            const radius = meteor.radius * scale;
            const x = Math.cos(angle) * radius;
            const y = Math.sin(angle) * radius;
            if (index === 0) graphics.moveTo(x, y);
            else graphics.lineTo(x, y);
          });
          graphics.closePath();
          graphics.fillStyle(0x07111f, 0.96);
          graphics.fillPath();
          graphics.lineStyle(7, outline, 0.12);
          graphics.strokePath();
          graphics.lineStyle(meteor.generation === 0 ? 2.2 : 1.6, outline, 1);
          graphics.strokePath();

          graphics.lineStyle(1, 0xe9ffff, 0.48);
          graphics.strokeCircle(
            -meteor.radius * 0.25,
            -meteor.radius * 0.16,
            meteor.radius * 0.19,
          );
          graphics.strokeCircle(
            meteor.radius * 0.3,
            meteor.radius * 0.22,
            meteor.radius * 0.12,
          );
          graphics.lineBetween(
            -meteor.radius * 0.55,
            meteor.radius * 0.24,
            -meteor.radius * 0.18,
            meteor.radius * 0.5,
          );
          graphics
            .setPosition(meteor.x, meteor.y)
            .setRotation(meteor.rotation)
            .setAlpha(1);
        }

        private updateMeteors(deltaSeconds: number) {
          for (const meteor of this.meteors) {
            if (!meteor.aiming) {
              meteor.x = getMeteorWrappedCoordinate(
                meteor.x + meteor.vx * deltaSeconds,
                METEOR_BOARD_WIDTH,
              );
              meteor.y = getMeteorWrappedCoordinate(
                meteor.y + meteor.vy * deltaSeconds,
                METEOR_BOARD_HEIGHT,
              );
              meteor.rotation += meteor.rotationSpeed * deltaSeconds;
            }
            meteor.visual
              .setPosition(meteor.x, meteor.y)
              .setRotation(meteor.rotation);
          }
        }

        private resolveMeteorCollisions() {
          for (let leftIndex = 0; leftIndex < this.meteors.length; leftIndex += 1) {
            const left = this.meteors[leftIndex];
            if (!left) continue;
            for (
              let rightIndex = leftIndex + 1;
              rightIndex < this.meteors.length;
              rightIndex += 1
            ) {
              const right = this.meteors[rightIndex];
              if (!right) continue;
              const offsetX = getMeteorWrappedDelta(
                left.x,
                right.x,
                METEOR_BOARD_WIDTH,
              );
              const offsetY = getMeteorWrappedDelta(
                left.y,
                right.y,
                METEOR_BOARD_HEIGHT,
              );
              const distance = Math.hypot(offsetX, offsetY);
              const minimumDistance = left.radius + right.radius;
              if (distance >= minimumDistance || distance < 0.001) continue;

              const normalX = offsetX / distance;
              const normalY = offsetY / distance;
              const overlap = minimumDistance - distance;
              if (!left.aiming && !right.aiming) {
                left.x = getMeteorWrappedCoordinate(
                  left.x - normalX * overlap * 0.5,
                  METEOR_BOARD_WIDTH,
                );
                left.y = getMeteorWrappedCoordinate(
                  left.y - normalY * overlap * 0.5,
                  METEOR_BOARD_HEIGHT,
                );
                right.x = getMeteorWrappedCoordinate(
                  right.x + normalX * overlap * 0.5,
                  METEOR_BOARD_WIDTH,
                );
                right.y = getMeteorWrappedCoordinate(
                  right.y + normalY * overlap * 0.5,
                  METEOR_BOARD_HEIGHT,
                );
              } else if (left.aiming && !right.aiming) {
                right.x = getMeteorWrappedCoordinate(
                  right.x + normalX * overlap,
                  METEOR_BOARD_WIDTH,
                );
                right.y = getMeteorWrappedCoordinate(
                  right.y + normalY * overlap,
                  METEOR_BOARD_HEIGHT,
                );
              } else if (!left.aiming && right.aiming) {
                left.x = getMeteorWrappedCoordinate(
                  left.x - normalX * overlap,
                  METEOR_BOARD_WIDTH,
                );
                left.y = getMeteorWrappedCoordinate(
                  left.y - normalY * overlap,
                  METEOR_BOARD_HEIGHT,
                );
              }

              const relativeNormalVelocity =
                (right.vx - left.vx) * normalX +
                (right.vy - left.vy) * normalY;
              if (relativeNormalVelocity >= 0) continue;
              if (!left.aiming) {
                left.vx += relativeNormalVelocity * normalX;
                left.vy += relativeNormalVelocity * normalY;
              }
              if (!right.aiming) {
                right.vx -= relativeNormalVelocity * normalX;
                right.vy -= relativeNormalVelocity * normalY;
              }
            }
          }
        }

        private tryShipFire() {
          if (this.elapsedMs < this.nextShipShotAtMs) return;
          const targetIndex = chooseMeteorShipForwardTarget(
            {
              vx: this.shipVx,
              vy: this.shipVy,
              x: this.shipX,
              y: this.shipY,
            },
            this.meteors,
          );
          if (targetIndex === null) {
            this.shipIntent = "EVADING · NO FORWARD SHOT";
            return;
          }
          if (!this.meteors[targetIndex]) return;

          const angle = Math.atan2(this.shipVy, this.shipVx);
          const laser: MeteorLaser = {
            distanceRemaining: METEOR_SHIP_LASER_RANGE,
            id: this.nextLaserId,
            visual: this.add.graphics().setDepth(22),
            vx: Math.cos(angle) * METEOR_SHIP_LASER_SPEED,
            vy: Math.sin(angle) * METEOR_SHIP_LASER_SPEED,
            x: getMeteorWrappedCoordinate(
              this.shipX + Math.cos(angle) * 13,
              METEOR_BOARD_WIDTH,
            ),
            y: getMeteorWrappedCoordinate(
              this.shipY + Math.sin(angle) * 13,
              METEOR_BOARD_HEIGHT,
            ),
          };
          this.nextLaserId += 1;
          laser.visual.lineStyle(5, 0x61f5ff, 0.13);
          laser.visual.lineBetween(-8, 0, 3, 0);
          laser.visual.lineStyle(1.5, 0xe8ffff, 1);
          laser.visual.lineBetween(-7, 0, 3, 0);
          laser.visual
            .setPosition(laser.x, laser.y)
            .setRotation(angle);
          this.lasers.push(laser);
          this.nextShipShotAtMs =
            this.elapsedMs + METEOR_SHIP_FIRE_INTERVAL_MS;
          if (laser.id % 4 === 0) retroAudio.play("meteor-shot", laser.id);
          this.shipIntent = "FORWARD GUN · FIRING";
        }

        private updateLasers(deltaSeconds: number) {
          const survivors: MeteorLaser[] = [];
          for (const laser of this.lasers) {
            laser.x = getMeteorWrappedCoordinate(
              laser.x + laser.vx * deltaSeconds,
              METEOR_BOARD_WIDTH,
            );
            laser.y = getMeteorWrappedCoordinate(
              laser.y + laser.vy * deltaSeconds,
              METEOR_BOARD_HEIGHT,
            );
            laser.distanceRemaining -=
              Math.hypot(laser.vx, laser.vy) * deltaSeconds;
            laser.visual.setPosition(laser.x, laser.y);

            const hit = this.meteors.find(
              (meteor) =>
                getMeteorWrappedDistance(meteor, laser) <=
                meteor.radius + 3,
            );
            if (hit) {
              laser.visual.destroy();
              this.hitMeteor(hit.id);
              continue;
            }
            if (laser.distanceRemaining <= 0) {
              laser.visual.destroy();
              continue;
            }
            survivors.push(laser);
          }
          this.lasers = survivors;
        }

        private hitMeteor(meteorId: number) {
          const meteor = this.meteors.find(
            (candidate) => candidate.id === meteorId,
          );
          if (!meteor) return;
          const slowedVelocity = getMeteorHitVelocity(meteor);
          meteor.vx = slowedVelocity.vx;
          meteor.vy = slowedVelocity.vy;
          meteor.hp -= 1;
          if (meteor.hp > 0) {
            meteor.visual.setAlpha(0.48);
            this.time.delayedCall(55, () => {
              if (meteor.visual.active) meteor.visual.setAlpha(1);
            });
            retroAudio.play("meteor-fracture", 0);
            return;
          }
          this.fragmentMeteor(meteor);
        }

        private fragmentMeteor(meteor: MeteorUnit) {
          this.meteors = this.meteors.filter(
            (candidate) => candidate.id !== meteor.id,
          );
          meteor.visual.destroy();
          this.showMeteorBurst(meteor.x, meteor.y, meteor.radius);
          retroAudio.play("meteor-fracture", meteor.generation + 1);

          if (
            meteor.generation >= 2 ||
            this.meteors.length + 2 > METEOR_TOTAL_CAP
          ) {
            return;
          }
          const fallbackAngle = Math.atan2(
            METEOR_BOARD_HEIGHT / 2 - meteor.y,
            METEOR_BOARD_WIDTH / 2 - meteor.x,
          );
          const velocities = getMeteorFragmentVelocities({
            fallbackAngle,
            generation: meteor.generation,
            vx: meteor.vx,
            vy: meteor.vy,
          });
          const childGeneration = (meteor.generation + 1) as 1 | 2;
          velocities.forEach((velocity, index) => {
            const velocityLength = Math.hypot(velocity.vx, velocity.vy) || 1;
            this.createMeteor({
              generation: childGeneration,
              primary: false,
              vx: velocity.vx,
              vy: velocity.vy,
              x:
                meteor.x +
                (velocity.vx / velocityLength) * (meteor.radius * 0.34) *
                  (index === 0 ? 1 : -1),
              y:
                meteor.y +
                (velocity.vy / velocityLength) * (meteor.radius * 0.34) *
                  (index === 0 ? 1 : -1),
            });
          });
        }

        private updateShip(deltaSeconds: number) {
          if (this.elapsedMs >= this.nextShipDecisionAtMs) {
            const nextVelocity = chooseMeteorShipVelocity({
              meteors: this.meteors,
              ship: {
                vx: this.shipVx,
                vy: this.shipVy,
                x: this.shipX,
                y: this.shipY,
              },
            });
            this.shipTargetVx = nextVelocity.vx;
            this.shipTargetVy = nextVelocity.vy;
            this.nextShipDecisionAtMs = this.elapsedMs + 125;
          }

          const steering = Math.min(1, deltaSeconds * 5.4);
          this.shipVx += (this.shipTargetVx - this.shipVx) * steering;
          this.shipVy += (this.shipTargetVy - this.shipVy) * steering;
          this.shipX = getMeteorWrappedCoordinate(
            this.shipX + this.shipVx * deltaSeconds,
            METEOR_BOARD_WIDTH,
          );
          this.shipY = getMeteorWrappedCoordinate(
            this.shipY + this.shipVy * deltaSeconds,
            METEOR_BOARD_HEIGHT,
          );
          this.drawShip();
        }

        private drawShip() {
          const graphics = this.shipVisual;
          if (!graphics) return;
          const enginePulse = 5 + Math.sin(this.elapsedMs / 34) * 3;
          const angle = Math.atan2(this.shipVy, this.shipVx);
          graphics.clear();
          graphics.lineStyle(8, 0x57efff, 0.1);
          graphics.strokeTriangle(15, 0, -12, -10, -8, 0);
          graphics.strokeTriangle(15, 0, -8, 0, -12, 10);
          graphics.lineStyle(2, 0xd9fdff, 1);
          graphics.strokeTriangle(15, 0, -12, -10, -8, 0);
          graphics.strokeTriangle(15, 0, -8, 0, -12, 10);
          graphics.lineStyle(1.5, 0xff6ca8, 0.9);
          graphics.lineBetween(-7, 0, -15 - enginePulse, 0);
          graphics.lineStyle(1, 0x70f5ff, 0.7);
          graphics.strokeCircle(0, 0, 3);
          graphics
            .setPosition(this.shipX, this.shipY)
            .setRotation(angle)
            .setAlpha(
              this.elapsedMs < this.shipInvulnerableUntilMs &&
                  Math.floor(this.elapsedMs / 65) % 2 === 0
                ? 0.18
                : this.phase === "won"
                  ? 0
                  : 1,
            );
        }

        private resolveShipCollisions() {
          if (this.elapsedMs < this.shipInvulnerableUntilMs) return;
          const collision = this.meteors.find(
            (meteor) =>
              getMeteorWrappedDistance(meteor, {
                x: this.shipX,
                y: this.shipY,
              }) <=
              meteor.radius + 11,
          );
          if (!collision) return;
          this.removeMeteor(collision.id);
          this.shipLives -= 1;
          this.shipInvulnerableUntilMs = this.elapsedMs + 950;
          this.shipVx *= -0.7;
          this.shipVy *= -0.7;
          this.shipTargetVx = this.shipVx;
          this.shipTargetVy = this.shipVy;
          this.showMeteorBurst(this.shipX, this.shipY, 25, 0x68f5ff);
          retroAudio.play("meteor-hit", this.shipLives);
          this.cameras.main.shake(180, 0.009);
          if (this.shipLives <= 0) this.finish("won");
          else this.shipIntent = "HIT · EMERGENCY EVASION";
          this.publishHud();
        }

        private removeMeteor(id: number) {
          const meteor = this.meteors.find((candidate) => candidate.id === id);
          if (!meteor) return;
          meteor.visual.destroy();
          this.meteors = this.meteors.filter(
            (candidate) => candidate.id !== id,
          );
        }

        private drawReadyPreviews() {
          const activePrimaries = this.meteors.filter(
            (meteor) => meteor.primary,
          ).length;
          const hasCapacity =
            this.phase === "playing" &&
            activePrimaries < METEOR_PRIMARY_CAP &&
            this.meteors.length < METEOR_TOTAL_CAP;
          const readyIndices = hasCapacity
            ? getReadyMeteorLaunchIndices(
                this.elapsedMs,
                this.lastLaunchAtMs,
              )
            : [];
          if (
            readyIndices.length > this.lastReadyCount &&
            this.started
          ) {
            retroAudio.play("meteor-ready", readyIndices.length);
          }
          this.lastReadyCount = readyIndices.length;
          this.previewVisual.clear();
          if (readyIndices.length === 0) return;

          const pulse = 0.25 + (Math.sin(this.elapsedMs / 180) + 1) * 0.045;
          readyIndices.forEach((anchorIndex) => {
            const anchor = this.launchPoints[anchorIndex];
            if (!anchor) return;
            const draggingThis = this.drag?.anchorIndex === anchorIndex;
            this.previewVisual.fillStyle(
              draggingThis ? 0xff9bd0 : 0xbffcff,
              draggingThis ? Math.min(0.44, pulse + 0.13) : pulse,
            );
            this.previewVisual.beginPath();
            for (let index = 0; index < 9; index += 1) {
              const angle =
                (index / 9) * Math.PI * 2 + this.elapsedMs / 2_800;
              const radius =
                18 *
                (0.82 +
                  ((Math.sin(anchorIndex * 3.1 + index * 2.7) + 1) / 2) *
                    0.2);
              const x = anchor.x + Math.cos(angle) * radius;
              const y = anchor.y + Math.sin(angle) * radius;
              if (index === 0) this.previewVisual.moveTo(x, y);
              else this.previewVisual.lineTo(x, y);
            }
            this.previewVisual.closePath();
            this.previewVisual.fillPath();
            this.previewVisual.lineStyle(
              6,
              draggingThis ? 0xff73b9 : 0x7bf5ff,
              draggingThis ? 0.15 : 0.08,
            );
            this.previewVisual.strokePath();
            this.previewVisual.lineStyle(
              1.5,
              draggingThis ? 0xffc5e5 : 0xd9ffff,
              draggingThis ? 0.72 : 0.48,
            );
            this.previewVisual.strokePath();
            this.previewVisual.lineStyle(1, 0xffffff, 0.2);
            this.previewVisual.strokeCircle(
              anchor.x - 4,
              anchor.y - 3,
              3.5,
            );
          });
        }

        private drawAimGuide() {
          this.aimVisual.clear();
          if (!this.drag) return;
          const anchor = this.launchPoints[this.drag.anchorIndex];
          if (!anchor) return;
          const launch = getMeteorDragLaunch(anchor, {
            x: this.drag.pointerX,
            y: this.drag.pointerY,
          });
          const dragDistance = Math.min(
            METEOR_MAX_DRAG,
            Math.hypot(
              this.drag.pointerX - anchor.x,
              this.drag.pointerY - anchor.y,
            ),
          );
          const pointerAngle = Math.atan2(
            this.drag.pointerY - anchor.y,
            this.drag.pointerX - anchor.x,
          );
          const dragX = anchor.x + Math.cos(pointerAngle) * dragDistance;
          const dragY = anchor.y + Math.sin(pointerAngle) * dragDistance;
          this.aimVisual.lineStyle(2.5, 0xff70b9, 0.78);
          this.aimVisual.lineBetween(anchor.x, anchor.y, dragX, dragY);
          this.aimVisual.fillStyle(0xff8dc8, 0.92);
          this.aimVisual.fillCircle(dragX, dragY, 5);
          this.aimVisual.lineStyle(1, 0xffffff, 0.7);
          this.aimVisual.strokeCircle(dragX, dragY, 8);

          for (let step = 1; step <= 8; step += 1) {
            const seconds = step * 0.105;
            const x = getMeteorWrappedCoordinate(
              anchor.x + launch.vx * seconds,
              METEOR_BOARD_WIDTH,
            );
            const y = getMeteorWrappedCoordinate(
              anchor.y + launch.vy * seconds,
              METEOR_BOARD_HEIGHT,
            );
            this.aimVisual.fillStyle(0x7bf5ff, 0.88 - step * 0.075);
            this.aimVisual.fillCircle(x, y, Math.max(1.7, 4.5 - step * 0.3));
          }
        }

        private createStars() {
          const starColors = [
            0xf5fbff,
            0xc8e7ff,
            0xa7c8ff,
            0xfff1d6,
          ];
          this.stars = Array.from({ length: 148 }, (_, index) => ({
            brightness: 0.3 + ((index * 29) % 61) / 100,
            color: starColors[index % starColors.length] ?? 0xf5fbff,
            depth: 0.12 + ((index * 17) % 77) / 100,
            phase: ((index * 47) % 360) * (Math.PI / 180),
            radius:
              index % 23 === 0
                ? 1.45
                : 0.48 + ((index * 13) % 52) / 100,
            x: (index * 83 + 19) % METEOR_BOARD_WIDTH,
            y: (index * 137 + 47) % METEOR_BOARD_HEIGHT,
          }));
          this.starVisual = this.add.graphics().setDepth(2);
        }

        private updateStars(deltaSeconds: number) {
          this.starVisual.clear();
          for (const star of this.stars) {
            if (this.started) {
              star.x -= this.shipVx * deltaSeconds * star.depth * 0.065;
              star.y -= this.shipVy * deltaSeconds * star.depth * 0.065;
            }
            star.x = PhaserLib.Math.Wrap(star.x, 0, METEOR_BOARD_WIDTH);
            star.y = PhaserLib.Math.Wrap(star.y, 0, METEOR_BOARD_HEIGHT);
            const twinkle =
              0.82 +
              Math.sin(this.elapsedMs / 720 + star.phase) * 0.18;
            if (star.radius > 1.2) {
              this.starVisual.fillStyle(
                star.color,
                star.brightness * 0.08 * twinkle,
              );
              this.starVisual.fillCircle(star.x, star.y, star.radius * 3.4);
            }
            this.starVisual.fillStyle(
              star.color,
              star.brightness * twinkle,
            );
            this.starVisual.fillCircle(star.x, star.y, star.radius);
          }
        }

        private drawMeteorStage() {
          const stage = this.add.graphics().setDepth(1);
          for (let y = 0; y < METEOR_BOARD_HEIGHT; y += 4) {
            const ratio = y / METEOR_BOARD_HEIGHT;
            const red = Math.round(2 + ratio * 2);
            const green = Math.round(5 + ratio * 4);
            const blue = Math.round(15 + Math.sin(ratio * Math.PI) * 10);
            stage.fillStyle((red << 16) | (green << 8) | blue, 1);
            stage.fillRect(0, y, METEOR_BOARD_WIDTH, 4);
          }
          stage.fillStyle(0x17335b, 0.055);
          stage.fillEllipse(82, 142, 410, 205);
          stage.fillStyle(0x321b54, 0.045);
          stage.fillEllipse(438, 422, 390, 235);
          stage.fillStyle(0x0a1530, 0.24);
          stage.fillEllipse(265, 284, 610, 128);
        }

        private showMeteorBurst(
          x: number,
          y: number,
          size: number,
          color = 0xffbb72,
        ) {
          const burst = this.add.graphics().setDepth(34);
          burst.lineStyle(2, color, 0.92);
          burst.strokeCircle(0, 0, size * 0.7);
          for (let ray = 0; ray < 9; ray += 1) {
            const angle = (ray / 9) * Math.PI * 2;
            burst.lineBetween(
              Math.cos(angle) * size * 0.35,
              Math.sin(angle) * size * 0.35,
              Math.cos(angle) * size,
              Math.sin(angle) * size,
            );
          }
          burst.setPosition(x, y);
          this.tweens.add({
            alpha: 0,
            duration: 220,
            ease: "Quad.easeOut",
            onComplete: () => burst.destroy(),
            scale: 1.7,
            targets: burst,
          });
        }

        private updateReadouts() {
          const runElapsedMs = this.started
            ? this.elapsedMs - this.runStartAtMs
            : 0;
          const remainingSeconds = Math.max(
            0,
            (METEOR_RUN_DURATION_MS - runElapsedMs) / 1_000,
          );
          this.timerText.setText(
            this.started
              ? `WARP WINDOW · ${remainingSeconds.toFixed(1)}`
              : "WARP WINDOW · WAITING",
          );
          if (this.drag) return;
          const cooldowns = this.lastLaunchAtMs.map((lastLaunchAtMs) =>
            getMeteorCooldownRemainingMs(this.elapsedMs, lastLaunchAtMs),
          );
          const readyCount = cooldowns.filter(
            (cooldownMs) => cooldownMs === 0,
          ).length;
          const nextCooldownMs = Math.min(
            ...cooldowns.filter((cooldownMs) => cooldownMs > 0),
            Number.POSITIVE_INFINITY,
          );
          const hasCapacity =
            this.meteors.filter((meteor) => meteor.primary).length <
              METEOR_PRIMARY_CAP &&
            this.meteors.length < METEOR_TOTAL_CAP;
          this.stageText.setText(
            readyCount > 0 && hasCapacity
              ? `${readyCount} ETHEREAL LAUNCHER${readyCount === 1 ? "" : "S"} READY`
              : Number.isFinite(nextCooldownMs) && hasCapacity
                ? `NEXT RE-ENTRY IN ${(nextCooldownMs / 1_000).toFixed(1)} SEC`
                : "FIELD SATURATED · WAIT FOR SPACE",
          );
        }

        private finish(phase: Exclude<GamePhase, "playing">) {
          if (this.phase !== "playing") return;
          this.phase = phase;
          retroAudio.play(phase === "won" ? "win" : "loss");
          this.cameras.main.shake(phase === "won" ? 290 : 220, 0.009);
          if (phase === "lost") {
            this.cameras.main.flash(260, 105, 242, 255, false);
            this.shipIntent = "WARP COMPLETE";
          } else {
            this.shipIntent = "SHIP DESTROYED";
            this.showMeteorBurst(this.shipX, this.shipY, 42, 0x68f5ff);
            this.drawShip();
            this.time.delayedCall(1_100, () => {
              if (!disposed) startNextArcadeScene(this, "meteor");
            });
          }
          this.publishHud();
        }

        private publishHud() {
          if (disposed) return;
          const runElapsedMs = this.started
            ? this.elapsedMs - this.runStartAtMs
            : 0;
          const launcherCooldowns = this.lastLaunchAtMs.map(
            (lastLaunchAtMs) =>
              getMeteorCooldownRemainingMs(
                this.elapsedMs,
                lastLaunchAtMs,
              ),
          );
          const nextLauncherCooldownMs = Math.min(
            ...launcherCooldowns.filter((cooldownMs) => cooldownMs > 0),
            Number.POSITIVE_INFINITY,
          );
          setHud({
            activeColumn: 0,
            activeShots: this.meteors.length,
            availableColumns: [],
            columnCooldowns: [],
            climbAimDegrees: 0,
            climbCooldownMs: 0,
            climbControlStage: "aim",
            climbNpcLives: 0,
            climbPowerRatio: 0,
            climbProgress: 0,
            climbProjectiles: 0,
            defenderLives: 0,
            jailed: 0,
            mode: "meteor",
            meteorAngleDegrees: Math.round(this.lastAim.angleDegrees),
            meteorCooldownMs: Number.isFinite(nextLauncherCooldownMs)
              ? nextLauncherCooldownMs
              : 0,
            meteorDragActive: this.drag !== null,
            meteorFragments: this.meteors.filter(
              (meteor) => !meteor.primary,
            ).length,
            meteorReadyCount: launcherCooldowns.filter(
              (cooldownMs) => cooldownMs === 0,
            ).length,
            meteorSpeed: Math.round(this.lastAim.speed),
            muted: retroAudio.muted,
            phase: this.phase,
            powerRatio: getMeteorRunProgress(runElapsedMs),
            powered: this.started,
            remaining: this.shipLives,
            roadCheckpointProgress: 0,
            roadCheckpoints: 0,
            roadCrashed: false,
            roadCurrentCurve: 0,
            roadDistanceM: 0,
            roadNextCurve: 0,
            roadSpeedKph: 0,
            roadTimeMs: Math.max(0, METEOR_RUN_DURATION_MS - runElapsedMs),
            roadTrafficCooldowns: [],
            roadTrafficCount: 0,
            selectedGhost: 0,
            sequences: [[this.shipIntent], [], [], []],
            shotLimit: METEOR_PRIMARY_CAP,
            total: METEOR_SHIP_STARTING_LIVES,
            victoryMarch: false,
          });
        }
      }

      const initialLevel = getRequestedLevel(window.location.search);
      const initialBoardWidth =
        initialLevel === "brawl" ? BRAWL_BOARD_WIDTH : BOARD_WIDTH;
      const initialBoardHeight =
        initialLevel === "brawl" ? BRAWL_BOARD_HEIGHT : BOARD_HEIGHT;
      const scenesByLevel = {
        invaders: InvaderShiftScene,
        meteor: MeteorShiftScene,
        maze: GhostShiftScene,
        cross: CrossShiftScene,
        climb: ClimbShiftScene,
        road: RoadShiftScene,
        brawl: BrawlShiftScene,
      };
      const initialScene = scenesByLevel[initialLevel];
      const chronologicalScenes = ARCADE_LEVEL_ORDER.map(
        (level) => scenesByLevel[level],
      );

      game = new PhaserLib.Game({
        type: PhaserLib.AUTO,
        parent: gameContainerRef.current,
        width: initialBoardWidth,
        height: initialBoardHeight,
        backgroundColor: "#02030b",
        render: {
          antialias: true,
          roundPixels: true,
        },
        scale: {
          mode: PhaserLib.Scale.FIT,
          autoCenter: PhaserLib.Scale.CENTER_BOTH,
          width: initialBoardWidth,
          height: initialBoardHeight,
        },
        scene: [
          initialScene,
          ...chronologicalScenes.filter((scene) => scene !== initialScene),
        ],
      });
    }

    void bootGame();

    return () => {
      disposed = true;
      brawlControlsRef.current = null;
      climbActionRef.current = null;
      clearSequenceRef.current = null;
      fireActiveColumnRef.current = null;
      fireColumnRef.current = null;
      issueCommandRef.current = null;
      restartRef.current = null;
      selectGhostRef.current = null;
      selectInvaderColumnRef.current = null;
      setRoadCurveRef.current = null;
      soundToggleRef.current = null;
      spawnCrossHazardRef.current = null;
      spawnRoadTrafficRef.current = null;
      game?.destroy(true);
      retroAudio.close();
    };
  }, []);

  const isBrawlWave = hud.mode === "brawl";
  const isMeteorWave = hud.mode === "meteor";
  const isCrossWave = hud.mode === "cross";
  const isClimbWave = hud.mode === "climb";
  const isInvaderWave = hud.mode === "invaders";
  const isRoadWave = hud.mode === "road";
  const waveNumber = getArcadeWaveNumber(hud.mode);
  const waveLabel = waveNumber.toString().padStart(2, "0");
  const originalReleaseYear = ARCADE_ORIGINAL_RELEASE_YEAR[hud.mode];
  const completedWaveKicker = `WAVE ${waveLabel} COMPLETE`;
  const progress = isBrawlWave
    ? (hud.brawlProgress ?? 0)
    : isMeteorWave
    ? hud.powerRatio
    : isCrossWave
    ? hud.powerRatio
    : isClimbWave
    ? hud.climbProgress
    : isRoadWave
      ? hud.roadCheckpointProgress
      : hud.total > 0
        ? hud.remaining / hud.total
        : 1;
  const brawlSlots = hud.brawlSlots ?? [];
  const brawlSelectedSlot = hud.brawlSelectedSlot ?? -1;
  const selectedBrawler = brawlSlots[brawlSelectedSlot];
  const brawlBossActive = (hud.brawlBossHealth ?? 0) > 0;
  const brawlHeroHealthRatio = Math.max(
    0,
    Math.min(1, (hud.brawlHeroHealth ?? 0) / BRAWL_HERO_MAX_HEALTH),
  );
  const activeGhost = ghostStarts[hud.selectedGhost] ?? ghostStarts[0];
  const activeSequence = hud.sequences[hud.selectedGhost] ?? [];
  const activeSequenceLabel =
    activeSequence.length > 0 ? activeSequence.join(" ") : "—";
  const hasAlienShotSlot = hud.activeShots < hud.shotLimit;
  const canFireColumn = (column: number) =>
    isInvaderWave &&
    hud.phase === "playing" &&
    hasAlienShotSlot &&
    Boolean(hud.availableColumns[column]) &&
    (hud.columnCooldowns[column] ?? 0) === 0;
  const activeColumnLabel =
    INVADER_COLUMN_LABELS[hud.activeColumn] ?? INVADER_COLUMN_LABELS[0];
  const canFireActiveColumn = canFireColumn(hud.activeColumn);
  const hasCrossHazardSlot = hud.activeShots < CROSS_MAX_HAZARDS;
  const canDeployCrossHazard = (lane: number) =>
    isCrossWave &&
    hud.phase === "playing" &&
    hasCrossHazardSlot &&
    Boolean(hud.availableColumns[lane]) &&
    (hud.columnCooldowns[lane] ?? 0) === 0;
  const crossIntent = hud.sequences[0]?.[0] ?? "PRESS A LANE TO START";
  const meteorIntent =
    hud.sequences[0]?.[0] ?? "DRAG A GHOST METEOR TO START";
  const meteorCooldownSeconds = ((hud.meteorCooldownMs ?? 0) / 1_000).toFixed(
    1,
  );
  const meteorStatusLabel = hud.meteorDragActive
    ? "ETHEREAL AIM · RELEASE"
    : (hud.meteorReadyCount ?? 0) > 0
      ? `${hud.meteorReadyCount ?? 0} / ${METEOR_LAUNCHER_COUNT} LAUNCHERS READY`
      : (hud.meteorCooldownMs ?? 0) > 0
      ? `RE-ENTRY ${meteorCooldownSeconds} SEC`
      : "FIELD SATURATED";
  const hasRoadTrafficSlot = hud.roadTrafficCount < ROAD_MAX_TRAFFIC;
  const canDeployRoadTraffic = (lane: number) =>
    isRoadWave &&
    hud.phase === "playing" &&
    hasRoadTrafficSlot &&
    (hud.roadTrafficCooldowns[lane] ?? 0) === 0;
  const roadDistanceKm = (hud.roadDistanceM / 1_000).toFixed(2);
  const roadTimeSeconds = (hud.roadTimeMs / 1_000).toFixed(1);
  const roadNextCurveLabel = getRoadCurveLabel(hud.roadNextCurve);
  const climbStageLabel =
    hud.climbControlStage === "power"
      ? "RELEASE TO THROW"
      : hud.climbControlStage === "ready"
        ? hud.climbCooldownMs > 0
          ? "RELOADING · NO BARREL"
          : "WAIT FOR A SLOT"
        : "DRAG BACK TO AIM";
  const climbActionLabel = climbStageLabel;
  const beginClimbGesture = (
    event: ReactPointerEvent<HTMLButtonElement>,
  ) => {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    climbActionRef.current?.({
      type: "start",
      x: event.clientX,
      y: event.clientY,
    });
  };
  const moveClimbGesture = (
    event: ReactPointerEvent<HTMLButtonElement>,
  ) => {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
    event.preventDefault();
    climbActionRef.current?.({
      type: "move",
      x: event.clientX,
      y: event.clientY,
    });
  };
  const releaseClimbGesture = (
    event: ReactPointerEvent<HTMLButtonElement>,
  ) => {
    event.preventDefault();
    climbActionRef.current?.({
      type: "end",
      x: event.clientX,
      y: event.clientY,
    });
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };
  const cancelClimbGesture = (
    event: ReactPointerEvent<HTMLButtonElement>,
  ) => {
    event.preventDefault();
    climbActionRef.current?.({
      type: "cancel",
      x: event.clientX,
      y: event.clientY,
    });
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };
  const beginBrawlDirection = (
    direction: BrawlDirection,
    event: ReactPointerEvent<HTMLButtonElement>,
  ) => {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    brawlControlsRef.current?.direction(direction, true);
  };
  const endBrawlDirection = (
    direction: BrawlDirection,
    event: ReactPointerEvent<HTMLButtonElement>,
  ) => {
    event.preventDefault();
    brawlControlsRef.current?.direction(direction, false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const resultCopy = isBrawlWave
    ? hud.phase === "won"
      ? {
          action: "PLAY AGAIN",
          body: "Your gang took all three courier lives before the autonomous fighter could escape the district.",
          kicker: "STREET HELD",
          title: "COURIER DOWN",
        }
      : {
          action: "RETRY FIGHT",
          body: "The autonomous courier survived every ambush, defeated King Vex and broke through the final block.",
          kicker: "DISTRICT CLEARED",
          title: "COURIER ESCAPED",
        }
    : isMeteorWave
    ? hud.phase === "won"
      ? {
          action: null,
          body: "Your solid meteors shattered the autonomous ship. Maze control is coming online.",
          kicker: completedWaveKicker,
          title: "SHIP SHATTERED",
        }
      : {
          action: "RETRY WAVE",
          body: "The autonomous ship read the field, shot through the fragments and reached its warp window.",
          kicker: "WARP COMPLETE",
          title: "SHIP ESCAPED",
        }
    : isCrossWave
    ? hud.phase === "won"
      ? {
          action: null,
          body: "Your lane hazards stopped the autonomous hopper. Tower control is coming online.",
          kicker: completedWaveKicker,
          title: "FROG STOPPED",
        }
      : {
          action: "RETRY WAVE",
          body: "The autonomous hopper read the traffic, rode the river and filled every home.",
          kicker: "ALL FIVE HOMES FILLED",
          title: "CROSSING COMPLETE",
        }
    : isClimbWave
    ? hud.phase === "won"
      ? {
          action: null,
          body: "Three clean hits stopped the autonomous climber. Road control is coming online.",
          kicker: completedWaveKicker,
          title: "CLIMBER DOWN",
        }
      : {
          action: "RETRY WAVE",
          body: "The autonomous climber reached the top and caught the gorilla.",
          kicker: "TOP REACHED",
          title: "GORILLA CAUGHT",
        }
    : isRoadWave
    ? {
        action: null,
        body: `The autonomous driver cleared ${hud.roadCheckpoints} checkpoint${hud.roadCheckpoints === 1 ? "" : "s"} and covered ${roadDistanceKm} km. Street combat is coming online.`,
        kicker: completedWaveKicker,
        title: "RUN COMPLETE",
      }
    : isInvaderWave
      ? hud.phase === "won"
        ? {
            action: null,
            body: "The formation reached Earth. Meteor control is coming online.",
            kicker: completedWaveKicker,
            title: "LANDING COMPLETE",
          }
        : {
            action: "RETRY WAVE",
            body: "The automated defender cleared the formation before the invasion could break through.",
            kicker: "INVASION REPELLED",
            title: "FORMATION LOST",
          }
      : hud.phase === "won"
        ? {
            action: null,
            body: `You caught PAC-AI with ${hud.remaining} pellets left. Crossing control is coming online.`,
            kicker: completedWaveKicker,
            title: "CAUGHT!",
          }
        : {
            action: "PLAY AGAIN",
            body: "PAC-AI ate the final pellet. The ghosts lose this run.",
            kicker: "HUNT OVER",
            title: "PAC-AI ESCAPED",
          };

  return (
    <main className="game-page" data-wave={hud.mode}>
      <div className="ambient-grid" aria-hidden="true" />

      <header className="hero">
        <div className="hero-copy">
          <p className="eyebrow">
            REVERSE ARCADE · WAVE {waveLabel} · {originalReleaseYear}
          </p>
          <h1>
            {isBrawlWave ? "BRAWL" : isMeteorWave ? "METEOR" : isCrossWave ? "CROSS" : isClimbWave ? "GORILLA" : isRoadWave ? "ROAD" : isInvaderWave ? "ALIEN" : "GHOST"}{" "}
            <span>SHIFT</span>
          </h1>
          <p className="tagline">
            {isBrawlWave
              ? "The courier fights forward. You control the next body in the mob."
              : isMeteorWave
              ? "The ship reads the field. You shape every collision."
              : isCrossWave
              ? "The hopper chooses the route. You weaponize every lane."
              : isClimbWave
              ? "Pull back, aim and release. Stop the autonomous climber."
              : isRoadWave
              ? "The driver races the clock. You build the roadblocks."
              : isInvaderWave
              ? "The formation moves itself. You control the fire."
              : "Catch PAC-AI. Crossing control comes next."}
          </p>
        </div>
        {isBrawlWave ? (
          <div className="brawl-hero-mark" aria-label="Street gang surrounding the autonomous courier">
            <span className="brawl-mark-fighter brawl-mark-striker" aria-hidden="true" />
            <span className="brawl-mark-fighter brawl-mark-hero" aria-hidden="true" />
            <span className="brawl-mark-fighter brawl-mark-boss" aria-hidden="true" />
            <small>{hud.brawlHeroLives ?? 0} LIVES · BLOCK {hud.brawlEncounter ?? 1}</small>
          </div>
        ) : isMeteorWave ? (
          <div className="meteor-hero-mark" aria-label="Vector ship evading a fragmented meteor field">
            <span className="meteor-mark-orbit" />
            <span className="meteor-mark-rock" aria-hidden="true" />
            <span className="meteor-mark-ship" aria-hidden="true" />
            <small>{hud.remaining} HULL · {Math.round(progress * 100)}% WARP</small>
          </div>
        ) : isCrossWave ? (
          <div className="cross-hero-mark" aria-label="Autonomous hopper crossing traffic and water">
            <span className="cross-mark-river" />
            <span className="cross-mark-road" />
            <span className="cross-mark-frog" aria-hidden="true" />
            <span className="cross-mark-car" aria-hidden="true" />
            <small>{hud.remaining} LIVES · {hud.roadCheckpoints}/{CROSS_GOALS_TO_WIN} HOMES</small>
          </div>
        ) : isClimbWave ? (
          <div className="climb-hero-mark" aria-label="Gorilla guarding the tower">
            <span className="climb-girder-mark" />
            <span className="climb-ape-mark" aria-hidden="true" />
            <small>{hud.climbNpcLives} HITS LEFT</small>
          </div>
        ) : isRoadWave ? (
          <div className="road-hero-mark" aria-label="Autonomous red roadster">
            <span className="road-sunset" />
            <span className="road-car-mark">
              <i />
              <b />
            </span>
            <small>{Math.round(hud.roadSpeedKph)} KM/H</small>
          </div>
        ) : isInvaderWave ? (
          <div className="alien-squad" aria-label="Ten alien firing columns">
            {INVADER_COLUMN_LABELS.map((label, column) => (
              <span
                className="mini-alien"
                data-alive={hud.availableColumns[column]}
                key={label}
              >
                <b>{label}</b>
              </span>
            ))}
          </div>
        ) : (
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
        )}
      </header>

      <section
        className="arcade-layout"
        aria-label={
          isBrawlWave
            ? "Brawl Shift"
            : isMeteorWave
            ? "Meteor Shift"
            : isCrossWave
            ? "Cross Shift"
            : isClimbWave
            ? "Gorilla Shift"
            : isRoadWave
              ? "Road Shift"
              : isInvaderWave
                ? "Alien Shift"
                : "Ghost Shift"
        }
      >
        <div className="cabinet">
          <div className="cabinet-topbar">
            <div className="hud-block">
              <span className="hud-label">
                {isBrawlWave
                  ? "COURIER"
                  : isMeteorWave
                  ? "WARP"
                  : isCrossWave
                  ? "HOPPER"
                  : isClimbWave
                  ? "CLIMBER"
                  : isRoadWave
                    ? "DISTANCE"
                    : isInvaderWave
                      ? "ALIENS"
                      : "PELLETS"}
              </span>
              {isBrawlWave ? (
                <strong>
                  {Math.round(brawlHeroHealthRatio * 100)}
                  <small>% · {hud.brawlHeroLives ?? 0} LIVES</small>
                </strong>
              ) : isMeteorWave ? (
                <strong>
                  {Math.round(progress * 100)}
                  <small>% · {hud.remaining} HULL</small>
                </strong>
              ) : isCrossWave ? (
                <strong>
                  {Math.round(progress * 100)}
                  <small>% · {hud.remaining} LIVES</small>
                </strong>
              ) : isClimbWave ? (
                <strong>
                  {Math.round(hud.climbProgress * 100)}
                  <small>% · {hud.climbNpcLives} LIVES</small>
                </strong>
              ) : isRoadWave ? (
                <strong>
                  {roadDistanceKm}<small> KM · CP {hud.roadCheckpoints}</small>
                </strong>
              ) : (
                <strong>
                  {hud.remaining.toString().padStart(3, "0")}
                  <small> / {hud.total.toString().padStart(3, "0")}</small>
                </strong>
              )}
            </div>
            <div className="status-stack">
              <div
                className="live-status"
                data-phase={hud.phase}
                data-powered={hud.powered}
                data-victory-march={hud.victoryMarch}
                data-stage={isClimbWave ? hud.climbControlStage : undefined}
                style={
                  {
                    "--power-ratio": isClimbWave
                      ? hud.climbPowerRatio
                      : hud.powerRatio,
                  } as React.CSSProperties
                }
              >
                <span />
                {hud.phase === "playing"
                  ? isBrawlWave
                    ? brawlBossActive
                      ? "FINAL BOSS"
                      : (hud.brawlActiveCount ?? 0) > 0
                        ? `${hud.brawlActiveCount ?? 0} GANG ACTIVE`
                        : "COURIER ADVANCING"
                    : isMeteorWave
                    ? !hud.powered
                      ? "DRAG TO START"
                      : meteorStatusLabel
                    : isCrossWave
                    ? !hud.powered
                      ? "PRESS 1–9 TO START"
                      : hasCrossHazardSlot
                      ? "LANES ARMED"
                      : `${CROSS_MAX_HAZARDS} HAZARDS LIVE`
                    : isClimbWave
                    ? climbStageLabel
                    : isRoadWave
                    ? hud.roadCrashed
                      ? "CRASHED"
                      : `${Math.round(hud.roadSpeedKph)} KM/H`
                    : isInvaderWave
                    ? hud.victoryMarch
                      ? "VICTORY MARCH"
                      : hasAlienShotSlot
                        ? "INVADING"
                        : `${hud.shotLimit} SHOTS LIVE`
                    : hud.powered
                      ? "POWER MODE"
                      : "IN PLAY"
                  : isBrawlWave
                    ? hud.phase === "won"
                      ? "COURIER DOWN"
                      : "DISTRICT CLEARED"
                    : isMeteorWave
                    ? hud.phase === "won"
                      ? "SHIP SHATTERED"
                      : "WARP COMPLETE"
                    : isCrossWave
                    ? hud.phase === "won"
                      ? "FROG STOPPED"
                      : "HOMES FILLED"
                    : isClimbWave
                    ? hud.phase === "won"
                      ? "CLIMBER DOWN"
                      : "GORILLA CAUGHT"
                    : isRoadWave
                    ? hud.phase === "won"
                      ? "RUN COMPLETE"
                      : "TIME OUT"
                    : hud.phase === "won"
                    ? isInvaderWave
                      ? "LANDED"
                      : "CAUGHT"
                    : isInvaderWave
                      ? "REPELLED"
                      : "ESCAPED"}
              </div>
              {isBrawlWave && (
                <div
                  className="brawl-lives"
                  aria-label={`Courier lives remaining: ${hud.brawlHeroLives ?? 0}`}
                >
                  {Array.from(
                    { length: BRAWL_HERO_STARTING_LIVES },
                    (_, index) => (
                      <span
                        aria-hidden="true"
                        data-active={index < (hud.brawlHeroLives ?? 0)}
                        key={index}
                      />
                    ),
                  )}
                </div>
              )}
              {isInvaderWave && (
                <div
                  className="defender-lives"
                  aria-label={`Defender lives remaining: ${hud.defenderLives}`}
                >
                  {Array.from(
                    { length: DEFENDER_STARTING_LIVES },
                    (_, index) => (
                      <span
                        aria-hidden="true"
                        data-active={index < hud.defenderLives}
                        key={index}
                      />
                    ),
                  )}
                </div>
              )}
              {isClimbWave && (
                <div
                  className="climb-lives"
                  aria-label={`Climber lives remaining: ${hud.climbNpcLives}`}
                >
                  {Array.from(
                    { length: CLIMB_NPC_STARTING_LIVES },
                    (_, index) => (
                      <span
                        aria-hidden="true"
                        data-active={index < hud.climbNpcLives}
                        key={index}
                      />
                    ),
                  )}
                </div>
              )}
              {isCrossWave && (
                <div
                  className="cross-lives"
                  aria-label={`Hopper lives remaining: ${hud.remaining}`}
                >
                  {Array.from(
                    { length: CROSS_FROG_STARTING_LIVES },
                    (_, index) => (
                      <span
                        aria-hidden="true"
                        data-active={index < hud.remaining}
                        key={index}
                      />
                    ),
                  )}
                </div>
              )}
              {isMeteorWave && (
                <div
                  className="meteor-lives"
                  aria-label={`Ship hull remaining: ${hud.remaining}`}
                >
                  {Array.from(
                    { length: METEOR_SHIP_STARTING_LIVES },
                    (_, index) => (
                      <span
                        aria-hidden="true"
                        data-active={index < hud.remaining}
                        key={index}
                      />
                    ),
                  )}
                </div>
              )}
            </div>
            <div className="hud-block align-right">
              <span className="hud-label">
                {isBrawlWave
                  ? brawlBossActive
                    ? "KING VEX"
                    : "GANG"
                  : isMeteorWave
                  ? "FIELD"
                  : isCrossWave
                  ? "HAZARDS"
                  : isClimbWave
                  ? "DRUMS"
                  : isRoadWave
                    ? "TIME"
                    : isInvaderWave
                      ? "SHOTS"
                      : "IN HOUSE"}
              </span>
              <strong>
                {isBrawlWave
                  ? brawlBossActive
                    ? `${hud.brawlBossHealth ?? 0} / ${hud.brawlBossMaxHealth ?? BRAWL_BOSS_MAX_HEALTH}`
                    : `${hud.brawlActiveCount ?? 0} / ${BRAWL_MAX_ENEMIES}`
                  : isMeteorWave
                  ? `${hud.activeShots} · ${hud.meteorFragments ?? 0} FRAG`
                  : isCrossWave
                  ? `${hud.activeShots} / ${CROSS_MAX_HAZARDS}`
                  : isClimbWave
                  ? `${hud.climbProjectiles} / ${CLIMB_PROJECTILE_CAP}`
                  : isRoadWave
                  ? `${roadTimeSeconds} SEC`
                  : isInvaderWave
                  ? `${hud.activeShots} / ${hud.shotLimit}`
                  : `${hud.jailed} / 4`}
              </strong>
            </div>
          </div>

          <div className="board-frame">
            <div
              ref={gameContainerRef}
              className="game-canvas"
              role="img"
              aria-label={
                isBrawlWave
                  ? "Reverse scrolling street brawler. Control one gang fighter at a time with movement, contextual attack and jump while an autonomous courier evaluates and fights through each ambush."
                  : isMeteorWave
                  ? "Reverse vector meteor game on a wraparound field. Drag one of three ethereal launchers forward from the border; it stays intangible while aiming and becomes a solid meteor on release while an autonomous ship dodges and fires only from its nose."
                  : isCrossWave
                  ? "Reverse crossing game. Deploy hazards in nine numbered road and river lanes while an autonomous hopper predicts traffic and searches for safe homes."
                  : isClimbWave
                  ? "Reverse tower climb. Press and drag backward to choose the opposite throw angle and power, then release while the autonomous climber races toward the gorilla."
                  : isRoadWave
                  ? "Endless procedural highway. Shape the next curve and deploy traffic while an autonomous roadster races the checkpoint clock."
                  : isInvaderWave
                  ? "Reverse alien invasion. Fire from columns one through nine and zero while the formation moves automatically."
                  : "Game maze. Select a ghost and extend its sequence with the arrow keys or touch controls."
              }
            />

            {hud.phase === "playing" &&
              (isBrawlWave ? (
                <div
                  className="mobile-controls brawl-mobile-controls"
                  aria-label="Gang fighter touch controls"
                >
                  <div
                    className="touch-cluster touch-dpad brawl-touch-dpad"
                    role="group"
                    aria-label="Move selected gang fighter"
                  >
                    {touchDirections.map(({ direction, symbol }) => (
                      <button
                        key={direction}
                        className={`touch-button touch-${direction}`}
                        disabled={brawlSelectedSlot < 0}
                        onPointerCancel={(event) =>
                          endBrawlDirection(direction, event)
                        }
                        onPointerDown={(event) =>
                          beginBrawlDirection(direction, event)
                        }
                        onPointerUp={(event) =>
                          endBrawlDirection(direction, event)
                        }
                        type="button"
                        aria-label={`Move fighter ${direction}`}
                      >
                        <span aria-hidden="true">{symbol}</span>
                      </button>
                    ))}
                    <button
                      className="touch-button touch-clear brawl-cycle-touch"
                      disabled={(hud.brawlActiveCount ?? 0) < 2}
                      onClick={() => brawlControlsRef.current?.cycle(1)}
                      type="button"
                      aria-label="Select next active gang fighter"
                    >
                      {brawlSelectedSlot >= 0 ? brawlSelectedSlot + 1 : "·"}
                    </button>
                  </div>

                  <div className="brawl-touch-console">
                    <div
                      className="brawl-touch-actions"
                      role="group"
                      aria-label="Fighter actions"
                    >
                      <button
                        disabled={brawlSelectedSlot < 0}
                        onPointerDown={(event) => {
                          event.preventDefault();
                          brawlControlsRef.current?.attack();
                        }}
                        type="button"
                      >
                        <b>A</b>
                        <small>ATTACK</small>
                      </button>
                      <button
                        disabled={brawlSelectedSlot < 0}
                        onPointerDown={(event) => {
                          event.preventDefault();
                          brawlControlsRef.current?.jump();
                        }}
                        type="button"
                      >
                        <b>B</b>
                        <small>JUMP</small>
                      </button>
                    </div>
                    <div
                      className="brawl-touch-slots"
                      role="group"
                      aria-label="Select an active gang fighter"
                    >
                      {brawlSlots.map((slot, index) => (
                        <button
                          aria-label={
                            slot.active
                              ? `Select fighter ${index + 1}, ${slot.name.toLowerCase()}`
                              : `Fighter slot ${index + 1} is empty`
                          }
                          aria-pressed={brawlSelectedSlot === index}
                          data-active={slot.active}
                          data-selected={brawlSelectedSlot === index}
                          disabled={!slot.active}
                          key={index}
                          onClick={() => brawlControlsRef.current?.select(index)}
                          style={{ "--fighter-color": slot.color } as React.CSSProperties}
                          type="button"
                        >
                          {index + 1}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : isMeteorWave ? null : isCrossWave ? (
                <div
                  className="mobile-controls cross-mobile-controls"
                  aria-label="Deploy hazards by lane"
                >
                  {CROSS_LANES.map((lane) => (
                    <button
                      className="cross-lane-touch"
                      data-cooling={(hud.columnCooldowns[lane.id] ?? 0) > 0}
                      disabled={!canDeployCrossHazard(lane.id)}
                      key={lane.id}
                      onClick={() => spawnCrossHazardRef.current?.(lane.id)}
                      style={
                        {
                          "--cooldown": hud.columnCooldowns[lane.id] ?? 0,
                          top: `${(lane.y / BOARD_HEIGHT) * 100}%`,
                        } as React.CSSProperties
                      }
                      type="button"
                      aria-label={`Deploy ${lane.hazardKind} in ${lane.label.toLowerCase()}`}
                    >
                      <span>{lane.id + 1}</span>
                      <i aria-hidden="true" />
                    </button>
                  ))}
                </div>
              ) : isClimbWave ? (
                <div
                  className="mobile-controls climb-mobile-controls"
                  aria-label="Gorilla drag control"
                >
                  <button
                    className="climb-touch-button"
                    data-stage={hud.climbControlStage}
                    disabled={hud.climbControlStage === "ready"}
                    onContextMenu={(event) => event.preventDefault()}
                    onPointerCancel={cancelClimbGesture}
                    onPointerDown={beginClimbGesture}
                    onPointerMove={moveClimbGesture}
                    onPointerUp={releaseClimbGesture}
                    type="button"
                    aria-label={
                      hud.climbControlStage === "power"
                        ? "Release to throw the barrel"
                        : hud.climbControlStage === "ready"
                          ? hud.climbCooldownMs > 0
                            ? "Barrel throw cooling down"
                            : "Five barrels are live; wait for a free slot"
                          : "Press and drag backward to aim and set power"
                    }
                  >
                    <small>PRESS · PULL BACK · RELEASE</small>
                    <strong>{climbActionLabel}</strong>
                  </button>
                </div>
              ) : isRoadWave ? (
                <div
                  className="mobile-controls road-mobile-controls"
                  aria-label="Road and traffic controls"
                >
                  <div
                    className="road-touch-cluster road-curve-touch"
                    role="group"
                    aria-label="Shape the next road curve"
                  >
                    {[
                      { direction: -1 as const, label: "←", name: "Add left curve" },
                      { direction: 0 as const, label: "↑", name: "Set next road segment straight" },
                      { direction: 1 as const, label: "→", name: "Add right curve" },
                    ].map((control) => (
                      <button
                        key={control.direction}
                        className="road-touch-button road-curve-button"
                        type="button"
                        onClick={() => setRoadCurveRef.current?.(control.direction)}
                        aria-label={control.name}
                      >
                        {control.label}
                      </button>
                    ))}
                  </div>
                  <div
                    className="road-touch-cluster road-traffic-touch"
                    role="group"
                    aria-label="Deploy traffic by lane"
                  >
                    {Array.from({ length: ROAD_LANES }, (_, lane) => (
                      <button
                        key={lane}
                        className="road-touch-button road-lane-button"
                        data-cooling={(hud.roadTrafficCooldowns[lane] ?? 0) > 0}
                        disabled={!canDeployRoadTraffic(lane)}
                        onClick={() => spawnRoadTrafficRef.current?.(lane)}
                        style={
                          {
                            "--cooldown": hud.roadTrafficCooldowns[lane] ?? 0,
                          } as React.CSSProperties
                        }
                        type="button"
                        aria-label={`Deploy traffic in lane ${lane + 1}`}
                      >
                        <span>{lane + 1}</span>
                        <i aria-hidden="true" />
                      </button>
                    ))}
                  </div>
                </div>
              ) : isInvaderWave ? (
                <div
                  className="mobile-controls invader-mobile-controls"
                  aria-label="Alien column fire controls"
                >
                  <div className="invader-touch-stack">
                    <div
                      className="invader-active-controls"
                      role="group"
                      aria-label="Select and fire the active alien column"
                    >
                      <button
                        className="active-column-button"
                        onClick={() => selectInvaderColumnRef.current?.(-1)}
                        type="button"
                        aria-label="Select previous living alien column"
                      >
                        ←
                      </button>
                      <button
                        className="active-column-button active-column-fire"
                        disabled={!canFireActiveColumn}
                        onClick={() => fireActiveColumnRef.current?.()}
                        type="button"
                        aria-label={`Fire from active alien column ${activeColumnLabel}`}
                      >
                        FIRE {activeColumnLabel}
                      </button>
                      <button
                        className="active-column-button"
                        onClick={() => selectInvaderColumnRef.current?.(1)}
                        type="button"
                        aria-label="Select next living alien column"
                      >
                        →
                      </button>
                    </div>
                    <div className="invader-column-controls" role="group">
                      {INVADER_COLUMN_LABELS.map((label, column) => (
                        <button
                          className="column-fire-button"
                          data-cooling={
                            (hud.columnCooldowns[column] ?? 0) > 0
                          }
                          data-selected={hud.activeColumn === column}
                          disabled={!canFireColumn(column)}
                          key={label}
                          onClick={() => fireColumnRef.current?.(column)}
                          style={
                            {
                              "--cooldown":
                                hud.columnCooldowns[column] ?? 0,
                            } as React.CSSProperties
                          }
                          type="button"
                          aria-label={`Fire from alien column ${label} without changing selection`}
                        >
                          <span>{label}</span>
                          <i aria-hidden="true" />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="mobile-controls" aria-label="Touch controls">
                  <div
                    className="touch-cluster touch-dpad"
                    role="group"
                    aria-label="Direction pad"
                  >
                    {touchDirections.map(({ direction, symbol }) => (
                      <button
                        key={direction}
                        className={`touch-button touch-${direction}`}
                        type="button"
                        disabled={hud.total === 0}
                        onClick={() => issueCommandRef.current?.(direction)}
                        aria-label={`Queue ${direction} for ${activeGhost.name.toLowerCase()} ghost`}
                      >
                        <span aria-hidden="true">{symbol}</span>
                      </button>
                    ))}
                    <button
                      className="touch-button touch-clear"
                      type="button"
                      disabled={hud.total === 0}
                      onClick={() => clearSequenceRef.current?.()}
                      aria-label={`Clear ${activeGhost.name.toLowerCase()} ghost sequence`}
                      title="Clear sequence"
                    >
                      <span aria-hidden="true">×</span>
                    </button>
                  </div>

                  <div
                    className="touch-cluster touch-ghosts"
                    role="group"
                    aria-label="Select a ghost"
                  >
                    {ghostStarts.map((ghost, index) => (
                      <button
                        key={ghost.name}
                        className="touch-button touch-ghost"
                        type="button"
                        disabled={hud.total === 0}
                        data-selected={hud.selectedGhost === index}
                        onClick={() => selectGhostRef.current?.(index)}
                        aria-label={`Select ${ghost.name.toLowerCase()} ghost`}
                        aria-pressed={hud.selectedGhost === index}
                        style={
                          {
                            "--ghost-color": ghost.cssColor,
                          } as React.CSSProperties
                        }
                      >
                        <i aria-hidden="true" />
                        <span>{ghost.slot}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ))}

            {hud.phase !== "playing" && (
              <div className="result-overlay" role="dialog" aria-live="assertive">
                <span className="result-kicker">{resultCopy.kicker}</span>
                <h2>{resultCopy.title}</h2>
                <p>{resultCopy.body}</p>
                {resultCopy.action ? (
                  <button type="button" onClick={() => restartRef.current?.()}>
                    {resultCopy.action}
                  </button>
                ) : (
                  <span className="next-wave-indicator">
                    WAVE {isMeteorWave ? "07" : isCrossWave ? "06" : isClimbWave ? "05" : isRoadWave ? "04" : isInvaderWave ? "03" : "02"} INCOMING…
                  </span>
                )}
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
              <span className="panel-kicker">
                {isBrawlWave
                  ? selectedBrawler?.active
                    ? `FIGHTER ${brawlSelectedSlot + 1} · ${selectedBrawler.name}`
                    : "WAITING FOR THE NEXT AMBUSH"
                  : isMeteorWave
                  ? "DRAG LAUNCH CONTROL"
                  : isCrossWave
                  ? "LANE CONTROL"
                  : isClimbWave
                  ? "DRAG CONTROL"
                  : isRoadWave
                  ? "NEXT ROAD SEGMENT"
                  : isInvaderWave
                  ? "ACTIVE FIRING COLUMN"
                  : `SEQUENCE · ${activeGhost.name}`}
              </span>
              <strong
                className="command-display"
                style={{
                  color: isBrawlWave
                    ? selectedBrawler?.color ?? "#ffcf62"
                    : isMeteorWave
                    ? hud.meteorDragActive
                      ? "#ff79bb"
                      : "#76f6ff"
                    : isCrossWave
                    ? "#70f3b0"
                    : isClimbWave
                    ? hud.climbControlStage === "aim"
                      ? "#69e8ff"
                      : hud.climbControlStage === "power"
                        ? "#ffdd3d"
                        : "#ff5a6c"
                    : isRoadWave
                    ? "#ff765e"
                    : isInvaderWave
                      ? "#ffdd18"
                      : activeGhost.cssColor,
                }}
                title={
                  isBrawlWave
                    ? `Courier AI intent: ${hud.brawlIntent ?? "ADVANCE"}`
                    : isMeteorWave
                    ? `${hud.activeShots} solid meteors, ${hud.meteorFragments ?? 0} fragments; last launch ${hud.meteorSpeed ?? 0} units per second`
                    : isCrossWave
                    ? `${hud.activeShots} of ${CROSS_MAX_HAZARDS} hazards active; ${hud.roadCheckpoints} of ${CROSS_GOALS_TO_WIN} homes filled`
                    : isClimbWave
                    ? `${hud.climbAimDegrees} degree aim, ${Math.round(hud.climbPowerRatio * 100)} percent power`
                    : isRoadWave
                    ? `Current road: ${getRoadCurveLabel(hud.roadCurrentCurve)}`
                    : isInvaderWave
                    ? `${hud.activeShots} of ${hud.shotLimit} shots active`
                    : activeSequenceLabel
                }
              >
                {isBrawlWave
                  ? hud.brawlIntent ?? "ADVANCE"
                  : isMeteorWave
                  ? meteorIntent
                  : isCrossWave
                  ? crossIntent
                  : isClimbWave
                  ? climbActionLabel
                  : isRoadWave
                  ? roadNextCurveLabel
                  : isInvaderWave
                  ? activeColumnLabel
                  : activeSequenceLabel}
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
                aria-label={
                  isBrawlWave
                    ? "Restart the street fight"
                    : isMeteorWave
                    ? "Restart the meteor field"
                    : isCrossWave
                    ? "Restart the crossing"
                    : isClimbWave
                    ? "Restart the tower climb"
                    : isRoadWave
                    ? "Restart the road run"
                    : isInvaderWave
                    ? "Restart the alien invasion"
                    : "Generate another maze and restart the game"
                }
                title={
                  isBrawlWave
                    ? "Restart street fight"
                    : isMeteorWave
                    ? "Restart meteor field"
                    : isCrossWave
                    ? "Restart crossing"
                    : isClimbWave
                    ? "Restart tower"
                    : isRoadWave
                    ? "New road run"
                    : isInvaderWave
                      ? "Restart invasion"
                      : "New maze"
                }
              >
                ↻
              </button>
            </div>
          </div>

          {isBrawlWave ? (
            <>
              <div
                className="brawl-control-panel"
                aria-label="Select and control a gang fighter"
              >
                <div
                  className="brawl-selector"
                  role="group"
                  aria-label="Active gang fighters"
                >
                  {brawlSlots.map((slot, index) => (
                    <button
                      aria-label={
                        slot.active
                          ? `Select fighter ${index + 1}, ${slot.name.toLowerCase()}`
                          : `Fighter slot ${index + 1} is empty`
                      }
                      aria-pressed={brawlSelectedSlot === index}
                      className="brawl-fighter-key"
                      data-active={slot.active}
                      data-selected={brawlSelectedSlot === index}
                      disabled={!slot.active || hud.phase !== "playing"}
                      key={index}
                      onClick={() => brawlControlsRef.current?.select(index)}
                      style={
                        {
                          "--fighter-color": slot.color,
                          "--fighter-health": slot.healthRatio,
                        } as React.CSSProperties
                      }
                      type="button"
                    >
                      <b>{index + 1}</b>
                      <span>{slot.active ? slot.name : "EMPTY"}</span>
                      <i aria-hidden="true" />
                    </button>
                  ))}
                </div>

                <div className="brawl-keyboard-guide">
                  <div className="brawl-move-keys" aria-label="W A S D keys move the selected fighter">
                    <span>W</span>
                    <span>A</span>
                    <span>S</span>
                    <span>D</span>
                    <small>MOVE</small>
                  </div>
                  <button
                    disabled={brawlSelectedSlot < 0 || hud.phase !== "playing"}
                    onClick={() => brawlControlsRef.current?.attack()}
                    type="button"
                  >
                    <b>R</b>
                    <span>ATTACK</span>
                  </button>
                  <button
                    disabled={brawlSelectedSlot < 0 || hud.phase !== "playing"}
                    onClick={() => brawlControlsRef.current?.jump()}
                    type="button"
                  >
                    <b>T</b>
                    <span>JUMP</span>
                  </button>
                </div>

                <div className="brawl-live-stats" aria-label="Live fight statistics">
                  <span>
                    <small>BLOCK</small>
                    <b>{hud.brawlEncounter ?? 1} / {BRAWL_ENCOUNTERS.length}</b>
                  </span>
                  <span>
                    <small>GANG</small>
                    <b>{hud.brawlActiveCount ?? 0} ACTIVE</b>
                  </span>
                  <span>
                    <small>COURIER HP</small>
                    <b>{hud.brawlHeroHealth ?? BRAWL_HERO_MAX_HEALTH}</b>
                  </span>
                  <span>
                    <small>AI PLAN</small>
                    <b>{hud.brawlIntent ?? "ADVANCE"}</b>
                  </span>
                </div>
              </div>

              <p className="control-hint brawl-control-hint">
                WASD moves the selected fighter. R attacks, T jumps. Tab and
                Shift+Tab cycle; 1–8 select directly. On touch, use the fixed
                pad, A/B buttons and fighter strip. Up close, R grabs; R strikes
                a held rival, while a direction + R or T throws. M toggles sound.
              </p>

              <ol className="rules-list brawl-rules-list">
                <li>
                  <span>01</span>
                  <div>
                    <strong>THE COURIER ADVANCES</strong>
                    <p>The autonomous fighter keeps moving through the district between ambushes.</p>
                  </div>
                </li>
                <li>
                  <span>02</span>
                  <div>
                    <strong>ONE BODY AT A TIME</strong>
                    <p>Control any active gang member; the others surround and pressure the courier on their own.</p>
                  </div>
                </li>
                <li>
                  <span>03</span>
                  <div>
                    <strong>PRESS FOR A COMBO</strong>
                    <p>Tap R up to three times: each input is buffered into a jab, cross and moving finisher instead of freezing after one hit.</p>
                  </div>
                </li>
                <li>
                  <span>04</span>
                  <div>
                    <strong>JUMP FIRST · STRIKE SECOND</strong>
                    <p>T only jumps. Press R while rising for an upward strike, or on the way down for a stronger diving kick.</p>
                  </div>
                </li>
                <li>
                  <span>05</span>
                  <div>
                    <strong>GRAB · STRIKE · THROW</strong>
                    <p>Attack at clinch range to hold a rival. Tap R for two retained strikes, or use a direction + R or T to throw immediately.</p>
                  </div>
                </li>
                <li>
                  <span>06</span>
                  <div>
                    <strong>DYNAMIC AMBUSHES</strong>
                    <p>Encounters grow from a lone striker to eight simultaneous enemies, with quiet street between them.</p>
                  </div>
                </li>
                <li>
                  <span>07</span>
                  <div>
                    <strong>LOOKAHEAD AI</strong>
                    <p>The courier scores attacks, exits, incoming blows, escape lanes and surround risk three decisions ahead.</p>
                  </div>
                </li>
                <li>
                  <span>08</span>
                  <div>
                    <strong>FINAL BOSS</strong>
                    <p>King Vex is yours to control. At range, R unleashes a telegraphed shock kick when its three cooldown pips are lit; the courier can read the lane and evade.</p>
                  </div>
                </li>
              </ol>
            </>
          ) : isMeteorWave ? (
            <>
              <div
                className="meteor-control-panel"
                aria-label="Meteor Shift drag launch readout"
              >
                <div
                  className="meteor-control-radar"
                  data-dragging={hud.meteorDragActive}
                  data-ready={(hud.meteorReadyCount ?? 0) > 0}
                  aria-hidden="true"
                >
                  <span className="meteor-control-orbit" />
                  <span className="meteor-control-ship" />
                  <span className="meteor-control-rock" />
                  <i
                    style={
                      {
                        "--meteor-angle": `${hud.meteorAngleDegrees ?? 0}deg`,
                        "--meteor-power": hud.meteorDragActive
                          ? Math.min(1, (hud.meteorSpeed ?? 0) / 360)
                          : 0,
                      } as React.CSSProperties
                    }
                  />
                </div>

                <div className="meteor-live-stats" aria-label="Live meteor statistics">
                  <span>
                    <small>ANGLE</small>
                    <b>{hud.meteorAngleDegrees ?? 0}°</b>
                  </span>
                  <span>
                    <small>SPEED</small>
                    <b>{hud.meteorSpeed ?? 0} U/S</b>
                  </span>
                  <span>
                    <small>SOLID</small>
                    <b>{hud.activeShots}</b>
                  </span>
                  <span>
                    <small>RE-ENTRY</small>
                    <b>
                      {(hud.meteorReadyCount ?? 0) > 0
                        ? `${hud.meteorReadyCount ?? 0} / ${METEOR_LAUNCHER_COUNT} READY`
                        : `${meteorCooldownSeconds} SEC`}
                    </b>
                  </span>
                </div>
              </div>

              <p className="control-hint meteor-control-hint">
                Press one of the three translucent launchers on the border,
                drag forward into space, then release. It stays ethereal through the drag
                and materializes only on release; all three launchers then jump
                to new random positions. M toggles sound.
              </p>

              <ol className="rules-list meteor-rules-list">
                <li>
                  <span>01</span>
                  <div>
                    <strong>THREE RANDOM LAUNCHERS</strong>
                    <p>Three ethereal meteors are placed at separated random points on the border whenever the field is rearranged.</p>
                  </div>
                </li>
                <li>
                  <span>02</span>
                  <div>
                    <strong>ETHEREAL WHILE AIMING</strong>
                    <p>The selected meteor stays intangible and cannot receive fire throughout the drag. It becomes solid only when released.</p>
                  </div>
                </li>
                <li>
                  <span>03</span>
                  <div>
                    <strong>PUSH FORWARD TO LAUNCH</strong>
                    <p>The drag itself sets direction and distance controls speed. The dotted vector shows the constrained inward trajectory; release materializes and launches the rock.</p>
                  </div>
                </li>
                <li>
                  <span>04</span>
                  <div>
                    <strong>FRAGMENTATION</strong>
                    <p>Every laser impact removes {Math.round((1 - METEOR_HIT_SPEED_RETENTION) * 100)}% of a meteor&apos;s speed. Large rocks then split into two medium rocks and finally into two shards, all inheriting the reduced speed.</p>
                  </div>
                </li>
                <li>
                  <span>05</span>
                  <div>
                    <strong>{METEOR_COOLDOWN_MS / 1_000} SEC EACH · {METEOR_PRIMARY_CAP} PRIMARIES</strong>
                    <p>Each of the three launcher slots reloads independently. Every release immediately relocates all three; up to {METEOR_TOTAL_CAP} solid pieces may occupy the field.</p>
                  </div>
                </li>
                <li>
                  <span>06</span>
                  <div>
                    <strong>ARMED EVASION AI</strong>
                    <p>The ship predicts closest approaches, wraps across the field and only fires straight from its nose. Each shot expires after {METEOR_SHIP_LASER_RANGE} units, keeping unlimited ammunition from filling the arena.</p>
                  </div>
                </li>
              </ol>
            </>
          ) : isCrossWave ? (
            <>
              <div
                className="cross-control-panel"
                aria-label="Cross Shift lane controls"
              >
                <span className="cross-control-label">DEPLOY BY LANE</span>
                <div
                  className="cross-lane-grid"
                  role="group"
                  aria-label="Deploy a hazard in one of nine lanes"
                >
                  {CROSS_LANES.map((lane) => (
                    <button
                      className="cross-lane-key"
                      data-cooling={(hud.columnCooldowns[lane.id] ?? 0) > 0}
                      data-kind={lane.kind}
                      disabled={!canDeployCrossHazard(lane.id)}
                      key={lane.id}
                      onClick={() => spawnCrossHazardRef.current?.(lane.id)}
                      style={
                        {
                          "--cooldown": hud.columnCooldowns[lane.id] ?? 0,
                        } as React.CSSProperties
                      }
                      type="button"
                      aria-label={`Deploy ${lane.hazardKind} in ${lane.label.toLowerCase()}`}
                    >
                      <b>{lane.id + 1}</b>
                      <span>{lane.kind}</span>
                      <i aria-hidden="true" />
                    </button>
                  ))}
                </div>
                <div className="cross-control-meta">
                  <span>{CROSS_MAX_HAZARDS} HAZARDS MAX</span>
                  <span>{hud.availableColumns[5] ? "CROC READY" : "CROC SPENT · WAIT FOR HOP"}</span>
                </div>
                <div className="cross-live-stats" aria-label="Crossing statistics">
                  <span><small>FROG</small><b>{hud.remaining} LIVES</b></span>
                  <span><small>HOMES</small><b>{hud.roadCheckpoints} / {CROSS_GOALS_TO_WIN}</b></span>
                  <span><small>HAZARDS</small><b>{hud.activeShots} / {CROSS_MAX_HAZARDS}</b></span>
                </div>
              </div>

              <p className="control-hint cross-control-hint">
                Keys 1–5 deploy road traffic with independent cooldowns.
                Keys 6–9 spend the single crocodile refreshed by each frog hop. M toggles sound.
              </p>

              <ol className="rules-list cross-rules-list">
                <li>
                  <span>01</span>
                  <div>
                    <strong>AUTONOMOUS HOPPER</strong>
                    <p>The frog predicts moving gaps, shifts sideways on carriers and changes its route without player input.</p>
                  </div>
                </li>
                <li>
                  <span>02</span>
                  <div>
                    <strong>NINE DIRECT LANES</strong>
                    <p>Each number launches road traffic or the shared crocodile into its matching band.</p>
                  </div>
                </li>
                <li>
                  <span>03</span>
                  <div>
                    <strong>ROAD COOLDOWNS</strong>
                    <p>Each road lane cools down independently after one second.</p>
                  </div>
                </li>
                <li>
                  <span>04</span>
                  <div>
                    <strong>TEN HAZARDS LIVE</strong>
                    <p>Time the whole crossing: no more than ten player-deployed obstacles may coexist.</p>
                  </div>
                </li>
                <li>
                  <span>05</span>
                  <div>
                    <strong>ROAD AND RIVER</strong>
                    <p>Traffic blocks dry lanes. One crocodile per frog hop attacks the river while logs and diving turtles carry it.</p>
                  </div>
                </li>
                <li>
                  <span>06</span>
                  <div>
                    <strong>THREE LIVES, FIVE HOMES</strong>
                    <p>Take all three lives before the frog occupies every opening on the far bank.</p>
                  </div>
                </li>
              </ol>
            </>
          ) : isClimbWave ? (
            <>
              <div
                className="climb-control-panel"
                aria-label="Gorilla Shift drag controls"
              >
                <div className="climb-stage-rail" aria-label="Throw gesture">
                  {[
                    { stage: "aim", step: "1", label: "DRAG BACK" },
                    { stage: "power", step: "2", label: "RELEASE" },
                  ].map((item) => (
                    <span
                      data-active={hud.climbControlStage === item.stage}
                      key={item.stage}
                    >
                      <b>{item.step}</b>
                      <small>{item.label}</small>
                    </span>
                  ))}
                </div>

                <button
                  className="climb-action-button"
                  data-stage={hud.climbControlStage}
                  disabled={
                    hud.phase !== "playing" ||
                    hud.climbControlStage === "ready"
                  }
                  onContextMenu={(event) => event.preventDefault()}
                  onPointerCancel={cancelClimbGesture}
                  onPointerDown={beginClimbGesture}
                  onPointerMove={moveClimbGesture}
                  onPointerUp={releaseClimbGesture}
                  type="button"
                  aria-label={
                    hud.climbControlStage === "power"
                      ? "Release to throw the barrel"
                      : hud.climbControlStage === "ready"
                        ? hud.climbCooldownMs > 0
                          ? "Barrel throw cooling down"
                          : "Five barrels are live; wait for a free slot"
                        : "Press and drag backward to aim and set power"
                  }
                >
                  <span>PRESS · PULL BACK · RELEASE</span>
                  <strong>{climbActionLabel}</strong>
                </button>

                <div className="climb-live-stats" aria-label="Live shot statistics">
                  <span>
                    <small>AIM</small>
                    <b>{hud.climbAimDegrees}°</b>
                  </span>
                  <span>
                    <small>POWER</small>
                    <b>{Math.round(hud.climbPowerRatio * 100)}%</b>
                  </span>
                  <span>
                    <small>LIVE</small>
                    <b>{hud.climbProjectiles} / {CLIMB_PROJECTILE_CAP}</b>
                  </span>
                  <span>
                    <small>BARREL</small>
                    <b>
                      {hud.climbCooldownMs > 0
                        ? "RELOADING"
                        : hud.climbProjectiles >= CLIMB_PROJECTILE_CAP
                          ? "NO SLOT"
                          : "IN HAND"}
                    </b>
                  </span>
                </div>
              </div>

              <p className="control-hint climb-control-hint">
                Press or touch here or anywhere on the game, then drag backward.
                Direction sets the opposite throw angle and distance sets power.
                Release to throw. M toggles sound.
              </p>

              <ol className="rules-list climb-rules-list">
                <li>
                  <span>01</span>
                  <div>
                    <strong>ONE GESTURE</strong>
                    <p>Press, pull backward to aim and charge, then release to throw.</p>
                  </div>
                </li>
                <li>
                  <span>02</span>
                  <div>
                    <strong>PULL TO AIM</strong>
                    <p>The throw travels opposite the drag: pull down to lob upward and pull up to throw downward.</p>
                  </div>
                </li>
                <li>
                  <span>03</span>
                  <div>
                    <strong>DISTANCE IS POWER</strong>
                    <p>The farther you pull back, the harder the throw.</p>
                  </div>
                </li>
                <li>
                  <span>04</span>
                  <div>
                    <strong>FIVE DRUMS · TWO-SECOND COOLDOWN</strong>
                    <p>Up to five may be live. After throwing, the gorilla beats its chest through the reload, then grabs the next barrel.</p>
                  </div>
                </li>
                <li>
                  <span>05</span>
                  <div>
                    <strong>EVASIVE CLIMBER AI</strong>
                    <p>It scores alternate ladders, reroutes around barrels, retreats when boxed in and jumps an approaching threat.</p>
                  </div>
                </li>
                <li>
                  <span>06</span>
                  <div>
                    <strong>DEFEND THE TOP</strong>
                    <p>Land three hits before the climber reaches the gorilla.</p>
                  </div>
                </li>
              </ol>
            </>
          ) : isRoadWave ? (
            <>
              <div className="road-control-panel" aria-label="Road Shift controls">
                <div className="road-control-section">
                  <span className="road-control-label">BUILD NEXT CURVE</span>
                  <div
                    className="road-curve-grid"
                    role="group"
                    aria-label="Next curve controls"
                  >
                    {[
                      { direction: -1 as const, key: "←", label: "LEFT" },
                      { direction: 0 as const, key: "↑", label: "STRAIGHT" },
                      { direction: 1 as const, key: "→", label: "RIGHT" },
                    ].map((control) => (
                      <button
                        key={control.label}
                        className="road-curve-key"
                        data-active={
                          control.direction === 0
                            ? hud.roadNextCurve === 0
                            : Math.sign(hud.roadNextCurve) === control.direction
                        }
                        disabled={hud.phase !== "playing"}
                        onClick={() => setRoadCurveRef.current?.(control.direction)}
                        type="button"
                        aria-label={
                          control.direction === 0
                            ? "Clear the next curve and make it straight"
                            : `Increase or unwind the next ${control.label.toLowerCase()} curve`
                        }
                      >
                        <b>{control.key}</b>
                        <span>{control.label}</span>
                      </button>
                    ))}
                  </div>
                  <p className="road-curve-readout">
                    CURRENT <b>{getRoadCurveLabel(hud.roadCurrentCurve)}</b>
                    <span>·</span>
                    NEXT <strong>{roadNextCurveLabel}</strong>
                  </p>
                </div>

                <div className="road-control-section">
                  <span className="road-control-label">DEPLOY TRAFFIC</span>
                  <div
                    className="road-lane-grid"
                    role="group"
                    aria-label="Deploy a vehicle in lane one, two, or three"
                  >
                    {Array.from({ length: ROAD_LANES }, (_, lane) => (
                      <button
                        className="road-lane-key"
                        data-cooling={(hud.roadTrafficCooldowns[lane] ?? 0) > 0}
                        disabled={!canDeployRoadTraffic(lane)}
                        key={lane}
                        onClick={() => spawnRoadTrafficRef.current?.(lane)}
                        style={
                          {
                            "--cooldown": hud.roadTrafficCooldowns[lane] ?? 0,
                          } as React.CSSProperties
                        }
                        type="button"
                        aria-label={`Deploy traffic in lane ${lane + 1}`}
                      >
                        <span>{lane + 1}</span>
                        <small>LANE</small>
                        <i aria-hidden="true" />
                      </button>
                    ))}
                  </div>
                  <div className="road-control-meta">
                    <span>{ROAD_MAX_TRAFFIC} VEHICLES MAX</span>
                    <span>{ROAD_TRAFFIC_COOLDOWN_MS / 1_000} SEC / LANE</span>
                  </div>
                </div>

                <div className="road-live-stats" aria-label="Live road statistics">
                  <span><small>SPEED</small><b>{Math.round(hud.roadSpeedKph)} KM/H</b></span>
                  <span><small>TRAFFIC</small><b>{hud.roadTrafficCount} / {ROAD_MAX_TRAFFIC}</b></span>
                  <span><small>CHECKPOINTS</small><b>{hud.roadCheckpoints}</b></span>
                </div>
              </div>

              <p className="control-hint road-control-hint">
                Arrow keys shape the next segment: repeat a side to tighten it,
                press the opposite side to unwind it, or ↑ for straight. Keys
                1–3 deploy traffic by lane. M toggles sound.
              </p>

              <ol className="rules-list road-rules-list">
                <li>
                  <span>01</span>
                  <div>
                    <strong>AUTONOMOUS DRIVER</strong>
                    <p>The roadster steers, brakes, changes lanes and accelerates without your help.</p>
                  </div>
                </li>
                <li>
                  <span>02</span>
                  <div>
                    <strong>STACK THE CURVE</strong>
                    <p>Repeated left or right inputs build three levels of difficulty for the next road segment.</p>
                  </div>
                </li>
                <li>
                  <span>03</span>
                  <div>
                    <strong>SPEED VS GRIP</strong>
                    <p>Tighter bends lower the safe speed. A late command can force understeer and send the car off-road.</p>
                  </div>
                </li>
                <li>
                  <span>04</span>
                  <div>
                    <strong>CONTROL TRAFFIC</strong>
                    <p>Each of three lanes has its own two-second cooldown, with six vehicles allowed at once.</p>
                  </div>
                </li>
                <li>
                  <span>05</span>
                  <div>
                    <strong>THIRTY-SECOND PAR</strong>
                    <p>Curves bring the checkpoint physically closer, so a perfect drive always reaches it in 30 seconds and banks another 30.</p>
                  </div>
                </li>
                <li>
                  <span>06</span>
                  <div>
                    <strong>CRASHES COST TIME</strong>
                    <p>A crash is not a life lost: the clock keeps running while the roadster stops and accelerates again from zero.</p>
                  </div>
                </li>
              </ol>
            </>
          ) : isInvaderWave ? (
            <>
              <div
                className="invader-fire-panel"
                aria-label="Select an active alien column or fire directly"
              >
                <div
                  className="invader-active-controls panel-active-controls"
                  role="group"
                  aria-label="Active alien column controls"
                >
                  <button
                    className="active-column-button"
                    onClick={() => selectInvaderColumnRef.current?.(-1)}
                    type="button"
                    aria-label="Select previous living alien column"
                  >
                    ←
                  </button>
                  <button
                    className="active-column-button active-column-fire"
                    disabled={!canFireActiveColumn}
                    onClick={() => fireActiveColumnRef.current?.()}
                    type="button"
                    aria-label={`Fire from active alien column ${activeColumnLabel}`}
                  >
                    SPACE · FIRE {activeColumnLabel}
                  </button>
                  <button
                    className="active-column-button"
                    onClick={() => selectInvaderColumnRef.current?.(1)}
                    type="button"
                    aria-label="Select next living alien column"
                  >
                    →
                  </button>
                </div>
                <div className="invader-fire-grid">
                  {INVADER_COLUMN_LABELS.map((label, column) => (
                    <button
                      className="invader-fire-key"
                      data-cooling={(hud.columnCooldowns[column] ?? 0) > 0}
                      data-selected={hud.activeColumn === column}
                      disabled={!canFireColumn(column)}
                      key={label}
                      onClick={() => fireColumnRef.current?.(column)}
                      style={
                        {
                          "--cooldown": hud.columnCooldowns[column] ?? 0,
                        } as React.CSSProperties
                      }
                      type="button"
                      aria-label={`Fire from alien column ${label} without changing selection`}
                    >
                      <span>{label}</span>
                      <i aria-hidden="true" />
                    </button>
                  ))}
                </div>
                <div className="invader-fire-meta">
                  <span>{hud.shotLimit} SHOTS MAX</span>
                  <span>0.5–1 SEC / COLUMN</span>
                </div>
              </div>

              <p className="control-hint invader-control-hint">
                Use ←/→ to select a living column and Space to fire. Keys 1–9
                and 0 fire directly without changing the active column.
              </p>

              <ol className="rules-list">
                <li>
                  <span>01</span>
                  <div>
                    <strong>NO MOVEMENT CONTROL</strong>
                    <p>The 10×6 formation advances, turns and descends on its own.</p>
                  </div>
                </li>
                <li>
                  <span>02</span>
                  <div>
                    <strong>ACTIVE COLUMN</strong>
                    <p>←/→ select a living column and Space fires. Number keys fire directly without moving the selection.</p>
                  </div>
                </li>
                <li>
                  <span>03</span>
                  <div>
                    <strong>FIVE SHOTS LIVE</strong>
                    <p>No more than five alien projectiles may be on screen at once.</p>
                  </div>
                </li>
                <li>
                  <span>04</span>
                  <div>
                    <strong>PER-COLUMN COOLDOWN</strong>
                    <p>Each column drops from a one-second wait to half a second as its ranks are depleted.</p>
                  </div>
                </li>
                <li>
                  <span>05</span>
                  <div>
                    <strong>ERODING SHELTERS</strong>
                    <p>Three shelters take damage from both sides and are crushed when the formation reaches them.</p>
                  </div>
                </li>
                <li>
                  <span>06</span>
                  <div>
                    <strong>AUTOMATED DEFENDER</strong>
                    <p>After its third life falls, the defender disappears and the armed formation repeats its classic sweep, drop, and reverse pattern at full speed all the way to Earth.</p>
                  </div>
                </li>
              </ol>
            </>
          ) : (
            <>
              <div
                className="ghost-selector"
                aria-label="Sequences for all four ghosts"
              >
                {ghostStarts.map((ghost, index) => (
                  <div
                    className="ghost-choice"
                    data-selected={hud.selectedGhost === index}
                    key={ghost.name}
                    style={
                      { "--ghost-color": ghost.cssColor } as React.CSSProperties
                    }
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
                <div
                  className="tab-control"
                  aria-label="Tab moves forward; Shift and Tab move backward"
                >
                  <span>TAB · ⇧TAB</span>
                  <small>NEXT · PREVIOUS</small>
                </div>
                <div
                  className="number-control"
                  aria-label="Number keys one through four: direct selection"
                >
                  <span>1 · 2 · 3 · 4</span>
                  <small>DIRECT SELECT</small>
                </div>

                <div className="keys" aria-label="Controls: arrow keys">
                  <span className="key up">↑</span>
                  <span className="key left">←</span>
                  <span className="key down">↓</span>
                  <span className="key right">→</span>
                </div>
                <div
                  className="space-control"
                  aria-label="Space: clear the selected ghost sequence"
                >
                  <span>SPACE</span>
                  <small>CLEAR ITS SEQUENCE</small>
                </div>
                <p className="control-hint">
                  Tab moves forward, Shift+Tab moves back, and 1–4 jump
                  directly. Arrow keys extend the sequence; M toggles sound.
                </p>
              </div>
              <p className="control-hint touch-hint">
                Tap a ghost, then use the translucent pad to extend its sequence.
                The center × clears it.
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
            </>
          )}
        </aside>
      </section>

      <footer>
        <span>GHOST SHIFT / BUILD 08</span>
        <span>
          {isBrawlWave
            ? "EIGHT FIGHTERS · TWO ACTIONS"
            : isMeteorWave
            ? "PUSH FORWARD · WRAP THE FIELD"
            : isCrossWave
            ? "NINE LANES · THREE LIVES"
            : isClimbWave
            ? "PULL BACK · AIM · RELEASE"
            : isRoadWave
            ? "ENDLESS ROAD · FINITE TIME"
            : isInvaderWave
            ? "TEN COLUMNS · ONE INVASION"
            : "SEVEN GAMES · ONE RUN"}
        </span>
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
