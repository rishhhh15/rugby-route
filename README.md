# Rugby Route

A 2D HTML5 Canvas rugby game about choosing a running route through a defensive
formation. Choose Left or Right, then run the selected route to score while
avoiding defenders and Level 2 hazards.

## Run locally

Open `index.html` in a modern browser. No installation or build step is required.

## Controls and rules

- Choose a route with the Left Route and Right Route buttons or the left and
  right arrow keys.
- Start the run with the Run button or Space. A three-second countdown precedes
  movement; the 60-second play timer starts when the run begins, not during the
  countdown.
- Pause and resume with the Pause button. Restart the current level with the
  Restart button or R.
- In Level 2, reach both route targets to complete the level. Avoid the moving
  defender and hazard; either collision ends the current run.
- After completing Level 1, choose Next Level to play Level 2.
- Use the Mute button to toggle synthesized sound effects.

## Tests

Run the countdown and play-timer regression test with:

```text
node --test tests/rugby-route.test.js
```
