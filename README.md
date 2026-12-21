# Rugby Route

A 2D HTML5 Canvas rugby game about choosing a running route through escalating
defensive formations across **five playable levels**. Choose Left or Right,
time your break, and carry the ball over the try line while avoiding defenders
and pitch hazards.

## Run locally

Open `index.html` in a modern browser. No installation or build step is required.

## Controls

- Choose a route with the **Left** and **Right** route buttons or `←` / `→`.
- Start the run with **Run Play** or `Space`. A three-second countdown precedes
  movement; the level timer starts when the run begins, not during the countdown.
- Pause and resume with the **Pause** button, `P`, or `Escape`.
- Restart the current level with **Replay** / **Retry** or `R`.
- Toggle synthesized sound effects with the **Sound On/Off** button.

## Five-Level Fixtures & Progression

Level 1 is unlocked initially. Completing a level unlocks the next and saves
your progress in `localStorage`. Restarting or replaying does not erase
unlocked progress.

1. **Level 1 — Training Ground (60s):** Two static defenders, two routes, one
   try line to learn the controls.
2. **Level 2 — Final Whistle (60s per try):** One moving defender and an orange
   hazard; score on both routes.
3. **Level 3 — Defensive Formation (55s per try):** Four-defender wall creating
   narrow gaps with static hazards; complete both curved routes.
4. **Level 4 — Breaking the Line (50s per try):** Multiple moving defenders
   shifting defensive gaps and timed pulsing hazards across both lanes.
5. **Level 5 — Championship Final (45s per try):** Combines moving and static
   defenders, a moving midfield hazard, timed barriers, and four objectives
   (two midfield gates + two try lines) leading to the Championship Victory
   screen.

## Tests

Run the automated test suite with:

```text
node --test tests/rugby-route.test.js
```
