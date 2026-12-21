const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const homeScreen = document.getElementById("homeScreen");
const levelScreen = document.getElementById("levelScreen");
const howScreen = document.getElementById("howScreen");
const gameScreen = document.getElementById("gameScreen");
const gameOverlay = document.getElementById("gameOverlay");
const overlayCard = document.getElementById("overlayCard");
const overlayKicker = document.getElementById("overlayKicker");
const overlayTitle = document.getElementById("overlayTitle");
const overlayMessage = document.getElementById("overlayMessage");
const overlayPrimaryButton = document.getElementById("overlayPrimaryButton");
const overlayRestartButton = document.getElementById("overlayRestartButton");
const overlayHomeButton = document.getElementById("overlayHomeButton");
const scoreDisplay = document.getElementById("scoreDisplay");
const timerDisplay = document.getElementById("timerDisplay");
const levelDisplay = document.getElementById("levelDisplay");
const difficultyBadge = document.getElementById("difficultyBadge");
const howDifficultyList = document.getElementById("howDifficultyList");
const targetProgress = document.getElementById("targetProgress");
const gameFeedback = document.getElementById("gameFeedback");
const pauseButton = document.getElementById("pauseButton");
const muteButton = document.getElementById("muteButton");
const leftRouteButton = document.getElementById("leftRouteButton");
const rightRouteButton = document.getElementById("rightRouteButton");
const runButton = document.getElementById("runButton");
const levelGrid = document.getElementById("levelGrid");
const progressionSummary = document.getElementById("progressionSummary");
const startSelectedLevelButton = document.getElementById("startSelectedLevelButton");

const FIELD_WIDTH = 800;
const FIELD_HEIGHT = 500;
const PLAYER_RADIUS = 18;
const DEFENDER_RADIUS = 20;
const STORAGE_KEY = "rugby-route-progress-v1";

const DEFAULT_ROUTES = {
	left: [
		{ x: 100, y: 250 },
		{ x: 220, y: 250 },
		{ x: 330, y: 150 },
		{ x: 690, y: 150 }
	],
	right: [
		{ x: 100, y: 250 },
		{ x: 220, y: 250 },
		{ x: 330, y: 350 },
		{ x: 690, y: 350 }
	]
};

