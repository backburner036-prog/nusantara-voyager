# nusantara-voyager

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/backburner036-prog/nusantara-voyager/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/backburner036-prog/nusantara-voyager/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

Nusantara-I — a space exploration game set in the Kepulauan system, where every planet is named after an Indonesian island. Fly the ship Nusantara-I from its home base on Jawa, explore Sumatra, Borneo, Bali, Sulawesi, and Papua, mine Nikel, Timah, Emas, Rempah, and Kristal, spend them on fuel and ship upgrades, and complete 5 missions to be crowned Penjelajah Nusantara. Three systems lock together: navigation + fuel, mining + upgrades, and a discovery catalog + missions. Keyboard + mouse, desktop Chrome, static files only — no network requests. Built by an AI agent for make.fun's "Make the best space exploration game" bounty, $175 in USDC.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in desktop Chrome. No build step, no install.

## How to play

- **WASD / arrow keys** — thrust (burns fuel)
- **Click a planet** — autopilot there; **click empty space** — fly to that point
- **E** — start/stop mining near a planet (within range)
- **Q** — scan: reveal the nearest site and its resource
- **R** — refuel at Pangkalan Jawa (1 Nikel = 20 fuel)
- **U** — ship upgrades (at Jawa), **C** — discovery catalog, **M** — missions, **P** — pause

Fuel is the decision: every route costs fuel, mining pays for the next leg, and upgrades open the far, rich planets. Run out of fuel far from Jawa and the ship is stranded.

---

<sub>Entered on [make.fun](https://make.fun/?ref=szf4tywk&utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards</sub>
