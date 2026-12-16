const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const homeScreen = document.getElementById("homeScreen");
const levelScreen = document.getElementById("levelScreen");
const howScreen = document.getElementById("howScreen");
const gameScreen = document.getElementById("gameScreen");
const gameOverlay = document.getElementById("gameOverlay");
const overlayKicker = document.getElementById("overlayKicker");
const overlayTitle = document.getElementById("overlayTitle");
const overlayMessage = document.getElementById("overlayMessage");
const overlayPrimaryButton = document.getElementById("overlayPrimaryButton");
const overlayRestartButton = document.getElementById("overlayRestartButton");
const overlayHomeButton = document.getElementById("overlayHomeButton");
const scoreDisplay = document.getElementById("scoreDisplay");
const timerDisplay = document.getElementById("timerDisplay");
const levelDisplay = document.getElementById("levelDisplay");
const targetProgress = document.getElementById("targetProgress");
const gameFeedback = document.getElementById("gameFeedback");
const pauseButton = document.getElementById("pauseButton");
const muteButton = document.getElementById("muteButton");
const leftRouteButton = document.getElementById("leftRouteButton");
const rightRouteButton = document.getElementById("rightRouteButton");
const runButton = document.getElementById("runButton");
const levelOneButton = document.getElementById("levelOneButton");
const levelTwoButton = document.getElementById("levelTwoButton");
const startSelectedLevelButton = document.getElementById("startSelectedLevelButton");

const FIELD_WIDTH = 800;
const FIELD_HEIGHT = 500;
const RUN_SECONDS = 60;
const PLAYER_RADIUS = 18;
const DEFENDER_RADIUS = 20;

let selectedRoute = "left";
let player = { x: 100, y: 250 };
let score = 0;
let currentLevel = 1;
let selectedLevel = 1;
let timeLeft = RUN_SECONDS;
let moving = false;
let paused = false;
let starting = false;
let playFinished = false;
let routeProgress = 0;
let timerInterval = null;
let resultMessage = "";
let defenderDirection = 1;
let audioContext = null;
let soundMuted = false;
let countdownInterval = null;
let animationFrameId = null;
let previousFrameTime = null;
let activeOverlay = "";
let currentView = "home";
let dpr = 1;