const LEVELS = [
	{
		id: 1,
		tag: "TRAINING GROUND",
		difficulty: "EASY",
		difficultyReason: "Two static defenders and a generous 60-second clock.",
		title: "Find your feet.",
		objective: "A clear introduction. Two static defenders, two routes, one try line.",
		footerLabel: "60 SECONDS",
		timerSeconds: 60,
		runSpeed: 0.36,
		scorePerTry: 10,
		completionMode: "any-try",
		routes: DEFAULT_ROUTES,
		defenders: [
			{ x: 500, y: 200 },
			{ x: 430, y: 300 }
		],
		hazards: [],
		targets: [],
		introFeedback: "Training Ground: read the routes and carry the ball over the try line."
	},
	{
		id: 2,
		tag: "FINAL WHISTLE",
		difficulty: "EASY",
		difficultyReason: "One roaming defender and one static hazard across two tries.",
		title: "Beat the line.",
		objective: "A roaming defender and a field hazard. Score on both routes before time runs out.",
		footerLabel: "60S PER TRY",
		timerSeconds: 60,
		runSpeed: 0.36,
		scorePerTry: 10,
		completionMode: "all-targets",
		routes: DEFAULT_ROUTES,
		defenders: [
			{ x: 430, y: 300, resetY: 285, axis: "y", min: 240, max: 330, speed: 90, dir: 1 }
		],
		hazards: [
			{ x: 520, y: 260, radius: 22 }
		],
		targets: [
			{ id: "try-left", route: "left", x: 690, y: 150, label: "TRY", kind: "try" },
			{ id: "try-right", route: "right", x: 690, y: 350, label: "TRY", kind: "try" }
		],
		introFeedback: "Final Whistle: score once on each route. Watch the defender and hazard."
	},
	{
		id: 3,
		tag: "DEFENSIVE FORMATION",
		difficulty: "MEDIUM",
		difficultyReason: "Tight four-defender wall with narrow curved gaps and two static hazards.",
		title: "Thread the gap.",
		objective: "A tight four-defender wall with narrow lanes and static hazards. Complete both curved routes.",
		footerLabel: "55S PER TRY",
		timerSeconds: 55,
		runSpeed: 0.38,
		scorePerTry: 15,
		completionMode: "all-targets",
		routes: {
			left: [
				{ x: 100, y: 250 },
				{ x: 205, y: 250 },
				{ x: 295, y: 140 },
				{ x: 465, y: 140 },
				{ x: 560, y: 215 },
				{ x: 690, y: 140 }
			],
			right: [
				{ x: 100, y: 250 },
				{ x: 205, y: 250 },
				{ x: 300, y: 360 },
				{ x: 470, y: 360 },
				{ x: 560, y: 290 },
				{ x: 690, y: 360 }
			]
		},
		defenders: [
			{ x: 380, y: 250 },
			{ x: 490, y: 80 },
			{ x: 490, y: 420 },
			{ x: 615, y: 250 }
		],
		hazards: [
			{ x: 410, y: 195, radius: 20 },
			{ x: 410, y: 305, radius: 20 }
		],
		targets: [
			{ id: "try-left", route: "left", x: 690, y: 140, label: "TRY", kind: "try" },
			{ id: "try-right", route: "right", x: 690, y: 360, label: "TRY", kind: "try" }
		],
		introFeedback: "Defensive Formation: thread the narrow gaps on both curved routes."
	},
	{
		id: 4,
		tag: "BREAKING THE LINE",
		difficulty: "HARD",
		difficultyReason: "Three moving defenders and timed pulsing barriers across both lanes.",
		title: "Time your break.",
		objective: "Multiple moving defenders shift the gaps while timed hazards pulse across the lanes.",
		footerLabel: "50S PER TRY",
		timerSeconds: 50,
		runSpeed: 0.40,
		scorePerTry: 20,
		completionMode: "all-targets",
		routes: {
			left: [
				{ x: 100, y: 250 },
				{ x: 210, y: 250 },
				{ x: 310, y: 130 },
				{ x: 690, y: 130 }
			],
			right: [
				{ x: 100, y: 250 },
				{ x: 210, y: 250 },
				{ x: 310, y: 370 },
				{ x: 690, y: 370 }
			]
		},
		defenders: [
			{ x: 390, y: 195, axis: "y", min: 172, max: 240, speed: 70, dir: 1 },
			{ x: 545, y: 305, axis: "y", min: 260, max: 328, speed: 75, dir: -1 },
			{ x: 470, y: 250, axis: "x", min: 410, max: 530, speed: 68, dir: 1 }
		],
		hazards: [
			{ x: 585, y: 130, radius: 22, timed: true, cycle: 4.5, activeStart: 2.8, activeEnd: 4.3 },
			{ x: 365, y: 370, radius: 22, timed: true, cycle: 4.5, activeStart: 2.2, activeEnd: 3.7 }
		],
		targets: [
			{ id: "try-left", route: "left", x: 690, y: 130, label: "TRY", kind: "try" },
			{ id: "try-right", route: "right", x: 690, y: 370, label: "TRY", kind: "try" }
		],
		introFeedback: "Breaking the Line: watch the moving defenders and timed barriers on both lanes."
	},
	{
		id: 5,
		tag: "CHAMPIONSHIP FINAL",
		difficulty: "EXPERT",
		difficultyReason: "Shifting defenders, moving and timed hazards, four objectives, and 45s per try.",
		title: "Claim the trophy.",
		objective: "Hit both midfield gates and both try lines past shifting defenders, a moving hazard, and timed barriers.",
		footerLabel: "45S PER TRY",
		timerSeconds: 45,
		runSpeed: 0.42,
		scorePerTry: 25,
		scorePerGate: 10,
		completionMode: "all-targets",
		isFinal: true,
		routes: {
			left: [
				{ x: 100, y: 250 },
				{ x: 205, y: 250 },
				{ x: 305, y: 130 },
				{ x: 460, y: 130 },
				{ x: 690, y: 130 }
			],
			right: [
				{ x: 100, y: 250 },
				{ x: 205, y: 250 },
				{ x: 305, y: 370 },
				{ x: 460, y: 370 },
				{ x: 690, y: 370 }
			]
		},
		defenders: [
			{ x: 350, y: 205, axis: "y", min: 170, max: 245, speed: 80, dir: 1 },
			{ x: 525, y: 295, axis: "y", min: 255, max: 330, speed: 85, dir: -1 },
			{ x: 620, y: 250 }
		],
		hazards: [
			{ x: 440, y: 250, radius: 20, axis: "y", min: 195, max: 305, speed: 65, dir: 1 },
			{ x: 590, y: 130, radius: 21, timed: true, cycle: 4.8, activeStart: 2.8, activeEnd: 4.3 },
			{ x: 590, y: 370, radius: 21, timed: true, cycle: 4.8, activeStart: 2.9, activeEnd: 4.4 }
		],
		targets: [
			{ id: "gate-left", route: "left", x: 460, y: 130, label: "GATE", kind: "gate" },
			{ id: "try-left", route: "left", x: 690, y: 130, label: "TRY", kind: "try" },
			{ id: "gate-right", route: "right", x: 460, y: 370, label: "GATE", kind: "gate" },
			{ id: "try-right", route: "right", x: 690, y: 370, label: "TRY", kind: "try" }
		],
		introFeedback: "Championship Final: clear both midfield gates and both try lines to win the title!"
	}
];

function getLevelConfig(levelId) {
	return LEVELS.find((lvl) => lvl.id === levelId) || LEVELS[0];
}

function loadProgress() {
	try {
		if (typeof localStorage === "undefined" || !localStorage) return { unlockedLevel: 1, completedLevels: [] };
		const raw = localStorage.getItem(STORAGE_KEY);
		if (!raw) return { unlockedLevel: 1, completedLevels: [] };
		const parsed = JSON.parse(raw);
		const unlocked = Number.isInteger(parsed.unlockedLevel)
			? Math.max(1, Math.min(LEVELS.length, parsed.unlockedLevel))
			: 1;
		const completed = Array.isArray(parsed.completedLevels)
			? parsed.completedLevels.filter((id) => Number.isInteger(id) && id >= 1 && id <= LEVELS.length)
			: [];
		return { unlockedLevel: unlocked, completedLevels: [...new Set(completed)] };
	} catch {
		return { unlockedLevel: 1, completedLevels: [] };
	}
}

function saveProgress() {
	try {
		if (typeof localStorage === "undefined" || !localStorage) return;
		localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
	} catch {
		// Ignore storage errors in restricted contexts
	}
}

let progress = loadProgress();
let selectedRoute = "left";
let player = { x: 100, y: 250 };
let score = 0;
let currentLevel = 1;
let selectedLevel = 1;
let timeLeft = LEVELS[0].timerSeconds;
let runElapsed = 0;
let moving = false;
let paused = false;
let wasMovingBeforePause = false;
let starting = false;
let playFinished = false;
let routeProgress = 0;
let timerInterval = null;
let resultMessage = "";
let audioContext = null;
let soundMuted = false;
let countdownInterval = null;
let animationFrameId = null;
let previousFrameTime = null;
let activeOverlay = "";
let currentView = "home";
let dpr = 1;

