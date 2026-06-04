/**
 * Key mappings and touch inputs controller.
 * Binds keys and on-screen buttons to game actions.
 */

class GameControls {
  constructor(game) {
    this.game = game;
    this.keyActions = {
      'ArrowLeft': () => this.game.moveLeft(),
      'ArrowRight': () => this.game.moveRight(),
      'ArrowDown': () => this.game.startSoftDrop(),
      'ArrowUp': () => this.game.rotate(),
      ' ': () => this.game.hardDrop(),
      'KeyP': () => this.game.togglePause(),
      'KeyR': () => this.game.restart(),
      'p': () => this.game.togglePause(),
      'r': () => this.game.restart()
    };

    this.isSoftDropping = false;
  }

  init() {
    this.setupKeyboard();
    this.setupMobileControls();
  }

  setupKeyboard() {
    // Keydown for movement, rotation, and drops
    document.addEventListener('keydown', (e) => {
      if (this.game.isGameOver) return;

      // Prevent scrolling when pressing arrow keys or space
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }

      if (this.game.isPaused && e.code !== 'KeyP' && e.key !== 'p') {
        return; // Ignore other buttons if paused
      }

      // Check key mapping
      const action = this.keyActions[e.code] || this.keyActions[e.key];
      if (action) {
        action();
      }
    });

    // Keyup to release soft drop
    document.addEventListener('keyup', (e) => {
      if (e.key === 'ArrowDown') {
        this.game.stopSoftDrop();
      }
    });
  }

  setupMobileControls() {
    const bindTouch = (elementId, actionDown, actionUp = null) => {
      const button = document.getElementById(elementId);
      if (!button) return;

      // Event listener options to improve touch responsiveness
      const touchOpts = { passive: false };

      button.addEventListener('touchstart', (e) => {
        e.preventDefault();
        if (this.game.isPaused || this.game.isGameOver) return;
        actionDown();
      }, touchOpts);

      if (actionUp) {
        button.addEventListener('touchend', (e) => {
          e.preventDefault();
          actionUp();
        }, touchOpts);
        button.addEventListener('touchcancel', (e) => {
          e.preventDefault();
          actionUp();
        }, touchOpts);
      }

      // Fallback click for desktop testing of mobile UI
      button.addEventListener('click', (e) => {
        e.preventDefault();
        if (this.game.isPaused || this.game.isGameOver) return;
        actionDown();
        if (actionUp) actionUp();
      });
    };

    // Bind touch elements to actions
    bindTouch('btn-left', () => this.game.moveLeft());
    bindTouch('btn-right', () => this.game.moveRight());
    bindTouch('btn-rotate', () => this.game.rotate());
    bindTouch('btn-down', () => this.game.startSoftDrop(), () => this.game.stopSoftDrop());
    bindTouch('btn-drop', () => this.game.hardDrop());
  }
}
