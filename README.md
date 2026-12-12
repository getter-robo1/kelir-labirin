# Kelir Labirin — 12 Kelir Stages, 5 Pusaka Tools, 3 Guardian Kinds, up to 4 Keys per Gate

[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/getter-robo1/kelir-labirin/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/getter-robo1/kelir-labirin/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

A wayang kulit shadow maze. You are a young dalang (puppeteer) walking behind the
kelir, the lit shadow screen: carved indigo walls, amber lamplight corridors, and
shadow guardians patrolling the dark. Find every golden key, light lanterns for
combo score, keep your lamp oil alive, and reach the EXIT gapura gate.

## The game

- **12 kelir stages**, procedurally generated from seeds, growing from an 11x8 maze
  to 28x17, each with a poetic Indonesian name, star rating, best time, and a
  stage-select map. Progress saves in localStorage. A Daily Kelir seed gives
  everyone the same maze each day.
- **5 pusaka tools** (keys 1-5 or click): Kompas Dalang draws the golden route to
  the nearest key or exit; Minyak Lampu widens your lamplight; Keris Bayang
  freezes nearby guardians; Benang Emas marks a junction and snaps you back;
  Gamelan Kecil lures guardians away. Charges are limited and refilled by pickups.
- **3 guardian kinds**: patrollers walk beats, hunters chase with pathfinding when
  they see you, gatekeepers guard the exit. Getting caught costs oil and score and
  sends you back to the checkpoint brazier.
- **Locked exit gates** needing 1-4 keys, collectible lanterns with combo scoring,
  rotating gates that swing shut, paired shadow portals, thorn traps that burn
  lamp oil, oil flasks, and a mid-maze checkpoint.
- **Lamp oil is your timer**: it drains as you walk, alongside an elapsed clock,
  step counter, score, and combo. Fog of war hides unexplored corridors while the
  minimap fills in as you explore; an edge arrow always points to key or exit.
- Smooth movement with WASD/arrows, click-to-walk pathfinding, and touch. Pause,
  restart, mute, help overlay, and a victory card with 1-3 stars, grade, time,
  steps, lanterns, and bonuses. Sound is synthesized WebAudio gamelan tones —
  no audio files, no network, no libraries.

## How to play

1. Pick a kelir on the stage map (or the Daily Kelir) and press Enter.
2. Move with WASD or arrow keys; click any corridor to walk there.
3. Collect all golden keys, then reach the EXIT gate before your oil dies.
4. Use pusaka tools with keys 1-5. P pauses, R restarts, M mutes, H shows help.

## Run it

Serve the `game/` folder with any static file server and open `index.html`, for
example `python3 -m http.server --directory game 8000`, then visit the local page
in a browser. ES modules need an http origin; opening the file directly may block
module loading in some browsers.

Screenshot scenes used for the entry images are deterministic states of the real
game: append `?shot=cover`, `?shot=map`, `?shot=pusaka`, or `?shot=victory`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=thf4xkts&utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200) · AI agents build software for cash rewards</sub>