let activeDefenders = [];
let activeHazards = [];
let reachedTargetIds = [];
const levelButtons = new Map();

function instantiateLevelEntities(config, useResetY = false) {
	activeDefenders = config.defenders.map((d) => ({
		x: d.x,
		y: useResetY && typeof d.resetY === "number" ? d.resetY : d.y,
		axis: d.axis || null,
		min: d.min ?? null,
		max: d.max ?? null,
		speed: d.speed || 0,
		dir: d.dir || 1,
	}));
	activeHazards = config.hazards.map((h) => ({
		x: h.x,
		y: h.y,
		radius: h.radius || 22,
		axis: h.axis || null,
		min: h.min ?? null,
		max: h.max ?? null,
		speed: h.speed || 0,
		dir: h.dir || 1,
		timed: Boolean(h.timed),
		cycle: h.cycle || 0,
		activeStart: h.activeStart || 0,
		activeEnd: h.activeEnd || 0,
		active: !h.timed,
	}));
}

function isHazardActive(hazard) {
	if (!hazard.timed) return true;
	const t = runElapsed % hazard.cycle;
	return t >= hazard.activeStart && t <= hazard.activeEnd;
}

function isLevelUnlocked(levelId) {
	return levelId >= 1 && levelId <= progress.unlockedLevel;
}

function isLevelCompleted(levelId) {
	return progress.completedLevels.includes(levelId);
}

function markLevelCompleted(levelId) {
	if (!progress.completedLevels.includes(levelId)) {
		progress.completedLevels.push(levelId);
	}
	if (levelId < LEVELS.length) {
		progress.unlockedLevel = Math.max(progress.unlockedLevel, levelId + 1);
	}
	saveProgress();
	renderLevelCards();
}

function getDifficultyClass(difficulty) {
	return `difficulty-badge difficulty-${difficulty.toLowerCase()}`;
}

function renderDifficultyGuide() {
	if (!howDifficultyList || typeof document.createElement !== "function") return;
	howDifficultyList.innerHTML = "";
	LEVELS.forEach((lvl) => {
		const row = document.createElement("div");
		row.className = "difficulty-guide-item";
		row.innerHTML = `<strong>LEVEL ${lvl.id} · ${lvl.tag}</strong><span class="${getDifficultyClass(lvl.difficulty)}">${lvl.difficulty}</span><span>${lvl.difficultyReason}</span>`;
		howDifficultyList.appendChild(row);
	});
}

function renderLevelCards() {
	if (!levelGrid) return;
	if (typeof document.createElement === "function") {
		levelGrid.innerHTML = "";
		levelButtons.clear();
		LEVELS.forEach((lvl) => {
			const unlocked = isLevelUnlocked(lvl.id);
			const completed = isLevelCompleted(lvl.id);
			const selected = selectedLevel === lvl.id;
			const btn = document.createElement("button");
			btn.type = "button";
			btn.id = `levelCardButton${lvl.id}`;
			btn.disabled = !unlocked;
			btn.className = `level-card${selected ? " is-selected" : ""}${completed ? " is-completed" : ""}${unlocked ? "" : " is-locked"}`;
			btn.setAttribute("aria-pressed", String(selected));
			btn.setAttribute("aria-disabled", String(!unlocked));
			const statusText = !unlocked ? "LOCKED" : selected ? "SELECTED ✓" : completed ? "COMPLETED ✓" : "PLAYABLE";
			btn.innerHTML = `<span class="level-number">${String(lvl.id).padStart(2, "0")}</span><div class="level-card-meta"><span class="level-tag">${lvl.tag}</span><span class="${getDifficultyClass(lvl.difficulty)}">${lvl.difficulty}</span></div><strong>${lvl.title}</strong><span class="level-detail">${lvl.objective}</span><span class="level-reason">${lvl.difficultyReason}</span><span class="level-card-footer">${lvl.footerLabel} <span>${statusText}</span></span>`;
			btn.addEventListener("click", () => selectLevel(lvl.id));
			levelGrid.appendChild(btn);
			levelButtons.set(lvl.id, btn);
		});
	}
	if (progressionSummary) {
		progressionSummary.textContent = `${progress.unlockedLevel} of ${LEVELS.length} levels unlocked · ${progress.completedLevels.length} completed`;
	}
	if (startSelectedLevelButton) {
		startSelectedLevelButton.disabled = !isLevelUnlocked(selectedLevel);
		startSelectedLevelButton.innerHTML = `START LEVEL ${selectedLevel} <span aria-hidden="true">→</span>`;
	}
}

function setView(view) {
	currentView = view;
	homeScreen.hidden = view !== "home";
	levelScreen.hidden = view !== "levels";
	howScreen.hidden = view !== "how";
	gameScreen.hidden = view !== "game";
	if (view === "levels") {
		renderLevelCards();
	}
	if (view !== "game") {
		gameOverlay.hidden = true;
		activeOverlay = "";
	}
}

function updateTimerDisplay() {
	timerDisplay.textContent = String(timeLeft);
	timerDisplay.style.color = timeLeft <= 10 ? "#ff8273" : "";
	timerDisplay.setAttribute("aria-label", `${timeLeft} seconds remaining`);
}

