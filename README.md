<p align="center">
  <img src="docs/media/header.svg" alt="Void Drifter: a little neon astronaut drifting through space, surrounded by void creatures" width="100%">
</p>

<p align="center">
  <b>A tiny astronaut. A very big void. Five minutes to survive.</b><br>
  <sub>A cosy-but-chaotic neon survival game in the style of Vampire Survivors, where you only steer and your weapons do the rest.</sub>
</p>

<p align="center">
  <img alt="Phaser 3.90" src="https://img.shields.io/badge/Phaser-3.90-38f2ff?style=for-the-badge&labelColor=07060f">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-strict-4d8bff?style=for-the-badge&logo=typescript&logoColor=white&labelColor=07060f">
  <img alt="Vite" src="https://img.shields.io/badge/Vite-8-b07bff?style=for-the-badge&logo=vite&logoColor=white&labelColor=07060f">
  <img alt="bun" src="https://img.shields.io/badge/bun-run-ffd34d?style=for-the-badge&logo=bun&logoColor=white&labelColor=07060f">
  <img alt="Art and sound made in code" src="https://img.shields.io/badge/art_%26_sound-100%25_code-ff4fd8?style=for-the-badge&labelColor=07060f">
</p>

<p align="center">
  <img src="docs/media/gameplay.gif" alt="Gameplay: the SWARM INCOMING banner appears, a ring of swarmers closes in, and orbit drones, plasma bolts, arc slashes and nova pulses shred them while XP gems scatter" width="760">
</p>

---

## 🌌 The pitch

You're a little astronaut stranded on an alien floor, and the void has noticed you. 👀

Steer with the keyboard (or just click where you want to go). Your weapons fire **on their own**, so your whole job is staying alive: weave through the crowd, scoop up glowing XP gems, and pick an upgrade each time you level up. Hold on for five minutes, take down the **Warden** at 2:30, live through the **swarm** at 3:30, and when the **Void Heart** awakens at 4:30, silence it to win. ✨

Every sprite, glow and sound effect is **drawn or synthesized in code** when the game starts. There isn't a single image or audio file in the game.

## ✨ Features

- ⏱️ **Five-minute runs.** A hand-written wave timeline builds from slow drifters to a boss fight. You win the moment the Void Heart dies.
- 🔫 **Hands-free combat.** Four auto-firing weapons, each with its own aiming rule, and four passives. Everything levels up to 5.
- 🃏 **Pick-one-of-three level-ups.** The game pauses and deals you three cards. The numbers on each card are exactly what you'll get.
- 💚 **XP gems and a magnet.** Walk near a gem and it zips over to you. When the floor gets crowded, gems merge so none of your XP is lost.
- ❤️‍🩹 **Medkits.** Enemies sometimes drop one (tougher enemies more often, and the Warden always does). Each restores 25% of your max HP and never overheals. At full health a medkit waits on the floor for later.
- 🪙 **Coins and a Shop.** Every kill earns coins, bosses pay big, and winning adds a bonus. Coins are banked when the run ends, **even if you lose**. Spend them on permanent upgrades.
- 💾 **Saves itself.** Shop progress and mute are kept in your browser (localStorage).
- 🖱️ **Mouse, touch or keyboard** in every menu.
- 🚀 **Holds 60 FPS.** Built for about 300 enemies on screen at once: pooled objects, and enemies that don't collide with each other. With 300 enemies and every weapon maxed, a frame takes about 2 ms of the 16.7 ms budget.

<table>
  <tr>
    <td width="50%"><img src="docs/media/level-up.gif" alt="Level 17 level-up: three cards (Thrusters, Overclock, Plasma Bolt); the highlight moves and Plasma Bolt is picked"></td>
    <td width="50%"><img src="docs/media/medkit-closeup.gif" alt="Close-up: the astronaut takes hits, blinks red, then walks to a medkit and heals while drones, slashes and nova pulses fire"></td>
  </tr>
  <tr>
    <td align="center"><sub>🃏 Level up: three cards, pick one</sub></td>
    <td align="center"><sub>❤️‍🩹 Ouch, then a medkit to the rescue</sub></td>
  </tr>
