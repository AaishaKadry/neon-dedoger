import InputManager from "./input.js";
import Player from "./player.js";
import Obstacle from "./obstacle.js";
import { intersects } from "./collision.js";
import ScoreManager from "./score.js";
import DifficultyManager from "./difficulty.js";
import AudioManager from "./audio.js";

(() => {
  const canvas = document.querySelector("#game-canvas");
  const startButton = document.querySelector("#start-button");
  const gameMessage = document.querySelector("#game-message");

  if (!canvas) {
    console.error("Neon Dodger could not initialize: the game canvas was not found.");
    return;
  }

  const context = canvas.getContext("2d");
  if (!context) {
    console.error("Neon Dodger could not initialize: a 2D canvas context is unavailable.");
    return;
  }

  const BASE_WIDTH = 960;
  const BASE_HEIGHT = 540;
  const MAX_DELTA_TIME = 0.05;
  const GRID_SPACING = 48;
  const MAX_ACTIVE_OBSTACLES = 8;

  const input = new InputManager();
  const player = new Player(BASE_WIDTH, BASE_HEIGHT);
  const scoreManager = new ScoreManager();
  const difficultyManager = new DifficultyManager();
  const audioManager = new AudioManager();
  const obstacles = [];
  const scoreElement = document.querySelector("#score");
  const highScoreElement = document.querySelector("#high-score");
  const difficultyElement = document.querySelector("#difficulty-level");
  const pauseButton = document.querySelector("#pause-button");
  const menuButton = document.querySelector("#menu-button");
  const muteButton = document.querySelector("#mute-button");
  const touchLeft = document.querySelector("#touch-left");
  const touchRight = document.querySelector("#touch-right");

  const GameState = Object.freeze({
    MENU: "MENU",
    PLAYING: "PLAYING",
    PAUSED: "PAUSED",
    GAME_OVER: "GAME_OVER"
  });

  let gameState = GameState.MENU;
  let spawnTimer = 0;
  let previousFrameTime = null;
  let animationFrameId = 0;
  let lastDisplayedScore = -1;
  let lastDisplayedHighScore = -1;
  let lastDisplayedDifficultyLevel = 0;

  function resizeCanvas() {
    const displayWidth = canvas.clientWidth;
    if (displayWidth === 0) return;

    const pixelRatio = window.devicePixelRatio || 1;
    const displayHeight = displayWidth * (BASE_HEIGHT / BASE_WIDTH);
    const pixelWidth = Math.round(displayWidth * pixelRatio);
    const pixelHeight = Math.round(displayHeight * pixelRatio);

    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
    }

    // Draw in the fixed 16:9 coordinate space regardless of screen size or density.
    context.setTransform(
      canvas.width / BASE_WIDTH,
      0,
      0,
      canvas.height / BASE_HEIGHT,
      0,
      0
    );
  }

  function update(deltaTime) {
    if (gameState !== GameState.PLAYING) return;

    scoreManager.update(deltaTime);
    difficultyManager.update(deltaTime);
    player.update(deltaTime, input);

    spawnTimer += deltaTime;
    if (spawnTimer >= difficultyManager.spawnInterval) {
      spawnTimer -= difficultyManager.spawnInterval;
      if (obstacles.length < MAX_ACTIVE_OBSTACLES) {
        spawnObstacle();
      }
    }

    for (let index = 0; index < obstacles.length; index += 1) {
      obstacles[index].update(deltaTime);
    }

    for (let index = 0; index < obstacles.length; index += 1) {
      if (intersects(player.getHitbox(), obstacles[index])) {
        finishGame();
        break;
      }
    }

    // Remove from the end so splicing does not skip any obstacles.
    for (let index = obstacles.length - 1; index >= 0; index -= 1) {
      if (obstacles[index].y >= BASE_HEIGHT) {
        obstacles.splice(index, 1);
      }
    }
  }

  function spawnObstacle() {
    const width = 32 + Math.random() * 40;
    const height = 28 + Math.random() * 36;
    const x = Math.random() * (BASE_WIDTH - width);
    const speed = difficultyManager.getObstacleSpeed(Math.random() * 100 - 50);

    // Start the full obstacle above the viewport and keep it inside its horizontal edges.
    obstacles.push(new Obstacle(x, -height, width, height, speed));
  }

  function finishGame() {
    gameState = GameState.GAME_OVER;
    input.clearPressedKeys();
    scoreManager.saveHighScore();
    audioManager.playCollision();

    if (startButton) {
      startButton.hidden = false;
      startButton.textContent = "Restart Game";
    }
    if (pauseButton) {
      pauseButton.hidden = true;
    }
    if (menuButton) {
      menuButton.hidden = false;
    }

    if (gameMessage) {
      gameMessage.textContent = scoreManager.newRecord
        ? "New high score!"
        : "Run complete. Try again?";
    }
  }

  function startGame() {
    scoreManager.reset();
    difficultyManager.reset();
    obstacles.length = 0;
    spawnTimer = 0;
    player.reset();
    input.clearPressedKeys();
    gameState = GameState.PLAYING;

    if (startButton) {
      startButton.hidden = true;
    }
    if (pauseButton) {
      pauseButton.hidden = false;
      pauseButton.textContent = "Pause";
    }
    if (menuButton) {
      menuButton.hidden = true;
    }
    if (gameMessage) {
      gameMessage.textContent = "Avoid the falling obstacles.";
    }

    updateHud();
    audioManager.playStart();
  }

  function togglePause() {
    if (gameState === GameState.PLAYING) {
      gameState = GameState.PAUSED;
      input.clearPressedKeys();
      if (pauseButton) pauseButton.textContent = "Resume";
      if (menuButton) menuButton.hidden = false;
      if (gameMessage) gameMessage.textContent = "Game paused.";
      audioManager.playTone(330, 0.07, 0.04);
    } else if (gameState === GameState.PAUSED) {
      gameState = GameState.PLAYING;
      previousFrameTime = null;
      if (pauseButton) pauseButton.textContent = "Pause";
      if (menuButton) menuButton.hidden = true;
      if (gameMessage) gameMessage.textContent = "Avoid the falling obstacles.";
      audioManager.playTone(440, 0.07, 0.04);
    }
  }

  function returnToMenu() {
    gameState = GameState.MENU;
    input.clearPressedKeys();
    scoreManager.reset();
    difficultyManager.reset();
    obstacles.length = 0;
    spawnTimer = 0;
    player.reset();
    previousFrameTime = null;
    audioManager.stopMusic();

    if (startButton) {
      startButton.hidden = false;
      startButton.textContent = "Start Game";
    }
    if (pauseButton) {
      pauseButton.hidden = true;
    }
    if (menuButton) {
      menuButton.hidden = true;
    }
    if (gameMessage) {
      gameMessage.textContent = "Your game is ready when you are.";
    }

    updateHud();
  }

  function updateHud() {
    const currentScore = scoreManager.getCurrentScore();
    const highScore = scoreManager.highScore;
    const difficultyLevel = difficultyManager.level;

    if (scoreElement && currentScore !== lastDisplayedScore) {
      scoreElement.textContent = currentScore;
      lastDisplayedScore = currentScore;
    }
    if (highScoreElement && highScore !== lastDisplayedHighScore) {
      highScoreElement.textContent = highScore;
      lastDisplayedHighScore = highScore;
    }
    if (difficultyElement && difficultyLevel !== lastDisplayedDifficultyLevel) {
      difficultyElement.textContent = `LEVEL ${difficultyLevel} - ${difficultyManager.levelName}`;
      lastDisplayedDifficultyLevel = difficultyLevel;
    }
  }

  function draw() {
    context.fillStyle = "#090c19";
    context.fillRect(0, 0, BASE_WIDTH, BASE_HEIGHT);

    context.beginPath();
    for (let x = 0; x <= BASE_WIDTH; x += GRID_SPACING) {
      context.moveTo(x, 0);
      context.lineTo(x, BASE_HEIGHT);
    }
    for (let y = 0; y <= BASE_HEIGHT; y += GRID_SPACING) {
      context.moveTo(0, y);
      context.lineTo(BASE_WIDTH, y);
    }
    context.strokeStyle = "rgba(91, 116, 160, 0.12)";
    context.lineWidth = 1;
    context.stroke();

    player.draw(context);
    for (let index = 0; index < obstacles.length; index += 1) {
      obstacles[index].draw(context);
    }

    if (gameState === GameState.GAME_OVER) {
      drawGameOver();
    } else if (gameState === GameState.PAUSED) {
      drawPausedOverlay();
    } else if (gameState === GameState.MENU) {
      drawMenuOverlay();
    }
  }

  function drawMenuOverlay() {
    context.save();
    context.fillStyle = "rgba(7, 9, 20, 0.42)";
    context.fillRect(0, 0, BASE_WIDTH, BASE_HEIGHT);
    context.fillStyle = "#49f5ff";
    context.shadowColor = "#49f5ff";
    context.shadowBlur = 14;
    context.font = "700 38px Segoe UI, Arial, sans-serif";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText("NEON DODGER", BASE_WIDTH / 2, BASE_HEIGHT / 2);
    context.restore();
  }

  function drawPausedOverlay() {
    context.save();
    context.fillStyle = "rgba(7, 9, 20, 0.78)";
    context.fillRect(0, 0, BASE_WIDTH, BASE_HEIGHT);
    context.fillStyle = "#ff4fd8";
    context.shadowColor = "#ff4fd8";
    context.shadowBlur = 18;
    context.font = "700 48px Segoe UI, Arial, sans-serif";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText("PAUSED", BASE_WIDTH / 2, BASE_HEIGHT / 2);
    context.restore();
  }

  function drawGameOver() {
    context.save();
    context.fillStyle = "rgba(7, 9, 20, 0.78)";
    context.fillRect(0, 0, BASE_WIDTH, BASE_HEIGHT);
    context.fillStyle = "#ff684a";
    context.shadowColor = "#ff452e";
    context.shadowBlur = 18;
    context.font = "700 48px Segoe UI, Arial, sans-serif";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText("GAME OVER", BASE_WIDTH / 2, BASE_HEIGHT / 2 - 66);
    context.shadowBlur = 0;
    context.fillStyle = "#49f5ff";
    context.font = "600 24px Segoe UI, Arial, sans-serif";
    context.fillText(
      `FINAL SCORE: ${scoreManager.getCurrentScore()}`,
      BASE_WIDTH / 2,
      BASE_HEIGHT / 2 - 12
    );
    context.fillText(
      `HIGH SCORE: ${scoreManager.highScore}`,
      BASE_WIDTH / 2,
      BASE_HEIGHT / 2 + 28
    );
    context.fillStyle = scoreManager.newRecord ? "#ff4fd8" : "#aab4d1";
    context.font = "600 18px Segoe UI, Arial, sans-serif";
    context.fillText(
      scoreManager.newRecord ? "NEW RECORD!" : "NO NEW RECORD",
      BASE_WIDTH / 2,
      BASE_HEIGHT / 2 + 68
    );
    context.restore();
  }

  function gameLoop(timestamp) {
    animationFrameId = 0;
    const elapsed = previousFrameTime === null ? 0 : (timestamp - previousFrameTime) / 1000;
    const deltaTime = Math.min(elapsed, MAX_DELTA_TIME);
    previousFrameTime = timestamp;

    update(deltaTime);
    updateHud();
    draw();
    animationFrameId = window.requestAnimationFrame(gameLoop);
  }

  function handleVisibilityChange() {
    if (document.hidden) {
      window.cancelAnimationFrame(animationFrameId);
      animationFrameId = 0;
      previousFrameTime = null;
      return;
    }

    if (animationFrameId === 0) {
      previousFrameTime = null;
      animationFrameId = window.requestAnimationFrame(gameLoop);
    }
  }

  resizeCanvas();
  draw();
  window.addEventListener("resize", resizeCanvas);
  window.addEventListener("pagehide", () => scoreManager.saveHighScore());
  document.addEventListener("visibilitychange", handleVisibilityChange);
  animationFrameId = window.requestAnimationFrame(gameLoop);

  if (startButton && gameMessage) {
    startButton.addEventListener("click", () => {
      if (gameState === GameState.MENU || gameState === GameState.GAME_OVER) {
        startGame();
      }
    });
  }

  if (pauseButton) {
    pauseButton.addEventListener("click", togglePause);
  }

  if (menuButton) {
    menuButton.addEventListener("click", returnToMenu);
  }

  if (muteButton) {
    muteButton.textContent = audioManager.muted ? "Unmute" : "Mute";
    muteButton.setAttribute("aria-pressed", String(audioManager.muted));
    muteButton.addEventListener("click", () => {
      audioManager.ensureContext();
      audioManager.toggleMute();
      muteButton.textContent = audioManager.muted ? "Unmute" : "Mute";
      muteButton.setAttribute("aria-pressed", String(audioManager.muted));
    });
  }

  function attachTouchControl(button, keyCode) {
    if (!button) return;

    button.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      input.setPressed(keyCode, true);
    });
    button.addEventListener("pointerup", () => input.setPressed(keyCode, false));
    button.addEventListener("pointercancel", () => input.setPressed(keyCode, false));
    button.addEventListener("pointerleave", () => input.setPressed(keyCode, false));
  }

  attachTouchControl(touchLeft, "ArrowLeft");
  attachTouchControl(touchRight, "ArrowRight");

  window.addEventListener("keydown", (event) => {
    if ((event.code === "Escape" || event.code === "KeyP") &&
        (gameState === GameState.PLAYING || gameState === GameState.PAUSED)) {
      event.preventDefault();
      togglePause();
    }
  });

  updateHud();
  console.info("Neon Dodger engine initialized.", gameState);
})();
