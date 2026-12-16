const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const scoreDisplay = document.getElementById("scoreDisplay");
const timerDisplay = document.getElementById("timerDisplay");
const levelDisplay = document.getElementById("levelDisplay");
const nextLevelButton = document.getElementById("nextLevelButton");
const pauseButton = document.getElementById("pauseButton");
const muteButton = document.getElementById("muteButton");
const leftRouteButton = document.getElementById("leftRouteButton");
const rightRouteButton = document.getElementById("rightRouteButton");
const runButton = document.getElementById("runButton");
const restartButton = document.getElementById("restartButton");

let selectedRoute = "left";
let player = { x: 100, y: 250 };
let score = 0;
let currentLevel = 1;
let timeLeft = 60;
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
let tackleFlash = 0;
let countdownInterval = null;
let animationFrameId = null;

function updateTimerDisplay() {
	timerDisplay.textContent = `Time: ${timeLeft}`;
	timerDisplay.style.color = timeLeft <= 10 ? "#ff4b4b" : "";
}

function playTone(frequency, duration) {
	if (soundMuted) return;

	const AudioContextClass = window.AudioContext || window.webkitAudioContext;
	if (!AudioContextClass) return;

	if (!audioContext) {
		audioContext = new AudioContextClass();
	}

	if (audioContext.state === "suspended") {
		audioContext.resume();
	}

	const oscillator = audioContext.createOscillator();
	const gain = audioContext.createGain();

	oscillator.frequency.value = frequency;
	gain.gain.setValueAtTime(0.12, audioContext.currentTime);
	gain.gain.exponentialRampToValueAtTime(
		0.001,
		audioContext.currentTime + duration
	);

	oscillator.connect(gain);
	gain.connect(audioContext.destination);

	oscillator.start();
	oscillator.stop(audioContext.currentTime + duration);
}

muteButton.addEventListener("click", () => {
	soundMuted = !soundMuted;
	muteButton.textContent = soundMuted ? "Unmute" : "Mute";
});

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
	{ x: 480, y: 150 },
	{ x: 430, y: 285 }
];

const level2Targets = [
	{ x: 690, y: 150 },
	{ x: 690, y: 350 }
];
const hazard = { x: 520, y: 300, phase: 0 };
let reachedTargets = [];

document.addEventListener("keydown", (event) => {
	if (event.key.toLowerCase() === "r") {
		event.preventDefault();
		restartLevel();
		return;
	}

	if (event.key === "ArrowLeft" && !moving && !paused && !starting && !playFinished) {
		selectedRoute = "left";
		drawGame();
	}

	if (event.key === "ArrowRight" && !moving && !paused && !starting && !playFinished) {
		selectedRoute = "right";
		drawGame();
	}

	if (event.code === "Space" && !moving && !paused && !playFinished && !starting) {
		event.preventDefault();
		startRun();
	}
});

leftRouteButton.addEventListener("click", () => {
	if (!moving && !playFinished && !starting && !paused) {
		selectedRoute = "left";
		drawGame();
	}
});

rightRouteButton.addEventListener("click", () => {
	if (!moving && !playFinished && !starting && !paused) {
		selectedRoute = "right";
		drawGame();
	}
});

runButton.addEventListener("click", () => {
	startRun();
});

restartButton.addEventListener("click", restartLevel);

pauseButton.addEventListener("click", () => {
	if (playFinished || starting || (!moving && !paused)) return;

	paused = !paused;
	pauseButton.textContent = paused ? "Resume" : "Pause";

	if (paused) {
		moving = false;
		if (animationFrameId !== null) {
			cancelAnimationFrame(animationFrameId);
			animationFrameId = null;
		}
		if (timerInterval) {
			clearInterval(timerInterval);
			timerInterval = null;
		}
		resultMessage = "PAUSED";
	} else {
		resultMessage = "";
		startTimer();
		moving = true;
		animationFrameId = requestAnimationFrame(updatePlayer);
	}

	drawGame();
});

nextLevelButton.addEventListener("click", () => {
	currentLevel = 2;
	levelDisplay.textContent = "Level: 2";
	nextLevelButton.hidden = true;
	resetLevelState();
});