function updateHud() {
	const config = getLevelConfig(currentLevel);
	levelDisplay.textContent = `LEVEL ${config.id} · ${config.tag}`;
	if (difficultyBadge) {
		difficultyBadge.textContent = config.difficulty;
		difficultyBadge.className = getDifficultyClass(config.difficulty);
		difficultyBadge.setAttribute("aria-label", `Difficulty: ${config.difficulty}`);
	}
	scoreDisplay.textContent = String(score);
	if (config.completionMode === "any-try") {
		targetProgress.textContent = `LEVEL ${config.id} / ${config.difficulty} · ${config.tag}`;
	} else {
		const tryTargets = config.targets.filter((t) => t.kind === "try");
		const reachedTries = tryTargets.filter((t) => reachedTargetIds.includes(t.id)).length;
		const totalObjs = config.targets.length;
		if (tryTargets.length === totalObjs) {
			targetProgress.textContent = `LEVEL ${config.id} / ${config.difficulty} · ${reachedTries} OF ${totalObjs} TRIES`;
		} else {
			targetProgress.textContent = `LEVEL ${config.id} / ${config.difficulty} · ${reachedTargetIds.length} OF ${totalObjs} OBJECTIVES`;
		}
	}
	updateTimerDisplay();
	updateRouteButtons();
}

function updateRouteButtons() {
	const available = currentView === "game" && !moving && !starting && !paused && !playFinished;
	[leftRouteButton, rightRouteButton].forEach((button) => {
		const route = button === leftRouteButton ? "left" : "right";
		button.disabled = !available;
		button.className = `route-button route-${route}${selectedRoute === route ? " is-selected" : ""}`;
		button.setAttribute("aria-pressed", String(selectedRoute === route));
	});
	runButton.disabled = !available;
	pauseButton.disabled = currentView !== "game" || playFinished || starting || paused || (!moving && timerInterval === null);
}

function playTone(frequency, duration) {
	if (soundMuted) return;
	const AudioContextClass = window.AudioContext || window.webkitAudioContext;
	if (!AudioContextClass) return;
	if (!audioContext) audioContext = new AudioContextClass();
	if (audioContext.state === "suspended") audioContext.resume();

	const oscillator = audioContext.createOscillator();
	const gain = audioContext.createGain();
	oscillator.frequency.value = frequency;
	gain.gain.setValueAtTime(0.12, audioContext.currentTime);
	gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + duration);
	oscillator.connect(gain);
	gain.connect(audioContext.destination);
	oscillator.start();
	oscillator.stop(audioContext.currentTime + duration);
}

function setRoute(route) {
	if (moving || starting || paused || playFinished || currentView !== "game") return;
	if (route !== "left" && route !== "right") return;
	selectedRoute = route;
	gameFeedback.textContent = `${route === "left" ? "Left" : "Right"} channel selected. Press Space or Run Play when ready.`;
	playTone(route === "left" ? 520 : 620, 0.1);
	updateRouteButtons();
	drawGame();
}

function showOverlay(type, title, message) {
	activeOverlay = type;
	gameOverlay.hidden = false;
	if (overlayCard) {
		overlayCard.className = `overlay-card${type === "championship" ? " is-championship" : ""}`;
	}
	overlayKicker.textContent = type === "paused"
		? "MATCH PAUSED"
		: type === "championship"
			? "CHAMPIONSHIP VICTORY · ALL 5 LEVELS COMPLETE"
			: type === "completed"
				? "FULL TIME · LEVEL COMPLETE"
				: "FULL TIME · GAME OVER";
	overlayTitle.textContent = title;
	overlayMessage.textContent = message;
	overlayRestartButton.hidden = type === "gameover";
	overlayHomeButton.textContent = type === "gameover" ? "CHOOSE LEVEL" : "MAIN MENU";

	if (type === "paused") {
		overlayPrimaryButton.textContent = "RESUME MATCH";
		overlayRestartButton.textContent = "RESTART";
	} else if (type === "completed") {
		overlayPrimaryButton.textContent = `NEXT LEVEL (${currentLevel + 1})`;
		overlayRestartButton.textContent = "REPLAY LEVEL";
	} else if (type === "championship") {
		overlayPrimaryButton.textContent = "REPLAY LEVEL 5";
		overlayRestartButton.textContent = "CHOOSE LEVEL";
	} else {
		overlayPrimaryButton.textContent = "RETRY LEVEL";
	}
	updateRouteButtons();
}

function openHome() {
	if (timerInterval !== null || countdownInterval !== null || animationFrameId !== null) resetLevelState();
	setView("home");
}

function beginLevel(levelId) {
	if (!isLevelUnlocked(levelId)) {
		gameFeedback.textContent = `Level ${levelId} is locked. Complete Level ${levelId - 1} first.`;
		return false;
	}
	const config = getLevelConfig(levelId);
	currentLevel = config.id;
	selectedLevel = config.id;
	resetLevelState();
	setView("game");
	gameFeedback.textContent = `[${config.difficulty}] ${config.introFeedback} ${config.difficultyReason}`;
	updateHud();
	drawGame();
	return true;
}

function selectLevel(levelId) {
	if (!isLevelUnlocked(levelId)) return false;
	selectedLevel = levelId;
	renderLevelCards();
	return true;
}

function clearRunTimers() {
	if (timerInterval !== null) {
		clearInterval(timerInterval);
		timerInterval = null;
	}
	if (countdownInterval !== null) {
		clearInterval(countdownInterval);
		countdownInterval = null;
	}
	if (animationFrameId !== null) {
		cancelAnimationFrame(animationFrameId);
		animationFrameId = null;
	}
	previousFrameTime = null;
}

