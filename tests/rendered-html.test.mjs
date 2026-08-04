import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

const projectRoot = new URL("../", import.meta.url);
const developmentPreviewMeta =
  /<meta(?=[^>]*\bname=["']codex-preview["'])(?=[^>]*\bcontent=["']development["'])[^>]*>/i;

async function render() {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  return worker.fetch(
    new Request("http://localhost/", {
      headers: { accept: "text/html" },
    }),
    {
      ASSETS: {
        fetch: async () => new Response("Not found", { status: 404 }),
      },
    },
    {
      waitUntil() {},
      passThroughOnException() {},
    },
  );
}

test("server-renders the finished Ghost Shift shell", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);

  const html = await response.text();
  assert.match(html, /<title>Ghost Shift/);
  assert.match(
    html,
    /<meta name="viewport" content="width=device-width, initial-scale=1, minimum-scale=1, maximum-scale=1, user-scalable=no"\/?>/,
  );
  assert.match(html, /REVERSE ARCADE/);
  assert.match(html, /WAVE\s*(?:<!-- -->)?\s*01/);
  assert.match(html, /1978/);
  assert.match(html, /The formation moves itself. You control the fire/);
  assert.match(html, /NO MOVEMENT CONTROL/);
  assert.match(html, /ACTIVE COLUMN/);
  assert.match(html, /FIVE SHOTS LIVE/);
  assert.match(html, /PER-COLUMN COOLDOWN/);
  assert.match(html, /ERODING SHELTERS/);
  assert.match(html, /AUTOMATED DEFENDER/);
  assert.doesNotMatch(html, />TIME</);
  assert.match(html, /SPACE · FIRE/);
  assert.match(html, /Mute sound/);
  assert.match(html, /href="https:\/\/otrestres\.com\/"/);
  assert.match(html, /aria-label="Visit otrestres\.com"/);
  assert.match(html, /OTRESTRES\.COM/);
  assert.match(html, /aria-label="Alien column fire controls"/);
  assert.equal(
    (html.match(/aria-label="Fire from alien column [1-90] without changing selection"/g) ?? []).length,
    20,
  );
  assert.equal(
    (html.match(/aria-label="Select (?:previous|next) living alien column"/g) ?? []).length,
    4,
  );
  assert.equal(
    (html.match(/aria-label="Fire from active alien column 5"/g) ?? []).length,
    2,
  );
  assert.doesNotMatch(html, developmentPreviewMeta);
  assert.doesNotMatch(html, /Your site is taking shape|react-loading-skeleton/);
});