function startRun() {
	if (moving || playFinished || starting || paused) return;

	starting = true;

	let count = 3;
	resultMessage = `Starting in ${count}...`;
	playTone(440, 0.15);
	drawGame();

	countdownInterval = setInterval(() => {
		count--;

		if (playFinished) {
			clearInterval(countdownInterval);
			countdownInterval = null;
			starting = false;
			return;
		}

		if (count > 0) {
			resultMessage = `Starting in ${count}...`;
			playTone(440, 0.15);
			drawGame();
		} else {
			clearInterval(countdownInterval);
			countdownInterval = null;
			resultMessage = "";
			starting = false;
			moving = true;
			routeProgress = 0;
			startTimer();
			animationFrameId = requestAnimationFrame(updatePlayer);
		}
	}, 1000);
}

function restartLevel() {
	resetLevelState();
}

function resetLevelState() {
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

	defenders[0].x = 480;
	defenders[0].y = 150;
	defenders[1].x = 430;
	defenders[1].y = 285;
	defenderDirection = 1;
	hazard.x = 520;
	hazard.y = 350;
	hazard.phase = 0;
	player = { x: 100, y: 250 };
	selectedRoute = "left";
	reachedTargets = [];
	score = 0;
	scoreDisplay.textContent = "Score: 0";
	timeLeft = 60;
	moving = false;
	paused = false;
	starting = false;
	playFinished = false;
	routeProgress = 0;
	resultMessage = "";
	tackleFlash = 0;
	pauseButton.textContent = "Pause";
	nextLevelButton.hidden = true;
	updateTimerDisplay();
	drawGame();
}

function startTimer() {
	if (timerInterval) return;

	timerInterval = setInterval(() => {
		if (playFinished) {
			clearInterval(timerInterval);
			timerInterval = null;
			return;
		}

		timeLeft--;
		updateTimerDisplay();

		if (timeLeft <= 0) {
			finishPlay("TIME UP!");
		}
	}, 1000);
}

