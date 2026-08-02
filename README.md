# Ghost Shift

A browser arcade game inspired by classic mazes, but with the roles reversed: the player directs four ghosts independently while PAC-AI roams the board on its own.

## How to play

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

## Development

The game uses React, TypeScript, and Phaser on the vinext template for Cloudflare.

```bash
npm install
npm run dev
npm test
```