test("ships the Phaser game and removes the disposable preview", async () => {
  const [gameSource, gameLogic, roadLogic, climbLogic, crossLogic, meteorLogic, brawlLogic, brawlScene, page, layout, packageJson, css, audioSource] = await Promise.all([
    readFile(new URL("../app/ghost-shift-game.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/game-logic.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/road-logic.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/climb-logic.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/cross-logic.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/meteor-logic.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/brawl-logic.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/brawl-scene.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/layout.tsx", import.meta.url), "utf8"),
    readFile(new URL("../package.json", import.meta.url), "utf8"),
    readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
    readFile(new URL("../app/retro-audio.ts", import.meta.url), "utf8"),
  ]);

  assert.match(packageJson, /"phaser":/);
  assert.doesNotMatch(packageJson, /react-loading-skeleton/);
  assert.match(gameSource, /await import\("phaser"\)/);
  assert.match(gameSource, /chooseGhostDirection/);
  assert.match(gameSource, /chooseRunnerDirection/);
  assert.match(gameSource, /captureGhost/);
  assert.match(gameSource, /releaseJailedGhosts/);
  assert.match(gameSource, /regenerateMaze\(\)/);
  assert.match(gameSource, /commandSequences/);
  assert.match(gameSource, /nextGhostIndex/);
  assert.match(gameSource, /KeyCodes\.TAB/);
  assert.match(gameSource, /KeyCodes\.ONE/);
  assert.match(gameSource, /previousGhostIndex/);
  assert.match(gameSource, /executeFirstCommandImmediatelyWhenPossible/);
  assert.match(gameSource, /issueCommandRef/);
  assert.match(gameSource, /selectGhostRef/);
  assert.doesNotMatch(gameSource, /window\.scrollTo/);
  assert.match(gameSource, /clearSequenceRef/);
  assert.match(gameSource, /touchDirections/);
  assert.match(gameSource, /class InvaderShiftScene/);
  assert.match(gameSource, /class RoadShiftScene/);
  assert.match(gameSource, /class ClimbShiftScene/);
  assert.match(gameSource, /class CrossShiftScene/);
  assert.match(gameSource, /class MeteorShiftScene/);
  assert.match(gameSource, /createBrawlShiftScene/);
  assert.match(gameSource, /getRequestedLevel\(window\.location\.search\)/);
  assert.match(gameSource, /const scenesByLevel = \{[\s\S]*?invaders: InvaderShiftScene,[\s\S]*?meteor: MeteorShiftScene,[\s\S]*?maze: GhostShiftScene,[\s\S]*?cross: CrossShiftScene,[\s\S]*?climb: ClimbShiftScene,[\s\S]*?road: RoadShiftScene,[\s\S]*?brawl: BrawlShiftScene/);
  assert.match(gameSource, /const chronologicalScenes = ARCADE_LEVEL_ORDER\.map/);
  assert.match(gameSource, /scene: \[[\s\S]*?initialScene,[\s\S]*?chronologicalScenes\.filter/);
  assert.match(gameSource, /startNextArcadeScene\(this, "invaders"\)/);
  assert.match(gameSource, /startNextArcadeScene\(this, "meteor"\)/);
  assert.match(gameSource, /startNextArcadeScene\(this, "maze"\)/);
  assert.match(gameSource, /startNextArcadeScene\(this, "cross"\)/);
  assert.match(gameSource, /startNextArcadeScene\(this, "climb"\)/);
  assert.match(gameSource, /startNextArcadeScene\(this, "road"\)/);
  assert.match(gameSource, /KeyCodes\.ZERO/);
  assert.match(gameSource, /fireColumnRef/);
  assert.match(gameSource, /fireActiveColumn/);
  assert.match(gameSource, /selectAdjacentColumn/);
  assert.match(gameSource, /getReplacementLivingColumn/);
  assert.match(gameSource, /activeColumnIndicator/);
  assert.match(gameSource, /strokeCircle\(x, bottomY, 18\)/);
  assert.doesNotMatch(gameSource, /▾/);
  assert.match(gameSource, /INVADER_COLUMN_LABELS/);
  assert.match(gameSource, /Fire from alien column/);
  assert.match(gameSource, /without changing selection/);
  assert.match(gameSource, /SPACE · FIRE/);
  assert.match(gameSource, /createShelters/);
  assert.match(gameSource, /erodeShelter/);
  assert.match(gameSource, /crushShelters/);
  assert.match(gameSource, /chooseDefenderTarget/);
  assert.match(gameSource, /chooseDefenderFiringOpportunity/);
  assert.match(gameSource, /tryFireAtAvailableAlien/);
  assert.equal(
    (gameSource.match(/this\.tryFireAtAvailableAlien\(\)/g) ?? []).length,
    2,
  );
  assert.match(gameSource, /getInvaderFormationSpeed/);
  assert.match(gameSource, /defenderRespawnUntil/);
  const defenderUpdateSource =
    gameSource.match(
      /private updateDefender\(deltaSeconds: number\) \{([\s\S]*?)\n        \}\n\n        private tryFireAtAvailableAlien/,
    )?.[1] ?? "";
  assert.match(
    defenderUpdateSource,
    /const respawnProtected = this\.elapsedMs < this\.defenderRespawnUntil;/,
  );
  assert.doesNotMatch(
    defenderUpdateSource,
    /this\.defenderX = BOARD_WIDTH \/ 2;[\s\S]*?return;/,
  );
  const defenderHitSource =
    gameSource.match(
      /private hitDefender\(hitShot: LaserShot\) \{([\s\S]*?)\n        \}\n\n        private beginVictoryMarch/,
    )?.[1] ?? "";
  assert.match(
    defenderHitSource,
    /this\.nextDefenderShotAt = this\.elapsedMs;/,
  );
  assert.doesNotMatch(
    defenderHitSource,
    /this\.defenderRespawnUntil \+ DEFENDER_FIRE_COOLDOWN_MS/,
  );
  assert.match(gameSource, /beginVictoryMarch/);
  assert.match(gameSource, /VICTORY MARCH/);
  assert.match(gameSource, /LANDING COMPLETE/);
  assert.match(gameSource, /The formation reached Earth/);
  assert.doesNotMatch(gameSource, /drove the formation to ground/);
  assert.match(
    gameSource,
    /getInvaderFormationSpeed\(livingCount, this\.victoryMarch\)/,
  );
  assert.doesNotMatch(gameSource, /INVADER_VICTORY_MARCH_DESCENT_SPEED/);
  const formationUpdateSource =
    gameSource.match(
      /private updateFormation\(deltaSeconds: number\) \{([\s\S]*?)\n        \}\n\n        private updateDefender/,
    )?.[1] ?? "";
  assert.match(
    formationUpdateSource,
    /this\.formationY \+= INVADER_FORMATION_DROP;/,
  );
  assert.doesNotMatch(
    formationUpdateSource,
    /if \(!this\.victoryMarch\) this\.formationY/,
  );
  assert.match(gameSource, /if \(!this\.victoryMarch\) \{\s*this\.updateDefender/);
  assert.match(gameSource, /this\.readCommand\(\);\s*this\.updateFormation/);
  const victoryMarchSource =
    gameSource.match(
      /private beginVictoryMarch\(\) \{([\s\S]*?)\n        \}/,
    )?.[1] ?? "";
  assert.doesNotMatch(victoryMarchSource, /destroyShot/);
  assert.match(gameSource, /className="defender-lives"/);
  assert.match(gameSource, /Defender lives remaining/);
  assert.match(gameSource, /0\.5–1 SEC \/ COLUMN/);
  assert.match(gameSource, /SHELTER_TOP_Y = BOARD_HEIGHT - 104/);
  assert.match(gameSource, /ROAD SHIFT|NEXT ROAD SEGMENT/i);
  assert.match(gameSource, /spawnRoadTrafficRef/);
  assert.match(gameSource, /setRoadCurveRef/);
  assert.match(gameSource, /THIRTY-SECOND PAR/);
  assert.match(gameSource, /ROAD_MAX_TRAFFIC/);
  assert.match(gameSource, /ROAD_TRAFFIC_COOLDOWN_MS/);
  assert.match(gameSource, /getRoadParTimeDeltaMs/);
  assert.match(gameSource, /getRoadCheckpointProgress/);
  assert.match(gameSource, /CHECKPOINT \$\{this\.checkpoints\}  \+30/);
  assert.match(gameSource, /RoadTrafficVehicle/);
  const nextCurveCommandSource =
    gameSource.match(
      /private setNextCurve\(direction: RoadDirection\) \{([\s\S]*?)private spawnTraffic/,
    )?.[1] ?? "";
  assert.doesNotMatch(nextCurveCommandSource, /cameras\.main\.flash/);
  const roadProjectionSource =
    gameSource.match(
      /private projectRoadDistance\(distanceAheadM: number\) \{([\s\S]*?)private fillQuad/,
    )?.[1] ?? "";
  assert.match(roadProjectionSource, /getEffectiveCurve/);
  assert.doesNotMatch(roadProjectionSource, /pendingCurve/);
  assert.match(roadLogic, /ROAD_CHECKPOINT_PAR_MS/);
  assert.match(roadLogic, /getProjectedRoadCheckpointDistanceM/);
  assert.match(roadLogic, /getSafeRoadCurveSpeedKph/);
  assert.match(roadLogic, /chooseAutonomousRoadLane/);
  assert.doesNotMatch(roadLogic, /ROAD_CHECKPOINT_DISTANCE_M/);
  assert.match(climbLogic, /CLIMB_PROJECTILE_CAP = 5/);
  assert.match(climbLogic, /CLIMB_PROJECTILE_COOLDOWN_MS = 2_000/);
  assert.match(climbLogic, /getClimbCooldownRemainingMs/);
  assert.match(climbLogic, /chooseClimbLadder/);
  assert.match(climbLogic, /getClimbDodgeDecision/);
  assert.match(climbLogic, /CLIMB_PLATFORMS/);
  assert.match(gameSource, /climbActionRef/);
  assert.match(gameSource, /startClimbDrag/);
  assert.match(gameSource, /updateClimbDrag/);
  assert.match(gameSource, /endClimbDrag/);
  assert.match(gameSource, /getClimbDragThrow/);
  assert.match(gameSource, /DRAG CONTROL/);
  assert.match(gameSource, /PRESS · PULL BACK · RELEASE/);
  assert.match(gameSource, /EVASIVE CLIMBER AI/);
  assert.match(gameSource, /load\.spritesheet\(/);
  assert.match(gameSource, /climb-runner-walk-cycle/);
  const climbControlSource =
    gameSource.match(
      /private drawOneButtonControl\(\) \{([\s\S]*?)private finish\(/,
    )?.[1] ?? "";
  assert.match(gameSource, /climb-gorilla-pickup/);
  assert.match(gameSource, /climb-gorilla-throw/);
  assert.match(gameSource, /climb-gorilla-chest-beat/);
  assert.match(gameSource, /CLIMB_GORILLA_RELEASE_DELAY_MS/);
  assert.match(gameSource, /\.text\(488, 35/);
  assert.match(gameSource, /\.setOrigin\(1, 0\)/);
  assert.doesNotMatch(gameSource, /\.text\(BOARD_WIDTH \/ 2, 16/);
  assert.match(climbControlSource, /CLIMB_DRAG_POINT/);
  assert.match(climbControlSource, /dragPullLength/);
  assert.match(climbControlSource, /RELOADING · CHEST BEAT/);
  assert.doesNotMatch(climbControlSource, /barrelReady/);
  assert.doesNotMatch(climbControlSource, /arrowLength|fillTriangle/);
  await access(new URL("public/sprites/gorilla.png", projectRoot));
  await access(new URL("public/sprites/gorilla-actions.png", projectRoot));
  await access(new URL("public/sprites/climber-walk.png", projectRoot));
  await access(new URL("public/sprites/cross-shift-arena.png", projectRoot));
  assert.match(crossLogic, /CROSS_LANE_COOLDOWN_MS = 1_000/);
  assert.match(crossLogic, /CROSS_MAX_HAZARDS = 10/);
  assert.match(crossLogic, /CROSS_HOP_DURATION_MS = 420/);
  assert.match(crossLogic, /CROSS_GOALS_TO_WIN = 5/);
  assert.match(crossLogic, /getCrossHopHazardClearance/);
  assert.match(crossLogic, /getCrossPlatformLateralTargets/);
  assert.match(crossLogic, /isCrossTurtleSafeThrough/);
  assert.match(crossLogic, /chooseCrossRoadTarget/);
  assert.match(crossLogic, /chooseCrossRiverTarget/);
  assert.match(gameSource, /private started = false/);
  assert.match(gameSource, /if \(!this\.started \|\| this\.elapsedMs < this\.respawnUntilMs\) return/);
  assert.match(gameSource, /this\.nextDecisionAtMs = this\.elapsedMs \+ 650/);
  assert.match(gameSource, /PRESS 1–9 TO START/);
  assert.match(gameSource, /this\.getFrogHopClearance\(nextRow\)/);
  assert.match(gameSource, /TEN HAZARDS LIVE/);
  assert.match(gameSource, /drawLogPlatform/);
  assert.match(gameSource, /drawTurtleGroup/);
  assert.match(gameSource, /TURTLES DIVING/);
  assert.match(gameSource, /TURTLES DIVED/);
  assert.match(gameSource, /RETREATING TO BANK/);
  assert.match(gameSource, /SHIFTING ON LOG/);
  assert.match(gameSource, /riverHazardReady/);
  assert.match(gameSource, /CROC SPENT · WAIT FOR HOP/);
  assert.match(gameSource, /ALL FIVE HOMES FILLED/);
  assert.match(gameSource, /for \(const y of \[305, 345, 385, 425\]\)/);
  assert.doesNotMatch(gameSource, /drawCrossAmbience/);
  assert.match(meteorLogic, /METEOR_COOLDOWN_MS = 1_250/);
  assert.match(meteorLogic, /METEOR_LAUNCHER_COUNT = 3/);
  assert.match(meteorLogic, /METEOR_PRIMARY_CAP = 6/);
  assert.match(meteorLogic, /METEOR_TOTAL_CAP = 30/);
  assert.match(meteorLogic, /METEOR_RUN_DURATION_MS = 60_000/);
  assert.match(meteorLogic, /getMeteorDragLaunch/);
  assert.match(meteorLogic, /createMeteorLaunchPoints/);
  assert.match(meteorLogic, /getReadyMeteorLaunchIndices/);
  assert.match(meteorLogic, /getMeteorFragmentVelocities/);
  assert.match(meteorLogic, /METEOR_HIT_SPEED_RETENTION = 0\.7/);
  assert.match(meteorLogic, /METEOR_SHIP_LASER_RANGE = 300/);
  assert.match(meteorLogic, /getMeteorHitVelocity/);
  assert.match(meteorLogic, /chooseMeteorShipVelocity/);
  assert.match(meteorLogic, /chooseMeteorShipForwardTarget/);
  assert.match(meteorLogic, /getMeteorWrappedCoordinate/);
  assert.match(meteorLogic, /getMeteorWrappedDistance/);
  assert.match(gameSource, /startMeteorDrag/);
  assert.match(gameSource, /updateMeteorDrag/);
  assert.match(gameSource, /endMeteorDrag/);
  assert.match(gameSource, /fragmentMeteor/);
  assert.match(gameSource, /drawReadyPreviews/);
  const meteorStageSource =
    gameSource.match(/private drawMeteorStage[\s\S]*?private showMeteorBurst/)?.[0] ?? "";
  assert.match(meteorStageSource, /fillEllipse/);
  assert.doesNotMatch(meteorStageSource, /strokeCircle|strokeRoundedRect/);
  const meteorDragStartSource =
    gameSource.match(
      /private startMeteorDrag[\s\S]*?private updateMeteorDrag/,
    )?.[0] ?? "";
  const meteorDragEndSource =
    gameSource.match(
      /private endMeteorDrag[\s\S]*?private createMeteor/,
    )?.[0] ?? "";
  assert.doesNotMatch(meteorDragStartSource, /this\.createMeteor/);
  assert.match(meteorDragEndSource, /this\.createMeteor/);
  const meteorFireSource =
    gameSource.match(/private tryShipFire[\s\S]*?private updateLasers/)?.[0] ?? "";
  assert.match(
    meteorFireSource,
    /const angle = Math\.atan2\(this\.shipVy, this\.shipVx\)/,
  );
  assert.match(
    meteorFireSource,
    /vx: Math\.cos\(angle\) \* METEOR_SHIP_LASER_SPEED/,
  );
  assert.doesNotMatch(meteorFireSource, /targetX|targetY|leadSeconds/);
  assert.match(gameSource, /only fires straight from its nose/);
  assert.match(gameSource, /TRANSLUCENT = READY/);
  assert.match(gameSource, /DRAG INTO SPACE/);
  assert.match(gameSource, /ETHEREAL WHILE AIMING/);
  assert.match(gameSource, /RELEASE TO MATERIALIZE/);
  assert.match(gameSource, /this\.launchPoints = createMeteorLaunchPoints\(\)/);
  assert.match(gameSource, /PER-LAUNCHER COOLDOWN/);
  assert.match(gameSource, /Meteor Shift/);
  assert.match(brawlLogic, /BRAWL_MAX_ENEMIES = 8/);
  assert.match(brawlLogic, /BRAWL_AI_LOOKAHEAD_STEPS = 3/);
  assert.match(brawlLogic, /EIGHT AGAINST ONE/);
  assert.match(brawlLogic, /FINAL BOSS/);
  assert.match(brawlLogic, /planBrawlHeroAction/);
  assert.match(brawlLogic, /planBrawlGangDirector/);
  assert.match(brawlLogic, /getBrawlBossPhase/);
  assert.match(brawlLogic, /BRAWL_BOSS_PHASE_TWO_HEALTH_RATIO/);
  assert.match(brawlLogic, /BRAWL_BOSS_PROJECTILE_COOLDOWN_MS/);
  assert.match(brawlLogic, /getBrawlBossProjectileThreatSnapshot/);
  assert.match(brawlLogic, /isBrawlBossProjectileHit/);
  assert.match(brawlLogic, /advanceBrawlCameraX/);
  assert.match(brawlLogic, /getBrawlHeroMinimumX/);
  assert.match(brawlLogic, /resolveBrawlContextAttack/);
  assert.match(brawlLogic, /canStartBrawlGrab/);
  assert.match(brawlLogic, /getBrawlGrabBreakReason/);
  assert.match(brawlLogic, /resolveBrawlGrabFollowUp/);
  assert.match(brawlLogic, /heavy-hook/);
  assert.match(brawlLogic, /boss-charge/);
  assert.match(brawlLogic, /rising-strike/);
  assert.match(brawlLogic, /context\.descending/);
  assert.match(brawlScene, /return class BrawlShiftScene/);
  assert.match(brawlScene, /BRAWL_BOARD_WIDTH = 512/);
  assert.match(brawlScene, /BRAWL_BOARD_HEIGHT = 480/);
  assert.doesNotMatch(brawlScene, /STREET_REPEAT_COUNT/);
  assert.match(brawlScene, /STREET_PANORAMAS\.map\(\(panorama, index\)/);
  assert.match(brawlScene, /STREET_PANORAMA_OVERLAP = 224 \* STREET_SCALE/);
  assert.match(brawlScene, /index \* STREET_RENDERED_STRIDE/);
  assert.doesNotMatch(brawlScene, /index \* STREET_RENDERED_WIDTH/);
  assert.match(
    brawlScene,
    /STREET_RENDERED_COVERAGE < BRAWL_WORLD_LENGTH/,
  );
  assert.equal(
    (brawlScene.match(/key: "brawl-street-panorama-[^"]+-v[12]"/g) ?? [])
      .length,
    3,
  );
  assert.deepEqual(
    [
      ...brawlScene.matchAll(
        /path: "(\/sprites\/brawl\/street-panorama[^"]*\.png)"/g,
      ),
    ].map((match) => match[1]),
    [
      "/sprites/brawl/street-panorama.png",
      "/sprites/brawl/street-panorama-mid-v2.png",
      "/sprites/brawl/street-panorama-final-v2.png",
    ],
  );
  assert.ok(
    (2_172 + (2_172 - 224) * 2) * ((480 - 54) / 724) >= 3_560,
  );
  assert.match(brawlScene, /planBrawlGangDirector/);
  assert.doesNotMatch(brawlScene, /AUTONOMOUS_OFFSETS/);
  assert.match(brawlScene, /\/sprites\/brawl\/fighters-curated-v7\.png/);
  assert.match(brawlScene, /BRAWL_FIGHTERS_TEXTURE = "brawl-fighters-v7"/);
  assert.doesNotMatch(brawlScene, /["']brawl-fighters["']/);
  assert.doesNotMatch(brawlScene, /\/sprites\/brawl\/fighters\.png/);
  assert.match(css, /\/sprites\/brawl\/fighters-curated-v7\.png/);
  assert.doesNotMatch(css, /\/sprites\/brawl\/fighters-curated-v[1-6]\.png/);
  assert.match(brawlScene, /\/sprites\/brawl\/fighters-cross-v1\.png/);
  assert.match(brawlScene, /\/sprites\/brawl\/fighters-jump-v1\.png/);
  assert.match(brawlScene, /\/sprites\/brawl\/fighters-kick-v1\.png/);
  assert.match(
    brawlScene,
    /actor\.archetype === "bruiser"\) poseOffsetX = 8/,
  );
  assert.match(brawlScene, /\/sprites\/brawl\/street-panorama\.png/);
  assert.match(brawlScene, /\/sprites\/brawl\/street-panorama-mid-v2\.png/);
  assert.match(brawlScene, /\/sprites\/brawl\/street-panorama-final-v2\.png/);
  assert.match(brawlScene, /FilterMode\.NEAREST/);
  assert.match(brawlScene, /query\.get\("encounter"\)/);
  assert.match(brawlScene, /query\.get\("bossPhase"\)/);
  assert.match(brawlScene, /query\.get\("bossShot"\)/);
  assert.match(brawlScene, /query\.get\("grabDemo"\)/);
  assert.match(brawlScene, /query\.get\("impactDemo"\)/);
  assert.match(brawlScene, /impactDemo === "ko"/);
  assert.match(brawlScene, /impactDemo === "final"/);
  assert.match(brawlScene, /impactDemo === "combo"/);
  assert.match(brawlScene, /setupImpactDemo/);
  assert.match(brawlScene, /prepareImpactDemoAttack/);
  assert.match(brawlScene, /arrivesAtMs/);
  assert.match(brawlScene, /attackReadyAtMs/);
  assert.match(brawlScene, /KING VEX · PHASE TWO/);
  assert.match(brawlScene, /previousActionElapsedMs <= attack\.activeEndMs/);
  assert.match(brawlScene, /recoilVx/);
  assert.match(brawlScene, /KNOCKDOWN_DURATION_MS/);
  assert.match(brawlScene, /KeyCodes\.W/);
  assert.match(brawlScene, /KeyCodes\.A/);
  assert.match(brawlScene, /KeyCodes\.S/);
  assert.match(brawlScene, /KeyCodes\.D/);
  assert.match(brawlScene, /KeyCodes\.R/);
  assert.match(brawlScene, /KeyCodes\.T/);
  assert.doesNotMatch(brawlScene, /KeyCodes\.(?:Z|X)/);
  assert.match(brawlScene, /KeyCodes\.TAB/);
  assert.match(brawlScene, /KeyCodes\.EIGHT/);
  assert.match(brawlScene, /updateHeroAi/);
  assert.match(brawlScene, /updateGangAi/);
  assert.match(brawlScene, /this\.cameraX = advanceBrawlCameraX/);
  assert.match(brawlScene, /resolveBrawlContextAttack/);
  assert.match(brawlScene, /selectedSlot/);
  assert.match(brawlScene, /pendingAttackCount/);
  assert.match(brawlScene, /queuedAttacks/);
  assert.match(brawlScene, /attack\.activeEndMs \+ 55/);
  assert.match(brawlScene, /startGrapple/);
  assert.match(brawlScene, /heldById/);
  assert.match(brawlScene, /resolveThrowLanding/);
  assert.match(brawlScene, /showThrowTrail/);
  assert.match(brawlScene, /fireBossProjectile/);
  assert.match(brawlScene, /updateBossProjectiles/);
  assert.match(brawlScene, /drawBossProjectileTelegraph/);
  assert.match(brawlScene, /drawBossProjectiles/);
  assert.match(
    gameSource,
    /scene\.scale\.resize\(BRAWL_BOARD_WIDTH, BRAWL_BOARD_HEIGHT\)/,
  );
  assert.match(gameSource, /GRAB · STRIKE · THROW/);
  assert.match(brawlScene, /actor\.vz <= 0/);
  assert.match(brawlScene, /role: spawn\.archetype === "boss"/);
  assert.match(gameSource, /ONE BODY AT A TIME/);
  assert.match(gameSource, /PRESS FOR A COMBO/);
  assert.match(gameSource, /JUMP FIRST · STRIKE SECOND/);
  assert.match(gameSource, /LOOKAHEAD AI/);
  assert.match(gameSource, /telegraphed shock kick/);
  assert.match(gameSource, /brawl-mobile-controls/);
  assert.match(gameSource, /Fighter slot/);
  await access(
    new URL("public/sprites/brawl/fighters-curated-v7.png", projectRoot),
  );
  await access(
    new URL("public/sprites/brawl/enforcer-clean-v2.png", projectRoot),
  );
  await access(
    new URL("public/sprites/brawl/fighters-cross-v1.png", projectRoot),
  );
  await access(
    new URL("public/sprites/brawl/fighters-jump-v1.png", projectRoot),
  );
  await access(
    new URL("public/sprites/brawl/fighters-kick-v1.png", projectRoot),
  );
  await access(new URL("public/sprites/brawl/street-panorama.png", projectRoot));
  await access(
    new URL("public/sprites/brawl/street-panorama-mid-v2.png", projectRoot),
  );
  await access(
    new URL("public/sprites/brawl/street-panorama-final-v2.png", projectRoot),
  );
  assert.match(gameLogic, /decideGhostSequenceMove/);
  assert.match(gameSource, /shouldAutoReleaseGhosts/);
  assert.match(gameLogic, /createProceduralMaze/);
  assert.match(gameLogic, /buildDistanceField/);
  assert.match(gameLogic, /planRunnerMove/);
  assert.match(gameSource, /KeyCodes\.UP/);
  assert.match(gameSource, /KeyCodes\.DOWN/);
  assert.match(gameSource, /KeyCodes\.LEFT/);
  assert.match(gameSource, /KeyCodes\.RIGHT/);
  assert.match(gameSource, /KeyCodes\.SPACE/);
  assert.match(gameSource, /KeyCodes\.M/);
  assert.match(gameSource, /retroAudio\.play/);
  assert.match(audioSource, /class RetroAudio/);
  assert.match(audioSource, /createOscillator/);
  assert.match(audioSource, /alien-shot/);
  assert.match(audioSource, /road-checkpoint/);
  assert.match(audioSource, /road-crash/);
  assert.match(audioSource, /road-engine/);
  assert.match(audioSource, /cross-deploy/);
  assert.match(audioSource, /cross-hop/);
  assert.match(audioSource, /meteor-launch/);
  assert.match(audioSource, /meteor-fracture/);
  assert.match(audioSource, /brawl-hit/);
  assert.match(audioSource, /brawl-boss/);
  assert.match(audioSource, /brawl-boss-shot/);
  assert.match(page, /GhostShiftGame/);
  assert.match(page, /Seven reversed arcade waves/);
  assert.match(layout, /seven-wave reverse arcade/);
  assert.match(layout, /lang="en"/);
  assert.match(css, /aspect-ratio:\s*23\s*\/\s*25/);
  assert.match(css, /\.mobile-controls/);
  assert.match(css, /\.defender-lives/);
  assert.match(css, /\.road-mobile-controls/);
  assert.match(css, /\.road-control-panel/);
  assert.match(css, /\.road-hero-mark/);
  assert.match(css, /\.climb-mobile-controls/);
  assert.match(css, /\.climb-control-panel/);
  assert.match(css, /\.climb-hero-mark/);
  assert.match(css, /\.cross-mobile-controls/);
  assert.match(css, /\.cross-control-panel/);
  assert.match(css, /\.cross-hero-mark/);
  assert.match(css, /\.meteor-control-panel/);
  assert.match(css, /\.meteor-hero-mark/);
  assert.match(css, /\.brawl-control-panel/);
  assert.match(css, /\.brawl-hero-mark/);
  assert.match(css, /game-page\[data-wave="brawl"\][\s\S]*?image-rendering:\s*pixelated/);
  assert.match(
    css,
    /game-page\[data-wave="brawl"\] \.board-frame \{[\s\S]*?aspect-ratio:\s*4\s*\/\s*3/,
  );
  assert.match(css, /\.brawl-mobile-controls/);
  assert.match(css, /\[data-selected="true"\]/);
  assert.doesNotMatch(css, /min-width:\s*320px/);
  assert.match(css, /overflow-x:\s*hidden/);
  assert.match(css, /touch-action:\s*pan-y/);
  const mobileControlStyles = css.match(/\.mobile-controls \{([\s\S]*?)\n\}/)?.[1] ?? "";
  assert.match(mobileControlStyles, /position:\s*fixed/);
  assert.match(css, /touch-action:\s*manipulation/);
  const touchButtonStyles = css.match(/\.touch-button \{([\s\S]*?)\n\}/)?.[1] ?? "";
  assert.match(touchButtonStyles, /background:\s*rgba\(7, 10, 27, 0\.08\)/);
  assert.doesNotMatch(touchButtonStyles, /backdrop-filter/);

  await assert.rejects(access(new URL("../app/_sites-preview", projectRoot)));
});
