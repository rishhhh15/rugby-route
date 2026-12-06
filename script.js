const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

let selectedRoute = "left";

document.addEventListener("keydown", (event) => {
	if (event.key === "ArrowLeft") {
		selectedRoute = "left";
		event.preventDefault();
		drawGame();
	} else if (event.key === "ArrowRight") {
		selectedRoute = "right";
		event.preventDefault();
		drawGame();
	}
});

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

function drawRoute(startX, startY, bendX, endY, color, label, routeName) {
	const isSelected = selectedRoute === routeName;

	ctx.strokeStyle = color;
	ctx.lineWidth = isSelected ? 8 : 5;
	ctx.setLineDash(isSelected ? [] : [12, 8]);

	ctx.beginPath();
	ctx.moveTo(startX, startY);
	ctx.lineTo(bendX, startY);
	ctx.lineTo(bendX + 110, endY);
	ctx.stroke();

	ctx.setLineDash([]);

	ctx.fillStyle = color;
	ctx.font = isSelected ? "bold 20px Arial" : "16px Arial";
	ctx.fillText(isSelected ? `${label} SELECTED` : label, bendX - 10, startY + (routeName === "left" ? 35 : 55));
}

function drawPlayer(x, y) {
	ctx.fillStyle = "#ffd447";
	ctx.beginPath();
	ctx.arc(x, y, 18, 0, Math.PI * 2);
	ctx.fill();

	ctx.fillStyle = "#17202a";
	ctx.font = "bold 12px Arial";
	ctx.textAlign = "center";
	ctx.fillText("YOU", x, y + 4);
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

	drawRoute(100, 250, 220, 150, "#ffe66d", "LEFT", "left");
	drawRoute(100, 250, 220, 350, "#78ddff", "RIGHT", "right");

	drawPlayer(100, 250);
	drawDefender(330, 150);
	drawDefender(330, 350);

	ctx.fillStyle = "white";
	ctx.font = "16px Arial";
	ctx.fillText("Use ← and → to choose a route", 270, 40);
}

drawGame();
