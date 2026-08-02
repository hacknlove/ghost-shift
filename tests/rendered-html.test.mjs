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
  assert.match(html, /This time, the maze is yours/);
  assert.match(html, /GHOST SELECTOR/);
  assert.match(html, /INDIVIDUAL SEQUENCE/);
  assert.match(html, /POWER PELLET/);
  assert.match(html, /THE HOUSE/);
  assert.match(html, /PROCEDURAL MAZE/);
  assert.doesNotMatch(html, />TIME</);
  assert.match(html, /PAC-AI/);
  assert.match(html, /Mute sound/);
  assert.match(html, /href="https:\/\/otrestres\.com\/"/);
  assert.match(html, /aria-label="Visit otrestres\.com"/);
  assert.match(html, /OTRESTRES\.COM/);
  assert.match(html, /aria-label="Touch controls"/);
  assert.equal(
    (html.match(/aria-label="Queue (?:up|down|left|right) for yellow ghost"/g) ?? []).length,
    4,
  );
  assert.equal(
    (html.match(/aria-label="Select (?:yellow|blue|red|green) ghost"/g) ?? []).length,
    4,
  );
  assert.match(html, /aria-label="Clear yellow ghost sequence"/);
  assert.doesNotMatch(html, developmentPreviewMeta);
  assert.doesNotMatch(html, /Your site is taking shape|react-loading-skeleton/);
});

test("ships the Phaser game and removes the disposable preview", async () => {
  const [gameSource, gameLogic, page, layout, packageJson, css, audioSource] = await Promise.all([
    readFile(new URL("../app/ghost-shift-game.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/game-logic.ts", import.meta.url), "utf8"),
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
  assert.match(page, /GhostShiftGame/);
  assert.match(layout, /lang="en"/);
  assert.match(css, /aspect-ratio:\s*23\s*\/\s*25/);
  assert.match(css, /\.mobile-controls/);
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
