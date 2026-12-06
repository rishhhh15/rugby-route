const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

let selectedRoute = "left";
let player = { x: 100, y: 250 };
let moving = false;
let playFinished = false;
let routeProgress = 0;
let timeLeft = 30;
let timerInterval = null;
const timerDisplay = document.getElementById("timerDisplay");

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
	{ x: 330, y: 150 },
	{ x: 330, y: 350 }
];

document.addEventListener("keydown", (event) => {
	if (event.key === "ArrowLeft" && !moving && !playFinished) {
		selectedRoute = "left";
		drawGame();
	}

	if (event.key === "ArrowRight" && !moving && !playFinished) {
		selectedRoute = "right";
		drawGame();
	}

	if (event.code === "Space" && !moving && !playFinished) {
		event.preventDefault();
		moving = true;
		routeProgress = 0;
		startTimer();
		requestAnimationFrame(updatePlayer);
	}
});

function startTimer() {
	if (timerInterval) return;

	timerInterval = setInterval(() => {
		if (playFinished) {
			clearInterval(timerInterval);
			timerInterval = null;
			return;
		}

		if (timeLeft > 0) {
			timeLeft--;
			if (timerDisplay) timerDisplay.textContent = `Time: ${timeLeft}`;
		}

		if (timeLeft <= 0) {
			clearInterval(timerInterval);
			timerInterval = null;
			moving = false;
			playFinished = true;
			drawGame();

			ctx.fillStyle = "white";
			ctx.font = "bold 28px Arial";
			ctx.textAlign = "center";
			ctx.fillText("TIME UP!", canvas.width / 2, canvas.height / 2);
			ctx.textAlign = "left";
		}
	}, 1000);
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
	ctx.fillStyle = "#ffd447";
	ctx.beginPath();
	ctx.arc(player.x, player.y, 18, 0, Math.PI * 2);
	ctx.fill();

	ctx.fillStyle = "#17202a";
	ctx.font = "bold 12px Arial";
	ctx.textAlign = "center";
	ctx.fillText("YOU", player.x, player.y + 4);
	ctx.textAlign = "left";
}

function drawDefender(x, y) {
	ctx.fillStyle = "#e84b4b";
	ctx.beginPath();
	ctx.arc(x, y, 20, 0, Math.PI * 2);
	ctx.fill();

	ctx.fillStyle = "white";
	ctx.font = "bold 11px Arial";
	ctx.textAlign = "center";
	ctx.fillText("DEF", x, y + 4);
	ctx.textAlign = "left";
}

function drawGame() {
	drawField();

	drawRoute(routes.left, "#ffe66d", "LEFT ROUTE", "left");
	drawRoute(routes.right, "#78ddff", "RIGHT ROUTE", "right");

	defenders.forEach((defender) => drawDefender(defender.x, defender.y));
	drawPlayer();

	ctx.fillStyle = "white";
	ctx.font = "16px Arial";
	ctx.fillText(moving ? "Running..." : "Choose ← or →, then press SPACE", 250, 40);
	ctx.fillText(`Time: ${timeLeft}`, 40, 40);
}

function touchesDefender(x, y) {
	const collisionRadius = 18 + 20;
	return defenders.some((defender) => Math.hypot(x - defender.x, y - defender.y) < collisionRadius);
}

function updatePlayer() {
	if (!moving) return;

	const points = routes[selectedRoute];
	routeProgress += 0.008;

	const maxSegment = points.length - 1;
	const scaledProgress = routeProgress * maxSegment;
	const segment = Math.min(Math.floor(scaledProgress), maxSegment - 1);
	const segmentProgress = scaledProgress - segment;

	const start = points[segment];
	const end = points[segment + 1];

	const nextX = start.x + (end.x - start.x) * segmentProgress;
	const nextY = start.y + (end.y - start.y) * segmentProgress;

	if (touchesDefender(nextX, nextY)) {
		player.x = nextX;
		player.y = nextY;
		moving = false;
		playFinished = true;
		drawGame();

		ctx.fillStyle = "white";
		ctx.font = "bold 24px Arial";
		ctx.fillText("TACKLED!", 340, 250);
		return;
	}

	player.x = nextX;
	player.y = nextY;

	if (routeProgress >= 1) {
		player.x = points[points.length - 1].x;
		player.y = points[points.length - 1].y;
		moving = false;
		playFinished = true;
	}

	drawGame();

	if (moving) {
		requestAnimationFrame(updatePlayer);
	}
}

drawGame();
