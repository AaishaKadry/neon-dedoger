const CONTROL_KEYS = new Set(["ArrowLeft", "ArrowRight", "KeyA", "KeyD"]);

export default class InputManager {
  constructor() {
    this.pressedKeys = new Set();
    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleKeyUp = this.handleKeyUp.bind(this);
    this.clearPressedKeys = this.clearPressedKeys.bind(this);
    this.handleVisibilityChange = this.handleVisibilityChange.bind(this);

    window.addEventListener("keydown", this.handleKeyDown);
    window.addEventListener("keyup", this.handleKeyUp);
    window.addEventListener("blur", this.clearPressedKeys);
    document.addEventListener("visibilitychange", this.handleVisibilityChange);
  }

  isPressed(keyCode) {
    return this.pressedKeys.has(keyCode);
  }

  setPressed(keyCode, isPressed) {
    if (isPressed) {
      this.pressedKeys.add(keyCode);
    } else {
      this.pressedKeys.delete(keyCode);
    }
  }

  handleKeyDown(event) {
    if (!CONTROL_KEYS.has(event.code)) return;

    if (event.code === "ArrowLeft" || event.code === "ArrowRight") {
      event.preventDefault();
    }

    if (!this.pressedKeys.has(event.code)) {
      this.pressedKeys.add(event.code);
    }
  }

  handleKeyUp(event) {
    this.pressedKeys.delete(event.code);
  }

  clearPressedKeys() {
    this.pressedKeys.clear();
  }

  handleVisibilityChange() {
    if (document.hidden) {
      this.clearPressedKeys();
    }
  }
}