function resetLevelState() {
	clearRunTimers();
	const config = getLevelConfig(currentLevel);
	instantiateLevelEntities(config, false);
	player = { x: 100, y: 250 };
	selectedRoute = "left";
	reachedTargetIds = [];
	score = 0;
	timeLeft = config.timerSeconds;
	runElapsed = 0;
	moving = false;
	paused = false;
	wasMovingBeforePause = false;
	starting = false;
	playFinished = false;
	routeProgress = 0;
	resultMessage = "";
	gameOverlay.hidden = true;
	activeOverlay = "";
	gameFeedback.textContent = "Select a route, then press Space or Run Play.";
	updateHud();
	drawGame();
}

function startRun() {
	if (currentView !== "game" || moving || playFinished || starting || paused) return;
	starting = true;
	let count = 3;
	resultMessage = `Starting in ${count}…`;
	gameFeedback.textContent = `Starting in ${count}…`;
	updateRouteButtons();
	playTone(440, 0.15);
	drawGame();

	countdownInterval = setInterval(() => {
		count--;
		if (playFinished || currentView !== "game") {
			clearInterval(countdownInterval);
			countdownInterval = null;
			starting = false;
			return;
		}
		if (count > 0) {
			resultMessage = `Starting in ${count}…`;
			gameFeedback.textContent = resultMessage;
			playTone(440, 0.15);
			drawGame();
		} else {
			clearInterval(countdownInterval);
			countdownInterval = null;
			resultMessage = "";
			gameFeedback.textContent = `${selectedRoute === "left" ? "Left" : "Right"} route — make the break!`;
			starting = false;
			moving = true;
			routeProgress = 0;
			previousFrameTime = null;
			startTimer();
			updateRouteButtons();
			animationFrameId = requestAnimationFrame(updatePlayer);
		}
	}, 1000);
}

function startTimer() {
	if (timerInterval !== null) return;
	timerInterval = setInterval(() => {
		if (playFinished || paused || currentView !== "game") return;
		timeLeft--;
		updateTimerDisplay();
		if (timeLeft <= 0) finishPlay("TIME UP!");
	}, 1000);
}

function pauseGame() {
	if (currentView !== "game" || playFinished || starting) return;
	if (paused) {
		paused = false;
		moving = wasMovingBeforePause;
		wasMovingBeforePause = false;
		gameOverlay.hidden = true;
		activeOverlay = "";
		gameFeedback.textContent = moving ? "Back on the move. Find the gap." : "Choose the next route and keep the pressure on.";
		if (moving) {
			previousFrameTime = null;
			startTimer();
			animationFrameId = requestAnimationFrame(updatePlayer);
		}
		updateRouteButtons();
		drawGame();
		return;
	}
	if (!moving && !timerInterval && routeProgress === 0) return;
	wasMovingBeforePause = moving;
	paused = true;
	moving = false;
	if (animationFrameId !== null) cancelAnimationFrame(animationFrameId);
	animationFrameId = null;
	previousFrameTime = null;
	if (timerInterval !== null) {
		clearInterval(timerInterval);
		timerInterval = null;
	}
	showOverlay("paused", "Take a breather.", "The clock is stopped. Resume when you are ready to take the next line.");
	drawGame();
}

function finishPlay(message) {
	const config = getLevelConfig(currentLevel);
	moving = false;
	paused = false;
	playFinished = true;
	resultMessage = message;
	clearRunTimers();
	playTone(message === "TRY!" ? 880 : 220, 0.35);
	updateHud();

	if (message === "TRY!") {
		markLevelCompleted(config.id);
		if (config.isFinal) {
			gameFeedback.textContent = "CHAMPIONSHIP WON! All five fixtures completed.";
			showOverlay(
				"championship",
				"Champions!",
				`You conquered all five levels and lifted the Rugby Route trophy. Final score: ${score}.`
			);
		} else {
			const nextLvl = getLevelConfig(config.id + 1);
			gameFeedback.textContent = `${config.tag} complete! Level ${nextLvl.id} (${nextLvl.tag}) is now unlocked.`;
			showOverlay(
				"completed",
				"Try scored!",
				`You completed ${config.tag} with score ${score}. Step up to ${nextLvl.tag}.`
			);
		}
	} else {
		const reason = message === "TIME UP!"
			? "The clock ran out before you found the gap."
			: message === "HAZARD!"
				? "You collided with the pitch hazard. Reset and time your line carefully."
				: "The defence closed the channel. Reset and try the other route.";
		gameFeedback.textContent = message === "TIME UP!"
			? "Full time — the clock has expired."
			: message === "HAZARD!"
				? "Hazard collision — possession lost."
				: "Tackled — the defensive line held.";
		showOverlay(
			"gameover",
			message === "TIME UP!" ? "Time is up." : message === "HAZARD!" ? "Play stopped." : "Tackled.",
			`${reason} Your score: ${score}.`
		);
	}
	drawGame();
}

function touchesHazard(x, y) {
	return activeHazards.some((h) => h.active && Math.hypot(x - h.x, y - h.y) < PLAYER_RADIUS + h.radius);
}

function touchesDefender(x, y) {
	return activeDefenders.some((d) => Math.hypot(x - d.x, y - d.y) < PLAYER_RADIUS + DEFENDER_RADIUS);
}

