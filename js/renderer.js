/**
 * Renderer engine using HTML5 Canvas.
 * Handles game state visual display, glow effects, block drawings, and particle effects.
 */

class GameRenderer {
  constructor(canvasId, nextCanvasId) {
    this.canvas = document.getElementById(canvasId);
    this.ctx = this.canvas.getContext('2d');

    this.nextCanvas = document.getElementById(nextCanvasId);
    this.nextCtx = this.nextCanvas.getContext('2d');

    // Scale properties
    this.cols = 10;
    this.rows = 20;
    this.blockSize = 30; // 300x600 size

    this.canvas.width = this.cols * this.blockSize;
    this.canvas.height = this.rows * this.blockSize;

    this.nextCanvas.width = 4 * 25;
    this.nextCanvas.height = 4 * 25;

    // Theme Colors
    this.colors = {
      1: '#00f0ff', // I (Cyan)
      2: '#0050ff', // J (Blue)
      3: '#ff9d00', // L (Orange)
      4: '#ffdd00', // O (Yellow)
      5: '#00ff66', // S (Green)
      6: '#b000ff', // T (Purple)
      7: '#ff0055'  // Z (Red)
    };

    // Particle System
    this.particles = [];
  }

  // Draw block helper with round edges and subtle bevel
  drawBlock(ctx, x, y, size, typeId, isGhost = false, glow = false) {
    const color = this.colors[typeId];
    if (!color) return;

    ctx.save();

    if (isGhost) {
      // Semi-transparent border outline for projection
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.globalAlpha = 0.4;
      ctx.strokeRect(x * size + 2, y * size + 2, size - 4, size - 4);
    } else {
      ctx.fillStyle = color;

      // Neon Glow styling
      if (glow) {
        ctx.shadowColor = color;
        ctx.shadowBlur = 12;
      }

      // Draw rounded rectangle
      const radius = 4;
      ctx.beginPath();
      ctx.roundRect(x * size + 1.5, y * size + 1.5, size - 3, size - 3, radius);
      ctx.fill();

      // Subtle gloss effect (inner highlight)
      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.beginPath();
      ctx.roundRect(x * size + 3, y * size + 3, size - 6, (size - 6) / 3, 2);
      ctx.fill();
    }

    ctx.restore();
  }

  // Draw background grid lines with slight cyberpunk glow
  drawGrid() {
    this.ctx.strokeStyle = '#111124';
    this.ctx.lineWidth = 1;

    for (let c = 0; c <= this.cols; c++) {
      this.ctx.beginPath();
      this.ctx.moveTo(c * this.blockSize, 0);
      this.ctx.lineTo(c * this.blockSize, this.canvas.height);
      this.ctx.stroke();
    }
    for (let r = 0; r <= this.rows; r++) {
      this.ctx.beginPath();
      this.ctx.moveTo(0, r * this.blockSize);
      this.ctx.lineTo(this.canvas.width, r * this.blockSize);
      this.ctx.stroke();
    }
  }

  // Render the entire game screen
  render(board, currentPiece, ghostY, linesClearing = [], progressRatio = 0) {
    // Clear screen
    this.ctx.fillStyle = '#05050c';
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    // Draw Cyber-Grid Background
    this.drawGrid();

    // Draw Board blocks
    for (let r = 0; r < this.rows; r++) {
      if (linesClearing.includes(r)) {
        // Line clearing animation: Flash white/gold
        this.ctx.fillStyle = `rgba(255, 255, 255, ${0.4 + 0.6 * Math.sin(progressRatio * Math.PI)})`;
        this.ctx.fillRect(0, r * this.blockSize, this.canvas.width, this.blockSize);

        // Add neon overlay
        this.ctx.fillStyle = `rgba(0, 240, 255, ${0.2 * (1 - progressRatio)})`;
        this.ctx.fillRect(0, r * this.blockSize, this.canvas.width, this.blockSize);
        continue;
      }
      for (let c = 0; c < this.cols; c++) {
        if (board[r][c] > 0) {
          this.drawBlock(this.ctx, c, r, this.blockSize, board[r][c], false, false);
        }
      }
    }

    // Draw Ghost Piece projection
    if (currentPiece && !this.isGameOver) {
      const piece = currentPiece.matrix;
      for (let r = 0; r < piece.length; r++) {
        for (let c = 0; c < piece[r].length; c++) {
          if (piece[r][c] > 0) {
            this.drawBlock(this.ctx, currentPiece.x + c, ghostY + r, this.blockSize, currentPiece.id, true);
          }
        }
      }
    }

    // Draw Active Piece
    if (currentPiece) {
      const piece = currentPiece.matrix;
      for (let r = 0; r < piece.length; r++) {
        for (let c = 0; c < piece[r].length; c++) {
          if (piece[r][c] > 0) {
            this.drawBlock(this.ctx, currentPiece.x + c, currentPiece.y + r, this.blockSize, currentPiece.id, false, true);
          }
        }
      }
    }

    // Update and Draw Particles
    this.updateAndDrawParticles();
  }

  // Draw the Next Piece preview box
  renderNext(nextPiece) {
    this.nextCtx.fillStyle = '#05050c';
    this.nextCtx.fillRect(0, 0, this.nextCanvas.width, this.nextCanvas.height);

    if (!nextPiece) return;

    const piece = nextPiece.matrix;
    const size = 20; // smaller blocks for preview

    // Offset calculation to center piece in the 4x4 preview window
    const pCols = piece[0].length;
    const pRows = piece.length;
    const xOffset = (4 - pCols) / 2;
    const yOffset = (4 - pRows) / 2;

    for (let r = 0; r < pRows; r++) {
      for (let c = 0; c < pCols; c++) {
        if (piece[r][c] > 0) {
          this.drawBlock(this.nextCtx, xOffset + c, yOffset + r, size, nextPiece.id, false, true);
        }
      }
    }
  }

  // Create particle burst on line clears
  createLineClearParticles(lines) {
    lines.forEach((row) => {
      // Spawn particles along the row
      for (let c = 0; c < this.cols; c++) {
        const xPos = c * this.blockSize + this.blockSize / 2;
        const yPos = row * this.blockSize + this.blockSize / 2;

        // 5-7 particles per block
        const particleCount = 5 + Math.floor(Math.random() * 4);
        for (let i = 0; i < particleCount; i++) {
          this.particles.push({
            x: xPos,
            y: yPos,
            vx: (Math.random() - 0.5) * 8, // horizontal blast
            vy: (Math.random() - 0.8) * 8, // vertical upward pop
            color: '#00f0ff', // Spark cyan
            size: 2 + Math.random() * 3,
            alpha: 1.0,
            decay: 0.02 + Math.random() * 0.03,
            gravity: 0.15
          });
        }
      }
    });
  }

  // Particle management
  updateAndDrawParticles() {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.gravity; // Gravity pull down
      p.alpha -= p.decay;

      if (p.alpha <= 0) {
        this.particles.splice(i, 1);
        continue;
      }

      this.ctx.save();
      this.ctx.globalAlpha = p.alpha;
      this.ctx.fillStyle = p.color;
      this.ctx.shadowColor = p.color;
      this.ctx.shadowBlur = 6;

      this.ctx.beginPath();
      this.ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.restore();
    }
  }
}
