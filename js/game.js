/**
 * Tetris Core Game Logic and State Controller.
 * Handles the game loop, collisions, levels, scoring, and score submissions.
 */

// Tetromino matrices (0 = empty, ID = color map)
const TETROMINOES = {
  1: { // I
    matrix: [
      [0, 0, 0, 0],
      [1, 1, 1, 1],
      [0, 0, 0, 0],
      [0, 0, 0, 0]
    ]
  },
  2: { // J
    matrix: [
      [2, 0, 0],
      [2, 2, 2],
      [0, 0, 0]
    ]
  },
  3: { // L
    matrix: [
      [0, 0, 3],
      [3, 3, 3],
      [0, 0, 0]
    ]
  },
  4: { // O
    matrix: [
      [4, 4],
      [4, 4]
    ]
  },
  5: { // S
    matrix: [
      [0, 5, 5],
      [5, 5, 0],
      [0, 0, 0]
    ]
  },
  6: { // T
    matrix: [
      [0, 6, 0],
      [6, 6, 6],
      [0, 0, 0]
    ]
  },
  7: { // Z
    matrix: [
      [7, 7, 0],
      [0, 7, 7],
      [0, 0, 0]
    ]
  }
};

class TetrisGame {
  constructor() {
    this.board = Array.from({ length: 20 }, () => Array(10).fill(0));

    this.score = 0;
    this.level = 1;
    this.lines = 0;

    this.isPaused = false;
    this.isGameOver = false;
    this.isTitleScreen = true;
    this.isLineClearingAnimation = false;

    this.currentPiece = null;
    this.nextPiece = null;
    this.bag = [];

    // Fallback URL for Flask score tracker
    this.backendUrl = window.location.origin.includes('5000')
      ? '/api/scores'
      : 'http://localhost:5000/api/scores';

    this.highScores = [];

    // Speed variables
    this.dropInterval = 1000; // ms
    this.lastTime = 0;
    this.dropCounter = 0;

    this.ghostY = 0;
    this.softDropActive = false;

    // For line clear animation delay
    this.clearingLines = [];
    this.clearTimer = 0;
    this.clearDuration = 250; // ms

    this.renderer = new GameRenderer('game-canvas', 'next-canvas');
    this.controls = new GameControls(this);
  }

  init() {
    this.controls.init();
    this.loadHighScores();
    this.resetStats();

    // Visual start menu setup
    document.getElementById('start-screen').classList.add('active');

    // Animation frame hook
    requestAnimationFrame((time) => this.update(time));
  }

  // Load scores: try Flask API, fallback to localStorage
  async loadHighScores() {
    try {
      const response = await fetch(this.backendUrl);
      if (response.ok) {
        this.highScores = await response.json();
        this.updateLeaderboardUI();
        return;
      }
    } catch (err) {
      console.warn("Backend scores unavailable. Falling back to local storage.", err);
    }

    // Local storage fallback
    const local = localStorage.getItem('tetris_high_scores');
    this.highScores = local ? JSON.parse(local) : [
      { name: "NEON", score: 5000 },
      { name: "RETRO", score: 3000 },
      { name: "CYBER", score: 1000 }
    ];
    this.updateLeaderboardUI();
  }

  async saveHighScore(name) {
    const entry = { name: name.substring(0, 8).toUpperCase(), score: this.score };

    try {
      const response = await fetch(this.backendUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(entry)
      });
      if (response.ok) {
        this.highScores = await response.json();
        this.updateLeaderboardUI();
        return;
      }
    } catch (err) {
      console.warn("Could not save to backend. Storing in local storage.", err);
    }