function finishPlay(message) {
	moving = false;
	paused = false;
	pauseButton.textContent = "Pause";
	playFinished = true;
	resultMessage = message;
	if (message === "TACKLED!") tackleFlash = 1;
	playTone(message.startsWith("TRY!") ? 880 : 220, 0.35);

	if (timerInterval) {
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
	starting = false;

	if (message.startsWith("TRY!")) {
		resultMessage = `LEVEL ${currentLevel} COMPLETE!`;
		if (currentLevel === 1) nextLevelButton.hidden = false;
	}

	drawGame();
}

function drawField() {
	ctx.fillStyle = "#258447";
	ctx.fillRect(0, 0, canvas.width, canvas.height);

	ctx.strokeStyle = "white";
	ctx.lineWidth = 4;
	ctx.strokeRect(25, 20, 750, 460);

	ctx.lineWidth = 2;
	for (let x = 125; x < 750; x += 100) {
		ctx.beginPath();
		ctx.moveTo(x, 22);
		ctx.lineTo(x, 478);
		ctx.stroke();
	}

	ctx.lineWidth = 4;
	ctx.beginPath();
	ctx.moveTo(730, 22);
	ctx.lineTo(730, 478);
	ctx.stroke();

	ctx.fillStyle = "white";
	ctx.font = "16px Arial";
	ctx.fillText("TRY LINE", 680, 45);
}

function drawRoute(points, color, label, routeName) {
	ctx.beginPath();
	ctx.moveTo(points[0].x, points[0].y);

	for (let i = 1; i < points.length; i++) {
		ctx.lineTo(points[i].x, points[i].y);
	}

	ctx.strokeStyle = color;
	ctx.lineWidth = selectedRoute === routeName ? 7 : 4;
	ctx.setLineDash(selectedRoute === routeName ? [] : [10, 8]);
	ctx.stroke();
	ctx.setLineDash([]);

	ctx.fillStyle = color;
	ctx.font = "bold 16px Arial";
	ctx.fillText(label, 220, routeName === "left" ? 135 : 390);
}

function drawPlayer() {
	ctx.save();
	ctx.translate(player.x, player.y);

	ctx.strokeStyle = "#17202a";
	ctx.lineWidth = 5;
	ctx.lineCap = "round";

	ctx.beginPath();
	ctx.moveTo(-5, 10);
	ctx.lineTo(-11, 19);
	ctx.moveTo(5, 10);
	ctx.lineTo(12, 18);
	ctx.stroke();

	ctx.fillStyle = "#ffd447";
	ctx.beginPath();
	ctx.ellipse(0, 2, 11, 14, 0, 0, Math.PI * 2);
	ctx.fill();

	ctx.fillStyle = "#f0b787";
	ctx.beginPath();
	ctx.arc(0, -16, 7, 0, Math.PI * 2);
	ctx.fill();

	ctx.strokeStyle = "#f0b787";
	ctx.lineWidth = 4;
	ctx.beginPath();
	ctx.moveTo(-8, -2);
	ctx.lineTo(-15, 4);
	ctx.moveTo(8, -2);
	ctx.lineTo(13, -8);
	ctx.stroke();

	ctx.save();
	ctx.translate(15, -10);
	ctx.rotate(-0.5);
	ctx.fillStyle = "#7a3e18";
	ctx.beginPath();
	ctx.ellipse(0, 0, 8, 5, 0, 0, Math.PI * 2);
	ctx.fill();

	ctx.strokeStyle = "white";
	ctx.lineWidth = 1;
	ctx.beginPath();
	ctx.moveTo(-3, 0);
	ctx.lineTo(3, 0);
	ctx.stroke();
	ctx.restore();

	ctx.restore();
}

function drawDefender(defender) {
	ctx.fillStyle = "#e84b4b";
	ctx.beginPath();
	ctx.arc(defender.x, defender.y, 20, 0, Math.PI * 2);
	ctx.fill();

	ctx.fillStyle = "white";
	ctx.font = "bold 11px Arial";
	ctx.textAlign = "center";
	ctx.fillText("DEF", defender.x, defender.y + 4);
	ctx.textAlign = "left";
}

function drawTargets() {
	level2Targets.forEach((target, index) => {
		const reached = reachedTargets.includes(index);

		ctx.fillStyle = reached ? "#ffd447" : "#58d68d";
		ctx.beginPath();
		ctx.arc(target.x, target.y, 18, 0, Math.PI * 2);
		ctx.fill();

		ctx.fillStyle = "#17202a";
		ctx.font = "bold 13px Arial";
		ctx.textAlign = "center";
		ctx.fillText(reached ? "DONE" : "TRY", target.x, target.y + 4);
		ctx.textAlign = "left";

		ctx.fillStyle = "white";
		ctx.font = "14px Arial";
		ctx.fillText(`Target ${index + 1}`, target.x - 28, target.y - 26);
	});
}

function drawHazard() {
	ctx.fillStyle = "#ff8c42";
	ctx.beginPath();
	ctx.arc(hazard.x, hazard.y, 22, 0, Math.PI * 2);
	ctx.fill();

	ctx.fillStyle = "#17202a";
	ctx.font = "bold 11px Arial";
	ctx.textAlign = "center";
	ctx.fillText("HAZARD", hazard.x, hazard.y + 4);
	ctx.textAlign = "left";
}

function touchesHazard(x, y) {
	return Math.hypot(x - hazard.x, y - hazard.y) < 18 + 22;
}

function touchesDefender(x, y) {
	const playerRadius = 18;
	const defenderRadius = 20;
	const activeDefenders = currentLevel === 1
		? defenders
		: [defenders[1]];

	return activeDefenders.some((defender) => {
		return Math.hypot(x - defender.x, y - defender.y)
			< playerRadius + defenderRadius;
	});
}

function drawGame() {
	drawField();

	drawRoute(routes.left, "#ffe66d", "LEFT ROUTE", "left");
	drawRoute(routes.right, "#78ddff", "RIGHT ROUTE", "right");

	if (currentLevel === 1) defenders.forEach(drawDefender);
	if (currentLevel === 2) {
		drawDefender(defenders[1]);
		drawTargets();
		drawHazard();

		ctx.fillStyle = "white";
		ctx.font = "bold 16px Arial";
		ctx.fillText(
			`Targets reached: ${reachedTargets.length}/${level2Targets.length}`,
			40,
			55
		);
	}
	drawPlayer();

	ctx.fillStyle = "white";
	ctx.font = "16px Arial";
	ctx.fillText(
		`Selected route: ${selectedRoute.toUpperCase()} — use ← or →, then SPACE`,
		230,
		40
	);
	ctx.fillStyle = "white";
	ctx.font = "14px Arial";
	ctx.fillText("← / →: choose route    SPACE: run    R: restart", 250, 465);

	if (resultMessage) {
		ctx.fillStyle = "rgba(0, 0, 0, 0.65)";
		ctx.fillRect(230, 195, 340, 100);

		ctx.fillStyle = "white";
		ctx.font = "bold 28px Arial";
		ctx.textAlign = "center";
		ctx.fillText(resultMessage, canvas.width / 2, 235);

		ctx.font = "16px Arial";
		const reason = resultMessage === "TIME UP!"
			? "Time ran out"
			: resultMessage === "HAZARD!"
				? "You hit a hazard"
				: resultMessage.startsWith("TARGET")
					? "Choose the other route"
			: resultMessage.startsWith("LEVEL")
				? "Try scored"
				: "A defender stopped the run";
		ctx.fillText(reason, canvas.width / 2, 265);
		ctx.textAlign = "left";
	}

	if (tackleFlash > 0) {
		ctx.fillStyle = `rgba(255, 0, 0, ${0.25 * tackleFlash})`;
		ctx.fillRect(0, 0, canvas.width, canvas.height);
		tackleFlash = 0;
	}
}

function updatePlayer() {
	animationFrameId = null;
	if (!moving) return;

	if (currentLevel === 2) {
		const movingDefender = defenders[1];
		movingDefender.y += defenderDirection * 1.5;

		if (movingDefender.y > 330 || movingDefender.y < 240) {
			defenderDirection *= -1;
		}
	}

	routeProgress += 0.006;

	const points = routes[selectedRoute];
	const segmentCount = points.length - 1;
	const scaledProgress = routeProgress * segmentCount;
	const segment = Math.min(
		Math.floor(scaledProgress),
		segmentCount - 1
	);
	const segmentProgress = scaledProgress - segment;

	const start = points[segment];
	const end = points[segment + 1];

	const nextX = start.x + (end.x - start.x) * segmentProgress;
	const nextY = start.y + (end.y - start.y) * segmentProgress;

	if (currentLevel === 2) {
		if (touchesHazard(nextX, nextY)) {
			player.x = nextX;
			player.y = nextY;
			finishPlay("HAZARD!");
			return;
		}
	}

	if (touchesDefender(nextX, nextY)) {
		player.x = nextX;
		player.y = nextY;
		finishPlay("TACKLED!");
		return;
	}

	player.x = nextX;
	player.y = nextY;

	if (routeProgress >= 1) {
		player.x = points[points.length - 1].x;
		player.y = points[points.length - 1].y;
		moving = false;

		if (currentLevel === 1) {
			score += 10;
			scoreDisplay.textContent = `Score: ${score}`;
			finishPlay("TRY!");
			return;
		}

		const targetIndex = selectedRoute === "left" ? 0 : 1;

		if (!reachedTargets.includes(targetIndex)) {
			reachedTargets.push(targetIndex);
			score += 10;
			scoreDisplay.textContent = `Score: ${score}`;
		}

		if (reachedTargets.length === level2Targets.length) {
			finishPlay("TRY!");
			return;
		}

		player = { x: 100, y: 250 };
		routeProgress = 0;
		defenders[1].y = 285;
		defenderDirection = 1;
		hazard.phase = 0;
		hazard.y = 350;
		timeLeft = 60;
		updateTimerDisplay();
		if (timerInterval) {
			clearInterval(timerInterval);
			timerInterval = null;
		}
		resultMessage = "TARGET REACHED! Choose the other route.";
		updateTimerDisplay();
		drawGame();
		return;
	}

	drawGame();
	animationFrameId = requestAnimationFrame(updatePlayer);
}

drawGame();