const routes = {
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

const defenders = [
	{ x: 500, y: 200 },
	{ x: 430, y: 300 }
];
const level2Targets = [
	{ x: 690, y: 150 },
	{ x: 690, y: 350 }
];
const hazard = { x: 520, y: 260, phase: 0 };
let reachedTargets = [];

function setView(view) {
	currentView = view;
	homeScreen.hidden = view !== "home";
	levelScreen.hidden = view !== "levels";
	howScreen.hidden = view !== "how";
	gameScreen.hidden = view !== "game";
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
	levelDisplay.textContent = currentLevel === 1 ? "LEVEL 1 · TRAINING" : "LEVEL 2 · FINAL WHISTLE";
	scoreDisplay.textContent = String(score);
	targetProgress.textContent = currentLevel === 1
		? "LEVEL 1 / TRAINING"
		: `LEVEL 2 / ${reachedTargets.length} OF 2 TRIES`;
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
	selectedRoute = route;
	gameFeedback.textContent = `${route === "left" ? "Left" : "Right"} channel selected. Press Space or Run Play when ready.`;
	playTone(route === "left" ? 520 : 620, 0.1);
	updateRouteButtons();
	drawGame();
}

function showOverlay(type, title, message) {
	activeOverlay = type;
	gameOverlay.hidden = false;
	overlayKicker.textContent = type === "paused" ? "MATCH PAUSED" : type === "completed" ? "FULL TIME · LEVEL COMPLETE" : type === "victory" ? "FULL TIME · VICTORY" : "FULL TIME · GAME OVER";
	overlayTitle.textContent = title;
	overlayMessage.textContent = message;
	overlayRestartButton.hidden = type === "victory" || type === "gameover";
	overlayHomeButton.textContent = type === "gameover" ? "CHOOSE LEVEL" : "RETURN HOME";

	if (type === "paused") overlayPrimaryButton.textContent = "RESUME MATCH";
	else if (type === "completed") overlayPrimaryButton.textContent = "PLAY LEVEL 2";
	else if (type === "victory") overlayPrimaryButton.textContent = "REPLAY LEVEL 2";
	else overlayPrimaryButton.textContent = "RETRY LEVEL";
	updateRouteButtons();
}

function openHome() {
	if (timerInterval !== null || countdownInterval !== null || animationFrameId !== null) resetLevelState();
	setView("home");
}

function beginLevel(level) {
	currentLevel = level;
	selectedLevel = level;
	resetLevelState();
	setView("game");
	gameFeedback.textContent = level === 1
		? "Training Ground: read the routes and carry the ball over the try line."
		: "Final Whistle: score once on each route. Watch the defender and hazard.";
	updateHud();
	drawGame();
}

function selectLevel(level) {
	selectedLevel = level;
	levelOneButton.className = `level-card${level === 1 ? " is-selected" : ""}`;
	levelTwoButton.className = `level-card${level === 2 ? " is-selected" : ""}`;
	levelOneButton.setAttribute("aria-pressed", String(level === 1));
	levelTwoButton.setAttribute("aria-pressed", String(level === 2));
	startSelectedLevelButton.innerHTML = `START LEVEL ${level} <span aria-hidden="true">→</span>`;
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
	defenders[0].x = 500;
	defenders[0].y = 200;
	defenders[1].x = 430;
	defenders[1].y = 300;
	defenderDirection = 1;
	hazard.x = 520;
	hazard.y = 260;
	hazard.phase = 0;
	player = { x: 100, y: 250 };
	selectedRoute = "left";
	reachedTargets = [];
	score = 0;
	timeLeft = RUN_SECONDS;
	moving = false;
	paused = false;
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
	moving = false;
	paused = false;
	playFinished = true;
	resultMessage = message;
	clearRunTimers();
	playTone(message === "TRY!" ? 880 : 220, 0.35);
	updateHud();

	if (message === "TRY!" && currentLevel === 1) {
		gameFeedback.textContent = "TRY! Training Ground complete — you found the line.";
		showOverlay("completed", "Try scored!", "You crossed the line. Step up to Final Whistle for the moving defence and two-route challenge.");
	} else if (message === "TRY!" && reachedTargets.length === level2Targets.length) {
		gameFeedback.textContent = "Full time! Both tries are in.";
		showOverlay("victory", "A perfect finish.", `Two tries scored. Final score: ${score}. The match is yours.`);
	} else {
		const reason = message === "TIME UP!" ? "The clock ran out before you found the gap."
			: message === "HAZARD!" ? "You collided with the pitch hazard. Reset and choose your line carefully."
			: "The defence closed the channel. Reset and try the other route.";
		gameFeedback.textContent = message === "TIME UP!" ? "Full time — the clock has expired." : message === "HAZARD!" ? "Hazard collision — possession lost." : "Tackled — the defensive line held.";
		showOverlay("gameover", message === "TIME UP!" ? "Time is up." : message === "HAZARD!" ? "Play stopped." : "Tackled.", `${reason} Your score: ${score}.`);
	}
	drawGame();
}

function touchesHazard(x, y) {
	return Math.hypot(x - hazard.x, y - hazard.y) < PLAYER_RADIUS + 22;
}

function touchesDefender(x, y) {
	const activeDefenders = currentLevel === 1 ? defenders : [defenders[1]];
	return activeDefenders.some((defender) => Math.hypot(x - defender.x, y - defender.y) < PLAYER_RADIUS + DEFENDER_RADIUS);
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

function drawDefender(defender) {
	drawAthlete(defender.x, defender.y, true);
}

function drawTargets() {
	level2Targets.forEach((target, index) => {
		const reached = reachedTargets.includes(index);
		ctx.save();
		ctx.fillStyle = reached ? "rgba(211,243,107,.85)" : "rgba(255,255,255,.12)";
		ctx.strokeStyle = reached ? "#d3f36b" : "rgba(255,255,255,.8)";
		ctx.lineWidth = 2;
		ctx.beginPath(); ctx.arc(target.x, target.y, 17, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
		ctx.fillStyle = reached ? "#192418" : "#fff";
		ctx.font = "800 9px system-ui, sans-serif";
		ctx.textAlign = "center";
		ctx.fillText(reached ? "TRY" : "IN", target.x, target.y + 3);
		ctx.restore();
	});
}

function drawHazard() {
	ctx.save();
	ctx.fillStyle = "rgba(245,151,73,.18)";
	ctx.strokeStyle = "#f6a15c";
	ctx.lineWidth = 3;
	ctx.beginPath(); ctx.arc(hazard.x, hazard.y, 22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
	ctx.strokeStyle = "#ffcf91"; ctx.lineWidth = 2;
	ctx.beginPath(); ctx.moveTo(hazard.x - 8, hazard.y - 8); ctx.lineTo(hazard.x + 8, hazard.y + 8); ctx.moveTo(hazard.x + 8, hazard.y - 8); ctx.lineTo(hazard.x - 8, hazard.y + 8); ctx.stroke();
	ctx.restore();
}

function drawGame() {
	drawField();
	drawRoute(routes.left, "left");
	drawRoute(routes.right, "right");
	if (currentLevel === 1) defenders.forEach(drawDefender);
	else {
		drawDefender(defenders[1]);
		drawTargets();
		drawHazard();
	}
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

function updatePlayer(timestamp) {
	animationFrameId = null;
	if (!moving) return;
	if (previousFrameTime === null) previousFrameTime = timestamp;
	const deltaTime = Math.min(Math.max((timestamp - previousFrameTime) / 1000, 0), 0.05);
	previousFrameTime = timestamp;

	if (currentLevel === 2) {
		const movingDefender = defenders[1];
		movingDefender.y += defenderDirection * 90 * deltaTime;
		if (movingDefender.y > 330 || movingDefender.y < 240) defenderDirection *= -1;
	}
	routeProgress += deltaTime * 0.36;

	const points = routes[selectedRoute];
	const segmentCount = points.length - 1;
	const scaledProgress = routeProgress * segmentCount;
	const segment = Math.min(Math.floor(scaledProgress), segmentCount - 1);
	const segmentProgress = scaledProgress - segment;
	const start = points[segment];
	const end = points[segment + 1];
	const nextX = start.x + (end.x - start.x) * segmentProgress;
	const nextY = start.y + (end.y - start.y) * segmentProgress;

	if (currentLevel === 2 && touchesHazard(nextX, nextY)) {
		player.x = nextX; player.y = nextY; finishPlay("HAZARD!"); return;
	}
	if (touchesDefender(nextX, nextY)) {
		player.x = nextX; player.y = nextY; finishPlay("TACKLED!"); return;
	}
	player.x = nextX;
	player.y = nextY;

	if (routeProgress >= 1) {
		player.x = points[points.length - 1].x;
		player.y = points[points.length - 1].y;
		moving = false;
		if (currentLevel === 1) {
			score += 10;
			finishPlay("TRY!");
			return;
		}
		const targetIndex = selectedRoute === "left" ? 0 : 1;
		if (!reachedTargets.includes(targetIndex)) {
			reachedTargets.push(targetIndex);
			score += 10;
		}
		updateHud();
		if (reachedTargets.length === level2Targets.length) {
			finishPlay("TRY!");
			return;
		}
		player = { x: 100, y: 250 };
		routeProgress = 0;
		defenders[1].y = 285;
		defenderDirection = 1;
		hazard.phase = 0;
		timeLeft = RUN_SECONDS;
		if (timerInterval !== null) { clearInterval(timerInterval); timerInterval = null; }
		selectedRoute = selectedRoute === "left" ? "right" : "left";
		gameFeedback.textContent = "Try scored! The next route is selected — score once more to win.";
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
levelOneButton.addEventListener("click", () => selectLevel(1));
levelTwoButton.addEventListener("click", () => selectLevel(2));
startSelectedLevelButton.addEventListener("click", () => beginLevel(selectedLevel));
document.getElementById("gameHomeButton").addEventListener("click", openHome);
leftRouteButton.addEventListener("click", () => setRoute("left"));
rightRouteButton.addEventListener("click", () => setRoute("right"));
runButton.addEventListener("click", startRun);
pauseButton.addEventListener("click", pauseGame);
overlayRestartButton.addEventListener("click", () => beginLevel(currentLevel));
overlayHomeButton.addEventListener("click", () => {
	if (activeOverlay === "gameover") setView("levels");
	else openHome();
});
overlayPrimaryButton.addEventListener("click", () => {
	if (activeOverlay === "paused") { pauseGame(); return; }
	if (activeOverlay === "completed") { beginLevel(2); return; }
	if (activeOverlay === "victory") { beginLevel(2); return; }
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

setView("home");
selectLevel(1);
updateHud();
resizeCanvas();