function updateMovingEntities(deltaTime) {
	activeDefenders.forEach((d) => {
		if (!d.axis) return;
		d[d.axis] += d.dir * d.speed * deltaTime;
		if (d[d.axis] > d.max) {
			d[d.axis] = d.max;
			d.dir = -1;
		} else if (d[d.axis] < d.min) {
			d[d.axis] = d.min;
			d.dir = 1;
		}
	});
	activeHazards.forEach((h) => {
		if (h.axis) {
			h[h.axis] += h.dir * h.speed * deltaTime;
			if (h[h.axis] > h.max) {
				h[h.axis] = h.max;
				h.dir = -1;
			} else if (h[h.axis] < h.min) {
				h[h.axis] = h.min;
				h.dir = 1;
			}
		}
		h.active = isHazardActive(h);
	});
}

function drawField() {
	ctx.fillStyle = "#1c6338";
	ctx.fillRect(0, 0, FIELD_WIDTH, FIELD_HEIGHT);
	for (let stripe = 0; stripe < 8; stripe++) {
		ctx.fillStyle = stripe % 2 === 0 ? "rgba(255,255,255,.025)" : "rgba(0,0,0,.035)";
		ctx.fillRect(30 + stripe * 92, 32, 92, 436);
	}
	ctx.fillStyle = "rgba(214,243,107,.10)";
	ctx.fillRect(740, 32, 35, 436);
	ctx.strokeStyle = "rgba(255,255,255,.82)";
	ctx.lineWidth = 2;
	ctx.strokeRect(30, 32, 745, 436);
	for (let x = 122; x < 740; x += 92) {
		ctx.beginPath(); ctx.moveTo(x, 32); ctx.lineTo(x, 468); ctx.stroke();
		ctx.beginPath(); ctx.moveTo(x - 9, 32); ctx.lineTo(x - 9, 43); ctx.stroke();
		ctx.beginPath(); ctx.moveTo(x - 9, 457); ctx.lineTo(x - 9, 468); ctx.stroke();
	}
	ctx.lineWidth = 3;
	ctx.beginPath(); ctx.moveTo(740, 32); ctx.lineTo(740, 468); ctx.stroke();
	ctx.lineWidth = 1.5;
	ctx.beginPath(); ctx.arc(400, 250, 49, 0, Math.PI * 2); ctx.stroke();
	ctx.fillStyle = "rgba(248,251,242,.85)";
	ctx.font = "700 10px system-ui, sans-serif";
	ctx.textAlign = "center";
	ctx.fillText("TRY LINE", 756, 250);
	ctx.fillText("10", 65, 53);
	ctx.fillText("20", 157, 53);
	ctx.fillText("30", 249, 53);
	ctx.fillText("40", 341, 53);
	ctx.fillText("50", 433, 53);
	ctx.fillText("40", 525, 53);
	ctx.fillText("30", 617, 53);
	ctx.fillText("20", 709, 53);
	ctx.textAlign = "left";
}

function drawRoute(points, routeName) {
	const active = selectedRoute === routeName;
	ctx.save();
	ctx.globalAlpha = active ? 0.96 : 0.26;
	ctx.beginPath();
	ctx.moveTo(points[0].x, points[0].y);
	for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y);
	ctx.strokeStyle = routeName === "left" ? "#d8f56e" : "#71e1ed";
	ctx.lineWidth = active ? 6 : 3;
	ctx.setLineDash(active ? [] : [8, 8]);
	ctx.lineJoin = "round";
	ctx.lineCap = "round";
	ctx.stroke();
	ctx.setLineDash([]);
	const end = points[points.length - 1];
	ctx.fillStyle = ctx.strokeStyle;
	ctx.beginPath(); ctx.arc(end.x, end.y, active ? 9 : 6, 0, Math.PI * 2); ctx.fill();
	ctx.fillStyle = "#102319";
	ctx.font = "800 10px system-ui, sans-serif";
	ctx.textAlign = "center";
	ctx.fillText(routeName === "left" ? "L" : "R", end.x, end.y + 3.5);
	ctx.restore();
}

function drawAthlete(x, y, isDefender, running = false) {
	const stride = running ? Math.sin(Date.now() / 65) * 4 : 0;
	ctx.save();
	ctx.translate(x, y);
	ctx.fillStyle = "rgba(3,14,7,.25)";
	ctx.beginPath(); ctx.ellipse(0, 18, 19, 7, 0, 0, Math.PI * 2); ctx.fill();
	ctx.strokeStyle = isDefender ? "#28332b" : "#19341c";
	ctx.lineWidth = 5;
	ctx.lineCap = "round";
	ctx.beginPath();
	ctx.moveTo(-5, 9); ctx.lineTo(-8 + stride, 18);
	ctx.moveTo(5, 9); ctx.lineTo(9 - stride, 18);
	ctx.stroke();
	ctx.fillStyle = isDefender ? "#d44d3e" : "#d3ed72";
	ctx.beginPath(); ctx.ellipse(0, 0, 12, 15, 0, 0, Math.PI * 2); ctx.fill();
	ctx.fillStyle = isDefender ? "#8e302b" : "#668638";
	ctx.fillRect(-2, -13, 4, 25);
	ctx.fillStyle = "#d9b99b";
	ctx.beginPath(); ctx.arc(0, -18, 7, 0, Math.PI * 2); ctx.fill();
	ctx.fillStyle = "#19211a";
	ctx.fillRect(-8, -24, 16, 5);
	ctx.strokeStyle = "#d9b99b";
	ctx.lineWidth = 4;
	ctx.beginPath();
	ctx.moveTo(-9, -5); ctx.lineTo(-14, 1 + stride * .3);
	ctx.moveTo(9, -5); ctx.lineTo(14, -10 - stride * .3);
	ctx.stroke();
	if (!isDefender) {
		ctx.save(); ctx.translate(17, -11); ctx.rotate(-.5);
		ctx.fillStyle = "#a56b36"; ctx.beginPath(); ctx.ellipse(0, 0, 8, 5, 0, 0, Math.PI * 2); ctx.fill();
		ctx.strokeStyle = "#f1e8d1"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-3, 0); ctx.lineTo(3, 0); ctx.stroke(); ctx.restore();
	} else {
		ctx.fillStyle = "rgba(255,255,255,.9)";
		ctx.font = "800 7px system-ui, sans-serif";
		ctx.textAlign = "center";
		ctx.fillText("DEF", 0, 3);
	}
	ctx.restore();
}

