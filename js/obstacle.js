export default class Obstacle {
  constructor(x, y, width, height, speed) {
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
    this.speed = speed;
  }

  update(deltaTime) {
    this.y += this.speed * deltaTime;
  }

  draw(context) {
    context.save();
    context.fillStyle = "rgba(255, 76, 48, 0.2)";
    context.strokeStyle = "#ff684a";
    context.lineWidth = 2;
    context.shadowColor = "#ff452e";
    context.shadowBlur = 14;
    context.fillRect(this.x, this.y, this.width, this.height);
    context.strokeRect(this.x, this.y, this.width, this.height);
    context.restore();
  }
}
