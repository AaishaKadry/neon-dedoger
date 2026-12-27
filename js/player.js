export default class Player {
  constructor(canvasWidth, canvasHeight) {
    this.width = 36;
    this.height = 42;
    this.speed = 320;
    this.canvasWidth = canvasWidth;
    this.x = (canvasWidth - this.width) / 2;
    this.y = canvasHeight - this.height - 22;
  }

  reset() {
    this.x = (this.canvasWidth - this.width) / 2;
  }

  getHitbox() {
    return {
      x: this.x + 7,
      y: this.y + 8,
      width: this.width - 14,
      height: this.height - 10
    };
  }

  update(deltaTime, input) {
    const movingRight = input.isPressed("ArrowRight") || input.isPressed("KeyD");
    const movingLeft = input.isPressed("ArrowLeft") || input.isPressed("KeyA");
    const direction = Number(movingRight) - Number(movingLeft);

    this.x += direction * this.speed * deltaTime;
    this.x = Math.max(0, Math.min(this.canvasWidth - this.width, this.x));
  }

  draw(context) {
    context.save();
    context.translate(this.x, this.y);
    context.beginPath();
    context.moveTo(this.width / 2, 0);
    context.lineTo(this.width, this.height);
    context.lineTo(this.width * 0.68, this.height * 0.78);
    context.lineTo(this.width * 0.32, this.height * 0.78);
    context.lineTo(0, this.height);
    context.closePath();

    context.fillStyle = "rgba(73, 245, 255, 0.18)";
    context.strokeStyle = "#49f5ff";
    context.lineWidth = 2;
    context.shadowColor = "#49f5ff";
    context.shadowBlur = 16;
    context.fill();
    context.stroke();

    context.beginPath();
    context.moveTo(this.width / 2, this.height * 0.3);
    context.lineTo(this.width / 2, this.height * 0.7);
    context.strokeStyle = "rgba(210, 255, 255, 0.8)";
    context.lineWidth = 1;
    context.stroke();
    context.restore();
  }
}
