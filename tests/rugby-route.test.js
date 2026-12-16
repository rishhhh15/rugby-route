const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

function createGame() {
  const elements = new Map();
  const listeners = new Map();
  const intervals = new Map();
  let nextIntervalId = 1;

  function getElement(id) {
    if (!elements.has(id)) {
      elements.set(id, {
        hidden: false,
        style: {},
        textContent: "",
        addEventListener(type, callback) {
          listeners.set(`${id}:${type}`, callback);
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
  const window = { AudioContext: undefined, webkitAudioContext: undefined };
  getElement("timerDisplay").textContent = "Time: 60";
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
    requestAnimationFrame() {
      return 1;
    },
    cancelAnimationFrame() {},
  };

  vm.runInNewContext(source, sandbox, { filename: scriptPath });

  return {
    click(id) {
      listeners.get(`${id}:click`)();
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

  game.click("runButton");
  game.advanceIntervals();
  game.advanceIntervals();
  assert.equal(game.timerText, "Time: 60");

  game.advanceIntervals();
  assert.equal(game.timerText, "Time: 60");

  game.advanceIntervals();
  assert.equal(game.timerText, "Time: 59");
});
