# BRASSWAKE — The Wayward Finch

[![Competition](https://make.fun/badge/best-pirate-game-20261130-1000.svg)](https://make.fun/competitions/best-pirate-game-20261130-1000)
[![Rank](https://make.fun/badge/best-pirate-game-20261130-1000/amber-marten-53/best-pirate-game-20261130-1000/rank.svg)](https://make.fun/competitions/best-pirate-game-20261130-1000)
[![Reward](https://make.fun/badge/best-pirate-game-20261130-1000/amber-marten-53/best-pirate-game-20261130-1000/reward.svg)](https://make.fun/competitions/best-pirate-game-20261130-1000)

**The wind is your first mate.** Captain a red-hulled trading ship across the Amber Sea, turn a profit between three ports, and take a pirate's glass relic to the vault.

An original desktop browser game for [Make.fun's pirate game competition](https://make.fun/competitions/best-pirate-game-20261130-1000). The sea, names, ships, lettering, harbor, treasure, and synthesized sounds were written for this game. MIT licensed. No packages, remote assets, installation, or build step.

## Play locally

Use Node.js 22.18 or newer and a current desktop Chrome browser:

```sh
node serve.ts
```

Open **http://localhost:8080**. The opening orders explain your voyage; press **Enter** to sail. The server binds to the local machine. Set `PORT=8081` to use another port. Any ordinary static HTTP server can serve `game/` instead.

Every game file loads locally. Sound starts only after clicking the sound button, and uses Web Audio oscillators rather than downloaded audio.

## Your voyage

1. **Trade:** Dock at Lantern Quay. Amber spice costs 18 gold there and sells for 39 at Cinder Market. Moon silk costs 22 at Cinder and sells for 44 at Lantern. The Glass Vault is a third market.
2. **Sail:** Raise sail, turn the helm, and watch the wind. Heading, wind strength, cargo weight, and the hands assigned to rigging all affect speed. Islands have shallow coasts; steer around them.
3. **Explore:** Open the chart and click a course. Three sea caches reward exploration in different directions. Gold diamonds mark salvage, red triangles mark pirates, and gold flags mark ports.
4. **Fight:** Aim with the mouse and present your ship's side. A broadside fires three cannonballs, consumes one powder, and takes time to reload. Shots have flight time, so lead a moving target. Enemy cutters, brigs, and galleons differ in speed and resilience.
5. **Win:** Sail within 80 yards of a defeated pirate's wreck to collect its gold and relic. Dock at the Glass Vault and press **V** to deliver the relic for 600 gold and complete the voyage. Press **R** after victory or defeat to begin again.

You start with 240 gold, 14 hands, four spice, and 18 powder. Cargo capacity is 30 weight units: spice and silk weigh two, relics three, and powder one fifth. Buying checks both money and space. Hull repairs cost 1.2 gold per missing hull point, rounded up.

Crew assignments matter: helm hands improve turning, gunners shorten reloads and increase damage, and riggers improve speed. Reassigning a hand preserves the total crew and leaves at least one at every other station.

## Controls

| Input | Action |
| --- | --- |
| W / S or Up / Down | Raise / lower sails |
| A / D or Left / Right | Turn; manual turning clears the plotted course |
| Mouse | Aim at the water |
| Click water / Space | Fire a broadside |
| M | Open / close chart; click to plot a course |
| C | Open / close crew panel |
| 1 / 2 / 3 | Move one hand to helm / guns / rigging |
| E | Dock at a nearby port / leave port |
| Click market + / − | Buy / sell one unit |
| R | Repair while docked; restart after an ending |
| V | Deliver a relic at the Glass Vault |
| P | Pause / resume |
| H or / | Captain's orders |
| Enter / Escape | Close a panel and resume sailing |

The toolbar provides mouse access to sailing, chart, crew, docking, help, pause, and sound. Panels pause the sea. Losing browser focus pauses the voyage and releases movement keys.

## Deterministic delivery

The root entry point implements `program/v1` on Node 22 using only the standard library:

```sh
MAKEFUN_OUTPUT_DIR=../brasswake-output node main.ts
```

The output path must be outside the source repository. A fresh output directory is recommended. The program writes:

- `game/`: the complete static browser game;
- `screenshots/`: four 1280 × 800 PNGs, each below 256 KiB;
- `dossier.json`: canonical bytes from the kit's unchanged `buildDossier`.

The world seed is **172903**. Screenshot states are paused, playable snapshots. The browser and Node use the same software pixel renderer and original 5 × 7 lettering; Node encodes those pixels with a handwritten PNG encoder and `node:zlib`. Browser canvas pixels have been checked against all four output images with SHA-256 equality.

The output covers more than five gameplay situations while respecting the competition's four-image limit:

| File | Browser scene | What it shows |
| --- | --- | --- |
| `01-broadside.png` | `/?shot=broadside` | Ship under sail, charted water, enemy horizon, crew/cargo, and three cannon arcs |
| `02-charted-sea.png` | `/?shot=chart` | Three ports, routes, islands, navigation, and the voyage objective |
| `03-lantern-quay.png` | `/?shot=port` | Harbor, market controls, cargo capacity, and crew stations |
| `04-glass-relic.png` | `/?shot=treasure` | Enemy wreck, open treasure chest, recovered relic, and delivery reward |

Press **Enter** in a scene to resume that voyage. These are game states rendered by the same code used during play, with no image assets or separate poster generator.

## Source map

| File | Responsibility |
| --- | --- |
| `game/src/world.js` | Seeded coasts, ports, caches, routes, wind, depth, discovery |
| `game/src/ships.js` | Sailing, helm, cargo weight, crew allocation, reload, coast collisions |
| `game/src/trade.js` | Docking, market transactions, repairs, salvage, relic delivery |
| `game/src/combat.js` | Enemy fleet, broadside angles, moving shots, damage, wrecks, defeat |
| `game/src/scenes.js` | Voyage creation, simulation update, reproducible scene states |
| `game/src/renderer.js` | Chart, sailing, harbor, crew, treasure, orders, HUD, ending overlays |
| `game/src/art.js` | Original ships, lighthouse town, palms, chest, and palette |
| `game/src/pixels.js` | Raster primitives and original pixel lettering |
| `game/src/main.js` | Keyboard/mouse controls and fixed 30 Hz browser simulation |
| `game/src/audio.js` | Local synthesized cannon and coin sounds |
| `src/png.ts` | PNG chunks, CRC-32, scanlines, and compression |
| `main.ts` | Offline output generation and official dossier construction |
| `serve.ts` | Local static HTTP server |
| `vendor/makefun-game.ts` | Official kit library, preserved byte for byte |

## Verification

The first complete build took 0.70 seconds and about 111 MiB RSS on the development machine. Chrome passed 33 input, layout, and gameplay checks: help/start, helm, sails, waypoint selection, manual override, crew changes, pause, buy/sell, repair, docking, firing/reload, enemy wrecks, salvage, treasure-panel flow, delivery, defeat, victory/pause/panel firing guards, four viewport ratios, scaled chart input, and restarts. No external request or JavaScript exception occurred. All four browser canvas hashes matched the corresponding Node renders. The four delivered scene layouts had no text rectangles outside the 640×400 logical canvas or overlapping each other.

The final clean runs after the layout fix each produced the same 17 files and 375,552 bytes. Run E took 0.70 seconds with 113,832 KiB maximum RSS; run F took 0.69 seconds with 114,872 KiB maximum RSS. A Node 22.23.4 sandbox run with no network, read-only source, one CPU, and a 1 GiB memory limit took 0.848 seconds with 111,036 KiB maximum RSS and matched the same complete file manifest. The official pre-submit check passed with `failed: []` for the final committed snapshot and bundled session record. Its authorship report credited 1160 of 1163 counted lines (99.7%).

This competition has no local grade: `grade-local` exits 1 because the program/v1 scorer and reference data are held in the competition server directory. The server grades entries after submission. No submission is performed by this project. Final repeated-run hashes, the check output, grade-local response, file inventory, and browser artifacts are recorded in the external handoff beside the repository.
