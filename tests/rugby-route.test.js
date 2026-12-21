const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

function createGame({ initialStorage = {} } = {}) {
  const elements = new Map();
  const listeners = new Map();
  const intervals = new Map();
  const frames = new Map();
  const store = new Map(Object.entries(initialStorage));
  let nextIntervalId = 1;
  let nextFrameId = 1;

  function makeElement(id = "") {
    let _innerHTML = "";
    const el = {
      id,
      type: "",
      hidden: false,
      disabled: false,
      style: {},
      className: "",
      textContent: "",
      get innerHTML() { return _innerHTML; },
      set innerHTML(val) {
        _innerHTML = val;
        if (val === "") this.children = [];
      },
      children: [],
      addEventListener(type, callback) {
        if (this.id) listeners.set(`${this.id}:${type}`, callback);
        this[`_on_${type}`] = callback;
      },
      setAttribute(name, value) {
        this[name] = value;
      },
      appendChild(child) {
        this.children.push(child);
        if (child.id) elements.set(child.id, child);
        return child;
      },
      click() {
        if (this.disabled) return;
        if (this._on_click) this._on_click();
      },
    };
    return el;
  }

  function getElement(id) {
    if (!elements.has(id)) {
      elements.set(id, makeElement(id));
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
    createElement: () => makeElement(""),
    addEventListener() {},
  };
  const localStorage = {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => { store.set(key, String(value)); },
    removeItem: (key) => { store.delete(key); },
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
    localStorage,
    Math,
    Date,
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

  function runCountdown() {
    for (let i = 0; i < 3; i++) advanceIntervals();
  }

  function advanceIntervals() {
    const activeIds = [...intervals.keys()];
    activeIds.forEach((id) => {
      const interval = intervals.get(id);
      if (interval) interval.callback();
    });
  }

  function advanceFrame(timestamp) {
    const next = frames.entries().next().value;
    if (!next) return false;
    frames.delete(next[0]);
    next[1](timestamp);
    return true;
  }

  function runRouteToEnd(maxFrames = 140) {
    advanceFrame(0);
    for (let f = 1; f <= maxFrames; f++) {
      if (!advanceFrame(f * 30)) break;
    }
  }

  return {
    api: window.RugbyRoute,
    store,
    click(id) {
      getElement(id).click();
    },
    element(id) {
      return getElement(id);
    },
    advanceFrame,
    advanceIntervals,
    runCountdown,
    runRouteToEnd,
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

test("all five level configurations exist with distinct mechanics", () => {
  const game = createGame();
  const { LEVELS } = game.api;
  assert.equal(LEVELS.length, 5);
  assert.equal(LEVELS.map((l) => l.id).join(","), "1,2,3,4,5");
  assert.equal(LEVELS[0].defenders.length, 2);
  assert.equal(LEVELS[1].hazards.length, 1);
  assert.equal(LEVELS[2].defenders.length, 4);
  assert.equal(LEVELS[3].hazards.some((h) => h.timed), true);
  assert.equal(LEVELS[4].isFinal, true);
  assert.equal(LEVELS[4].targets.length, 4);
});

test("locked levels cannot be played and level cards reflect lock status", () => {
  const game = createGame();
  game.click("selectLevelButton");
  assert.equal(game.element("levelGrid").children.length, 5);
  assert.equal(game.api.isLevelUnlocked(1), true);
  assert.equal(game.api.isLevelUnlocked(2), false);
  assert.equal(game.api.isLevelUnlocked(5), false);
  assert.equal(game.api.selectLevel(2), false);
  assert.equal(game.api.beginLevel(3), false);
  assert.equal(game.element("levelCardButton2").disabled, true);
});

test("completing each level unlocks the next through Championship Final", () => {
  const game = createGame();

  // Level 1 (any-try)
  game.click("playGameButton");
  game.click("runButton");
  game.runCountdown();
  game.runRouteToEnd();
  assert.equal(game.api.getState().score, 10);
  assert.equal(game.api.isLevelCompleted(1), true);
  assert.equal(game.api.isLevelUnlocked(2), true);
  assert.equal(game.element("overlayTitle").textContent, "Try scored!");

  // Level 2 (left + right)
  game.click("overlayPrimaryButton");
  assert.equal(game.api.getState().currentLevel, 2);
  game.api.setRoute("left");
  game.click("runButton");
  game.runCountdown();
  game.runRouteToEnd();
  assert.equal(game.api.getState().reachedTargetIds.length, 1);
  game.click("runButton");
  game.runCountdown();
  game.runRouteToEnd();
  assert.equal(game.api.isLevelCompleted(2), true);
  assert.equal(game.api.isLevelUnlocked(3), true);

  // Level 3 (curved lanes + tight formation)
  game.click("overlayPrimaryButton");
  assert.equal(game.api.getState().currentLevel, 3);
  game.click("runButton");
  game.runCountdown();
  game.runRouteToEnd();
  game.click("runButton");
  game.runCountdown();
  game.runRouteToEnd();
  assert.equal(game.api.isLevelCompleted(3), true);
  assert.equal(game.api.isLevelUnlocked(4), true);

  // Level 4 (moving defenders + timed hazards)
  game.click("overlayPrimaryButton");
  assert.equal(game.api.getState().currentLevel, 4);
  game.click("runButton");
  game.runCountdown();
  game.runRouteToEnd();
  game.click("runButton");
  game.runCountdown();
  game.runRouteToEnd();
  assert.equal(game.api.isLevelCompleted(4), true);
  assert.equal(game.api.isLevelUnlocked(5), true);

  // Level 5 (Championship Final: 2 gates + 2 try lines)
  game.click("overlayPrimaryButton");
  assert.equal(game.api.getState().currentLevel, 5);
  game.click("runButton");
  game.runCountdown();
  game.runRouteToEnd();
  game.click("runButton");
  game.runCountdown();
  game.runRouteToEnd();
  assert.equal(game.api.isLevelCompleted(5), true);
  assert.equal(game.api.getState().activeOverlay, "championship");
  assert.equal(game.element("overlayTitle").textContent, "Champions!");

  // Verify localStorage saved unlocked progress
  const saved = JSON.parse(game.store.get(game.api.STORAGE_KEY));
  assert.equal(saved.unlockedLevel, 5);
  assert.equal(saved.completedLevels.join(","), "1,2,3,4,5");
});

test("restarting a level does not erase unlocked progress", () => {
  const game = createGame({
    initialStorage: {
      "rugby-route-progress-v1": JSON.stringify({ unlockedLevel: 3, completedLevels: [1, 2] }),
    },
  });
  assert.equal(game.api.isLevelUnlocked(3), true);
  assert.equal(game.api.beginLevel(3), true);
  assert.equal(game.api.beginLevel(1), true);
  assert.equal(game.api.isLevelUnlocked(3), true);
  assert.equal(game.api.isLevelCompleted(2), true);
});

test("collision detection triggers on defenders and active hazards", () => {
  const game = createGame();
  game.api.beginLevel(1);
  assert.equal(game.api.touchesDefender(500, 200), true);
  assert.equal(game.api.touchesDefender(100, 250), false);

  const unlockedGame = createGame({
    initialStorage: {
      "rugby-route-progress-v1": JSON.stringify({ unlockedLevel: 2, completedLevels: [1] }),
    },
  });
  unlockedGame.api.beginLevel(2);
  assert.equal(unlockedGame.api.touchesHazard(520, 260), true);
  assert.equal(unlockedGame.api.touchesHazard(100, 100), false);
});

test("pause freezes timer and resume continues from remaining time", () => {
  const game = createGame();
  game.click("playGameButton");
  game.click("runButton");
  game.runCountdown();
  game.advanceIntervals();
  assert.equal(game.timerText, "59");

  game.click("pauseButton");
  assert.equal(game.api.getState().paused, true);
  assert.equal(game.element("gameOverlay").hidden, false);
  game.advanceIntervals();
  game.advanceIntervals();
  assert.equal(game.timerText, "59");

  game.click("overlayPrimaryButton");
  assert.equal(game.api.getState().paused, false);
  assert.equal(game.element("gameOverlay").hidden, true);
  game.advanceIntervals();
  assert.equal(game.timerText, "58");
});

test("difficulty labels, badges, reasons, and HUD match the five-level spec", () => {
  const game = createGame({
    initialStorage: {
      "rugby-route-progress-v1": JSON.stringify({ unlockedLevel: 5, completedLevels: [] }),
    },
  });
  const expected = [
    { id: 1, difficulty: "EASY", cls: "difficulty-badge difficulty-easy" },
    { id: 2, difficulty: "EASY", cls: "difficulty-badge difficulty-easy" },
    { id: 3, difficulty: "MEDIUM", cls: "difficulty-badge difficulty-medium" },
    { id: 4, difficulty: "HARD", cls: "difficulty-badge difficulty-hard" },
    { id: 5, difficulty: "EXPERT", cls: "difficulty-badge difficulty-expert" },
  ];

  // Check level-selection cards and How to Play guide
  const cards = game.element("levelGrid").children;
  const guide = game.element("howDifficultyList").children;
  assert.equal(cards.length, 5);
  assert.equal(guide.length, 5);

  expected.forEach((item, index) => {
    const cfg = game.api.LEVELS[index];
    assert.equal(cfg.difficulty, item.difficulty);
    assert.ok(cfg.difficultyReason && cfg.difficultyReason.length > 10);
    assert.ok(cards[index].innerHTML.includes(item.difficulty));
    assert.ok(cards[index].innerHTML.includes(cfg.difficultyReason));
    assert.ok(guide[index].innerHTML.includes(item.difficulty));
    assert.ok(guide[index].innerHTML.includes(cfg.difficultyReason));

    // Check HUD badge and intro feedback when starting each level
    game.api.beginLevel(item.id);
    assert.equal(game.element("difficultyBadge").textContent, item.difficulty);
    assert.equal(game.element("difficultyBadge").className, item.cls);
    assert.ok(game.element("targetProgress").textContent.includes(item.difficulty));
    assert.ok(game.element("gameFeedback").textContent.includes(`[${item.difficulty}]`));
  });
});