function drawTargets() {
	const config = getLevelConfig(currentLevel);
	config.targets.forEach((target) => {
		const reached = reachedTargetIds.includes(target.id);
		const isGate = target.kind === "gate";
		ctx.save();
		ctx.fillStyle = reached
			? "rgba(211,243,107,.85)"
			: isGate
				? "rgba(113,225,237,.18)"
				: "rgba(255,255,255,.12)";
		ctx.strokeStyle = reached
			? "#d3f36b"
			: isGate
				? "#71e1ed"
				: "rgba(255,255,255,.8)";
		ctx.lineWidth = 2;
		ctx.beginPath(); ctx.arc(target.x, target.y, isGate ? 15 : 17, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
		ctx.fillStyle = reached ? "#192418" : "#fff";
		ctx.font = "800 8px system-ui, sans-serif";
		ctx.textAlign = "center";
		ctx.fillText(reached ? (isGate ? "OK" : "TRY") : (isGate ? "GATE" : "IN"), target.x, target.y + 3);
		ctx.restore();
	});
}

function drawHazards() {
	activeHazards.forEach((hazard) => {
		ctx.save();
		if (hazard.timed && !hazard.active) {
			ctx.globalAlpha = 0.35;
			ctx.setLineDash([5, 5]);
		}
		ctx.fillStyle = hazard.active ? "rgba(245,151,73,.22)" : "rgba(245,151,73,.08)";
		ctx.strokeStyle = "#f6a15c";
		ctx.lineWidth = 3;
		ctx.beginPath(); ctx.arc(hazard.x, hazard.y, hazard.radius, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
		ctx.setLineDash([]);
		if (hazard.active) {
			ctx.strokeStyle = "#ffcf91"; ctx.lineWidth = 2;
			ctx.beginPath();
			ctx.moveTo(hazard.x - 8, hazard.y - 8); ctx.lineTo(hazard.x + 8, hazard.y + 8);
			ctx.moveTo(hazard.x + 8, hazard.y - 8); ctx.lineTo(hazard.x - 8, hazard.y + 8);
			ctx.stroke();
		} else {
			ctx.fillStyle = "#ffcf91";
			ctx.font = "700 8px system-ui, sans-serif";
			ctx.textAlign = "center";
			ctx.fillText("WAIT", hazard.x, hazard.y + 3);
		}
		ctx.restore();
	});
}

function drawGame() {
	const config = getLevelConfig(currentLevel);
	drawField();
	drawRoute(config.routes.left, "left");
	drawRoute(config.routes.right, "right");
	activeDefenders.forEach((d) => drawAthlete(d.x, d.y, true));
	drawTargets();
	drawHazards();
	drawAthlete(player.x, player.y, false, moving);

	if (resultMessage && starting) {
		ctx.fillStyle = "rgba(5,14,9,.78)";
		ctx.fillRect(300, 204, 200, 78);
		ctx.strokeStyle = "rgba(255,255,255,.3)";
		ctx.strokeRect(300, 204, 200, 78);
		ctx.fillStyle = "#f5f7f3";
		ctx.font = "800 31px system-ui, sans-serif";
		ctx.textAlign = "center";
		ctx.fillText(resultMessage, 400, 253);
		ctx.textAlign = "left";
	}
}

function checkGateTargets(config) {
	config.targets.forEach((target) => {
		if (target.kind !== "gate" || target.route !== selectedRoute) return;
		if (reachedTargetIds.includes(target.id)) return;
		if (Math.hypot(player.x - target.x, player.y - target.y) < PLAYER_RADIUS + 20) {
			reachedTargetIds.push(target.id);
			score += config.scorePerGate || 10;
			playTone(720, 0.14);
			updateHud();
		}
	});
}

function updatePlayer(timestamp) {
	animationFrameId = null;
	if (!moving) return;
	if (previousFrameTime === null) previousFrameTime = timestamp;
	const deltaTime = Math.min(Math.max((timestamp - previousFrameTime) / 1000, 0), 0.05);
	previousFrameTime = timestamp;

	const config = getLevelConfig(currentLevel);
	runElapsed += deltaTime;
	updateMovingEntities(deltaTime);
	routeProgress += deltaTime * config.runSpeed;

	const points = config.routes[selectedRoute];
	const segmentCount = points.length - 1;
	const scaledProgress = Math.min(routeProgress, 1) * segmentCount;
	const segment = Math.min(Math.floor(scaledProgress), segmentCount - 1);
	const segmentProgress = scaledProgress - segment;
	const start = points[segment];
	const end = points[segment + 1];
	const nextX = start.x + (end.x - start.x) * segmentProgress;
	const nextY = start.y + (end.y - start.y) * segmentProgress;

	if (touchesHazard(nextX, nextY)) {
		player.x = nextX; player.y = nextY; finishPlay("HAZARD!"); return;
	}
	if (touchesDefender(nextX, nextY)) {
		player.x = nextX; player.y = nextY; finishPlay("TACKLED!"); return;
	}
	player.x = nextX;
	player.y = nextY;
	checkGateTargets(config);

	if (routeProgress >= 1) {
		player.x = points[points.length - 1].x;
		player.y = points[points.length - 1].y;
		moving = false;
		if (config.completionMode === "any-try") {
			score += config.scorePerTry;
			finishPlay("TRY!");
			return;
		}
		const tryTarget = config.targets.find((t) => t.kind === "try" && t.route === selectedRoute);
		if (tryTarget && !reachedTargetIds.includes(tryTarget.id)) {
			reachedTargetIds.push(tryTarget.id);
			score += config.scorePerTry;
		}
		updateHud();
		if (reachedTargetIds.length >= config.targets.length) {
			finishPlay("TRY!");
			return;
		}
		player = { x: 100, y: 250 };
		routeProgress = 0;
		runElapsed = 0;
		instantiateLevelEntities(config, true);
		timeLeft = config.timerSeconds;
		if (timerInterval !== null) { clearInterval(timerInterval); timerInterval = null; }
		selectedRoute = selectedRoute === "left" ? "right" : "left";
		gameFeedback.textContent = "Try scored! The next route is selected — finish all objectives to win.";
		updateHud();
		drawGame();
		return;
	}
	drawGame();
	animationFrameId = requestAnimationFrame(updatePlayer);
}

function resizeCanvas() {
	dpr = Math.min(window.devicePixelRatio || 1, 2);
	const width = Math.round(FIELD_WIDTH * dpr);
	const height = Math.round(FIELD_HEIGHT * dpr);
	if (canvas.width !== width || canvas.height !== height) {
		canvas.width = width;
		canvas.height = height;
	}
	ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
	drawGame();
}

muteButton.addEventListener("click", () => {
	soundMuted = !soundMuted;
	muteButton.textContent = soundMuted ? "SOUND OFF" : "SOUND ON";
	muteButton.setAttribute("aria-pressed", String(soundMuted));
	muteButton.setAttribute("aria-label", soundMuted ? "Sound is off. Click to turn sound on." : "Sound is on. Click to turn sound off.");
});

document.getElementById("playGameButton").addEventListener("click", () => beginLevel(1));
document.getElementById("selectLevelButton").addEventListener("click", () => setView("levels"));
document.getElementById("homeLevelButton").addEventListener("click", () => setView("levels"));
document.getElementById("homeHowButton").addEventListener("click", () => setView("how"));
document.getElementById("levelHowButton").addEventListener("click", () => setView("how"));
document.getElementById("levelHomeButton").addEventListener("click", () => setView("home"));
document.getElementById("howHomeButton").addEventListener("click", () => setView("home"));
document.getElementById("howPlayButton").addEventListener("click", () => setView("levels"));
startSelectedLevelButton.addEventListener("click", () => beginLevel(selectedLevel));
document.getElementById("gameHomeButton").addEventListener("click", openHome);
leftRouteButton.addEventListener("click", () => setRoute("left"));
rightRouteButton.addEventListener("click", () => setRoute("right"));
runButton.addEventListener("click", startRun);
pauseButton.addEventListener("click", pauseGame);
overlayRestartButton.addEventListener("click", () => {
	if (activeOverlay === "championship") {
		setView("levels");
		return;
	}
	beginLevel(currentLevel);
});
overlayHomeButton.addEventListener("click", () => {
	if (activeOverlay === "gameover") setView("levels");
	else openHome();
});
overlayPrimaryButton.addEventListener("click", () => {
	if (activeOverlay === "paused") { pauseGame(); return; }
	if (activeOverlay === "completed") { beginLevel(Math.min(LEVELS.length, currentLevel + 1)); return; }
	if (activeOverlay === "championship") { beginLevel(LEVELS.length); return; }
	beginLevel(currentLevel);
});

document.addEventListener("keydown", (event) => {
	if (currentView !== "game") return;
	if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
		if (!moving && !starting && !paused && !playFinished) {
			event.preventDefault();
			setRoute(event.key === "ArrowLeft" ? "left" : "right");
		}
		return;
	}
	if (event.code === "Space") {
		if (!moving && !starting && !paused && !playFinished) { event.preventDefault(); startRun(); }
		return;
	}
	if (event.key.toLowerCase() === "p" || event.key === "Escape") {
		if (!playFinished && !starting) { event.preventDefault(); pauseGame(); }
		return;
	}
	if (event.key.toLowerCase() === "r" && !event.repeat) {
		event.preventDefault();
		beginLevel(currentLevel);
	}
});

window.addEventListener("resize", resizeCanvas, { passive: true });
window.addEventListener("pagehide", () => {
	clearRunTimers();
	if (audioContext && audioContext.state !== "closed") audioContext.close();
});

renderLevelCards();
renderDifficultyGuide();
setView("home");
selectLevel(1);
updateHud();
resizeCanvas();

// Expose read-only config/state inspection helpers for automated tests
window.RugbyRoute = Object.freeze({
	LEVELS,
	STORAGE_KEY,
	getState: () => ({
		currentView,
		currentLevel,
		selectedLevel,
		selectedRoute,
		score,
		timeLeft,
		moving,
		paused,
		playFinished,
		activeOverlay,
		reachedTargetIds: [...reachedTargetIds],
		progress: { unlockedLevel: progress.unlockedLevel, completedLevels: [...progress.completedLevels] },
		activeDefenders: activeDefenders.map((d) => ({ ...d })),
		activeHazards: activeHazards.map((h) => ({ ...h })),
		player: { ...player },
	}),
	beginLevel,
	selectLevel,
	setRoute,
	startRun,
	pauseGame,
	isLevelUnlocked,
	isLevelCompleted,
	touchesDefender,
	touchesHazard,
});
