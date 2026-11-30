# Game design rules for this repository

These games are made for a young player who writes in Hebrew. Every game here should follow these rules unless the user explicitly asks otherwise.

## What makes a game good here
- **Fun, collectible, interactive, and NOT about fighting.** Prefer exploring, collecting, building, solving small puzzles and helping friendly characters over combat. No enemies to beat up, no weapons-first gameplay, no violence.
- **Nothing breaks and the player is invulnerable.** No smashing or destroying objects, and the player never takes damage, breaks apart, or dies. Interactions are positive: opening gift boxes, building piles of bricks into things, pushing/moving blocks, bouncing, talking, helping. Prefer 3D (three.js) when the user asks for it.
- **Friendly, never scary.** Big characters (like the Red Giant / Green Giant) are friends who smile, wave, and celebrate. No horns, fangs, blood, dark horror themes, or frightening sounds.
- **Collectibles everywhere (LEGO-game style).** Studs/coins in several values, rare hidden items (gold bricks), a per-level collection checklist, and a clear counter on screen. Hide some collectibles so they need exploring or a specific character's power.
- **Interactive world.** Things react when touched: gift boxes open with studs inside, piles of bricks can be built into stairs/bridges/trampolines, trampolines bounce, flowers spin, characters talk with speech bubbles.
- **Character powers unlock places, not attacks.** e.g. flying (Iron Man suits) reaches high spots, strong characters push heavy silver blocks aside, double-jump reaches ledges. Let the player switch characters anytime (free-play style).
- **No "game over", no lives/strikes ("בלי פסילות").** There is nothing that can hurt the player. Never punish.
- **Rewarding feedback.** Satisfying sounds, sparkles, confetti, celebration when a goal is reached, saved progress (localStorage, wrapped in try/catch).

## Technical conventions
- Hebrew UI, right-to-left (`<html lang="he" dir="rtl">`).
- Each game is a self-contained folder; prefer a single `index.html` with no build step. Vendor libraries locally (e.g. `red-giant/three.min.js`) instead of relying on a CDN.
- Support **keyboard, touch (on-screen buttons), and gamepad** (standard mapping: stick/D-pad move, A jump, X/B action, Start pause, menus navigable with D-pad + A).
- Test before finishing: load the page with Playwright (preinstalled Chromium), check for console errors, take screenshots, and simulate input — including a mocked `navigator.getGamepads()` for controller support.
