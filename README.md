# Ghost Shift

A seven-wave reverse-arcade anthology. The campaign follows the release chronology of the original inspirations:

1. **Alien Shift** — *Space Invaders* (1978)
2. **Meteor Shift** — *Asteroids* (1979)
3. **Ghost Shift** — *Pac-Man* (1980)
4. **Cross Shift** — *Frogger* (June 1981)
5. **Gorilla Shift** — *Donkey Kong* (July 1981)
6. **Road Shift** — *Out Run* (1986)
7. **Brawl Shift** — *Double Dragon* (1987)

## Ghost Shift controls

- Tab cycles forward through the ghosts and Shift+Tab cycles backward; keys 1–4 select one directly. A halo marks the active ghost.
- Every arrow key is appended to the selected ghost's sequence. The first instruction waits until it can run, then gives way to the next one.
- A queued direction can reverse a ghost, even midway along a corridor.
- Every ghost keeps its sequence when you switch away. Space clears only the selected ghost's sequence.
- When an instruction is blocked, ghosts keep moving straight whenever possible.
- At a wall they take the only exit or randomly choose among valid turns. Without an explicit instruction, they reverse only at a dead end.
- You win by touching PAC-AI. You lose if it eats every pellet.
- The four power pellets let PAC-AI eat ghosts for a few seconds. It decides whether hunting or collecting pellets is more useful.
- An eaten ghost returns to the central house. Another active ghost can rescue it at the pink gate; if all four are captured, the house releases them automatically.
- Every round algorithmically generates a new maze that remains symmetric and connected, preserves the house and side tunnel, and adds controlled junctions and loops.
- Original synthesized arcade sound effects signal pellets, power mode, captures, rescues, controls, wins, and losses. Press M or use the sound button to mute them.

PAC-AI looks several moves ahead and predicts ghost routes to balance survival, collection, and hunting during power mode.

## Alien Shift

The opening wave is inspired by fixed-screen alien shooters:

- A formation of 10 columns and 6 rows moves, turns, and descends automatically.
- Left and right select the active living column; Space fires from it. If that column is destroyed, selection moves to the nearest survivor, breaking a tie toward the automated defender.
- The active column is framed inside the formation, with a brighter halo around its lowest surviving alien, so selection remains visible beside the action.
- Keys 1–9 and 0 fire directly from the matching column without changing the active selection; the same controls are clickable and touch-friendly.
- Each column has an independent cooldown that falls from one second with six aliens to half a second with one; different columns never share a cooldown.
- The formation accelerates from 36 toward 170 pixels per second with a late-weighted curve, making the final survivors dramatically faster.
- At most five alien shots may be active on screen at once.
- Three block-built shelters erode from above and below as either side shoots through them. The formation crushes every remaining block when it descends to shelter height.
- The automated defender predicts movement, dodges fire, and finishes its current outer column before targeting the leading edge in the formation's travel direction. This delays the next wall contact; when only two edge turns remain before landing, the lowest row takes absolute priority.
- The defender may keep five shots in flight with a 260 ms firing cooldown. It fires opportunistically whenever any predicted alien path crosses its cannon, even while moving toward a different strategic target, but still holds fire when a shelter block obstructs the shot.
- The defender has three lives. After the first two hits it clears all projectiles, respawns automatically at center, resumes moving and firing on the next frame, and receives 900 ms of protection.
- After the third hit, the defender disappears but the game continues. The surviving formation keeps its controls and projectiles and repeats the original horizontal sweep, one-step drop, and reversal pattern at the one-alien speed until it reaches Earth.

## Road Shift

An endless procedural highway duel inspired by 1980s road arcades without copying a specific car, logo, or course:

- An autonomous red roadster steers, changes lanes, brakes for bends and traffic, and accelerates on its own.
- Left and right shape the next road segment. Repeated input in the same direction tightens it through three levels; the opposite direction unwinds it, and Up restores a straight segment.
- Tighter curves reduce safe speed, while high speed reduces steering authority. A late curve can produce understeer, an off-road excursion, or a crash.
- Keys 1–3 deploy traffic into the matching lane without controlling the driver. Every lane has an independent two-second cooldown and no more than six traffic vehicles can be visible at once.
- The run starts with 60 seconds. A checkpoint represents 30 seconds of ideal driving and adds 30 seconds to the existing clock instead of resetting it.
- Checkpoint distance is generated from the road: it is farther away on a straight and moves physically closer as tighter bends are added, so the ideal time remains 30 seconds.
- Crashes do not consume lives. The clock continues while the car spins to a stop, then the driver accelerates again from zero.
- There is no final finish line. The run ends only when time expires, and the score records real distance plus checkpoints survived.

## Gorilla Shift

A reverse tower-climb duel with original pixel art:

- Press or touch anywhere on the game, then drag backward like a slingshot. The opposite direction sets the throw angle and pull distance sets the power; release to throw.
- The useful throwing arc is limited to the forward 45–135° range. A short pull or a drag toward the tower is cancelled.
- Up to five barrels may be active at once, with a two-second cooldown between throws. The gorilla animates the release, beats its chest while reloading, then picks up and raises the next barrel when the throw becomes ready.
- The autonomous climber uses a four-frame walking cycle, evaluates alternate ladders, reroutes around barrels, retreats when boxed in and jumps approaching threats. It has three lives and wins by reaching the gorilla.

## Cross Shift

A reverse road-and-river crossing with original 8-bit art:

- The autonomous frog waits for the first player input, then crosses using only separate horizontal or vertical hops—never diagonal jumps.
- It predicts the complete path of every road jump, shifts sideways on logs and turtle groups to prepare the next leap, retreats from unsafe carriers and aligns precisely with one of five homes. Two turtle rows periodically warn, dive and resurface.
- Keys 1–5 deploy vehicles into the road lanes with independent one-second cooldowns. Keys 6–9 spend a shared crocodile charge in the chosen river lane; one charge is refreshed by each frog hop and unused charges never accumulate. The same controls are available on touch screens.
- No more than ten player hazards may be active at once.
- The frog has three lives and the player wins by taking all three. The crossing is only complete when the frog has filled all five homes.

## Meteor Shift

A reverse vector-space survival game drawn entirely with Phaser geometry:

- The playfield is open night sky with a deep-space gradient, faint nebulae and distant stars at several parallax depths—there is no radar grid or visible arena wall.
- Three translucent meteor launchers occupy separated random points on the arena border. They are only ready indicators: the ship cannot shoot them and nothing can collide with them.
- A selected meteor remains ethereal throughout the drag. Releasing materializes and launches the solid rock, starts that launcher slot's independent 1.25-second cooldown, and immediately relocates all three launchers to new random border positions.
- Drag forward from the launcher to set both the inward launch direction and speed. The trajectory follows the gesture, stays inside a useful cone and is previewed with a dotted vector.
- Every laser impact removes 30% of a meteor's speed. Large meteors split into two medium pieces, and each medium piece splits into two shards that inherit the already reduced velocity. Real meteors collide with one another; up to six primary rocks and thirty total solid pieces may occupy the field.
- The arena wraps at every edge: ship, rocks, fragments and laser fire re-enter from the opposite side without changing velocity.
- The autonomous vector ship predicts closest approaches and has unlimited ammunition, but its fixed cannon only fires along its movement vector when a meteor crosses that line. Every shot expires after travelling 300 units, even when it crosses an edge, so fire cannot accumulate forever. The player wins by landing three hits before the ship completes its 60-second warp window.

## Brawl Shift

An original reverse scrolling beat ’em up:

- An autonomous courier advances through a parallax neon district and must survive seven gated encounters. The ambushes grow from one enemy to eight, with empty stretches between fights and a player-controlled final boss.
- The camera advances with the courier but never scrolls backward. The courier may retreat tactically within the current view, but cannot cross its left edge.
- The player controls one active gang fighter at a time with WASD. Tab and Shift+Tab cycle through the living gang, while 1–8 select a fighter directly. Unselected enemies use group AI to surround and pressure the courier.
- R performs a contextual attack: rapid presses are buffered into a three-hit combo, while distance, movement, stunned targets, weapons and boss state select the actual move. Attacks lunge forward instead of locking the fighter in place.
- T performs a neutral jump without attacking. Pressing R separately while rising produces an upward strike; pressing it during descent produces a stronger diving kick.
- The courier uses deterministic utility AI with three-decision beam-search lookahead. It scores progress, damage, incoming attacks, open escape lanes, surround risk and wasted attacks without reading player input or gaining invulnerability.
- The courier has three lives and respawns into the same encounter after a knockout. The gang wins by taking all three lives; the courier wins by defeating King Vex and reaching the district exit.
- Desktop and mobile share the same controls. Touch devices receive a fixed translucent direction pad, Attack/Jump buttons and a dynamic eight-slot fighter strip.

## Development

The game uses React, TypeScript, and Phaser on the vinext template for Cloudflare.

```bash
npm install
npm run dev
npm test
```

For QA, a level can be opened directly with the `level` query parameter:

- `http://localhost:3000/?level=1` or `?level=invaders` opens the alien wave.
- `http://localhost:3000/?level=2` or `?level=meteor` opens the meteor wave.
- `http://localhost:3000/?level=3` or `?level=maze` opens the maze.
- `http://localhost:3000/?level=4` or `?level=cross` opens the crossing wave.
- `http://localhost:3000/?level=5` or `?level=climb` opens the tower wave.
- `http://localhost:3000/?level=6` or `?level=road` opens the road wave.
- `http://localhost:3000/?level=7` or `?level=brawl` opens the street-fight wave.

An absent or unrecognized value starts the chronological campaign with the alien wave.
