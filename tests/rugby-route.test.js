const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

function createGame() {
  const elements = new Map();
  const listeners = new Map();
  const intervals = new Map();
  const frames = new Map();
  let nextIntervalId = 1;
  let nextFrameId = 1;

  function getElement(id) {
    if (!elements.has(id)) {
      elements.set(id, {
        hidden: false,
        style: {},
        textContent: "",
        addEventListener(type, callback) {
          listeners.set(`${id}:${type}`, callback);
        },
        setAttribute(name, value) {
          this[name] = value;
        },
      });
    }
    return elements.get(id);
  }

  const context = new Proxy({}, {
    get(target, property) {
      if (!(property in target)) target[property] = () => {};
      return target[property];
    },
    set(target, property, value) {
      target[property] = value;
      return true;
    },
  });
  getElement("gameCanvas").getContext = () => context;

  const document = {
    getElementById: getElement,
    addEventListener() {},
  };
  const window = {
    AudioContext: undefined,
    webkitAudioContext: undefined,
    devicePixelRatio: 1,
    addEventListener() {},
  };
  getElement("timerDisplay").textContent = "60";
  const scriptPath = path.join(__dirname, "..", "script.js");
  const source = fs.readFileSync(scriptPath, "utf8");
  const sandbox = {
    document,
    window,
    Math,
    setInterval(callback, delay) {
      const id = nextIntervalId++;
      intervals.set(id, { callback, delay });
      return id;
    },
    clearInterval(id) {
      intervals.delete(id);
    },
    requestAnimationFrame(callback) {
      const id = nextFrameId++;
      frames.set(id, callback);
      return id;
    },
    cancelAnimationFrame(id) {
      frames.delete(id);
    },
  };

  vm.runInNewContext(source, sandbox, { filename: scriptPath });

  return {
    click(id) {
      listeners.get(`${id}:click`)();
    },
    element(id) {
      return getElement(id);
    },
    advanceFrame(timestamp) {
      const next = frames.entries().next().value;
      if (!next) return false;
      frames.delete(next[0]);
      next[1](timestamp);
      return true;
    },
    advanceIntervals() {
      const activeIds = [...intervals.keys()];
      activeIds.forEach((id) => {
        const interval = intervals.get(id);
        if (interval) interval.callback();
      });
    },
    get timerText() {
      return getElement("timerDisplay").textContent;
    },
  };
}

test("the play timer starts after the three-second countdown", () => {
  const game = createGame();

  game.click("playGameButton");
  game.click("runButton");
  game.advanceIntervals();
  game.advanceIntervals();
  assert.equal(game.timerText, "60");

  game.advanceIntervals();
  assert.equal(game.timerText, "60");

  game.advanceIntervals();
  assert.equal(game.timerText, "59");
});

test("level selection and home navigation reach the selected fixture", () => {
  const game = createGame();

  game.click("selectLevelButton");
  assert.equal(game.element("levelScreen").hidden, false);
  game.click("levelTwoButton");
  game.click("startSelectedLevelButton");

  assert.equal(game.element("gameScreen").hidden, false);
  assert.equal(game.element("levelDisplay").textContent, "LEVEL 2 · FINAL WHISTLE");
  assert.equal(game.element("targetProgress").textContent, "LEVEL 2 / 0 OF 2 TRIES");

  game.click("gameHomeButton");
  assert.equal(game.element("homeScreen").hidden, false);
  assert.equal(game.element("gameScreen").hidden, true);
});

test("a clean Level 1 route scores and opens level progression", () => {
  const game = createGame();

  game.click("playGameButton");
  game.click("runButton");
  game.advanceIntervals();
  game.advanceIntervals();
  game.advanceIntervals();
  for (let frame = 0; frame <= 65; frame++) game.advanceFrame(frame * 50);

  assert.equal(game.element("scoreDisplay").textContent, "10", game.element("gameFeedback").textContent);
  assert.equal(game.element("gameOverlay").hidden, false);
  assert.equal(game.element("overlayTitle").textContent, "Try scored!");

  game.click("overlayPrimaryButton");
  assert.equal(game.element("levelDisplay").textContent, "LEVEL 2 · FINAL WHISTLE");
  assert.equal(game.element("gameOverlay").hidden, true);
});
