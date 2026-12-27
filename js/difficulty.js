const DIFFICULTY_LEVELS = Object.freeze([
  { minimumTime: 0, name: "EASY" },
  { minimumTime: 15, name: "MEDIUM" },
  { minimumTime: 30, name: "HARD" },
  { minimumTime: 60, name: "EXTREME" }
]);

export default class DifficultyManager {
  constructor({
    baseSpeed = 230,
    minimumSpeed = 180,
    maximumSpeed = 420,
    speedIncreasePerSecond = 2.5,
    baseSpawnInterval = 1,
    minimumSpawnInterval = 0.35,
    spawnIntervalDecreasePerSecond = 0.008
  } = {}) {
    this.baseSpeed = Math.max(0, baseSpeed);
    this.minimumSpeed = Math.max(0, Math.min(minimumSpeed, this.baseSpeed));
    this.maximumSpeed = Math.max(maximumSpeed, this.baseSpeed);
    this.speedIncreasePerSecond = Math.max(0, speedIncreasePerSecond);
    this.baseSpawnInterval = Math.max(0.1, baseSpawnInterval);
    this.minimumSpawnInterval = Math.max(
      0.1,
      Math.min(minimumSpawnInterval, this.baseSpawnInterval)
    );
    this.spawnIntervalDecreasePerSecond = Math.max(0, spawnIntervalDecreasePerSecond);
    this.reset();
  }

  reset() {
    this.elapsedTime = 0;
    this.level = 1;
    this.levelName = DIFFICULTY_LEVELS[0].name;
    this.obstacleSpeed = this.baseSpeed;
    this.spawnInterval = this.baseSpawnInterval;
  }

  update(deltaTime) {
    this.elapsedTime += Math.max(0, deltaTime);
    this.obstacleSpeed = Math.min(
      this.maximumSpeed,
      Math.max(
        this.minimumSpeed,
        this.baseSpeed + this.elapsedTime * this.speedIncreasePerSecond
      )
    );
    this.spawnInterval = Math.max(
      this.minimumSpawnInterval,
      this.baseSpawnInterval - this.elapsedTime * this.spawnIntervalDecreasePerSecond
    );

    let activeLevel = 0;
    for (let index = 1; index < DIFFICULTY_LEVELS.length; index += 1) {
      if (this.elapsedTime < DIFFICULTY_LEVELS[index].minimumTime) break;
      activeLevel = index;
    }

    this.level = activeLevel + 1;
    this.levelName = DIFFICULTY_LEVELS[activeLevel].name;
  }

  getObstacleSpeed(variation = 0) {
    return Math.max(
      this.minimumSpeed,
      Math.min(this.maximumSpeed, this.obstacleSpeed + variation)
    );
  }
}
