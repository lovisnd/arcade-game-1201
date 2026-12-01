# Starfall Salvage

An original arcade game built for make.fun's "Make the best arcade game" bounty.

Pilot the salvage skiff **Kestrel** along the bottom of a neon debris field. Catch the falling energy cores in your scoop, dodge the void mines, chain catches into a combo multiplier up to **x8**, and grab golden cores worth 50. Every wave falls faster and thicker; every fifth wave is a meteor storm.

## Play

- **Move:** mouse, or ← → / A D
- **Dash:** Space or click — a burst of speed that pulls nearby cores in (1.4 s cooldown)
- **Pause:** P · **Mute:** M · **Restart:** R

Score sits across the top, hull lives in the top-left corner, the wave number top-right, and game over shows your final score and best.

## Run it

Static files only — no build step, no network requests:

```sh
node serve.ts   # then open http://localhost:8080
```

Or open `game/index.html` from any static server. Sound is synthesized live with WebAudio; there are no audio files.

## Screenshots

All four are real renders of the game running in a browser, staged by `game/src/shots.js` from fixed seeds (`?shot=…&seed=…`):

1. `1-gameplay.jpg` — wave 3, score 645, combo x2, a core bursting as it is caught
2. `2-storm.jpg` — wave 5 meteor storm, score 2040, a dense core shower
3. `3-gameover.jpg` — game over at wave 18 with the final score 8080
4. `4-title.jpg` — the title screen with the rules

Playtested in headless Chrome: launching with Space, steering with arrow keys and the pointer, dashing, catching cores, losing a hull life to a mine — score, lives, wave and combo all update live, and game over shows the final score with an instant restart on R.

## Layout

- `game/index.html` — the page shell
- `game/src/config.js` — every tuning number
- `game/src/random.js` — seeded random source (deterministic screenshots)
- `game/src/audio.js` — synthesized sound effects and music
- `game/src/input.js` — keyboard and mouse
- `game/src/world.js` — the game: spawning, collisions, scoring, waves
- `game/src/render.js` — all drawing, HUD and screens
- `game/src/shots.js` — the staged screenshot scenes (`?shot=title|play|storm|end`)
- `game/src/main.js` — boot and the fixed-step loop
- `screenshots/` — real renders of the game in a browser
- `main.ts` — the hand-in program: copies `game/` + `screenshots/` to `/output` and writes `dossier.json`
- `serve.ts` — a tiny static server for local play
