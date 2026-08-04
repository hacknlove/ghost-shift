import type Phaser from "phaser";
import type { RetroAudio } from "./retro-audio";
import {
  clampBrawlPostSeparationPosition,
  getBrawlCourierKnockoutTransition,
  stepBrawlAttackMomentum,
} from "./brawl-motion";
import {
  BRAWL_AI_DECISION_MS,
  BRAWL_BOSS_MAX_HEALTH,
  BRAWL_BOSS_PROJECTILE_COOLDOWN_MS,
  BRAWL_BOSS_PROJECTILE_DEPTH,
  BRAWL_BOSS_PROJECTILE_MAX_DISTANCE,
  BRAWL_BOSS_PROJECTILE_SPEED,
  BRAWL_CAMERA_FOLLOW_OFFSET,
  BRAWL_ENCOUNTERS,
  BRAWL_HERO_MAX_HEALTH,
  BRAWL_HERO_STARTING_LIVES,
  BRAWL_HERO_START_X,
  BRAWL_HIT_INVULNERABILITY_MS,
  BRAWL_KNOCKDOWN_DURATION_MS,
  BRAWL_KNOCKDOWN_GROUND_END_MS,
  BRAWL_LANE_BOTTOM,
  BRAWL_LANE_TOP,
  BRAWL_LIGHT_HIT_DURATION_MS,
  BRAWL_MAX_ENEMIES,
  BRAWL_WORLD_LENGTH,
  advanceBrawlCameraX,
  canBrawlTargetReceiveHit,
  canStartBrawlGrab,
  chooseBrawlHeroIntent,
  getBrawlArchetypeStats,
  getBrawlAttackSpec,
  getBrawlBossPhase,
  getBrawlBossPhaseMultipliers,
  getBrawlBossProjectileCooldownRemainingMs,
  getBrawlBossProjectileDamage,
  getBrawlBossProjectileThreatSnapshot,
  getBrawlEncounter,
  getBrawlGrabBreakReason,
  getBrawlDamagePose,
  getBrawlDamageTransform,
  getBrawlCombatGateX,
  getBrawlEntryMoveX,
  getBrawlHeroMinimumX,
  getBrawlJumpPose,
  getBrawlPendingEntryX,
  getBrawlProgress,
  getBrawlSpawnLayout,
  getBrawlTriggeredEncounterIndex,
  getNextBrawlSlot,
  isBrawlAttackHit,
  isBrawlBossProjectileHit,
  planBrawlGangDirector,
  planBrawlHeroAction,
  resolveBrawlGrabFollowUp,
  resolveBrawlContextAttack,
  shouldFinalizeBrawlDefeat,
  type BrawlArchetype,
  type BrawlAttackId,
  type BrawlBossPhase,
  type BrawlBossProjectileSnapshot,
  type BrawlEntrySide,
  type BrawlFighterState,
  type BrawlGangDirectorState,
  type BrawlHeroIntent,
  type BrawlRole,
  type BrawlThreatSnapshot,
} from "./brawl-logic";

export const BRAWL_BOARD_WIDTH = 512;
export const BRAWL_BOARD_HEIGHT = 480;
const BOARD_WIDTH = BRAWL_BOARD_WIDTH;
const BOARD_HEIGHT = BRAWL_BOARD_HEIGHT;
const FIXED_STEP_MS = 1_000 / 60;
const JUMP_VELOCITY = 225;
const JUMP_GRAVITY = 570;
const SPRITE_CELL = 181;
const BRAWL_FIGHTERS_TEXTURE = "brawl-fighters-v7";
const STREET_TOP = 54;
const STREET_PANORAMA_WIDTH = 2_172;
const STREET_PANORAMA_HEIGHT = 724;
const STREET_SCALE = (BOARD_HEIGHT - STREET_TOP) / STREET_PANORAMA_HEIGHT;
const STREET_RENDERED_WIDTH = STREET_PANORAMA_WIDTH * STREET_SCALE;
const STREET_PANORAMA_OVERLAP = 224 * STREET_SCALE;
const STREET_RENDERED_STRIDE =
  STREET_RENDERED_WIDTH - STREET_PANORAMA_OVERLAP;
const STREET_PANORAMAS = [
  {
    key: "brawl-street-panorama-opening-v1",
    path: "/sprites/brawl/street-panorama.png",
  },
  {
    key: "brawl-street-panorama-mid-v2",
    path: "/sprites/brawl/street-panorama-mid-v2.png",
  },
  {
    key: "brawl-street-panorama-final-v2",
    path: "/sprites/brawl/street-panorama-final-v2.png",
  },
] as const;
const STREET_RENDERED_COVERAGE =
  STREET_RENDERED_WIDTH +
  STREET_RENDERED_STRIDE * (STREET_PANORAMAS.length - 1);
if (STREET_RENDERED_COVERAGE < BRAWL_WORLD_LENGTH) {
  throw new Error("Brawl street panoramas do not cover the full world");
}
const FIGHTER_RENDER_SCALE = 0.96;
const BOSS_RENDER_SCALE = 1.08;
const FIGHTER_LABEL_OFFSET_Y = 118;
const BOSS_LABEL_OFFSET_Y = 142;
const FIGHTER_IMPACT_OFFSET_Y = 45;
const BRAWL_LANE_CENTER = (BRAWL_LANE_TOP + BRAWL_LANE_BOTTOM) / 2;
const HUD_BAR_WIDTH = 164;
const HUD_LEFT_X = 28;
const HUD_RIGHT_X = BOARD_WIDTH - HUD_LEFT_X - HUD_BAR_WIDTH;
const GRAB_AUTONOMOUS_FOLLOW_UP_MS = 285;
const GRAB_HOLD_OFFSET_X = 38;
const GRAB_HOLD_OFFSET_Y = 2;
const GRAB_STRIKE_DURATION_MS = 300;
const GRAB_THROW_DURATION_MS = 500;
const GRAB_THROW_LAUNCH_SPEED = 3;
const GRAB_THROW_VERTICAL_SPEED = 175;
const AUTONOMOUS_ATTACK_RECOVERY_MS = 700;
const AUTONOMOUS_JUMP_RECOVERY_MS = 1_250;
const BRAWL_ENTRY_OFFSCREEN_MARGIN = 104;

export type BrawlDirection = "up" | "down" | "left" | "right";

export type BrawlSlotHud = {
  active: boolean;
  archetype: BrawlArchetype | null;
  color: string;
  healthRatio: number;
  name: string;
};

export type BrawlHudSnapshot = {
  activeCount: number;
  bossHealth: number;
  bossMaxHealth: number;
  encounter: number;
  heroHealth: number;
  heroLives: number;
  intent: string;
  phase: "playing" | "won" | "lost";
  progress: number;
  selectedSlot: number;
  slots: BrawlSlotHud[];
};

export type BrawlSceneControls = {
  attack: () => void;
  cycle: (direction: -1 | 1) => void;
  direction: (direction: BrawlDirection, pressed: boolean) => void;
  jump: () => void;
  restart: () => void;
  select: (slot: number) => void;
  toggleSound: () => void;
};

export type BrawlSceneBridge = {
  audio: RetroAudio;
  isDisposed: () => boolean;
  onControls: (controls: BrawlSceneControls | null) => void;
  onHud: (snapshot: BrawlHudSnapshot) => void;
};

type BrawlGrabAction = "held-strike" | "throw";

type BrawlBossProjectile = BrawlBossProjectileSnapshot & {
  ownerId: number;
};

type BrawlActor = {
  actionElapsedMs: number;
  actionHit: boolean;
  actionId: BrawlAttackId | null;
  actionMs: number;
  attackReadyAtMs: number;
  autoReadyAtMs: number;
  aiIntent: BrawlHeroIntent;
  archetype: BrawlArchetype;
  arrivesAtMs: number;
  baseDamageScale: number;
  baseSpeed: number;
  bossPhase: BrawlBossPhase;
  bossProjectileLastFiredAtMs: number;
  comboExpiresAtMs: number;
  comboStep: number;
  damageScale: number;
  deathAtMs: number;
  decisionAtMs: number;
  entryOffsetX: number;
  entryCuePlayed: boolean;
  entrySide: BrawlEntrySide;
  facing: -1 | 1;
  grabAction: BrawlGrabAction | null;
  grabActionDamage: number;
  grabActionKnockback: number;
  grabNextActionAtMs: number;
  grabQueuedDirection: -1 | 0 | 1;
  grabQueuedThrow: boolean;
  grabStartedAtMs: number;
  grabTargetId: number | null;
  grabThrowDirection: -1 | 1;
  heldById: number | null;
  heldStrikeCount: number;
  hp: number;
  id: number;
  invulnerableUntilMs: number;
  jumpAttackQueued: boolean;
  knockdownLandedAtStateMs: number | null;
  lives: number;
  maxHp: number;
  moveX: number;
  moveY: number;
  pendingDeath: boolean;
  queuedAttacks: number;
  recoilVx: number;
  role: BrawlRole;
  shadow: Phaser.GameObjects.Ellipse;
  slot: number | null;
  slotLabel: Phaser.GameObjects.Text;
  speed: number;
  sprite: Phaser.GameObjects.Sprite;
  state: BrawlFighterState;
  stateMs: number;
  throwDamage: number;
  throwLandingPending: boolean;
  throwVx: number;
  vx: number;
  vy: number;
  vz: number;
  x: number;
  y: number;
  z: number;
};

const ARCHETYPE_ROW: Record<BrawlArchetype, number> = {
  hero: 0,
  striker: 1,
  bruiser: 2,
  acrobat: 3,
  enforcer: 4,
  boss: 5,
};

const ARCHETYPE_NAME: Record<BrawlArchetype, string> = {
  hero: "COURIER",
  striker: "STRIKER",
  bruiser: "BRUISER",
  acrobat: "ACROBAT",
  enforcer: "ENFORCER",
  boss: "KING VEX",
};

const ARCHETYPE_COLOR: Record<BrawlArchetype, string> = {
  hero: "#6cf3ff",
  striker: "#ffc13c",
  bruiser: "#ff7547",
  acrobat: "#8d7dff",
  enforcer: "#6ba8ff",
  boss: "#ff496d",
};

const DEFAULT_INTENT: BrawlHeroIntent = {
  attack: false,
  jump: false,
  label: "ADVANCE",
  moveX: 1,
  moveY: 0,
};

