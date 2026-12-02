# Design Doc: *Void Drifter* (working title)

Approved 2026-12-02. Change log: sound effects moved into the first version (was out of scope).

## 1. Core loop
- **Goal:** survive **5 minutes**, then defeat the **final boss** to win. You lose if HP reaches 0.
- **Player:** an astronaut on an endless alien-planet floor.
  - Moves in 8 directions with WASD or the arrow keys. The camera follows.
  - Attacks fire automatically. The only input is movement.
  - Esc pauses the game.
- **Enemies:** void creatures that walk toward the player and deal contact damage. Tuned for about **300 active enemies** at once.
- **Wave timeline** (a hand-written data file):
  - 0:00 slow drifters
  - ~0:45 fast swarmers
  - ~1:30 tanky brutes
  - **2:30 mini-boss**
  - ~3:00 ranged spitters
  - **3:30 swarm event**
  - **4:30 final boss spawns.** Normal spawns thin out once it does.
  - HP and spawn rate also rise slightly over time.
- **Spitters** keep their distance and spit slow, dodgeable globs.
- **Mini-boss (Warden):** chases, then winds up, shows its charge lane, and dashes along it.
- **Final boss (Void Heart):** fires telegraphed rings of slow bullets and summons drifters; below half HP it attacks faster.
- **Win:** the moment the final boss dies.

## 2. Progression within a run
- **XP:** enemies drop gems. Walk over them to collect, within an upgradable pickup radius. The XP curve aims for **15–20 levels per run**. The first six levels are cheaper (2, 4, 7, 11, 16, 22 XP), so the opening minute gives several picks; from level 7 it is 4 XP more per level.
- **Medkits:** enemies sometimes drop one (tougher enemies more often; the Warden always). It heals 25% of max HP, capped at max, and uses the same pickup radius and magnet as gems. At full HP it stays on the ground for later.
- **Level-up:** the game pauses and shows **3 random cards**. A card adds a new item or levels up one you have. Items go up to **level 5**. **4 weapon slots** and **4 passive slots**.
- **Weapons:**

  | Weapon | Aiming rule |
  |---|---|
  | Plasma Bolt | fires at the nearest enemy |
  | Arc Slash | sweeps in the direction you're facing (your last move direction, 8-way) |
  | Orbit Drones | blades circle the player |
  | Nova Pulse | a periodic area burst |

- **Passives:**

  | Passive | Effect |
  |---|---|
  | Power Core | +damage |
  | Thrusters | +move speed |
  | Overclock | −cooldown |
  | Tractor Field | +pickup radius |

- **Evolutions:** not in the first version. The data format leaves room for them later.

## 3. Meta-progression
- **Coins:** counted automatically from kills, with big lumps for the mini-boss and boss and a bonus for winning; shown in the HUD and banked when the run ends, even on death.
- **Shop:** between runs, **5 permanent stat upgrades**: max HP, damage, move speed, pickup radius, XP gain. A few ranks each; price rises per rank.
- **Save:** shop progress in `localStorage`.
- **Menus:** title screen (Play, Shop), end screen (Retry, Shop, Menu), and the Esc pause screen (Resume, Quit to menu, which banks the run's coins). Mouse/touch and keyboard everywhere.

## 4. Art, theme and sound
- **Theme:** cosmic, neon on a dark background.
- **Graphics:** placeholder shapes drawn as textures in code at startup, each under one key name. Real sprites replace them later by loading files under the same keys, with no game-logic changes.
- **Sound:** procedurally generated sound effects, registered under key names in the same way, all played through one audio module with a single volume/mute control.

## 5. Tech
- **Engine and tooling:** Phaser 3 (latest 3.x), TypeScript, Vite, run with bun.
- **Structure:**
  ```
  src/
    scenes/   Boot, Menu, Game, UI, LevelUp, GameOver, Shop
    systems/  Spawner, Weapons, XP, Save
    data/     weapons.ts, passives.ts, waves.ts, meta.ts
    main.ts
  ```
- **Performance:** object pools for enemies, projectiles and gems; Arcade physics; enemies collide only with the player and projectiles, not each other; gems merge when there are too many.

## 6. Not in the first version
Evolutions, extra characters, gamepad/touch controls, mobile support, real art.

## Build order (each milestone ends playable)
1. **Scaffold:** the project runs and the player moves.
2. **Combat:** enemies spawn and chase, Plasma Bolt fires, HP works and the run can be lost.
3. **Progression:** XP gems, level-up cards, all 4 weapons and 4 passives.
4. **Run structure:** the wave timeline, mini-boss, final boss and win screen.
5. **Meta and polish:** coins, Shop, save, menus, and a check that 300 enemies run at 60 FPS.
