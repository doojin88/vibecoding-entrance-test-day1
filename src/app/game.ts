// Game constants
export const GAME_CONFIG = {
  WIDTH: 500,
  HEIGHT: 800,
  TIME_LIMIT: 30, // 30 seconds
  PLAYER_SPEED: 5,
  ENEMY_SPAWN_INTERVAL: 1000, // 1 second
  ENEMY_MIN_SPEED: 2,
  ENEMY_MAX_SPEED: 4,
} as const;

// Game state types
export type GameState = 'playing' | 'gameOver';

export interface GameData {
  state: GameState;
  score: number;
  timeLeft: number;
  startTime: number;
}

// Input state
export interface InputState {
  leftPressed: boolean;
  rightPressed: boolean;
}

// Player interface
export interface Player {
  x: number;
  y: number;
  width: number;
  height: number;
  speed: number;
}

// Enemy interface
export interface Enemy {
  x: number;
  y: number;
  width: number;
  height: number;
  speed: number;
}

// Game class - Main controller
export class Game {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private gameData: GameData;
  private player: Player;
  private enemies: Enemy[] = [];
  private inputState: InputState;
  private enemySpawnInterval: NodeJS.Timeout | null = null;
  private gameLoopId: number | null = null;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not get 2D context');
    this.ctx = ctx;

    // Initialize game data
    this.gameData = {
      state: 'playing',
      score: 0,
      timeLeft: GAME_CONFIG.TIME_LIMIT,
      startTime: Date.now(),
    };

    // Initialize player
    this.player = {
      x: GAME_CONFIG.WIDTH / 2 - 25,
      y: GAME_CONFIG.HEIGHT - 100,
      width: 50,
      height: 50,
      speed: GAME_CONFIG.PLAYER_SPEED,
    };

    // Initialize input state
    this.inputState = {
      leftPressed: false,
      rightPressed: false,
    };