    // Local storage save fallback
    this.highScores.push(entry);
    this.highScores.sort((a, b) => b.score - a.score);
    this.highScores = this.highScores.slice(0, 5); // Keep top 5
    localStorage.setItem('tetris_high_scores', JSON.stringify(this.highScores));
    this.updateLeaderboardUI();
  }

  updateLeaderboardUI() {
    const list = document.getElementById('leaderboard-list');
    if (!list) return;

    list.innerHTML = '';
    this.highScores.forEach((entry, idx) => {
      const li = document.createElement('li');
      li.className = 'leaderboard-item';
      li.innerHTML = `
        <span class="leaderboard-name">${idx + 1}. ${entry.name}</span>
        <span class="leaderboard-score">${entry.score}</span>
      `;
      list.appendChild(li);
    });
  }

  resetStats() {
    this.board = Array.from({ length: 20 }, () => Array(10).fill(0));
    this.score = 0;
    this.level = 1;
    this.lines = 0;
    this.isGameOver = false;
    this.isPaused = false;
    this.isTitleScreen = false;
    this.dropInterval = 1000;
    this.bag = [];
    this.currentPiece = null;
    this.nextPiece = null;

    this.updateUI();
  }

  updateUI() {
    document.getElementById('score-value').innerText = this.score;
    document.getElementById('level-value').innerText = this.level;
    document.getElementById('lines-value').innerText = this.lines;
  }

  start() {
    audio.init();
    this.resetStats();

    // Hide screens
    document.getElementById('start-screen').classList.remove('active');
    document.getElementById('gameover-screen').classList.remove('active');
    document.getElementById('pause-screen').classList.remove('active');
    document.getElementById('game-canvas').classList.add('playing');

    this.spawnPiece();
  }

  restart() {
    this.start();
  }

  togglePause() {
    if (this.isGameOver || this.isTitleScreen) return;

    this.isPaused = !this.isPaused;
    const pauseScreen = document.getElementById('pause-screen');
    const playBtn = document.getElementById('btn-pause-toggle');

    if (this.isPaused) {
      pauseScreen.classList.add('active');
      if (playBtn) playBtn.innerText = 'UNPAUSE';
    } else {
      pauseScreen.classList.remove('active');
      if (playBtn) playBtn.innerText = 'PAUSE';
    }
  }

  // Random 7-Bag Generation
  generateBag() {
    const pieces = [1, 2, 3, 4, 5, 6, 7];
    // Fisher-Yates shuffle
    for (let i = pieces.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pieces[i], pieces[j]] = [pieces[j], pieces[i]];
    }
    return pieces;
  }

  spawnPiece() {
    if (this.bag.length === 0) {
      this.bag = this.generateBag();
    }

    if (!this.nextPiece) {
      const id = this.bag.pop();
      this.nextPiece = {
        id: id,
        matrix: JSON.parse(JSON.stringify(TETROMINOES[id].matrix)),
      };

      if (this.bag.length === 0) {
        this.bag = this.generateBag();
      }
    }

    this.currentPiece = this.nextPiece;
    // Set starting position (centered top)
    this.currentPiece.x = Math.floor((10 - this.currentPiece.matrix[0].length) / 2);
    this.currentPiece.y = 0;

    // Draw new next piece
    const nextId = this.bag.pop();
    this.nextPiece = {
      id: nextId,
      matrix: JSON.parse(JSON.stringify(TETROMINOES[nextId].matrix)),
    };

    this.renderer.renderNext(this.nextPiece);
    this.updateGhostY();

    // Check collision at spawn (Game Over)
    if (this.checkCollision(this.currentPiece.x, this.currentPiece.y, this.currentPiece.matrix)) {
      this.gameOver();
    }
  }

  gameOver() {
    this.isGameOver = true;
    document.getElementById('gameover-screen').classList.add('active');
    document.getElementById('gameover-score').innerText = this.score;
    document.getElementById('game-canvas').classList.remove('playing');
    audio.playGameOver();
  }

  // Submit high score button trigger
  submitScore() {
    const input = document.getElementById('username');
    const name = input ? input.value : 'ANON';
    this.saveHighScore(name);

    // Clear and hide submission
    if (input) input.value = '';
    document.getElementById('gameover-screen').classList.remove('active');
    document.getElementById('start-screen').classList.add('active');
    this.isTitleScreen = true;
  }

  checkCollision(x, y, matrix) {
    for (let r = 0; r < matrix.length; r++) {
      for (let c = 0; c < matrix[r].length; c++) {
        if (matrix[r][c] > 0) {
          const boardX = x + c;
          const boardY = y + r;

          // Boundaries check
          if (boardX < 0 || boardX >= 10 || boardY >= 20) {
            return true;
          }

          // Board pieces check
          if (boardY >= 0 && this.board[boardY][boardX] > 0) {
            return true;
          }
        }
      }
    }
    return false;
  }

  moveLeft() {
    if (!this.currentPiece || this.isPaused || this.isGameOver || this.isLineClearingAnimation) return;
    if (!this.checkCollision(this.currentPiece.x - 1, this.currentPiece.y, this.currentPiece.matrix)) {
      this.currentPiece.x--;
      this.updateGhostY();
      audio.playMove();
    }
  }

  moveRight() {
    if (!this.currentPiece || this.isPaused || this.isGameOver || this.isLineClearingAnimation) return;
    if (!this.checkCollision(this.currentPiece.x + 1, this.currentPiece.y, this.currentPiece.matrix)) {
      this.currentPiece.x++;
      this.updateGhostY();
      audio.playMove();
    }
  }

  rotate() {
    if (!this.currentPiece || this.isPaused || this.isGameOver || this.isLineClearingAnimation) return;

    const matrix = this.currentPiece.matrix;
    const n = matrix.length;
    // Transpose and reverse rows (clockwise rotation)
    const rotated = Array.from({ length: n }, () => Array(n).fill(0));
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        rotated[c][n - 1 - r] = matrix[r][c];
      }
    }

    // Basic Wall Kick kick offsets to try in sequence
    const kicks = [0, -1, 1, -2, 2];
    for (let kick of kicks) {
      if (!this.checkCollision(this.currentPiece.x + kick, this.currentPiece.y, rotated)) {
        this.currentPiece.x += kick;
        this.currentPiece.matrix = rotated;
        this.updateGhostY();
        audio.playRotate();
        return;
      }
    }
  }

  // Slide projections
  updateGhostY() {
    if (!this.currentPiece) return;
    let y = this.currentPiece.y;
    while (!this.checkCollision(this.currentPiece.x, y + 1, this.currentPiece.matrix)) {
      y++;
    }
    this.ghostY = y;
  }

  startSoftDrop() {
    this.softDropActive = true;
  }

  stopSoftDrop() {
    this.softDropActive = false;
  }

  hardDrop() {
    if (!this.currentPiece || this.isPaused || this.isGameOver || this.isLineClearingAnimation) return;

    // Add soft-drop style points for height dropped
    const dropDist = this.ghostY - this.currentPiece.y;
    this.score += dropDist * 2;

    this.currentPiece.y = this.ghostY;
    audio.playDrop();
    this.lockPiece();
  }

  lockPiece() {
    const piece = this.currentPiece.matrix;
    for (let r = 0; r < piece.length; r++) {
      for (let c = 0; c < piece[r].length; c++) {
        if (piece[r][c] > 0) {
          const boardY = this.currentPiece.y + r;
          const boardX = this.currentPiece.x + c;
          if (boardY >= 0) {
            this.board[boardY][boardX] = this.currentPiece.id;
          }
        }
      }
    }

    this.checkLines();
    if (!this.isLineClearingAnimation) {
      this.spawnPiece();
    }
  }

  checkLines() {
    this.clearingLines = [];
    for (let r = 19; r >= 0; r--) {
      if (this.board[r].every(val => val > 0)) {
        this.clearingLines.push(r);
      }
    }

    if (this.clearingLines.length > 0) {
      this.isLineClearingAnimation = true;
      this.clearTimer = 0;
      this.renderer.createLineClearParticles(this.clearingLines);
      audio.playLineClear();
    }
  }

  processLineClears() {
    // Remove lines and pull down remaining
    this.clearingLines.sort((a, b) => a - b).forEach(row => {
      this.board.splice(row, 1);
      this.board.unshift(Array(10).fill(0));
    });

    // Score calculation (NES style scaling with level)
    const lineCount = this.clearingLines.length;
    const baseScores = { 1: 100, 2: 300, 3: 500, 4: 800 };
    const scoreGain = (baseScores[lineCount] || 0) * this.level;
    this.score += scoreGain;

    this.lines += lineCount;

    // Check level progression (every 10 lines)
    const nextLevel = Math.floor(this.lines / 10) + 1;
    if (nextLevel > this.level) {
      this.level = nextLevel;
      audio.playLevelUp();
    }

    // Speed calculation
    this.dropInterval = Math.max(1000 - (this.level - 1) * 90, 80);

    this.updateUI();
    this.clearingLines = [];
    this.isLineClearingAnimation = false;
    this.spawnPiece();
  }

  // Frame tick engine
  update(time = 0) {
    const deltaTime = time - this.lastTime;
    this.lastTime = time;

    if (!this.isPaused && !this.isGameOver && !this.isTitleScreen) {
      if (this.isLineClearingAnimation) {
        this.clearTimer += deltaTime;
        if (this.clearTimer >= this.clearDuration) {
          this.processLineClears();
        }
      } else {
        // Speed up drop interval if soft drop is held down
        const currentInterval = this.softDropActive ? 50 : this.dropInterval;
        this.dropCounter += deltaTime;

        if (this.dropCounter >= currentInterval) {
          this.dropCounter = 0;
          this.tick();
        }
      }
    }

    // Perform rendering passes
    const progressRatio = this.isLineClearingAnimation ? (this.clearTimer / this.clearDuration) : 0;
    this.renderer.render(this.board, this.currentPiece, this.ghostY, this.clearingLines, progressRatio);

    requestAnimationFrame((t) => this.update(t));
  }

  tick() {
    if (!this.checkCollision(this.currentPiece.x, this.currentPiece.y + 1, this.currentPiece.matrix)) {
      this.currentPiece.y++;
      if (this.softDropActive) {
        this.score += 1;
        this.updateUI();
      }
    } else {
      this.lockPiece();
    }
  }
}

// Global hook
window.addEventListener('DOMContentLoaded', () => {
  const game = new TetrisGame();
  window.gameInstance = game; // Exposed hook for mobile control button binds
  game.init();
});
