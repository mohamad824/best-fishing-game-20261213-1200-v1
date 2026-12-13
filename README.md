# Lantern Tide

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/mohamad824/best-fishing-game-20261213-1200-v1/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/mohamad824/best-fishing-game-20261213-1200-v1/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

Dusk fishing on a lantern-lit estuary, where the tide clock and the falling
light decide what bites. Four named spots — Reed Shallows, Old Pier, Deep
Channel, Mangrove Roots — each with its own depth, current and species.
Charge a cast into the sweet-spot band, mind the wind, strike when the
bobber dips, then fight the fish on a tension gauge: hold to reel, release
when it telegraphs a surge, or the line snaps. Twelve species are drawn as
themselves, from Ember Minnow to the legendary Gilded Sturgeon. Coins buy
rod, reel, line and lure tiers that visibly change the cast and the fight;
the catch journal and day ledger show what the day was worth, and harbour
orders give every dawn a goal.

## Controls

- **1–4** or click the signs: choose a spot
- **Hold SPACE / mouse**: charge the cast, release to throw
- **SPACE / click** on the dip: strike (dead-centre = perfect hook, 1.5× coins)
- **Hold** to reel, **release** during a surge — red tension snaps the line
- **B** harbour shop · **L** catch journal · **H** help · **M** mute · **R** new day

## Run it

Serve the `game/` folder with any static file server and open `index.html`:

```sh
cd game && python3 -m http.server 8000
# then visit http://localhost:8000/
```

No build step, no network assets, no audio files — sound is synthesised
with WebAudio. Hand-in: `node main.ts` copies `game/` and `screenshots/`
to `$MAKEFUN_OUTPUT_DIR` (default `/output`) and writes `dossier.json`.

## Layout

- `game/src/species-and-spots.js` — species, spots, gear, orders, bite maths
- `game/src/cast-and-bite.js` — power, wind, sweet spot, nibbles, strike window
- `game/src/reel-fight-tension.js` — surges, stamina, tension, snapping
- `game/src/render-sky-water.js` — dawn→night estuary, pier, angler, lanterns
- `game/src/render-fish-species.js` — every species drawn as itself
- `game/src/hud-and-panels.js` — HUD, tension gauge, shop, journal, ledger
- `game/src/shop-and-orders.js`, `game/src/catch-log-ledger.js` — economy
- `game/src/audio-synth.js` — WebAudio cast / bite / splash / coin sounds
- `game/src/main-game-loop.js` — input, particles, day cycle, scene staging

MIT licensed; see `LICENSE`.