    this.setupEventListeners();
    this.startGame();
  }

  private setupEventListeners(): void {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') this.inputState.leftPressed = true;
      if (e.key === 'ArrowRight') this.inputState.rightPressed = true;
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') this.inputState.leftPressed = false;
      if (e.key === 'ArrowRight') this.inputState.rightPressed = false;
    };

    // Touch controls for mobile
    const handleTouchStart = (e: TouchEvent) => {
      e.preventDefault();
      const touch = e.touches[0];
      const rect = this.canvas.getBoundingClientRect();
      const touchX = touch.clientX - rect.left;
      const centerX = GAME_CONFIG.WIDTH / 2;
      
      if (touchX < centerX) {
        this.inputState.leftPressed = true;
      } else {
        this.inputState.rightPressed = true;
      }
    };

    const handleTouchEnd = (e: TouchEvent) => {
      e.preventDefault();
      this.inputState.leftPressed = false;
      this.inputState.rightPressed = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    this.canvas.addEventListener('touchstart', handleTouchStart, { passive: false });
    this.canvas.addEventListener('touchend', handleTouchEnd, { passive: false });

    // Store cleanup function
    this.cleanup = () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      this.canvas.removeEventListener('touchstart', handleTouchStart);
      this.canvas.removeEventListener('touchend', handleTouchEnd);
    };
  }

  private startGame(): void {
    this.gameData.startTime = Date.now();
    this.spawnEnemies();
    this.gameLoop();
  }

  private spawnEnemies(): void {
    this.enemySpawnInterval = setInterval(() => {
      if (this.gameData.state !== 'playing') return;

      this.enemies.push({
        x: Math.random() * (GAME_CONFIG.WIDTH - 40),
        y: -40,
        width: 40,
        height: 40,
        speed: GAME_CONFIG.ENEMY_MIN_SPEED + Math.random() * (GAME_CONFIG.ENEMY_MAX_SPEED - GAME_CONFIG.ENEMY_MIN_SPEED),
      });
    }, GAME_CONFIG.ENEMY_SPAWN_INTERVAL);
  }

  private updatePlayer(): void {
    if (this.gameData.state !== 'playing') return;

    if (this.inputState.leftPressed && this.player.x > 0) {
      this.player.x -= this.player.speed;
    }
    if (this.inputState.rightPressed && this.player.x < GAME_CONFIG.WIDTH - this.player.width) {
      this.player.x += this.player.speed;
    }
  }

  private updateEnemies(): void {
    if (this.gameData.state !== 'playing') return;

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const enemy = this.enemies[i];
      enemy.y += enemy.speed;

      // Remove enemies that are off screen and add score
      if (enemy.y > GAME_CONFIG.HEIGHT) {
        this.enemies.splice(i, 1);
        this.gameData.score++;
      }
    }
  }

  private checkCollisions(): void {
    if (this.gameData.state !== 'playing') return;

    for (const enemy of this.enemies) {
      if (
        this.player.x < enemy.x + enemy.width &&
        this.player.x + this.player.width > enemy.x &&
        this.player.y < enemy.y + enemy.height &&
        this.player.y + this.player.height > enemy.y
      ) {
        this.gameData.state = 'gameOver';
        this.stopGame();
      }
    }
  }

  private updateTime(): void {
    if (this.gameData.state !== 'playing') return;

    const elapsed = (Date.now() - this.gameData.startTime) / 1000;
    this.gameData.timeLeft = Math.max(0, GAME_CONFIG.TIME_LIMIT - elapsed);

    if (this.gameData.timeLeft <= 0) {
      this.gameData.state = 'gameOver';
      this.stopGame();
    }
  }

  private render(): void {
    // Clear canvas
    this.ctx.fillStyle = '#87CEEB'; // Sky blue background
    this.ctx.fillRect(0, 0, GAME_CONFIG.WIDTH, GAME_CONFIG.HEIGHT);

    if (this.gameData.state === 'playing') {
      this.renderPlayer();
      this.renderEnemies();
      this.renderUI();
    } else {
      this.renderGameOver();
    }
  }

  private renderPlayer(): void {
    // Draw player (Luffy)
    this.ctx.fillStyle = '#FF6B6B';
    this.ctx.fillRect(this.player.x, this.player.y, this.player.width, this.player.height);
    this.ctx.fillStyle = '#000';
    this.ctx.font = '12px Arial';
    this.ctx.fillText('Luffy', this.player.x + 10, this.player.y + 30);
  }

  private renderEnemies(): void {
    // Draw enemies (Akainu)
    this.ctx.fillStyle = '#FF4500';
    this.enemies.forEach(enemy => {
      this.ctx.fillRect(enemy.x, enemy.y, enemy.width, enemy.height);
      this.ctx.fillStyle = '#000';
      this.ctx.font = '10px Arial';
      this.ctx.fillText('Akainu', enemy.x + 5, enemy.y + 25);
      this.ctx.fillStyle = '#FF4500';
    });
  }

  private renderUI(): void {
    this.ctx.fillStyle = '#000';
    this.ctx.font = '20px Arial';
    this.ctx.fillText(`Score: ${this.gameData.score}`, 10, 30);
    this.ctx.fillText(`Time: ${Math.ceil(this.gameData.timeLeft)}`, 10, 60);
  }

  private renderGameOver(): void {
    this.ctx.fillStyle = '#000';
    this.ctx.font = '30px Arial';
    this.ctx.textAlign = 'center';
    this.ctx.fillText('Game Over!', GAME_CONFIG.WIDTH / 2, GAME_CONFIG.HEIGHT / 2 - 50);
    this.ctx.font = '20px Arial';
    this.ctx.fillText(`Final Score: ${this.gameData.score}`, GAME_CONFIG.WIDTH / 2, GAME_CONFIG.HEIGHT / 2);
    this.ctx.font = '16px Arial';
    this.ctx.fillText('Refresh to play again', GAME_CONFIG.WIDTH / 2, GAME_CONFIG.HEIGHT / 2 + 50);
    this.ctx.textAlign = 'left';
  }

  private gameLoop(): void {
    this.updatePlayer();
    this.updateEnemies();
    this.checkCollisions();
    this.updateTime();
    this.render();

    if (this.gameData.state === 'playing') {
      this.gameLoopId = requestAnimationFrame(() => this.gameLoop());
    }
  }

  private stopGame(): void {
    if (this.enemySpawnInterval) {
      clearInterval(this.enemySpawnInterval);
      this.enemySpawnInterval = null;
    }
    if (this.gameLoopId) {
      cancelAnimationFrame(this.gameLoopId);
      this.gameLoopId = null;
    }
  }

  private cleanup: (() => void) | null = null;

  public destroy(): void {
    this.stopGame();
    if (this.cleanup) {
      this.cleanup();
    }
  }

  public getGameData(): GameData {
    return { ...this.gameData };
  }
}