</table>

## 🔫 Your arsenal

Weapons fire on their own. Each one goes up to **level 5**, and you can carry all four.

| | Weapon | What it does |
|:---:|---|---|
| <img src="docs/media/sprites/plasma-bolt.png" width="40" alt=""> | **Plasma Bolt** | Fires at the nearest enemy. You start with it. Higher levels fire faster and shoot up to 3 bolts at once. |
| <img src="docs/media/sprites/arc-slash.png" width="40" alt=""> | **Arc Slash** | A wide blade arc in the direction you last moved. From level 4 it also slashes behind you. |
| <img src="docs/media/sprites/orbit-drones.png" width="40" alt=""> | **Orbit Drones** | Spinning blades circle you and cut through enemies. Up to 4 drones on a wider, faster orbit. |
| <img src="docs/media/sprites/nova-pulse.png" width="40" alt=""> | **Nova Pulse** | A shockwave bursts out around you every few seconds. It grows bigger and pulses more often. |

Passives boost everything you carry:

| | Passive | Per level |
|:---:|---|---|
| <img src="docs/media/sprites/power-core.png" width="40" alt=""> | **Power Core** | +10% damage |
| <img src="docs/media/sprites/thrusters.png" width="40" alt=""> | **Thrusters** | +8% move speed |
| <img src="docs/media/sprites/overclock.png" width="40" alt=""> | **Overclock** | −8% weapon cooldown |
| <img src="docs/media/sprites/tractor-field.png" width="40" alt=""> | **Tractor Field** | +30% pickup radius |

## 👾 Who's out there

| | Creature | Shows up | Behaviour |
|:---:|---|---|---|
| <img src="docs/media/sprites/drifter.png" width="44" alt=""> | **Drifter** | from the start | Slow and steady. It just wants a hug. A damaging one. |
| <img src="docs/media/sprites/swarmer.png" width="40" alt=""> | **Swarmer** | ~0:45 | A fast little arrowhead that comes in packs. |
| <img src="docs/media/sprites/brute.png" width="52" alt=""> | **Brute** | ~1:30 | Big, tanky and hard to push around. Drops extra gems. |
| <img src="docs/media/sprites/spitter.png" width="44" alt=""> | **Spitter** | ~3:00 | Keeps its distance and spits slow, dodgeable globs. |
| <img src="docs/media/sprites/warden.png" width="72" alt=""> | **Warden** *(mini-boss)* | **2:30** | Chases you, then shows a glowing charge lane and dashes down it. Always drops a medkit. |
| <img src="docs/media/sprites/void-heart.png" width="88" alt=""> | **Void Heart** *(final boss)* | **4:30** | Fires telegraphed rings of slow orbs and summons drifters. Below half HP it gets angry and attacks faster. |

And at **3:30**: 🚨 **SWARM INCOMING**. A full ring of swarmers closes in from every side at once.

<table>
  <tr>
    <td width="50%"><img src="docs/media/screen-warden.png" alt="The Warden's red charge lane aimed at the astronaut, with the WARDEN boss bar at the top"></td>
    <td width="50%"><img src="docs/media/screen-void-heart.png" alt="The Void Heart releasing a ring of orbs while the astronaut's slashes and drones fire, with the VOID HEART boss bar at the top"></td>
  </tr>
  <tr>
    <td align="center"><sub>The Warden lines up a charge</sub></td>
    <td align="center"><sub>The Void Heart lets loose a ring of orbs</sub></td>
  </tr>
</table>

## 💎 Things to pick up

| | Pickup | |
|:---:|---|---|
| <img src="docs/media/sprites/xp-gem.png" width="30" alt=""> | **XP gem** | Fills your XP bar. The first few levels are cheap, so you get several picks in the opening minute. |
| <img src="docs/media/sprites/medkit.png" width="32" alt=""> | **Medkit** | Heals 25% of max HP (more with Hull Plating). |
| <img src="docs/media/sprites/coin.png" width="28" alt=""> | **Coins** | Counted automatically: 1–3 per enemy, 60 for the Warden, 150 for the Void Heart, +100 for winning. |

