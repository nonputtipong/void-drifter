# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Void Drifter: an original Vampire Survivors–style 5-minute survival game in Phaser 3.90 + TypeScript + Vite, using bun. The agreed design lives in `docs/design.md`. Read it before changing gameplay, and record new design decisions there.

## Commands

```bash
bun install
bun run dev                       # Vite dev server (the .claude/launch.json "dev" config pins port 5173)
bun test                          # all unit tests (bun:test, files are src/**/*.test.ts)
bun test src/systems/heal.test.ts # one file
bun test -t "medkit"              # tests whose name matches
bun run build                     # tsc --noEmit type check, then vite build; there is no separate lint step
```

## Architecture

**Scenes** (`src/scenes`, registered in `src/main.ts`):
- Boot → Menu ⇄ Shop.
- Menu → Game, which launches UI on top.
- Game pauses itself and launches LevelUp (pick one of three cards) or GameOver (Retry / Shop / Menu).
- `PreviewScene` (`src/dev`) is a dev-only gallery of every sprite and sound, opened with G during a run.
- Paused scenes get no input, so the UI scene owns Esc (pause menu) and M (mute).
- Game → UI data goes through the `registry` (`hp`, `maxHp`, `xp`, `xpNext`, `level`, `coins`, `runTimeMs`, `boss`). Banners go through `game.events.emit('banner', text, color)`.

**Pure vs Phaser code.** Gameplay math lives in Phaser-free modules so bun can test it:
- `src/data/*` holds tuning tables: weapons, passives, enemies, waves, Shop and coins.
- Pure `src/systems/*` modules hold the logic: `upgrades.ts` (`computeStats`, `describeUpgrade`, `rollChoices`), `xp.ts`, `waves.ts`, `meta.ts`, `save.ts`, `heal.ts`, `movement.ts`, `geometry.ts`, `targeting.ts`, `spawner.ts`.
- Any file that imports `phaser` can't be imported from a test, because Phaser needs `window`. Keep new logic you want tested out of Phaser-bound files.

**Run stats.** `computeStats(levels, metaBonus)` is the single source of a run's numbers. It combines weapon level tables, the passives (Power Core damage, Overclock cooldown, Thrusters, Tractor Field) and the permanent Shop bonuses. `describeUpgrade` uses the same scaling, so the level-up card numbers match what the player actually gets. `GameScene.applyStats()` pushes the result into each weapon.

**Combat.**
- Each weapon (`plasmaBolt`, `arcSlash`, `orbitDrones`, `novaPulse`) has `stats` and `update(delta, WeaponContext)`.
- Every hit goes through `ctx.hit` → `GameScene.hitEnemy`. That one function handles kills, coins, gem and medkit drops, sparks and sound.
- Enemies are one pooled Arcade group (`EnemyPool`, max 300) and don't collide with each other.
- Special behaviour for the spitter, Warden and Void Heart lives in `enemyAI.ts`, driven by per-enemy `aiState`/`aiMs` fields.
- Pooled objects get reused as other kinds, so `spawn()` must reset every field. Bosses are dropped from `GameScene.bosses` when they die.

**Pickups.** `PickupPool` (`systems/pickups.ts`) is a plain image group with distance-based magnet and collection, used for both XP gems and medkits. Gems merge into the nearest gem past `GEM_MAX_ON_GROUND`, so no XP is lost. Medkits are skipped past their cap and stay on the ground while HP is full.

**Waves.** `data/waves.ts` is a hand-written timeline: spawn phases plus one-off events (Warden 2:30, swarm 3:30, Void Heart 4:30). Killing the Void Heart wins the run.

**Meta.** `save.ts` reads and writes localStorage key `void-drifter/save/v1`. It validates and clamps on load and swallows storage errors. Use `updateSave()` for read-modify-write. A run's coins are banked once, by `GameScene.bank()`, on death, win or Quit to menu.

**Art and audio are all generated in code. There are no asset files.**
- Textures are drawn to canvases in `src/art/textures.ts` under `TEX` keys. Use the `PAL` palette: friendly things are cool colours, hostile things warm. XP gems are green; HP is pink (`0xff4f7a`).
- Sounds are synthesized in `src/audio/synth.ts` under `SFX` keys. They're baked into Phaser's audio cache by `registerSfx` and played only through `playSfx` in `src/audio/sfx.ts`, which owns mute, volume and per-key throttles.
- A real asset loaded under the same key in `BootScene.preload()` overrides the generated one.
- `synth.test.ts` automatically checks every `SFX` key: bounded, click-free and deterministic.

**Menus.**
- `ui/menu.ts` `makeButton` + `focusList` gives every menu hover, arrow/WASD and Enter/Space focus with a click guard.
- The HUD blocks click-to-move with `UIScene.isOverHud` bounds checks, not interactive objects. Phaser's cross-scene input capture otherwise swallows the next ground click.
- The pause menu is built on pause and destroyed on resume.

## Verifying in the browser

- In dev, `window.game` is exposed.
- The built-in browser pane stops `requestAnimationFrame` while hidden. Show the pane, or step frames yourself with `game.loop.sleep()` + `game.step(t, 1000/60)`.
- Editing `src/` triggers a Vite reload, which kills any long in-page script. Edits to `docs/` and `tasks/` don't.
- The console keeps errors from earlier reloads; check which page load an error came from.
- To check performance, use frame cost, not the pane's FPS (the pane caps around 34 FPS): time `game.step` plus `gl.readPixels` (forces the GPU to finish) with 300 enemies. The target is under 16.7 ms.

## Repo rules

- The GitHub repo is public. Work on `dev`; fast-forward `main` when a milestone is done.
- `tasks/` holds local planning notes. It's gitignored and must never be committed. Neither must `.claude/` or `.env*`.
- Commits use the repo-local GitHub noreply email. Don't change git identity.