export function createBrawlShiftScene(
  PhaserLib: typeof Phaser,
  bridge: BrawlSceneBridge,
) {
  return class BrawlShiftScene extends PhaserLib.Scene {
    private accumulatorMs = 0;
    private activeEncounterIndex: number | null = null;
    private actors: BrawlActor[] = [];
    private attackKey!: Phaser.Input.Keyboard.Key;
    private backgroundImages: Phaser.GameObjects.Image[] = [];
    private backgroundVisual!: Phaser.GameObjects.Graphics;
    private bossProjectiles: BrawlBossProjectile[] = [];
    private bossProjectileVisual!: Phaser.GameObjects.Graphics;
    private cameraX = 0;
    private debugAi = false;
    private debugBossPhaseTwo = false;
    private debugBossShot = false;
    private debugBossShotHold = false;
    private debugGrabDemo = false;
    private debugImpactDemo:
      | "combo"
      | "down"
      | "final"
      | "ko"
      | "light"
      | null = null;
    private debugText!: Phaser.GameObjects.Text;
    private elapsedMs = 0;
    private encounterCameraX: number | null = null;
    private entryVisual!: Phaser.GameObjects.Graphics;
    private gangDirector: BrawlGangDirectorState = {
      committedId: null,
      lastAttackerId: null,
    };
    private hero!: BrawlActor;
    private hitStopMs = 0;
    private hudVisual!: Phaser.GameObjects.Graphics;
    private jumpKey!: Phaser.Input.Keyboard.Key;
    private lastHudAtMs = 0;
    private muteKey!: Phaser.Input.Keyboard.Key;
    private movementKeys!: Record<
      BrawlDirection,
      Phaser.Input.Keyboard.Key
    >;
    private nextActorId = 1;
    private nextBossProjectileId = -1;
    private nextEncounterIndex = 0;
    private numberKeys: Phaser.Input.Keyboard.Key[] = [];
    private pendingAttackCount = 0;
    private pendingJump = false;
    private phase: "playing" | "won" | "lost" = "playing";
    private selectedSlot = -1;
    private selectionVisual!: Phaser.GameObjects.Graphics;
    private shiftKey!: Phaser.Input.Keyboard.Key;
    private stageText!: Phaser.GameObjects.Text;
    private tabKey!: Phaser.Input.Keyboard.Key;
    private touchDirections = new Set<BrawlDirection>();

    constructor() {
      super("brawl-shift");
    }

    preload() {
      this.load.spritesheet(
        BRAWL_FIGHTERS_TEXTURE,
        "/sprites/brawl/fighters-curated-v7.png",
        {
          frameHeight: SPRITE_CELL,
          frameWidth: SPRITE_CELL,
        },
      );
      this.load.spritesheet(
        "brawl-cross",
        "/sprites/brawl/fighters-cross-v1.png",
        {
          frameHeight: SPRITE_CELL,
          frameWidth: SPRITE_CELL,
        },
      );
      this.load.spritesheet(
        "brawl-jump",
        "/sprites/brawl/fighters-jump-v1.png",
        {
          frameHeight: SPRITE_CELL,
          frameWidth: SPRITE_CELL,
        },
      );
      this.load.spritesheet(
        "brawl-kick",
        "/sprites/brawl/fighters-kick-v1.png",
        {
          frameHeight: SPRITE_CELL,
          frameWidth: SPRITE_CELL,
        },
      );
      for (const panorama of STREET_PANORAMAS) {
        this.load.image(panorama.key, panorama.path);
      }
    }

    create() {
      this.accumulatorMs = 0;
      this.activeEncounterIndex = null;
      this.actors = [];
      this.backgroundImages = [];
      this.bossProjectiles = [];
      this.cameraX = 0;
      this.gangDirector = { committedId: null, lastAttackerId: null };
      const query = new URLSearchParams(window.location.search);
      this.debugAi = query.get("debugAI") === "1";
      this.debugBossPhaseTwo = query.get("bossPhase") === "2";
      const bossShotDebug = query.get("bossShot");
      this.debugBossShot = bossShotDebug === "1" || bossShotDebug === "ai";
      this.debugBossShotHold = bossShotDebug === "1";
      this.debugGrabDemo = query.get("grabDemo") === "1";
      const impactDemo = query.get("impactDemo");
      this.debugImpactDemo =
        impactDemo === "light" ||
        impactDemo === "down" ||
        impactDemo === "ko" ||
        impactDemo === "final" ||
        impactDemo === "combo"
          ? impactDemo
          : null;
      const requestedEncounter = Number(query.get("encounter"));
      this.elapsedMs = 0;
      this.encounterCameraX = null;
      this.hitStopMs = 0;
      this.lastHudAtMs = 0;
      this.nextActorId = 1;
      this.nextBossProjectileId = -1;
      this.nextEncounterIndex = 0;
      this.pendingAttackCount = 0;
      this.pendingJump = false;
      this.phase = "playing";
      this.selectedSlot = -1;
      this.touchDirections.clear();

      this.cameras.main.setBackgroundColor("#050611");
      this.backgroundImages = STREET_PANORAMAS.map((panorama, index) =>
        this.add
          .image(
            Math.round(index * STREET_RENDERED_STRIDE),
            STREET_TOP,
            panorama.key,
          )
          .setOrigin(0, 0)
          .setScale(STREET_SCALE)
          .setDepth(0),
      );
      this.backgroundVisual = this.add.graphics().setDepth(1);
      this.textures
        .get(BRAWL_FIGHTERS_TEXTURE)
        .setFilter(PhaserLib.Textures.FilterMode.NEAREST);
      this.textures
        .get("brawl-cross")
        .setFilter(PhaserLib.Textures.FilterMode.NEAREST);
      this.textures
        .get("brawl-jump")
        .setFilter(PhaserLib.Textures.FilterMode.NEAREST);
      this.textures
        .get("brawl-kick")
        .setFilter(PhaserLib.Textures.FilterMode.NEAREST);
      this.selectionVisual = this.add.graphics().setDepth(505);
      this.entryVisual = this.add.graphics().setDepth(490);
      this.bossProjectileVisual = this.add.graphics().setDepth(495);
      this.hudVisual = this.add.graphics().setDepth(520);
      this.stageText = this.add
        .text(BOARD_WIDTH / 2, 58, "THE COURIER IS MOVING", {
          color: "#f7e7b3",
          fontFamily: "monospace",
          fontSize: "10px",
          fontStyle: "bold",
          stroke: "#090715",
          strokeThickness: 4,
        })
        .setOrigin(0.5, 0)
        .setDepth(540);
      this.debugText = this.add
        .text(12, 86, "", {
          backgroundColor: "rgba(2,4,13,.82)",
          color: "#8fffd7",
          fontFamily: "monospace",
          fontSize: "8px",
          lineSpacing: 2,
          padding: { x: 5, y: 4 },
        })
        .setDepth(550)
        .setVisible(this.debugAi);

      this.hero = this.createActor({
        archetype: "hero",
        role: "hero",
        slot: null,
        x: BRAWL_HERO_START_X,
        y: BRAWL_LANE_CENTER,
      });
      this.hero.lives = BRAWL_HERO_STARTING_LIVES;
      if (this.debugImpactDemo) {
        this.setupImpactDemo();
      } else if (
        Number.isInteger(requestedEncounter) &&
        requestedEncounter >= 1 &&
        requestedEncounter <= BRAWL_ENCOUNTERS.length
      ) {
        this.nextEncounterIndex = requestedEncounter - 1;
        const encounter = BRAWL_ENCOUNTERS[this.nextEncounterIndex];
        this.hero.x = encounter.triggerX;
        this.cameraX = Math.max(
          0,
          Math.min(
            BRAWL_WORLD_LENGTH - BOARD_WIDTH,
            this.hero.x - BRAWL_CAMERA_FOLLOW_OFFSET,
          ),
        );
      }

      const keyboard = this.input.keyboard;
      if (keyboard) {
        this.movementKeys = {
          down: keyboard.addKey(PhaserLib.Input.Keyboard.KeyCodes.S),
          left: keyboard.addKey(PhaserLib.Input.Keyboard.KeyCodes.A),
          right: keyboard.addKey(PhaserLib.Input.Keyboard.KeyCodes.D),
          up: keyboard.addKey(PhaserLib.Input.Keyboard.KeyCodes.W),
        };
        this.attackKey = keyboard.addKey(PhaserLib.Input.Keyboard.KeyCodes.R);
        this.jumpKey = keyboard.addKey(PhaserLib.Input.Keyboard.KeyCodes.T);
        this.tabKey = keyboard.addKey(PhaserLib.Input.Keyboard.KeyCodes.TAB);
        this.shiftKey = keyboard.addKey(PhaserLib.Input.Keyboard.KeyCodes.SHIFT);
        this.muteKey = keyboard.addKey(PhaserLib.Input.Keyboard.KeyCodes.M);
        this.numberKeys = [
          PhaserLib.Input.Keyboard.KeyCodes.ONE,
          PhaserLib.Input.Keyboard.KeyCodes.TWO,
          PhaserLib.Input.Keyboard.KeyCodes.THREE,
          PhaserLib.Input.Keyboard.KeyCodes.FOUR,
          PhaserLib.Input.Keyboard.KeyCodes.FIVE,
          PhaserLib.Input.Keyboard.KeyCodes.SIX,
          PhaserLib.Input.Keyboard.KeyCodes.SEVEN,
          PhaserLib.Input.Keyboard.KeyCodes.EIGHT,
        ].map((keyCode) => keyboard.addKey(keyCode));
        keyboard.addCapture([
          PhaserLib.Input.Keyboard.KeyCodes.W,
          PhaserLib.Input.Keyboard.KeyCodes.A,
          PhaserLib.Input.Keyboard.KeyCodes.S,
          PhaserLib.Input.Keyboard.KeyCodes.D,
          PhaserLib.Input.Keyboard.KeyCodes.R,
          PhaserLib.Input.Keyboard.KeyCodes.T,
          PhaserLib.Input.Keyboard.KeyCodes.TAB,
          PhaserLib.Input.Keyboard.KeyCodes.ONE,
          PhaserLib.Input.Keyboard.KeyCodes.TWO,
          PhaserLib.Input.Keyboard.KeyCodes.THREE,
          PhaserLib.Input.Keyboard.KeyCodes.FOUR,
          PhaserLib.Input.Keyboard.KeyCodes.FIVE,
          PhaserLib.Input.Keyboard.KeyCodes.SIX,
          PhaserLib.Input.Keyboard.KeyCodes.SEVEN,
          PhaserLib.Input.Keyboard.KeyCodes.EIGHT,
          PhaserLib.Input.Keyboard.KeyCodes.M,
        ]);
        keyboard.once("keydown", () => bridge.audio.unlock());
      }

      bridge.onControls({
        attack: () => {
          bridge.audio.unlock();
          this.queueAttackInput();
        },
        cycle: (direction) => {
          bridge.audio.unlock();
          this.cycleSelection(direction);
        },
        direction: (direction, pressed) => {
          bridge.audio.unlock();
          if (pressed) this.touchDirections.add(direction);
          else this.touchDirections.delete(direction);
        },
        jump: () => {
          bridge.audio.unlock();
          this.pendingJump = true;
        },
        restart: () => {
          bridge.audio.unlock();
          bridge.audio.play("start");
          this.scene.restart();
        },
        select: (slot) => {
          bridge.audio.unlock();
          this.selectSlot(slot);
        },
        toggleSound: () => {
          bridge.audio.unlock();
          bridge.audio.toggleMuted();
          this.publishHud();
        },
      });

      this.events.once(PhaserLib.Scenes.Events.SHUTDOWN, () => {
        bridge.onControls(null);
      });
      bridge.audio.play("start");
      this.drawStreet();
      this.publishHud();
    }

    update(_time: number, delta: number) {
      this.readKeyboard();
      this.accumulatorMs += Math.min(delta, 50);
      while (this.accumulatorMs >= FIXED_STEP_MS) {
        this.stepSimulation(FIXED_STEP_MS);
        this.accumulatorMs -= FIXED_STEP_MS;
      }
      this.drawStreet();
      this.drawActors();
      this.drawBossProjectiles();
      this.drawHud();
    }

    private queueAttackInput() {
      const demoAttacker = this.debugImpactDemo
        ? this.actors.find(
            (actor) => actor.role === "enemy" && actor.slot === 0,
          )
        : null;
      const continuingCombo =
        this.debugImpactDemo === "combo" && demoAttacker?.state === "attack";
      if (
        this.debugImpactDemo &&
        !continuingCombo &&
        !this.prepareImpactDemoAttack()
      ) {
        return;
      }
      this.pendingAttackCount = Math.min(
        this.debugImpactDemo && this.debugImpactDemo !== "combo" ? 1 : 3,
        this.pendingAttackCount + 1,
      );
    }

    private readKeyboard() {
      if (!this.input.keyboard) return;
      if (PhaserLib.Input.Keyboard.JustDown(this.attackKey)) {
        this.queueAttackInput();
      }
      if (PhaserLib.Input.Keyboard.JustDown(this.jumpKey)) {
        this.pendingJump = true;
      }
      if (PhaserLib.Input.Keyboard.JustDown(this.tabKey)) {
        this.cycleSelection(this.shiftKey.isDown ? -1 : 1);
      }
      this.numberKeys.forEach((key, slot) => {
        if (PhaserLib.Input.Keyboard.JustDown(key)) this.selectSlot(slot);
      });
      if (PhaserLib.Input.Keyboard.JustDown(this.muteKey)) {
        bridge.audio.toggleMuted();
        this.publishHud();
      }
    }

    private stepSimulation(stepMs: number) {
      this.elapsedMs += stepMs;
      if (this.phase !== "playing") return;
      if (this.hitStopMs > 0) {
        this.hitStopMs -= stepMs;
        return;
      }

      this.triggerEncounterIfNeeded();
      this.updateHeroAi();
      this.updateGangAi();
      this.applyPlayerControl();

      const stepSeconds = stepMs / 1_000;
      for (const actor of this.actors) {
        this.updateActor(actor, stepMs, stepSeconds);
      }
      this.updateBossProjectiles(stepSeconds);
      this.updateGrapples();
      this.updateBossPhase();
      this.resolveBodySeparation();
      this.clampActorsAfterBodySeparation();
      this.removeDefeatedActors();
      this.updateEncounterState();

      if (this.activeEncounterIndex === null) {
        this.cameraX = advanceBrawlCameraX(
          this.cameraX,
          this.hero.x,
          BOARD_WIDTH,
        );
      } else if (this.encounterCameraX !== null) {
        this.cameraX = this.encounterCameraX;
      }

      if (
        this.nextEncounterIndex >= BRAWL_ENCOUNTERS.length &&
        this.activeEncounterIndex === null &&
        this.hero.x >= BRAWL_WORLD_LENGTH - 25
      ) {
        this.finish("lost");
      }
      if (this.elapsedMs - this.lastHudAtMs >= 90) {
        this.lastHudAtMs = this.elapsedMs;
        this.publishHud();
      }
      this.pendingAttackCount = 0;
      this.pendingJump = false;
    }

    private triggerEncounterIfNeeded() {
      if (this.activeEncounterIndex !== null) return;
      const triggered = getBrawlTriggeredEncounterIndex(
        this.hero.x,
        this.nextEncounterIndex,
      );
      if (triggered === null) return;
      const encounter = getBrawlEncounter(triggered);
      if (!encounter) return;
      this.activeEncounterIndex = triggered;
      this.encounterCameraX = this.cameraX;
      this.stageText.setText(`ENCOUNTER ${encounter.id} · ${encounter.label}`);
      const layout = getBrawlSpawnLayout(triggered, this.hero.x);
      layout.forEach((spawn, index) => {
        const entryOffset = [24, 68, 42, 86, 32, 76, 50, 94][index] ?? 24;
        const entryCameraX = this.encounterCameraX ?? this.cameraX;
        const x =
          spawn.entrySide === "left"
            ? entryCameraX - entryOffset
            : Math.max(
                spawn.x,
                entryCameraX + BOARD_WIDTH + entryOffset,
              );
        const actor = this.createActor({
          archetype: spawn.archetype,
          arrivesAtMs: this.elapsedMs + spawn.delayMs,
          entryOffsetX: entryOffset,
          entrySide: spawn.entrySide,
          role: spawn.archetype === "boss" ? "boss" : "enemy",
          slot: spawn.slot,
          x,
          y: spawn.y,
        });
        if (actor.role === "boss" && this.debugBossPhaseTwo) {
          actor.hp = actor.maxHp * 0.5;
        }
        if (actor.role === "boss" && this.debugBossShot) {
          actor.arrivesAtMs = this.elapsedMs;
          actor.attackReadyAtMs = this.elapsedMs;
          actor.x = this.hero.x + 205;
          actor.y = this.hero.y;
          actor.facing = -1;
          if (this.debugBossShotHold) {
            this.hero.decisionAtMs = this.elapsedMs + 15_000;
          }
          this.hero.moveX = 0;
          this.hero.moveY = 0;
        }
      });
      const firstSlot = layout[0]?.slot ?? -1;
      if (firstSlot >= 0) this.selectSlot(firstSlot);
      if (this.debugGrabDemo && encounter.id !== 7 && firstSlot >= 0) {
        const grabber = this.actors.find(
          (actor) => actor.slot === firstSlot && actor.role === "enemy",
        );
        if (grabber) {
          grabber.arrivesAtMs = this.elapsedMs;
          grabber.attackReadyAtMs = this.elapsedMs;
          grabber.x = this.hero.x + GRAB_HOLD_OFFSET_X;
          grabber.y = this.hero.y - GRAB_HOLD_OFFSET_Y;
          grabber.facing = -1;
          this.startGrapple(grabber, this.hero);
          grabber.grabStartedAtMs = this.elapsedMs + 15_000;
        }
      }
      bridge.audio.play(encounter.id === 7 ? "brawl-boss" : "brawl-step", encounter.id);
      this.publishHud();
    }

    private createActor({
      archetype,
      arrivesAtMs = 0,
      entryOffsetX = 0,
      entrySide = "right",
      role,
      slot,
      x,
      y,
    }: {
      archetype: BrawlArchetype;
      arrivesAtMs?: number;
      entryOffsetX?: number;
      entrySide?: BrawlEntrySide;
      role: BrawlRole;
      slot: number | null;
      x: number;
      y: number;
    }) {
      const stats = getBrawlArchetypeStats(archetype);
      const sprite = this.add
        .sprite(0, 0, BRAWL_FIGHTERS_TEXTURE, ARCHETYPE_ROW[archetype] * 8)
        .setOrigin(0.5, 0.96)
        .setDepth(100);
      const shadow = this.add
        .ellipse(
          0,
          0,
          archetype === "boss" ? 78 : 64,
          archetype === "boss" ? 18 : 15,
          0x010108,
          0.52,
        )
        .setDepth(80);
      const slotLabel = this.add
        .text(0, 0, slot === null ? "AI" : String(slot + 1), {
          backgroundColor: role === "hero" ? "#0b5b68" : "#18101f",
          color: role === "hero" ? "#dfffff" : ARCHETYPE_COLOR[archetype],
          fontFamily: "monospace",
          fontSize: "8px",
          fontStyle: "bold",
          padding: { x: 3, y: 1 },
        })
        .setOrigin(0.5, 1)
        .setDepth(510);
      const actor: BrawlActor = {
        actionElapsedMs: 0,
        actionHit: false,
        actionId: null,
        actionMs: 0,
        attackReadyAtMs:
          role === "hero" ? 0 : arrivesAtMs + (role === "boss" ? 820 : 520),
        autoReadyAtMs:
          role === "hero" ? 0 : arrivesAtMs + (role === "boss" ? 820 : 520),
        aiIntent: DEFAULT_INTENT,
        archetype,
        arrivesAtMs,
        baseDamageScale: stats.damageScale,
        baseSpeed: stats.speed,
        bossPhase: 1,
        bossProjectileLastFiredAtMs: Number.NEGATIVE_INFINITY,
        comboExpiresAtMs: 0,
        comboStep: 0,
        damageScale: stats.damageScale,
        deathAtMs: Number.POSITIVE_INFINITY,
        decisionAtMs: 0,
        entryCuePlayed: role === "hero",
        entryOffsetX,
        entrySide,
        facing: role === "hero" || entrySide === "left" ? 1 : -1,
        grabAction: null,
        grabActionDamage: 0,
        grabActionKnockback: 0,
        grabNextActionAtMs: 0,
        grabQueuedDirection: 0,
        grabQueuedThrow: false,
        grabStartedAtMs: 0,
        grabTargetId: null,
        grabThrowDirection: role === "hero" ? 1 : -1,
        heldById: null,
        heldStrikeCount: 0,
        hp: stats.maxHp,
        id: this.nextActorId,
        invulnerableUntilMs: 0,
        jumpAttackQueued: false,
        knockdownLandedAtStateMs: null,
        lives: role === "hero" ? BRAWL_HERO_STARTING_LIVES : 1,
        maxHp: stats.maxHp,
        moveX: 0,
        moveY: 0,
        pendingDeath: false,
        queuedAttacks: 0,
        recoilVx: 0,
        role,
        shadow,
        slot,
        slotLabel,
        speed: stats.speed,
        sprite,
        state: "idle",
        stateMs: 0,
        throwDamage: 0,
        throwLandingPending: false,
        throwVx: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        x,
        y,
        z: 0,
      };
      this.nextActorId += 1;
      this.actors.push(actor);
      return actor;
    }

    private setupImpactDemo() {
      const archetype =
        this.debugImpactDemo === "light" || this.debugImpactDemo === "combo"
          ? "striker"
          : "enforcer";
      const attackerDistance = this.debugImpactDemo === "combo" ? 44 : 58;
      this.hero.x = BRAWL_CAMERA_FOLLOW_OFFSET;
      this.hero.y = BRAWL_LANE_CENTER;
      if (this.debugImpactDemo === "final") this.hero.lives = 1;
      this.hero.moveX = 0;
      this.hero.moveY = 0;
      this.hero.decisionAtMs = Number.POSITIVE_INFINITY;
      this.hero.aiIntent = {
        attack: false,
        jump: false,
        label: "HOLD POSITION",
        moveX: 0,
        moveY: 0,
      };
      const attacker = this.createActor({
        archetype,
        arrivesAtMs: 0,
        role: "enemy",
        slot: 0,
        x: this.hero.x + attackerDistance,
        y: this.hero.y,
      });
      attacker.attackReadyAtMs = 0;
      attacker.entryCuePlayed = true;
      attacker.facing = -1;
      this.selectedSlot = 0;
      this.stageText.setText(
        this.debugImpactDemo === "combo"
          ? "COMBO QA · TAP R THREE TIMES"
          : this.debugImpactDemo === "light"
          ? "LIGHT IMPACT QA · PRESS R"
          : this.debugImpactDemo === "down"
            ? "KNOCKDOWN QA · PRESS R"
            : this.debugImpactDemo === "final"
              ? "FINAL KO QA · PRESS R"
              : "RESPAWN QA · PRESS R",
      );
    }

    private prepareImpactDemoAttack() {
      if (!this.debugImpactDemo) return true;
      const attacker = this.actors.find(
        (actor) => actor.role === "enemy" && actor.slot === 0,
      );
      if (
        !attacker ||
        (attacker.state !== "idle" && attacker.state !== "walk") ||
        (this.hero.state !== "idle" && this.hero.state !== "walk")
      ) {
        return false;
      }
      this.releaseActorGrapples(attacker);
      this.releaseActorGrapples(this.hero);
      this.clearBossProjectiles();
      this.hitStopMs = 0;
      this.hero.hp =
        this.debugImpactDemo === "ko" || this.debugImpactDemo === "final"
          ? 1
          : this.hero.maxHp;
      this.hero.x = BRAWL_CAMERA_FOLLOW_OFFSET;
      this.hero.y = BRAWL_LANE_CENTER;
      this.hero.z = 0;
      this.hero.vz = 0;
      this.hero.recoilVx = 0;
      this.hero.throwDamage = 0;
      this.hero.throwLandingPending = false;
      this.hero.throwVx = 0;
      this.hero.state = "idle";
      this.hero.stateMs = 0;
      this.hero.knockdownLandedAtStateMs = null;
      this.hero.invulnerableUntilMs = 0;
      attacker.hp = attacker.maxHp;
      attacker.x =
        this.hero.x + (this.debugImpactDemo === "combo" ? 44 : 58);
      attacker.y = this.hero.y;
      attacker.z = 0;
      attacker.vz = 0;
      attacker.recoilVx = 0;
      attacker.throwDamage = 0;
      attacker.throwLandingPending = false;
      attacker.throwVx = 0;
      attacker.facing = -1;
      attacker.comboStep = 0;
      attacker.queuedAttacks = 0;
      attacker.pendingDeath = false;
      attacker.state = "idle";
      attacker.stateMs = 0;
      attacker.knockdownLandedAtStateMs = null;
      attacker.attackReadyAtMs = this.elapsedMs;
      this.selectedSlot = 0;
      this.stageText.setText(
        this.debugImpactDemo === "combo"
          ? "JAB · CROSS · MOVING FINISHER"
          : this.debugImpactDemo === "light"
          ? "LONG KICK · WATCH IMPACT AND RECOIL"
          : this.debugImpactDemo === "down"
            ? "HEAVY HOOK · WATCH THE FULL FALL"
            : this.debugImpactDemo === "final"
              ? "FINAL HOOK · WATCH THE COMPLETE KO"
              : "LETHAL HOOK · WATCH FALL AND RESPAWN",
      );
      return true;
    }

    private updateHeroAi() {
      if (!this.canReceiveIntent(this.hero)) return;
      if (this.elapsedMs < this.hero.decisionAtMs) return;
      if (this.hero.jumpAttackQueued && this.hero.state === "jump") {
        this.hero.decisionAtMs = this.elapsedMs + BRAWL_AI_DECISION_MS;
        return;
      }
      const fighterThreats = this.getLivingEnemies().map((enemy) =>
        this.toThreatSnapshot(enemy),
      );
      const projectileThreats = this.bossProjectiles
        .map((projectile) =>
          getBrawlBossProjectileThreatSnapshot(
            projectile,
            this.getBossProjectileOwnerPhase(projectile),
          ),
        )
        .filter((threat): threat is BrawlThreatSnapshot => threat !== null);
      const threats = [...fighterThreats, ...projectileThreats];
      const encounter =
        this.activeEncounterIndex === null
          ? null
          : getBrawlEncounter(this.activeEncounterIndex);
      const gateX = encounter
        ? getBrawlCombatGateX(
            encounter.gateX,
            this.encounterCameraX ?? this.cameraX,
            BOARD_WIDTH,
          )
        : BRAWL_WORLD_LENGTH;
      const plan = this.debugAi
        ? planBrawlHeroAction({
            enemies: threats,
            gateX,
            hero: {
              airborne: this.hero.z > 0,
              comboStep: this.hero.comboStep,
              hp: this.hero.hp,
              x: this.hero.x,
              y: this.hero.y,
            },
          })
        : null;
      const intent =
        plan?.intent ??
        chooseBrawlHeroIntent({
          enemies: threats,
          gateX,
          hero: {
            airborne: this.hero.z > 0,
            comboStep: this.hero.comboStep,
            hp: this.hero.hp,
            x: this.hero.x,
            y: this.hero.y,
          },
        });
      this.hero.aiIntent = intent;
      this.hero.moveX = intent.moveX;
      this.hero.moveY = intent.moveY;
      this.hero.decisionAtMs = this.elapsedMs + BRAWL_AI_DECISION_MS;

      const nearest = this.getNearestOpponent(this.hero);
      if (nearest && intent.attack) {
        this.hero.facing = nearest.x >= this.hero.x ? 1 : -1;
      } else if (intent.moveX !== 0) {
        this.hero.facing = intent.moveX > 0 ? 1 : -1;
      }
      if (intent.jump && this.hero.z <= 0) {
        this.startJump(this.hero);
        this.hero.jumpAttackQueued = intent.attack;
      } else if (intent.attack) {
        this.startAttack(this.hero);
      }
      if (plan) {
        const debugNearest = this.getNearestOpponent(this.hero);
        this.debugText.setText(
          [
            `AI ${intent.label}`,
            `H ${this.hero.x.toFixed(1)},${this.hero.y.toFixed(1)} · G ${gateX.toFixed(1)}`,
            debugNearest
              ? `T ${debugNearest.x.toFixed(1)},${debugNearest.y.toFixed(1)} · ΔY ${Math.abs(debugNearest.y - this.hero.y).toFixed(1)}`
              : "T NONE",
            ...plan.alternatives
              .slice(0, 4)
              .map((alternative) =>
                `${alternative.score.toFixed(1).padStart(6)}  ${alternative.intent.label}`,
              ),
          ].join("\n"),
        );
      }
    }

    private updateGangAi() {
      const selected = this.getSelectedActor();
      const enemies = this.getLivingEnemies();

      if (this.hero.heldById !== null) {
        if (this.gangDirector.committedId !== null) {
          this.gangDirector = {
            committedId: null,
            lastAttackerId: this.gangDirector.committedId,
          };
        }
        for (const enemy of enemies) {
          if (enemy === selected || !this.canReceiveIntent(enemy)) continue;
          enemy.moveX = 0;
          enemy.moveY = 0;
          enemy.facing = this.hero.x >= enemy.x ? 1 : -1;
        }
        return;
      }

      const plan = planBrawlGangDirector({
        agents: enemies.map((enemy) => ({
          archetype: enemy.archetype,
          autoReadyAtMs: enemy.autoReadyAtMs,
          facing: enemy.facing,
          id: enemy.id,
          pendingDeath: enemy.pendingDeath,
          present:
            this.isActorPresent(enemy) &&
            enemy.grabTargetId === null &&
            enemy.heldById === null,
          selected: enemy === selected,
          state: enemy.state,
          x: enemy.x,
          y: enemy.y,
        })),
        director: this.gangDirector,
        hero: {
          state: this.hero.state,
          x: this.hero.x,
          y: this.hero.y,
        },
        nowMs: this.elapsedMs,
      });
      this.gangDirector = plan.state;

      const directives = new Map(
        plan.directives.map((directive) => [directive.actorId, directive]),
      );
      for (const enemy of enemies) {
        if (enemy === selected || !this.canReceiveIntent(enemy)) continue;
        const directive = directives.get(enemy.id);
        if (!directive) {
          enemy.moveX = 0;
          enemy.moveY = 0;
          continue;
        }
        enemy.moveX = directive.moveX;
        enemy.moveY = directive.moveY;
        enemy.facing = directive.facing;

        if (directive.jump) {
          this.startJump(enemy);
          if (enemy.state === "jump") {
            enemy.jumpAttackQueued = true;
            enemy.autoReadyAtMs = Math.max(
              enemy.autoReadyAtMs,
              this.elapsedMs + AUTONOMOUS_JUMP_RECOVERY_MS,
            );
          }
          continue;
        }
        if (!directive.attack) continue;

        const previousState = enemy.state;
        const previousActionId = enemy.actionId;
        const previousGrabTargetId = enemy.grabTargetId;
        this.startAttack(enemy);
        const startedAction =
          enemy.state !== previousState ||
          enemy.actionId !== previousActionId ||
          enemy.grabTargetId !== previousGrabTargetId;
        if (startedAction) {
          enemy.autoReadyAtMs = Math.max(
            enemy.autoReadyAtMs,
            this.elapsedMs +
              Math.max(enemy.actionMs, 320) +
              AUTONOMOUS_ATTACK_RECOVERY_MS,
          );
        }
      }
    }

    private applyPlayerControl() {
      const selected = this.getSelectedActor();
      if (!selected) {
        this.pendingAttackCount = 0;
        this.pendingJump = false;
        return;
      }
      const entryMoveX = getBrawlEntryMoveX(
        selected.x,
        this.encounterCameraX ?? this.cameraX,
        selected.entrySide,
        BOARD_WIDTH,
      );
      if (entryMoveX !== 0) {
        selected.moveX = entryMoveX;
        selected.moveY = 0;
        selected.facing = entryMoveX;
        this.pendingAttackCount = 0;
        this.pendingJump = false;
        return;
      }
      const left =
        this.movementKeys?.left?.isDown || this.touchDirections.has("left");
      const right =
        this.movementKeys?.right?.isDown || this.touchDirections.has("right");
      const up =
        this.movementKeys?.up?.isDown || this.touchDirections.has("up");
      const down =
        this.movementKeys?.down?.isDown || this.touchDirections.has("down");
      const requestedMoveX = ((right ? 1 : 0) - (left ? 1 : 0)) as
        | -1
        | 0
        | 1;
      const requestedMoveY = (down ? 1 : 0) - (up ? 1 : 0);
      for (let attack = 0; attack < this.pendingAttackCount; attack += 1) {
        this.startAttack(selected, requestedMoveX);
      }
      if (this.pendingJump) this.startJump(selected, requestedMoveX);
      if (!this.canReceiveIntent(selected)) {
        this.pendingJump = false;
        return;
      }
      selected.moveX = requestedMoveX;
      selected.moveY = requestedMoveY;
      if (selected.moveX !== 0) selected.facing = selected.moveX > 0 ? 1 : -1;
    }

    private updateActor(
      actor: BrawlActor,
      stepMs: number,
      stepSeconds: number,
    ) {
      if (actor.state === "dead") return;
      if (!this.isActorPresent(actor)) {
        actor.x = getBrawlPendingEntryX(
          actor.x,
          this.encounterCameraX ?? this.cameraX,
          actor.entryOffsetX,
          BOARD_WIDTH,
          actor.entrySide,
        );
        actor.vx = 0;
        actor.vy = 0;
        return;
      }
      if (actor.heldById !== null) {
        actor.vx = 0;
        actor.vy = 0;
        actor.recoilVx = 0;
        actor.throwVx = 0;
        return;
      }
      actor.stateMs += stepMs;
      if (actor.comboStep > 0 && this.elapsedMs > actor.comboExpiresAtMs) {
        actor.comboStep = 0;
      }
      if (Math.abs(actor.recoilVx) > 0.5) {
        actor.x += actor.recoilVx * stepSeconds;
        actor.recoilVx *= Math.exp(-9 * stepSeconds);
      } else {
        actor.recoilVx = 0;
      }
      if (Math.abs(actor.throwVx) > 0.5) {
        actor.x += actor.throwVx * stepSeconds;
        actor.throwVx *= Math.exp(-1.15 * stepSeconds);
      } else if (!actor.throwLandingPending) {
        actor.throwVx = 0;
      }

      if (actor.z > 0 || actor.vz > 0) {
        actor.z += actor.vz * stepSeconds;
        actor.vz -= JUMP_GRAVITY * stepSeconds;
        if (actor.z <= 0) {
          actor.z = 0;
          actor.vz = 0;
          if (actor.state === "jump") actor.state = "idle";
          if (actor.throwLandingPending) this.resolveThrowLanding(actor);
          this.markKnockdownLanding(actor);
        }
      }

      const groundedKnockdownElapsedMs =
        actor.knockdownLandedAtStateMs === null
          ? Number.NEGATIVE_INFINITY
          : actor.stateMs - actor.knockdownLandedAtStateMs;
      const courierKnockoutTransition =
        actor.role === "hero"
          ? getBrawlCourierKnockoutTransition({
              groundedElapsedMs: groundedKnockdownElapsedMs,
              groundPauseMs: BRAWL_KNOCKDOWN_GROUND_END_MS,
              lives: actor.lives,
              pendingKnockout: actor.pendingDeath,
              state: actor.state,
              z: actor.z,
            })
          : "none";
      if (courierKnockoutTransition === "respawn") {
        this.respawnHeroAfterKnockout();
        return;
      }
      if (courierKnockoutTransition === "defeat") {
        this.finalizeHeroDefeat();
        return;
      }
      if (
        actor.role !== "hero" &&
        shouldFinalizeBrawlDefeat({
          groundedElapsedMs: groundedKnockdownElapsedMs,
          pendingDeath: actor.pendingDeath,
          state: actor.state,
          z: actor.z,
        })
      ) {
        this.defeatEnemy(actor);
        return;
      }

      if (
        actor.jumpAttackQueued &&
        actor.z > 12 &&
        actor.vz <= 0 &&
        actor.state === "jump"
      ) {
        actor.jumpAttackQueued = false;
        this.startAttack(actor);
      }

      const preserveAirAttackMomentum =
        actor.state === "attack" && actor.actionId !== null && actor.z > 0;
      if (actor.state === "attack" && actor.actionId) {
        const previousActionElapsedMs = actor.actionElapsedMs;
        const attackTimeScale =
          actor.role === "boss"
            ? 1 /
              getBrawlBossPhaseMultipliers(actor.bossPhase)
                .attackDurationMultiplier
            : 1;
        actor.actionElapsedMs += stepMs * attackTimeScale;
        const attack = getBrawlAttackSpec(actor.actionId);
        const isGrabAction = actor.grabAction !== null;
        const lungeStartMs = attack.activeStartMs * 0.55;
        const lungeWindowMs = Math.max(1, attack.activeEndMs - lungeStartMs);
        const lungeElapsedMs = Math.max(
          0,
          Math.min(actor.actionElapsedMs, attack.activeEndMs) -
            Math.max(previousActionElapsedMs, lungeStartMs),
        );
        if (!isGrabAction) {
          actor.x +=
            actor.facing * attack.lunge * (lungeElapsedMs / lungeWindowMs);
        }
        if (
          !actor.actionHit &&
          actor.actionElapsedMs >= attack.activeStartMs &&
          previousActionElapsedMs <= attack.activeEndMs
        ) {
          actor.actionHit = isGrabAction
            ? this.resolveGrabAction(actor)
            : actor.role === "boss" && attack.id === "boss-chain-shot"
              ? this.fireBossProjectile(actor)
              : this.resolveAttack(actor, attack.id);
        }
        const canChainEarly =
          actor.grabAction === null &&
          actor.queuedAttacks > 0 &&
          actor.actionElapsedMs >= attack.activeEndMs + 55;
        if (actor.actionElapsedMs >= actor.actionMs || canChainEarly) {
          const completedAttack = actor.actionId;
          const completedGrabAction = actor.grabAction;
          const queuedAttacks = actor.queuedAttacks;
          const queuedDirection = actor.grabQueuedDirection;
          const queuedThrow = actor.grabQueuedThrow;
          actor.actionId = null;
          actor.actionElapsedMs = 0;
          actor.actionMs = 0;
          actor.grabAction = null;
          actor.grabQueuedDirection = 0;
          actor.grabQueuedThrow = false;
          actor.queuedAttacks = Math.max(0, queuedAttacks - 1);
          actor.state = actor.z > 0 ? "jump" : "idle";
          if (completedGrabAction === null) {
            if (completedAttack === "jab") actor.comboStep = 1;
            else if (completedAttack === "combo-cross") actor.comboStep = 2;
            else actor.comboStep = 0;
          } else {
            actor.comboStep = 0;
          }
          actor.comboExpiresAtMs = this.elapsedMs + 460;
          if (queuedThrow && actor.grabTargetId !== null) {
            this.startGrabFollowUp(actor, false, true, queuedDirection);
          } else if (queuedAttacks > 0) {
            this.startAttack(actor, queuedDirection);
          }
        }
      } else if (
        actor.state === "hit" &&
        actor.stateMs >= BRAWL_LIGHT_HIT_DURATION_MS
      ) {
        actor.state = actor.z > 0 ? "jump" : "idle";
        actor.stateMs = 0;
      } else if (
        actor.state === "knockdown" &&
        actor.knockdownLandedAtStateMs !== null &&
        actor.stateMs - actor.knockdownLandedAtStateMs >=
          BRAWL_KNOCKDOWN_DURATION_MS &&
        actor.z <= 0
      ) {
        actor.state = "idle";
        actor.stateMs = 0;
      }

      const canMove =
        actor.state === "idle" ||
        actor.state === "walk" ||
        actor.state === "jump";
      if (preserveAirAttackMomentum) {
        const momentum = stepBrawlAttackMomentum({
          airborneAttack: true,
          stepSeconds,
          vx: actor.vx,
          vy: actor.vy,
        });
        actor.x += momentum.deltaX;
        actor.y += momentum.deltaY;
        actor.vx = momentum.nextVx;
        actor.vy = momentum.nextVy;
      } else if (canMove) {
        const diagonalScale =
          actor.moveX !== 0 && actor.moveY !== 0 ? 0.72 : 1;
        const airScale = actor.z > 0 ? 0.82 : 1;
        actor.vx = actor.moveX * actor.speed * diagonalScale * airScale;
        actor.vy = actor.moveY * actor.speed * diagonalScale * airScale;
        actor.x += actor.vx * stepSeconds;
        actor.y += actor.vy * stepSeconds;
        actor.state =
          actor.z > 0
            ? "jump"
            : actor.moveX !== 0 || actor.moveY !== 0
              ? "walk"
              : "idle";
      } else {
        actor.vx = 0;
        actor.vy = 0;
      }

      const encounter =
        this.activeEncounterIndex === null
          ? null
          : getBrawlEncounter(this.activeEncounterIndex);
      const heroMaximumX = encounter
        ? getBrawlCombatGateX(
            encounter.gateX,
            this.encounterCameraX ?? this.cameraX,
            BOARD_WIDTH,
          )
        : BRAWL_WORLD_LENGTH;
      const minimumX =
        actor.role === "hero"
          ? getBrawlHeroMinimumX(this.cameraX)
          : this.cameraX - BRAWL_ENTRY_OFFSCREEN_MARGIN;
      const maximumX =
        actor.role === "hero"
          ? heroMaximumX
          : this.cameraX + BOARD_WIDTH + BRAWL_ENTRY_OFFSCREEN_MARGIN;
      actor.x = Math.max(minimumX, Math.min(maximumX, actor.x));
      actor.y = Math.max(BRAWL_LANE_TOP, Math.min(BRAWL_LANE_BOTTOM, actor.y));
    }

    private fireBossProjectile(actor: BrawlActor) {
      const spawnX = actor.x + actor.facing * 42;
      const projectile: BrawlBossProjectile = {
        active: true,
        direction: actor.facing,
        distanceTravelled: 0,
        id: this.nextBossProjectileId,
        ownerId: actor.id,
        previousX: spawnX,
        x: spawnX,
        y: actor.y,
        z: 0,
      };
      this.nextBossProjectileId -= 1;
      actor.bossProjectileLastFiredAtMs = this.elapsedMs;
      this.bossProjectiles.push(projectile);
      this.showBossProjectileRelease(
        spawnX - this.cameraX,
        actor.y,
        actor.facing,
      );
      this.stageText.setText("KING VEX · SHOCK KICK");
      bridge.audio.play("brawl-boss-shot", actor.id);
      return true;
    }

    private updateBossProjectiles(stepSeconds: number) {
      for (const projectile of this.bossProjectiles) {
        if (!projectile.active) continue;
        projectile.previousX = projectile.x;
        const remainingDistance = Math.max(
          0,
          BRAWL_BOSS_PROJECTILE_MAX_DISTANCE -
            projectile.distanceTravelled,
        );
        const travelled = Math.min(
          remainingDistance,
          BRAWL_BOSS_PROJECTILE_SPEED * stepSeconds,
        );
        projectile.x += projectile.direction * travelled;
        projectile.distanceTravelled += travelled;

        if (
          this.elapsedMs >= this.hero.invulnerableUntilMs &&
          isBrawlBossProjectileHit({ projectile, target: this.hero })
        ) {
          this.hitHeroWithBossProjectile(projectile);
          continue;
        }
        if (
          projectile.distanceTravelled >=
          BRAWL_BOSS_PROJECTILE_MAX_DISTANCE
        ) {
          projectile.active = false;
        }
      }
      this.bossProjectiles = this.bossProjectiles.filter(
        (projectile) => projectile.active,
      );
    }

    private hitHeroWithBossProjectile(projectile: BrawlBossProjectile) {
      projectile.active = false;
      this.releaseActorGrapples(this.hero);
      const damage = getBrawlBossProjectileDamage(
        this.getBossProjectileOwnerPhase(projectile),
      );
      this.hero.hp = Math.max(0, this.hero.hp - damage);
      this.hero.invulnerableUntilMs =
        this.elapsedMs + BRAWL_HIT_INVULNERABILITY_MS;
      this.hero.comboStep = 0;
      this.hero.queuedAttacks = 0;
      this.hero.jumpAttackQueued = false;
      this.hero.actionId = null;
      this.hero.actionElapsedMs = 0;
      this.hero.actionMs = 0;
      this.hero.recoilVx = projectile.direction * 390;
      this.hero.facing = projectile.direction === -1 ? 1 : -1;
      this.enterKnockdown(this.hero, {
        minimumZ: 4,
        verticalSpeed: 105,
      });
      this.showHitBurst(
        this.hero.x - this.cameraX,
        this.hero.y - this.hero.z,
        true,
      );
      this.stageText.setText(`SHOCKWAVE · ${damage} DAMAGE`);
      this.hitStopMs = 54;
      this.cameras.main.shake(105, 0.007);
      bridge.audio.play("brawl-hit", damage);
      if (this.hero.hp <= 0) this.beginHeroKnockout();
    }

    private getBossProjectileOwnerPhase(
      projectile: BrawlBossProjectile,
    ): BrawlBossPhase {
      const owner = this.actors.find(
        (actor) => actor.id === projectile.ownerId && actor.role === "boss",
      );
      return owner?.bossPhase ?? 1;
    }

    private clearBossProjectiles() {
      this.bossProjectiles = [];
      this.bossProjectileVisual.clear();
    }

    private enterHit(actor: BrawlActor) {
      actor.state = "hit";
      actor.stateMs = 0;
      actor.knockdownLandedAtStateMs = null;
    }

    private enterKnockdown(
      actor: BrawlActor,
      {
        grounded = false,
        minimumZ,
        verticalSpeed,
      }: {
        grounded?: boolean;
        minimumZ?: number;
        verticalSpeed?: number;
      } = {},
    ) {
      actor.state = "knockdown";
      actor.stateMs = 0;
      if (grounded) {
        actor.z = 0;
        actor.vz = 0;
        actor.knockdownLandedAtStateMs = 0;
        return;
      }
      if (minimumZ !== undefined) actor.z = Math.max(actor.z, minimumZ);
      if (verticalSpeed !== undefined) actor.vz = verticalSpeed;
      actor.knockdownLandedAtStateMs =
        actor.z <= 0 && actor.vz <= 0 ? 0 : null;
    }

    private markKnockdownLanding(actor: BrawlActor) {
      if (
        actor.state !== "knockdown" ||
        actor.knockdownLandedAtStateMs !== null
      ) {
        return;
      }
      actor.knockdownLandedAtStateMs = actor.stateMs;
      this.showKnockdownDust(
        actor.x - this.cameraX,
        actor.y,
        actor.recoilVx === 0 ? actor.facing : actor.recoilVx > 0 ? 1 : -1,
      );
    }

    private startJump(
      actor: BrawlActor,
      requestedMoveX = Math.sign(actor.moveX) as -1 | 0 | 1,
    ) {
      if (actor.grabTargetId !== null) {
        if (actor.state === "attack") {
          actor.grabQueuedDirection = requestedMoveX;
          actor.grabQueuedThrow = true;
        } else {
          this.startGrabFollowUp(actor, false, true, requestedMoveX);
        }
        return;
      }
      if (
        actor.heldById !== null ||
        actor.z > 0 ||
        actor.state === "attack" ||
        actor.state === "hit" ||
        actor.state === "knockdown" ||
        actor.state === "dead"
      ) {
        return;
      }
      actor.z = 1;
      actor.vz = actor.archetype === "boss" ? 195 : JUMP_VELOCITY;
      actor.jumpAttackQueued = false;
      actor.state = "jump";
      actor.stateMs = 0;
      bridge.audio.play("brawl-jump", actor.id);
    }

    private startAttack(
      actor: BrawlActor,
      requestedMoveX = Math.sign(actor.moveX) as -1 | 0 | 1,
    ) {
      if (this.elapsedMs < actor.attackReadyAtMs) return;
      if (actor.heldById !== null) return;
      if (actor.state === "attack") {
        actor.queuedAttacks = Math.min(2, actor.queuedAttacks + 1);
        if (actor.grabTargetId !== null && requestedMoveX !== 0) {
          actor.grabQueuedDirection = requestedMoveX;
        }
        return;
      }
      if (actor.grabTargetId !== null) {
        this.startGrabFollowUp(actor, true, false, requestedMoveX);
        return;
      }
      if (
        actor.state === "hit" ||
        actor.state === "knockdown" ||
        actor.state === "dead"
      ) {
        return;
      }
      const target = this.getNearestOpponent(actor);
      const targetDistance = target
        ? Math.hypot(target.x - actor.x, (target.y - actor.y) * 1.35)
        : Number.POSITIVE_INFINITY;
      const targetIsInFront = Boolean(
        target && (target.x - actor.x) * actor.facing >= 0,
      );
      const targetIsInProjectileLane = Boolean(
        target &&
          Math.abs(target.y - actor.y) <= BRAWL_BOSS_PROJECTILE_DEPTH + 6,
      );
      if (
        target &&
        actor.archetype !== "enforcer" &&
        actor.archetype !== "boss" &&
        target.heldById === null &&
        target.grabTargetId === null &&
        this.elapsedMs >= target.invulnerableUntilMs &&
        canStartBrawlGrab({ grabber: actor, target })
      ) {
        this.startGrapple(actor, target);
        return;
      }
      const actionId = resolveBrawlContextAttack({
        airborne: actor.z > 0,
        archetype: actor.archetype,
        bossProjectileCooldownRemainingMs:
          actor.role === "boss" &&
          targetIsInFront &&
          targetIsInProjectileLane
            ? getBrawlBossProjectileCooldownRemainingMs(
                this.elapsedMs,
                actor.bossProjectileLastFiredAtMs,
              )
            : Number.POSITIVE_INFINITY,
        comboAvailable:
          actor.comboStep > 0 && this.elapsedMs <= actor.comboExpiresAtMs,
        comboStep: actor.comboStep,
        descending: actor.vz <= 0,
        movingTowardTarget:
          Boolean(target) &&
          actor.moveX !== 0 &&
          Math.sign((target?.x ?? actor.x) - actor.x) === actor.moveX,
        targetDistance,
        targetStunned: false,
      });
      const attack = getBrawlAttackSpec(actionId);
      actor.actionElapsedMs = 0;
      actor.actionHit = false;
      actor.actionId = actionId;
      actor.actionMs = attack.durationMs;
      actor.moveX = 0;
      actor.moveY = 0;
      actor.state = "attack";
      actor.stateMs = 0;
    }

    private startGrapple(grabber: BrawlActor, target: BrawlActor) {
      grabber.grabTargetId = target.id;
      grabber.grabStartedAtMs = this.elapsedMs;
      grabber.grabNextActionAtMs =
        this.elapsedMs + GRAB_AUTONOMOUS_FOLLOW_UP_MS;
      grabber.grabAction = null;
      grabber.grabActionDamage = 0;
      grabber.grabActionKnockback = 0;
      grabber.grabQueuedDirection = 0;
      grabber.grabQueuedThrow = false;
      grabber.grabThrowDirection = grabber.facing;
      grabber.heldStrikeCount = 0;
      grabber.queuedAttacks = 0;
      grabber.moveX = 0;
      grabber.moveY = 0;
      grabber.state = "idle";
      grabber.stateMs = 0;

      target.heldById = grabber.id;
      target.actionId = null;
      target.actionElapsedMs = 0;
      target.actionMs = 0;
      target.comboStep = 0;
      target.jumpAttackQueued = false;
      target.queuedAttacks = 0;
      target.moveX = 0;
      target.moveY = 0;
      target.recoilVx = 0;
      target.throwVx = 0;
      target.z = 0;
      target.vz = 0;
      this.enterHit(target);
      this.syncGrapplePair(grabber, target, true);

      this.stageText.setText(
        grabber.slot === this.selectedSlot
          ? "GRAB · R STRIKES · DIRECTION + R THROWS"
          : "GRAPPLE · BREAK THE HOLD",
      );
      this.showGrabCue(target.x - this.cameraX, target.y);
      bridge.audio.play("brawl-swing", grabber.id);
    }

    private startGrabFollowUp(
      grabber: BrawlActor,
      attackPressed: boolean,
      jumpPressed: boolean,
      requestedMoveX: -1 | 0 | 1,
    ) {
      const target = this.actors.find(
        (candidate) =>
          candidate.id === grabber.grabTargetId &&
          candidate.heldById === grabber.id,
      );
      if (!target) {
        this.releaseGrapple(grabber, null);
        return;
      }
      const followUp = resolveBrawlGrabFollowUp({
        attackPressed,
        facing: grabber.facing,
        heldStrikeCount: grabber.heldStrikeCount,
        jumpPressed,
        moveX: requestedMoveX,
        target,
      });
      if (followUp.kind === "hold") return;
      if (followUp.kind === "release") {
        this.releaseGrapple(grabber, target);
        return;
      }

      grabber.grabAction = followUp.kind;
      grabber.grabActionDamage = followUp.damage;
      grabber.grabActionKnockback = followUp.knockback;
      grabber.grabThrowDirection = followUp.direction;
      grabber.heldStrikeCount = followUp.heldStrikeCount;
      grabber.grabNextActionAtMs =
        this.elapsedMs + GRAB_AUTONOMOUS_FOLLOW_UP_MS;
      grabber.actionElapsedMs = 0;
      grabber.actionHit = false;
      grabber.actionId = "grab-strike";
      grabber.actionMs =
        followUp.kind === "throw"
          ? GRAB_THROW_DURATION_MS
          : GRAB_STRIKE_DURATION_MS;
      grabber.moveX = 0;
      grabber.moveY = 0;
      grabber.state = "attack";
      grabber.stateMs = 0;
      this.enterHit(target);
      this.stageText.setText(
        followUp.kind === "throw"
          ? "THROW · COMMIT"
          : `HELD STRIKE ${followUp.heldStrikeCount} / 2`,
      );
    }

    private resolveGrabAction(grabber: BrawlActor) {
      const target = this.actors.find(
        (candidate) =>
          candidate.id === grabber.grabTargetId &&
          candidate.heldById === grabber.id,
      );
      if (!target || !grabber.grabAction) {
        this.releaseGrapple(grabber, target ?? null);
        return false;
      }
      if (!canBrawlTargetReceiveHit(target)) {
        this.releaseGrapple(grabber, target);
        return false;
      }

      if (grabber.grabAction === "throw") {
        target.throwDamage = Math.round(
          grabber.grabActionDamage * grabber.damageScale,
        );
        target.throwLandingPending = true;
        target.throwVx =
          grabber.grabThrowDirection *
          grabber.grabActionKnockback *
          GRAB_THROW_LAUNCH_SPEED;
        target.facing = grabber.grabThrowDirection > 0 ? -1 : 1;
        this.enterKnockdown(target, {
          minimumZ: 14,
          verticalSpeed: GRAB_THROW_VERTICAL_SPEED,
        });
        target.invulnerableUntilMs = this.elapsedMs + 650;
        this.showThrowTrail(
          target.x - this.cameraX,
          target.y - target.z,
          grabber.grabThrowDirection,
        );
        this.releaseGrapple(grabber, target, true, true);
        this.stageText.setText("THROW · AIRBORNE");
        bridge.audio.play("brawl-swing", grabber.id + 40);
        return true;
      }

      const damage = Math.round(
        grabber.grabActionDamage * grabber.damageScale,
      );
      target.hp = Math.max(0, target.hp - damage);
      target.invulnerableUntilMs = this.elapsedMs + 105;
      this.enterHit(target);
      this.showHitBurst(target.x - this.cameraX, target.y, false);
      this.hitStopMs = 26;
      this.cameras.main.shake(50, 0.0025);
      bridge.audio.play("brawl-hit", damage);
      if (target.hp <= 0) {
        this.releaseGrapple(grabber, target, true, true);
        if (target.role === "hero") this.beginHeroKnockout();
        else this.beginEnemyDefeat(target);
      }
      return true;
    }

    private updateGrapples() {
      for (const grabber of this.actors) {
        if (grabber.grabTargetId === null) continue;
        const target = this.actors.find(
          (candidate) =>
            candidate.id === grabber.grabTargetId &&
            candidate.heldById === grabber.id,
        );
        if (!target) {
          this.releaseGrapple(grabber, null);
          continue;
        }
        const reason = getBrawlGrabBreakReason({
          elapsedMs: this.elapsedMs - grabber.grabStartedAtMs,
          grabber,
          target,
        });
        if (reason) {
          if (reason === "expired" && grabber.grabAction === null) {
            this.startGrabFollowUp(grabber, false, true, 0);
          } else if (reason !== "expired") {
            this.releaseGrapple(grabber, target);
          }
          continue;
        }

        this.syncGrapplePair(grabber, target);
        const playerControlled =
          grabber.role !== "hero" && grabber.slot === this.selectedSlot;
        if (
          !playerControlled &&
          grabber.grabAction === null &&
          this.elapsedMs >= grabber.grabNextActionAtMs
        ) {
          this.startGrabFollowUp(grabber, true, false, 0);
        }
      }
    }

    private syncGrapplePair(
      grabber: BrawlActor,
      target: BrawlActor,
      immediate = false,
    ) {
      const desiredX = grabber.x + grabber.facing * GRAB_HOLD_OFFSET_X;
      const desiredY = grabber.y + GRAB_HOLD_OFFSET_Y;
      const blend = immediate ? 1 : 0.58;
      target.x += (desiredX - target.x) * blend;
      target.y += (desiredY - target.y) * blend;
      target.z = 0;
      target.vz = 0;
      target.facing = grabber.facing > 0 ? -1 : 1;
      target.state = "hit";
      grabber.moveX = 0;
      grabber.moveY = 0;
    }

    private releaseGrapple(
      grabber: BrawlActor,
      target: BrawlActor | null,
      preserveTargetState = false,
      preserveGrabberAction = false,
    ) {
      if (target?.heldById === grabber.id) {
        target.heldById = null;
        if (
          !preserveTargetState &&
          target.state !== "dead" &&
          target.state !== "knockdown"
        ) {
          this.enterHit(target);
        }
      }
      grabber.grabTargetId = null;
      grabber.grabStartedAtMs = 0;
      grabber.grabNextActionAtMs = 0;
      grabber.grabQueuedDirection = 0;
      grabber.grabQueuedThrow = false;
      grabber.heldStrikeCount = 0;
      if (!preserveGrabberAction) {
        grabber.grabAction = null;
        grabber.grabActionDamage = 0;
        grabber.grabActionKnockback = 0;
        if (grabber.actionId === "grab-strike") {
          grabber.actionId = null;
          grabber.actionElapsedMs = 0;
          grabber.actionMs = 0;
          grabber.queuedAttacks = 0;
          if (
            grabber.state !== "dead" &&
            grabber.state !== "hit" &&
            grabber.state !== "knockdown"
          ) {
            grabber.state = "idle";
            grabber.stateMs = 0;
          }
        }
      }
    }

    private releaseActorGrapples(actor: BrawlActor) {
      if (actor.grabTargetId !== null) {
        const target = this.actors.find(
          (candidate) => candidate.id === actor.grabTargetId,
        );
        this.releaseGrapple(actor, target ?? null);
      }
      if (actor.heldById !== null) {
        const grabber = this.actors.find(
          (candidate) => candidate.id === actor.heldById,
        );
        if (grabber) this.releaseGrapple(grabber, actor, true);
        else actor.heldById = null;
      }
    }

    private resolveThrowLanding(target: BrawlActor) {
      const damage = target.throwDamage;
      const wasDead = target.state === "dead";
      target.throwDamage = 0;
      target.throwLandingPending = false;
      target.throwVx = 0;
      if (damage <= 0 || wasDead) return;

      target.hp = Math.max(0, target.hp - damage);
      target.invulnerableUntilMs =
        this.elapsedMs + BRAWL_HIT_INVULNERABILITY_MS;
      this.showHitBurst(target.x - this.cameraX, target.y, true);
      this.stageText.setText(`BODY SLAM · ${damage} DAMAGE`);
      this.hitStopMs = 62;
      this.cameras.main.shake(105, 0.007);
      bridge.audio.play("brawl-hit", damage + 20);
      if (target.hp <= 0) {
        if (target.role === "hero") this.beginHeroKnockout();
        else this.beginEnemyDefeat(target);
      }
    }

    private resolveAttack(actor: BrawlActor, attackId: BrawlAttackId) {
      const attack = getBrawlAttackSpec(attackId);
      const maximumTargets =
        actor.role === "hero" &&
        (attack.knockdown || attack.id === "long-kick")
          ? 2
          : 1;
      const targets = this.actors
        .filter(
          (candidate) =>
            this.isActorPresent(candidate) &&
            !candidate.pendingDeath &&
            candidate.heldById === null &&
            canBrawlTargetReceiveHit(candidate) &&
            candidate.role !== actor.role &&
            !(
              actor.role !== "hero" &&
              candidate.role !== "hero"
            ) &&
            this.elapsedMs >= candidate.invulnerableUntilMs &&
            isBrawlAttackHit({
              attacker: actor,
              attack,
              target: candidate,
            }),
        )
        .sort(
          (left, right) =>
            Math.hypot(left.x - actor.x, left.y - actor.y) -
            Math.hypot(right.x - actor.x, right.y - actor.y),
        )
        .slice(0, maximumTargets);
      if (targets.length === 0) {
        bridge.audio.play("brawl-swing", actor.id);
        return false;
      }
      const damage = Math.round(attack.damage * actor.damageScale);
      for (const target of targets) {
        this.releaseActorGrapples(target);
        target.hp = Math.max(0, target.hp - damage);
        target.invulnerableUntilMs =
          this.elapsedMs + BRAWL_HIT_INVULNERABILITY_MS;
        target.comboStep = 0;
        target.queuedAttacks = 0;
        target.jumpAttackQueued = false;
        target.actionId = null;
        target.actionElapsedMs = 0;
        target.recoilVx = actor.facing * attack.knockback * 8;
        target.facing = actor.x >= target.x ? 1 : -1;
        if (attack.knockdown) {
          this.enterKnockdown(target, {
            minimumZ: 4,
            verticalSpeed: 105,
          });
        } else {
          this.enterHit(target);
        }
        this.showHitBurst(
          target.x - this.cameraX,
          target.y - target.z,
          attack.knockdown,
        );

        if (target.hp <= 0) {
          if (target.role === "hero") this.beginHeroKnockout();
          else this.beginEnemyDefeat(target);
        }
      }
      this.hitStopMs = attack.knockdown ? 58 : 34;
      this.cameras.main.shake(
        attack.knockdown ? 90 : 55,
        attack.knockdown ? 0.006 : 0.003,
      );
      bridge.audio.play("brawl-hit", damage);
      return true;
    }

    private beginHeroKnockout() {
      if (this.hero.pendingDeath || this.phase !== "playing") return;
      this.releaseActorGrapples(this.hero);
      this.clearBossProjectiles();
      this.hero.hp = 0;
      this.hero.lives -= 1;
      this.hero.pendingDeath = true;
      this.hero.moveX = 0;
      this.hero.moveY = 0;
      this.hero.vx = 0;
      this.hero.vy = 0;
      this.hero.actionId = null;
      this.hero.actionElapsedMs = 0;
      this.hero.actionMs = 0;
      this.hero.queuedAttacks = 0;
      this.hero.jumpAttackQueued = false;
      this.hero.comboStep = 0;
      if (this.hero.state !== "knockdown") {
        this.enterKnockdown(this.hero, {
          minimumZ: 4,
          verticalSpeed: 105,
        });
      }
      bridge.audio.play("brawl-ko", this.hero.lives);
      this.stageText.setText(
        this.hero.lives > 0
          ? `COURIER KO · ${this.hero.lives} LIVES LEFT`
          : "FINAL LIFE · WATCH THE COURIER FALL",
      );
      this.publishHud();
    }

    private respawnHeroAfterKnockout() {
      const encounter =
        this.activeEncounterIndex === null
          ? null
          : getBrawlEncounter(this.activeEncounterIndex);
      const heroMaximumX = encounter
        ? getBrawlCombatGateX(
            encounter.gateX,
            this.encounterCameraX ?? this.cameraX,
            BOARD_WIDTH,
          )
        : BRAWL_WORLD_LENGTH;
      const respawnPosition = clampBrawlPostSeparationPosition({
        heroMinimumX: getBrawlHeroMinimumX(this.cameraX),
        heroMaximumX,
        laneBottom: BRAWL_LANE_BOTTOM,
        laneTop: BRAWL_LANE_TOP,
        role: "hero",
        x: this.hero.x,
        y: this.hero.y,
      });
      this.hero.pendingDeath = false;
      this.hero.hp = BRAWL_HERO_MAX_HEALTH;
      this.hero.x = respawnPosition.x;
      this.hero.y = respawnPosition.y;
      this.hero.z = 0;
      this.hero.vz = 0;
      this.hero.vx = 0;
      this.hero.vy = 0;
      this.hero.recoilVx = 0;
      this.hero.throwDamage = 0;
      this.hero.throwLandingPending = false;
      this.hero.throwVx = 0;
      this.hero.state = "idle";
      this.hero.stateMs = 0;
      this.hero.knockdownLandedAtStateMs = null;
      this.hero.decisionAtMs = this.elapsedMs;
      this.hero.invulnerableUntilMs = this.elapsedMs + 1_250;
      this.stageText.setText(`COURIER BACK UP · ${this.hero.lives} LIVES LEFT`);
      this.publishHud();
    }

    private finalizeHeroDefeat() {
      this.hero.pendingDeath = false;
      this.hero.state = "dead";
      this.hero.stateMs = 0;
      this.hero.knockdownLandedAtStateMs = null;
      this.hero.deathAtMs = Number.POSITIVE_INFINITY;
      this.hero.moveX = 0;
      this.hero.moveY = 0;
      this.hero.vx = 0;
      this.hero.vy = 0;
      this.hero.recoilVx = 0;
      this.hero.throwDamage = 0;
      this.hero.throwLandingPending = false;
      this.hero.throwVx = 0;
      this.finish("won");
    }

    private beginEnemyDefeat(target: BrawlActor) {
      if (target.pendingDeath || target.state === "dead") return;
      this.releaseActorGrapples(target);
      target.hp = 0;
      target.pendingDeath = true;
      target.moveX = 0;
      target.moveY = 0;
      target.actionId = null;
      target.actionElapsedMs = 0;
      target.actionMs = 0;
      target.queuedAttacks = 0;
      if (target.state !== "knockdown") {
        this.enterKnockdown(target, {
          minimumZ: 4,
          verticalSpeed: 105,
        });
      }
      if (target.slot === this.selectedSlot) this.selectNearestEnemy();
      if (target.role === "boss") {
        this.clearBossProjectiles();
        this.stageText.setText("FINAL BOSS KO · WATCH HIM FALL");
      }
      this.publishHud();
    }

    private defeatEnemy(target: BrawlActor) {
      this.releaseActorGrapples(target);
      target.hp = 0;
      target.pendingDeath = false;
      target.state = "dead";
      target.stateMs = 0;
      target.knockdownLandedAtStateMs = null;
      target.deathAtMs = this.elapsedMs + (target.role === "boss" ? 1_250 : 760);
      target.moveX = 0;
      target.moveY = 0;
      target.throwDamage = 0;
      target.throwLandingPending = false;
      target.throwVx = 0;
      if (target.slot === this.selectedSlot) this.selectNearestEnemy();
      if (target.role === "boss") {
        this.clearBossProjectiles();
        this.stageText.setText("FINAL BOSS DOWN · EXIT OPEN");
        bridge.audio.play("loss");
      } else {
        bridge.audio.play("brawl-ko", target.id);
      }
    }

    private removeDefeatedActors() {
      const survivors: BrawlActor[] = [];
      for (const actor of this.actors) {
        if (
          actor.role !== "hero" &&
          actor.state === "dead" &&
          this.elapsedMs >= actor.deathAtMs
        ) {
          actor.sprite.destroy();
          actor.shadow.destroy();
          actor.slotLabel.destroy();
          continue;
        }
        survivors.push(actor);
      }
      this.actors = survivors;
    }

    private updateEncounterState() {
      if (this.activeEncounterIndex === null) return;
      if (this.getRemainingEnemies().length > 0) return;
      const completed = getBrawlEncounter(this.activeEncounterIndex);
      this.nextEncounterIndex = this.activeEncounterIndex + 1;
      this.activeEncounterIndex = null;
      this.encounterCameraX = null;
      this.selectedSlot = -1;
      this.stageText.setText(
        completed?.id === 7
          ? "THE EXIT IS OPEN · KEEP MOVING"
          : "STREET CLEAR · THE COURIER ADVANCES",
      );
      this.publishHud();
    }

    private updateBossPhase() {
      const boss = this.getLivingEnemies().find(
        (actor) => actor.role === "boss",
      );
      if (!boss) return;
      const phase = getBrawlBossPhase(boss.hp, boss.maxHp);
      const multipliers = getBrawlBossPhaseMultipliers(phase);
      boss.speed = boss.baseSpeed * multipliers.speedMultiplier;
      boss.damageScale = boss.baseDamageScale * multipliers.damageMultiplier;
      if (phase === boss.bossPhase) return;

      boss.bossPhase = phase;
      if (phase !== 2) return;
      this.releaseActorGrapples(boss);
      boss.actionId = null;
      boss.actionElapsedMs = 0;
      boss.actionMs = 0;
      boss.queuedAttacks = 0;
      boss.jumpAttackQueued = false;
      boss.moveX = 0;
      boss.moveY = 0;
      boss.recoilVx = 0;
      this.enterHit(boss);
      boss.invulnerableUntilMs = Math.max(
        boss.invulnerableUntilMs,
        this.elapsedMs + 720,
      );
      boss.attackReadyAtMs = Math.max(
        boss.attackReadyAtMs,
        this.elapsedMs + 720,
      );
      this.stageText.setText("KING VEX · PHASE TWO");
      this.showHitBurst(boss.x - this.cameraX, boss.y - boss.z, true);
      this.cameras.main.shake(240, 0.012);
      bridge.audio.play("brawl-boss", boss.id + 20);
      this.publishHud();
    }

    private resolveBodySeparation() {
      const living = this.actors.filter(
        (actor) =>
          this.isActorPresent(actor) &&
          actor.heldById === null &&
          actor.state !== "dead" &&
          actor.state !== "knockdown" &&
          actor.z < 18,
      );
      for (let leftIndex = 0; leftIndex < living.length; leftIndex += 1) {
        const left = living[leftIndex];
        if (!left) continue;
        for (let rightIndex = leftIndex + 1; rightIndex < living.length; rightIndex += 1) {
          const right = living[rightIndex];
          if (!right) continue;
          const dx = right.x - left.x;
          const dy = (right.y - left.y) * 1.35;
          const distance = Math.hypot(dx, dy);
          const minimum =
            left.archetype === "boss" || right.archetype === "boss" ? 56 : 44;
          if (distance >= minimum || distance < 0.001) continue;
          const overlap = minimum - distance;
          const nx = dx / distance;
          const ny = dy / distance / 1.35;
          left.x -= nx * overlap * 0.5;
          left.y -= ny * overlap * 0.5;
          right.x += nx * overlap * 0.5;
          right.y += ny * overlap * 0.5;
        }
      }
    }

    private clampActorsAfterBodySeparation() {
      const encounter =
        this.activeEncounterIndex === null
          ? null
          : getBrawlEncounter(this.activeEncounterIndex);
      const heroMaximumX = encounter
        ? getBrawlCombatGateX(
            encounter.gateX,
            this.encounterCameraX ?? this.cameraX,
            BOARD_WIDTH,
          )
        : BRAWL_WORLD_LENGTH;
      for (const actor of this.actors) {
        const position = clampBrawlPostSeparationPosition({
          heroMinimumX: getBrawlHeroMinimumX(this.cameraX),
          heroMaximumX,
          laneBottom: BRAWL_LANE_BOTTOM,
          laneTop: BRAWL_LANE_TOP,
          role: actor.role,
          x: actor.x,
          y: actor.y,
        });
        actor.x = position.x;
        actor.y = position.y;
      }
    }

    private canReceiveIntent(actor: BrawlActor) {
      return (
        this.isActorPresent(actor) &&
        actor.grabTargetId === null &&
        actor.heldById === null &&
        actor.state !== "attack" &&
        actor.state !== "hit" &&
        actor.state !== "knockdown" &&
        actor.state !== "dead"
      );
    }

    private isActorPresent(actor: BrawlActor) {
      return actor.role === "hero" || this.elapsedMs >= actor.arrivesAtMs;
    }

    private getRemainingEnemies() {
      return this.actors.filter(
        (actor) => actor.role !== "hero" && actor.state !== "dead",
      );
    }

    private getLivingEnemies() {
      return this.getRemainingEnemies().filter(
        (actor) => this.isActorPresent(actor) && !actor.pendingDeath,
      );
    }

    private getSelectedActor() {
      return (
        this.getLivingEnemies().find(
          (actor) => actor.slot === this.selectedSlot,
        ) ?? null
      );
    }

    private getNearestOpponent(actor: BrawlActor) {
      const candidates = this.actors.filter(
        (candidate) =>
          this.isActorPresent(candidate) &&
          !candidate.pendingDeath &&
          candidate.heldById === null &&
          canBrawlTargetReceiveHit(candidate) &&
          (actor.role === "hero"
            ? candidate.role !== "hero"
            : candidate.role === "hero"),
      );
      return (
        candidates.sort(
          (left, right) =>
            Math.hypot(left.x - actor.x, (left.y - actor.y) * 1.35) -
            Math.hypot(right.x - actor.x, (right.y - actor.y) * 1.35),
        )[0] ?? null
      );
    }

    private toThreatSnapshot(actor: BrawlActor): BrawlThreatSnapshot {
      const attack = actor.actionId ? getBrawlAttackSpec(actor.actionId) : null;
      const isBossProjectileWindup = attack?.id === "boss-chain-shot";
      return {
        action: actor.state,
        attackActiveInMs: attack
          ? Math.max(0, attack.activeStartMs - actor.actionElapsedMs)
          : Number.POSITIVE_INFINITY,
        attackDamage: isBossProjectileWindup
          ? getBrawlBossProjectileDamage(actor.bossPhase)
          : (attack?.damage ?? 9),
        attackDepth: isBossProjectileWindup
          ? BRAWL_BOSS_PROJECTILE_DEPTH
          : (attack?.depth ?? 23),
        attackRange: isBossProjectileWindup
          ? BRAWL_BOSS_PROJECTILE_MAX_DISTANCE
          : (attack?.range ?? 48),
        facing: actor.facing,
        hp: actor.hp,
        id: actor.id,
        kind: "fighter",
        selected: actor.slot === this.selectedSlot,
        vx: actor.vx,
        vy: actor.vy,
        x: actor.x,
        y: actor.y,
      };
    }

    private selectSlot(slot: number) {
      const actor = this.getLivingEnemies().find(
        (candidate) => candidate.slot === slot,
      );
      if (!actor) return;
      this.selectedSlot = slot;
      bridge.audio.play("select", slot);
      this.publishHud();
    }

    private cycleSelection(direction: -1 | 1) {
      const activeSlots = Array.from({ length: BRAWL_MAX_ENEMIES }, (_, slot) =>
        this.getLivingEnemies().some((actor) => actor.slot === slot),
      );
      const current = this.selectedSlot >= 0 ? this.selectedSlot : direction > 0 ? -1 : 0;
      const next = getNextBrawlSlot(activeSlots, current, direction);
      if (next >= 0) this.selectSlot(next);
    }

    private selectNearestEnemy() {
      const nearest = this.getLivingEnemies()
        .filter((actor) => actor.hp > 0)
        .sort(
          (left, right) =>
            Math.hypot(left.x - this.hero.x, left.y - this.hero.y) -
            Math.hypot(right.x - this.hero.x, right.y - this.hero.y),
        )[0];
      this.selectedSlot = nearest?.slot ?? -1;
      this.publishHud();
    }

    private drawActors() {
      this.selectionVisual.clear();
      this.entryVisual.clear();
      const selected = this.getSelectedActor();
      for (const actor of this.actors) {
        const present = this.isActorPresent(actor);
        if (!present) {
          actor.sprite.setVisible(false);
          actor.shadow.setVisible(false);
          actor.slotLabel.setVisible(false);
          const remainingMs = actor.arrivesAtMs - this.elapsedMs;
          if (actor.role !== "hero" && remainingMs <= 260) {
            const color = Number.parseInt(
              ARCHETYPE_COLOR[actor.archetype].slice(1),
              16,
            );
            const pulse = Math.floor(remainingMs / 90) % 2 === 0 ? 0.9 : 0.42;
            const edgeX = actor.entrySide === "left" ? 7 : BOARD_WIDTH - 7;
            const baseX = actor.entrySide === "left" ? 18 : BOARD_WIDTH - 18;
            const dashX = actor.entrySide === "left" ? 20 : BOARD_WIDTH - 29;
            this.entryVisual.fillStyle(color, pulse);
            this.entryVisual.fillTriangle(
              edgeX,
              actor.y,
              baseX,
              actor.y - 7,
              baseX,
              actor.y + 7,
            );
            this.entryVisual.fillRect(dashX, actor.y - 1, 9, 3);
          }
          continue;
        }
        const screenX = actor.x - this.cameraX;
        const screenY = actor.y - actor.z;
        const visible = screenX > -115 && screenX < BOARD_WIDTH + 115;
        if (
          actor.role !== "hero" &&
          !actor.entryCuePlayed &&
          (actor.entrySide === "left"
            ? screenX > -18
            : screenX < BOARD_WIDTH + 18)
        ) {
          actor.entryCuePlayed = true;
          const entryX = Math.max(7, Math.min(screenX, BOARD_WIDTH - 7));
          if (actor.role === "boss") {
            this.showBossEntrance(entryX, actor.y);
          } else {
            this.showEntryDust(
              entryX,
              actor.y,
              Number.parseInt(ARCHETYPE_COLOR[actor.archetype].slice(1), 16),
            );
          }
        }
        actor.sprite.setVisible(visible);
        actor.shadow.setVisible(visible);
        actor.slotLabel.setVisible(
          visible &&
            actor === selected &&
            actor.state !== "dead" &&
            !actor.pendingDeath &&
            actor.role !== "hero" &&
            actor.heldById === null,
        );
        if (!visible) continue;

        const row = ARCHETYPE_ROW[actor.archetype];
        let column = 0;
        let textureKey = BRAWL_FIGHTERS_TEXTURE;
        let textureFrame = row * 8;
        let poseOffsetX = 0;
        let poseOffsetY = 0;
        let poseScaleY = 1;
        let damageTransform = {
          angle: 0,
          offsetX: 0,
          offsetY: 0,
          scaleY: 1,
        };
        if (actor.heldById !== null) {
          const grabber = this.actors.find(
            (candidate) => candidate.id === actor.heldById,
          );
          const takingHeldStrike =
            grabber?.grabAction === "held-strike" &&
            grabber.actionElapsedMs >= 120 &&
            grabber.actionElapsedMs <= 225;
          column = takingHeldStrike ? 6 : 1;
        } else if (actor.grabTargetId !== null && actor.grabAction === null) {
          column = 3;
        } else if (actor.state === "walk") {
          const walkFrames = [1, 0, 2, 0] as const;
          column =
            walkFrames[Math.floor(this.elapsedMs / 90 + actor.id) % 4] ?? 0;
        } else if (actor.state === "jump") {
          const jumpPose = getBrawlJumpPose({
            elapsedMs: actor.stateMs,
            vz: actor.vz,
            z: actor.z,
          });
          column = jumpPose.column;
          poseOffsetY = jumpPose.offsetY;
          poseScaleY = jumpPose.scaleY;
          if (jumpPose.texture === "jump") {
            textureKey = "brawl-jump";
            textureFrame = row;
          }
        } else if (actor.state === "attack" && actor.actionId) {
          const attack = getBrawlAttackSpec(actor.actionId);
          if (attack.id === "boss-chain-shot") {
            column =
              actor.actionElapsedMs >= attack.activeStartMs - 70 &&
              actor.actionElapsedMs <= attack.activeEndMs
                ? attack.frame
                : 2;
          } else if (actor.actionElapsedMs < attack.activeStartMs * 0.6) {
            column = 2;
            if (actor.z > 0) {
              const jumpPose = getBrawlJumpPose({
                elapsedMs: actor.stateMs,
                vz: actor.vz,
                z: actor.z,
              });
              column = jumpPose.column;
              poseOffsetY = jumpPose.offsetY;
              poseScaleY = jumpPose.scaleY;
              if (jumpPose.texture === "jump") {
                textureKey = "brawl-jump";
                textureFrame = row;
              }
            }
          } else if (actor.actionElapsedMs <= attack.activeEndMs) {
            column =
              actor.grabAction === "throw"
                ? 4
                : actor.grabAction === "held-strike"
                  ? 3
                  : attack.frame;
            if (attack.id === "combo-cross") {
              textureKey = "brawl-cross";
              textureFrame = row;
            } else if (
              attack.id === "finisher-kick" ||
              attack.id === "long-kick"
            ) {
              textureKey = "brawl-kick";
              textureFrame = row;
              // The bruiser's long leg fills the source cell, so its planted
              // foot sits eight pixels left of every other neutral pose.
              // Compensate at render time to keep the body from snapping.
              if (actor.archetype === "bruiser") poseOffsetX = 8;
            }
          } else {
            column = 2;
            if (actor.z > 0) {
              const jumpPose = getBrawlJumpPose({
                elapsedMs: actor.stateMs,
                vz: actor.vz,
                z: actor.z,
              });
              column = jumpPose.column;
              poseOffsetY = jumpPose.offsetY;
              poseScaleY = jumpPose.scaleY;
              if (jumpPose.texture === "jump") {
                textureKey = "brawl-jump";
                textureFrame = row;
              }
            }
          }
        } else if (actor.state === "hit" || actor.state === "knockdown") {
          const damagePose = getBrawlDamagePose({
            elapsedMs: actor.stateMs,
            landedAtMs: actor.knockdownLandedAtStateMs,
            state: actor.state,
            z: actor.z,
          });
          column = damagePose.column;
          damageTransform = getBrawlDamageTransform({
            elapsedMs: actor.stateMs,
            facing: actor.facing,
            landedAtMs: actor.knockdownLandedAtStateMs,
            phase: damagePose.phase,
            renderScale:
              actor.archetype === "boss"
                ? BOSS_RENDER_SCALE
                : FIGHTER_RENDER_SCALE,
            z: actor.z,
          });
        } else if (actor.state === "dead") column = 7;

        const baseScale =
          actor.archetype === "boss"
            ? BOSS_RENDER_SCALE
            : FIGHTER_RENDER_SCALE;
        if (textureKey === BRAWL_FIGHTERS_TEXTURE) {
          textureFrame = row * 8 + column;
        }
        actor.sprite
          .setTexture(textureKey, textureFrame)
          .setFlipX(actor.facing < 0)
          .setPosition(
            Math.round(screenX + damageTransform.offsetX + poseOffsetX),
            Math.round(screenY + damageTransform.offsetY + poseOffsetY),
          )
          .setScale(
            baseScale,
            baseScale * damageTransform.scaleY * poseScaleY,
          )
          .setAngle(damageTransform.angle)
          .setDepth(
            (actor.heldById === null ? 100 : 96) + Math.round(actor.y),
          );
        if (actor.role === "boss" && actor.bossPhase === 2) {
          actor.sprite.setTint(0xffb4c3);
          const auraPulse = 1 + Math.sin(this.elapsedMs / 95) * 0.08;
          this.entryVisual.lineStyle(2, 0xff426d, 0.7);
          this.entryVisual.strokeEllipse(
            screenX,
            actor.y + 3,
            84 * auraPulse,
            23 * auraPulse,
          );
        } else {
          actor.sprite.clearTint();
        }
        actor.shadow
          .setPosition(screenX, actor.y + 3)
          .setScale(Math.max(0.55, 1 - actor.z / 170), 1)
          .setAlpha(Math.max(0.15, 0.52 - actor.z / 260))
          .setDepth(80 + Math.round(actor.y));
        const telegraphAttack = actor.actionId
          ? getBrawlAttackSpec(actor.actionId)
          : null;
        if (
          telegraphAttack &&
          actor.grabAction === null &&
          telegraphAttack.id === "boss-chain-shot" &&
          actor.actionElapsedMs < telegraphAttack.activeStartMs
        ) {
          const windupRatio = Math.max(
            0,
            Math.min(
              1,
              actor.actionElapsedMs / telegraphAttack.activeStartMs,
            ),
          );
          this.drawBossProjectileTelegraph(actor, screenX, windupRatio);
        }
        actor.slotLabel
          .setText(
            actor.slot === null
              ? "AI"
              : actor.grabTargetId !== null
                ? `${actor.slot + 1} · GRAB`
              : actor.queuedAttacks > 0
                ? `${actor.slot + 1} ×${actor.queuedAttacks + 1}`
                : String(actor.slot + 1),
          )
          .setPosition(
            screenX,
            screenY -
              (actor.archetype === "boss"
                ? BOSS_LABEL_OFFSET_Y
                : FIGHTER_LABEL_OFFSET_Y),
          )
          .setDepth(500 + Math.round(actor.y));

        if (
          !actor.throwLandingPending &&
          actor.state !== "knockdown" &&
          this.elapsedMs < actor.invulnerableUntilMs &&
          Math.floor(this.elapsedMs / 55) % 2 === 0
        ) {
          actor.sprite.setAlpha(0.34);
        } else {
          actor.sprite.setAlpha(actor.state === "dead" ? 0.62 : 1);
        }

        if (actor === selected) {
          const selectedColor =
            actor.role === "boss" && actor.bossPhase === 2
              ? 0xff6385
              : 0xffe9a2;
          this.selectionVisual.lineStyle(2, selectedColor, 0.9);
          this.selectionVisual.strokeEllipse(screenX, actor.y + 3, 64, 17);
          this.selectionVisual.fillStyle(selectedColor, 0.95);
          this.selectionVisual.fillTriangle(
            screenX,
            screenY -
              (actor.archetype === "boss"
                ? BOSS_LABEL_OFFSET_Y - 5
                : FIGHTER_LABEL_OFFSET_Y - 5),
            screenX - 5,
            screenY -
              (actor.archetype === "boss"
                ? BOSS_LABEL_OFFSET_Y + 5
                : FIGHTER_LABEL_OFFSET_Y + 5),
            screenX + 5,
            screenY -
              (actor.archetype === "boss"
                ? BOSS_LABEL_OFFSET_Y + 5
                : FIGHTER_LABEL_OFFSET_Y + 5),
          );
          if (actor.role === "boss") {
            const cooldownRemaining =
              getBrawlBossProjectileCooldownRemainingMs(
                this.elapsedMs,
                actor.bossProjectileLastFiredAtMs,
              );
            const readyRatio =
              1 - cooldownRemaining / BRAWL_BOSS_PROJECTILE_COOLDOWN_MS;
            for (let pip = 0; pip < 3; pip += 1) {
              const ready = readyRatio >= (pip + 1) / 3;
              this.selectionVisual.fillStyle(
                ready ? 0xffdf86 : 0x5c3447,
                ready ? 0.96 : 0.58,
              );
              this.selectionVisual.fillCircle(
                screenX - 10 + pip * 10,
                actor.y + 14,
                ready ? 2.7 : 2.1,
              );
            }
          }
          if (actor.grabTargetId !== null) {
            const held = this.actors.find(
              (candidate) => candidate.id === actor.grabTargetId,
            );
            if (held) {
              this.selectionVisual.lineStyle(2, 0x7df6ff, 0.76);
              this.selectionVisual.lineBetween(
                screenX + actor.facing * 9,
                actor.y - 44,
                held.x - this.cameraX - actor.facing * 7,
                held.y - 44,
              );
            }
          }
        }
      }
    }

    private drawBossProjectileTelegraph(
      actor: BrawlActor,
      screenX: number,
      windupRatio: number,
    ) {
      const startX = screenX + actor.facing * 44;
      const endX = actor.facing > 0 ? BOARD_WIDTH + 12 : -12;
      const minimumX = Math.min(startX, endX);
      const maximumX = Math.max(startX, endX);
      const pulse = 0.72 + Math.sin(this.elapsedMs / 54) * 0.28;
      const warningColor = windupRatio > 0.74 ? 0xffdf86 : 0xff496d;
      const warningHalfDepth = BRAWL_BOSS_PROJECTILE_DEPTH;

      this.entryVisual.fillStyle(
        0x5c102b,
        0.055 + windupRatio * 0.105,
      );
      this.entryVisual.fillRect(
        minimumX,
        actor.y - warningHalfDepth,
        maximumX - minimumX,
        warningHalfDepth * 2,
      );
      this.entryVisual.lineStyle(
        2,
        warningColor,
        (0.34 + windupRatio * 0.54) * pulse,
      );
      for (let x = minimumX; x < maximumX; x += 22) {
        const segmentEnd = Math.min(maximumX, x + 13);
        this.entryVisual.lineBetween(
          x,
          actor.y - warningHalfDepth,
          segmentEnd,
          actor.y - warningHalfDepth,
        );
        this.entryVisual.lineBetween(
          x,
          actor.y + warningHalfDepth,
          segmentEnd,
          actor.y + warningHalfDepth,
        );
      }
      const focusWidth = 44 - windupRatio * 27;
      this.entryVisual.lineStyle(2, warningColor, 0.5 + windupRatio * 0.46);
      this.entryVisual.strokeEllipse(
        startX,
        actor.y + 1,
        focusWidth,
        13 - windupRatio * 5,
      );
      this.entryVisual.fillStyle(warningColor, 0.78 + windupRatio * 0.2);
      this.entryVisual.fillCircle(startX, actor.y + 1, 2 + windupRatio * 2.5);
    }

    private drawBossProjectiles() {
      const graphics = this.bossProjectileVisual;
      graphics.clear();
      if (this.bossProjectiles.length === 0) return;
      graphics.setDepth(
        102 +
          Math.round(
            Math.max(...this.bossProjectiles.map((projectile) => projectile.y)),
          ),
      );
      for (const projectile of this.bossProjectiles) {
        if (!projectile.active) continue;
        const screenX = projectile.x - this.cameraX;
        if (screenX < -40 || screenX > BOARD_WIDTH + 40) continue;
        const pulse = 1 + Math.sin(this.elapsedMs / 46 + projectile.id) * 0.08;
        graphics.fillStyle(0x160915, 0.62);
        graphics.fillEllipse(screenX, projectile.y + 5, 31, 8);
        for (let trail = 3; trail >= 1; trail -= 1) {
          const trailX = screenX - projectile.direction * trail * 9;
          graphics.fillStyle(0xff496d, 0.12 + (4 - trail) * 0.1);
          graphics.fillEllipse(
            trailX,
            projectile.y - 1,
            15 - trail * 2,
            5,
          );
        }
        graphics.fillStyle(0x5c102b, 1);
        graphics.fillEllipse(
          screenX,
          projectile.y - 1,
          25 * pulse,
          9 * pulse,
        );
        graphics.lineStyle(2, 0xffc552, 0.98);
        graphics.strokeEllipse(
          screenX,
          projectile.y - 1,
          22 * pulse,
          7 * pulse,
        );
        graphics.fillStyle(0xfff1bd, 1);
        graphics.fillTriangle(
          screenX + projectile.direction * 15,
          projectile.y - 1,
          screenX + projectile.direction * 5,
          projectile.y - 6,
          screenX + projectile.direction * 5,
          projectile.y + 4,
        );
        graphics.lineStyle(1, 0x21101b, 0.78);
        graphics.lineBetween(
          screenX - 7,
          projectile.y + 5,
          screenX - 14,
          projectile.y + 10,
        );
        graphics.lineBetween(
          screenX + 3,
          projectile.y + 5,
          screenX + 10,
          projectile.y + 9,
        );
      }
    }

    private drawStreet() {
      const graphics = this.backgroundVisual;
      graphics.clear();
      for (let index = 0; index < this.backgroundImages.length; index += 1) {
        this.backgroundImages[index]
          .setPosition(
            Math.round(index * STREET_RENDERED_STRIDE - this.cameraX),
            STREET_TOP,
          )
          .setScale(STREET_SCALE);
      }

      graphics.fillStyle(0x02030b, 1);
      graphics.fillRect(0, 0, BOARD_WIDTH, STREET_TOP);
      for (let y = STREET_TOP; y < BOARD_HEIGHT; y += 4) {
        graphics.fillStyle(0x000000, 0.035);
        graphics.fillRect(0, y, BOARD_WIDTH, 1);
      }
      graphics.fillStyle(0x02030b, 0.2);
      graphics.fillRect(0, BOARD_HEIGHT - 20, BOARD_WIDTH, 20);
    }

    private drawHud() {
      const graphics = this.hudVisual;
      graphics.clear();
      graphics.fillStyle(0x03040a, 0.96);
      graphics.fillRect(0, 0, BOARD_WIDTH, 50);
      graphics.lineStyle(1, 0x5fe5f2, 0.4);
      graphics.lineBetween(0, 49, BOARD_WIDTH, 49);

      const heroHealthRatio = this.hero.hp / this.hero.maxHp;
      graphics.fillStyle(0x17243a, 1);
      graphics.fillRect(HUD_LEFT_X, 26, HUD_BAR_WIDTH, 8);
      graphics.fillStyle(0x5fe6ed, 1);
      graphics.fillRect(HUD_LEFT_X, 26, HUD_BAR_WIDTH * heroHealthRatio, 8);
      graphics.lineStyle(1, 0x050611, 0.8);
      for (let segment = 1; segment < 8; segment += 1) {
        graphics.lineBetween(
          HUD_LEFT_X + segment * (HUD_BAR_WIDTH / 8),
          26,
          HUD_LEFT_X + segment * (HUD_BAR_WIDTH / 8),
          34,
        );
      }
      for (let life = 0; life < BRAWL_HERO_STARTING_LIVES; life += 1) {
        graphics.fillStyle(life < this.hero.lives ? 0xf4f1ce : 0x343145, 1);
        graphics.fillRect(27 + life * 13, 14, 7, 7);
      }

      const active = this.getLivingEnemies();
      const selected = this.getSelectedActor();
      graphics.fillStyle(0x211323, 1);
      graphics.fillRect(HUD_RIGHT_X, 26, HUD_BAR_WIDTH, 8);
      graphics.fillStyle(
        selected?.role === "boss" ? 0xff4d72 : 0xffc552,
        1,
      );
      graphics.fillRect(
        HUD_RIGHT_X,
        26,
        HUD_BAR_WIDTH * (selected ? selected.hp / selected.maxHp : 0),
        8,
      );
      graphics.lineStyle(1, 0x050611, 0.8);
      for (let segment = 1; segment < 8; segment += 1) {
        graphics.lineBetween(
          HUD_RIGHT_X + segment * (HUD_BAR_WIDTH / 8),
          26,
          HUD_RIGHT_X + segment * (HUD_BAR_WIDTH / 8),
          34,
        );
      }

      const encounterNumber =
        this.activeEncounterIndex === null
          ? Math.min(this.nextEncounterIndex + 1, BRAWL_ENCOUNTERS.length)
          : this.activeEncounterIndex + 1;
      this.stageText.setColor(
        selected?.role === "boss" ? "#ff8097" : "#f7e7b3",
      );
      if (active.length === 0 && this.phase === "playing") {
        this.stageText.setText(
          this.nextEncounterIndex >= BRAWL_ENCOUNTERS.length
            ? "THE EXIT IS OPEN · KEEP MOVING"
            : `BLOCK ${encounterNumber} AHEAD · COURIER ADVANCING`,
        );
      }
    }

    private showBossProjectileRelease(
      screenX: number,
      screenY: number,
      direction: -1 | 1,
    ) {
      const release = this.add.graphics().setDepth(610);
      release.lineStyle(3, 0xfff1bd, 0.98);
      release.lineBetween(-direction * 4, -29, direction * 5, -5);
      release.lineStyle(2, 0xff496d, 0.9);
      release.strokeEllipse(direction * 7, -3, 30, 11);
      release.strokeEllipse(direction * 7, -3, 18, 7);
      release.fillStyle(0xffc552, 1);
      release.fillCircle(direction * 7, -3, 4);
      release.setPosition(screenX, screenY - 15);
      this.tweens.add({
        alpha: 0,
        duration: 125,
        onComplete: () => release.destroy(),
        scaleX: 1.55,
        scaleY: 0.76,
        targets: release,
        x: screenX + direction * 13,
      });
    }

    private showHitBurst(screenX: number, screenY: number, heavy: boolean) {
      const burst = this.add.graphics().setDepth(600);
      burst.lineStyle(heavy ? 3 : 2, heavy ? 0xffef7b : 0xffffff, 0.95);
      const rayCount = heavy ? 10 : 7;
      for (let ray = 0; ray < rayCount; ray += 1) {
        const angle = (ray / rayCount) * Math.PI * 2;
        burst.lineBetween(
          Math.cos(angle) * 4,
          Math.sin(angle) * 4,
          Math.cos(angle) * (heavy ? 22 : 14),
          Math.sin(angle) * (heavy ? 22 : 14),
        );
      }
      burst.setPosition(screenX, screenY - FIGHTER_IMPACT_OFFSET_Y);
      this.tweens.add({
        alpha: 0,
        duration: heavy ? 150 : 105,
        onComplete: () => burst.destroy(),
        scale: heavy ? 1.7 : 1.35,
        targets: burst,
      });
    }

    private showKnockdownDust(
      screenX: number,
      screenY: number,
      direction: -1 | 1,
    ) {
      const dust = this.add.graphics().setDepth(492);
      dust.fillStyle(0xd9c7ae, 0.7);
      dust.fillCircle(-13, 0, 4);
      dust.fillCircle(-3, -2, 5);
      dust.fillCircle(8, 0, 3.5);
      dust.fillCircle(16, 1, 2.5);
      dust.lineStyle(2, 0x5c4a43, 0.7);
      dust.lineBetween(-20, 3, 21, 3);
      dust.setPosition(screenX, screenY + 1);
      this.tweens.add({
        alpha: 0,
        duration: 190,
        ease: "Cubic.Out",
        onComplete: () => dust.destroy(),
        scaleX: 1.7,
        scaleY: 0.62,
        targets: dust,
        x: screenX + direction * 7,
        y: screenY - 4,
      });
    }

    private showGrabCue(screenX: number, screenY: number) {
      const cue = this.add.graphics().setDepth(598);
      cue.lineStyle(2, 0x7df6ff, 0.95);
      cue.strokeCircle(0, 0, 17);
      cue.lineBetween(-25, 0, -14, 0);
      cue.lineBetween(14, 0, 25, 0);
      cue.fillStyle(0xffe48a, 0.95);
      cue.fillTriangle(-3, -21, 3, -21, 0, -14);
      cue.setPosition(screenX, screenY - FIGHTER_IMPACT_OFFSET_Y);
      this.tweens.add({
        alpha: 0,
        duration: 210,
        onComplete: () => cue.destroy(),
        scale: 1.25,
        targets: cue,
      });
    }

    private showThrowTrail(
      screenX: number,
      screenY: number,
      direction: -1 | 1,
    ) {
      const trail = this.add.graphics().setDepth(596);
      trail.lineStyle(2, 0xffef9a, 0.8);
      for (let line = 0; line < 3; line += 1) {
        const y = line * 7 - 7;
        trail.lineBetween(-direction * (10 + line * 4), y, 0, y);
      }
      trail.fillStyle(0xffffff, 0.9);
      trail.fillTriangle(
        direction * 15,
        0,
        direction * 5,
        -6,
        direction * 5,
        6,
      );
      trail.setPosition(screenX, screenY - FIGHTER_IMPACT_OFFSET_Y);
      this.tweens.add({
        alpha: 0,
        duration: 180,
        onComplete: () => trail.destroy(),
        scaleX: 1.55,
        targets: trail,
        x: screenX + direction * 20,
      });
    }

    private showBossEntrance(screenX: number, screenY: number) {
      const breach = this.add.graphics().setDepth(605);
      breach.fillStyle(0xd4c5b4, 0.78);
      breach.fillCircle(-9, 0, 7);
      breach.fillCircle(3, -4, 9);
      breach.fillCircle(15, 1, 6);
      breach.fillStyle(0x382b32, 1);
      breach.fillRect(-20, -28, 9, 7);
      breach.fillRect(-4, -37, 7, 10);
      breach.fillRect(11, -25, 11, 8);
      breach.fillRect(23, -14, 6, 7);
      breach.lineStyle(3, 0xff496d, 0.82);
      breach.strokeEllipse(0, 2, 58, 17);
      breach.setPosition(screenX, screenY);
      this.stageText.setText("KING VEX BREAKS THROUGH");
      this.cameras.main.shake(210, 0.011);
      bridge.audio.play("brawl-boss", 30);
      this.tweens.add({
        alpha: 0,
        duration: 650,
        ease: "Cubic.Out",
        onComplete: () => breach.destroy(),
        scaleX: 1.8,
        scaleY: 1.15,
        targets: breach,
        x: screenX - 26,
        y: screenY - 8,
      });
    }

    private showEntryDust(screenX: number, screenY: number, color: number) {
      const dust = this.add.graphics().setDepth(495);
      dust.fillStyle(0xc9cad1, 0.58);
      dust.fillCircle(-10, 0, 3);
      dust.fillCircle(0, -2, 4);
      dust.fillCircle(11, 1, 2.5);
      dust.fillStyle(color, 0.5);
      dust.fillRect(-15, 2, 30, 2);
      dust.setPosition(screenX, screenY + 2);
      this.tweens.add({
        alpha: 0,
        duration: 120,
        onComplete: () => dust.destroy(),
        scaleX: 1.35,
        scaleY: 0.75,
        targets: dust,
        y: screenY - 4,
      });
    }

    private publishHud() {
      if (bridge.isDisposed()) return;
      const living = this.getLivingEnemies();
      const boss = living.find((actor) => actor.role === "boss");
      const slots = Array.from({ length: BRAWL_MAX_ENEMIES }, (_, slot) => {
        const actor = living.find((candidate) => candidate.slot === slot);
        return {
          active: Boolean(actor),
          archetype: actor?.archetype ?? null,
          color: actor ? ARCHETYPE_COLOR[actor.archetype] : "#3d3a4b",
          healthRatio: actor ? actor.hp / actor.maxHp : 0,
          name: actor ? ARCHETYPE_NAME[actor.archetype] : "EMPTY",
        } satisfies BrawlSlotHud;
      });
      bridge.onHud({
        activeCount: living.length,
        bossHealth: boss?.hp ?? 0,
        bossMaxHealth: boss?.maxHp ?? BRAWL_BOSS_MAX_HEALTH,
        encounter:
          this.activeEncounterIndex === null
            ? Math.min(this.nextEncounterIndex + 1, BRAWL_ENCOUNTERS.length)
            : this.activeEncounterIndex + 1,
        heroHealth: this.hero.hp,
        heroLives: this.hero.lives,
        intent: this.hero.aiIntent.label,
        phase: this.phase,
        progress: getBrawlProgress(this.hero.x),
        selectedSlot: this.selectedSlot,
        slots,
      });
    }

    private finish(phase: "won" | "lost") {
      if (this.phase !== "playing") return;
      this.phase = phase;
      this.clearBossProjectiles();
      this.stageText.setText(
        phase === "won" ? "THE COURIER IS DOWN" : "THE COURIER BROKE THROUGH",
      );
      bridge.audio.play(phase === "won" ? "win" : "loss");
      this.cameras.main.shake(260, 0.01);
      this.publishHud();
    }
  };
}
