const HIGH_SCORE_STORAGE_KEY = "neonDodgerHighScore";
const POINTS_PER_SECOND = 10;

export default class ScoreManager {
  constructor() {
    this.currentScore = 0;
    this.highScore = this.loadHighScore();
    this.lastSavedHighScore = this.highScore;
    this.newRecord = false;
    this.storageWarningShown = false;
  }

  reset() {
    this.currentScore = 0;
    this.newRecord = false;
  }

  update(deltaTime) {
    this.currentScore += POINTS_PER_SECOND * Math.max(0, deltaTime);
    const displayedScore = this.getCurrentScore();

    if (displayedScore > this.highScore) {
      this.highScore = displayedScore;
      this.newRecord = true;

      if (this.highScore - this.lastSavedHighScore >= POINTS_PER_SECOND) {
        this.saveHighScore();
      }
    }
  }

  getCurrentScore() {
    return Math.floor(this.currentScore);
  }

  saveHighScore() {
    if (!this.newRecord || this.highScore <= this.lastSavedHighScore) return;

    try {
      window.localStorage.setItem(HIGH_SCORE_STORAGE_KEY, String(this.highScore));
      this.lastSavedHighScore = this.highScore;
    } catch (error) {
      if (!this.storageWarningShown) {
        console.warn("Neon Dodger could not save the high score.", error);
        this.storageWarningShown = true;
      }
    }
  }

  loadHighScore() {
    try {
      const savedScore = window.localStorage.getItem(HIGH_SCORE_STORAGE_KEY);
      if (savedScore === null || savedScore.trim() === "") return 0;

      const highScore = Number(savedScore);
      if (Number.isSafeInteger(highScore) && highScore >= 0) {
        return highScore;
      }

      console.warn("Neon Dodger found an invalid saved high score; starting from zero.");
    } catch (error) {
      console.warn("Neon Dodger could not load the high score.", error);
    }

    return 0;
  }
}