## 🛒 The Shop

Between runs, spend your coins on five permanent upgrades. Each has 5 ranks, priced 60 → 120 → 200 → 300 → 450.

| | Upgrade | Per rank |
|:---:|---|---|
| <img src="docs/media/sprites/hull-plating.png" width="36" alt=""> | **Hull Plating** | +10% max HP |
| <img src="docs/media/sprites/power-core.png" width="36" alt=""> | **Weapon Tuning** | +5% damage |
| <img src="docs/media/sprites/thrusters.png" width="36" alt=""> | **Ion Engines** | +4% move speed |
| <img src="docs/media/sprites/tractor-field.png" width="36" alt=""> | **Magnet Coils** | +10% pickup radius |
| <img src="docs/media/sprites/data-uplink.png" width="36" alt=""> | **Data Uplink** | +6% XP gain |

<table>
  <tr>
    <td width="33%"><img src="docs/media/screen-title.png" alt="Title screen: VOID DRIFTER with the astronaut, coin total, and PLAY and SHOP buttons"></td>
    <td width="33%"><img src="docs/media/screen-shop.png" alt="Shop with five upgrade cards showing rank pips and coin prices"></td>
    <td width="33%"><img src="docs/media/screen-victory.png" alt="Victory screen: VOID SILENCED, cleared in 05:02 with 537 kills and 978 coins, plus Play Again, Shop and Menu buttons"></td>
  </tr>
  <tr>
    <td align="center"><sub>Title</sub></td>
    <td align="center"><sub>Shop</sub></td>
    <td align="center"><sub>🏆 VOID SILENCED</sub></td>
  </tr>
</table>

## 🎮 Controls

| Action | Keys |
|---|---|
| Move | <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> or arrow keys, or click/tap the ground to walk there |
| Pause (Resume / Quit to menu) | <kbd>Esc</kbd> |
| Mute | <kbd>M</kbd> during a run (remembered between sessions) |
| Pick a level-up card | click it, press <kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd>, or <kbd>←</kbd> <kbd>→</kbd> then <kbd>Enter</kbd> |
| Menus and Shop | mouse, or arrows/WASD and <kbd>Enter</kbd> / <kbd>Space</kbd>; <kbd>Esc</kbd> leaves the Shop |

Quitting from the pause menu still banks the coins you earned that run. 🪙

## 🛠️ Run it yourself

You'll need [bun](https://bun.sh).

```bash
bun install        # install dependencies
bun run dev        # start the dev server, then open http://localhost:5173
bun run build      # type-check, then build to dist/
bun run preview    # serve the production build locally
bun test           # run the unit tests
```

> 💡 In the dev server, press <kbd>G</kbd> during a run to open a little gallery of sprites and sounds.

## 🗺️ Project structure

```
src/
  main.ts       Phaser game config and scene list
  config.ts     screen size, player speed, enemy cap
  scenes/       Boot → Menu ⇄ Shop → Game (+ UI HUD) → LevelUp / GameOver
  systems/      gameplay logic: stats and upgrades, XP, waves, enemies and AI,
                weapons, pickups, healing, save data
  data/         tuning tables: weapons, passives, enemies, waves, Shop and coins
  art/          every texture, drawn on canvases at startup
  audio/        every sound effect, synthesized from scratch, plus one volume/mute module
  ui/           shared buttons, keyboard focus and menu backdrop
docs/
  design.md     the game's design document
  media/        the images on this page
```

Most of the game's logic lives in small Phaser-free modules (`src/systems`, `src/data`), so it's covered by fast unit tests with `bun test`. The full design, from the wave timeline to every boss attack, is in [`docs/design.md`](docs/design.md).

---

<p align="center">
  <img src="docs/media/sprites/astronaut.png" width="48" alt=""><br>
  <sub>Made with Phaser, TypeScript and a lot of glowing pixels. Good luck out there, drifter. 💫</sub>
</p>
