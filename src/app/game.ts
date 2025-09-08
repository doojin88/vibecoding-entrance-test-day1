// Game constants
export const GAME_CONFIG = {
  WIDTH: 500,
  HEIGHT: 800,
  TIME_LIMIT: 30, // 30 seconds
  PLAYER_SPEED: 5,
  ENEMY_SPAWN_INTERVAL: 1000, // 1 second
  ENEMY_MIN_SPEED: 2,
  ENEMY_MAX_SPEED: 4,
  LEVEL_SPEED_INCREASE: 0.5, // Speed increase per level
  SCORE_PER_LEVEL: 10, // Score needed to advance to next level
} as const;

// Game state types
export type GameState = 'playing' | 'gameOver';

export interface GameData {
  state: GameState;
  score: number;
  timeLeft: number;
  startTime: number;
  currentLevel: number;
  nextLevel: number;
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
  private luffyImage: HTMLImageElement | null = null;
  private akainuImage: HTMLImageElement | null = null;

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
      currentLevel: 1,
      nextLevel: 2,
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
    this.loadImages();
  }

  private loadImages(): void {
    // Load Luffy image
    this.luffyImage = new Image();
    this.luffyImage.onload = () => {
      // Start game after images are loaded
      this.startGame();
    };
    this.luffyImage.onerror = () => {
      console.warn('Failed to load Luffy image, using fallback');
      this.startGame();
    };
    this.luffyImage.src = '/luffy.png';

    // Load Akainu image
    this.akainuImage = new Image();
    this.akainuImage.onload = () => {
      // Images will be ready when needed
    };
    this.akainuImage.onerror = () => {
      console.warn('Failed to load Akainu image, using fallback');
    };
    this.akainuImage.src = '/akainu.png';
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

    // Handle mouse clicks for restart button
    const handleMouseClick = (e: MouseEvent) => {
      if (this.gameData.state === 'gameOver') {
        const rect = this.canvas.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;
        
        // Check if click is on restart button
        const buttonWidth = 150;
        const buttonHeight = 40;
        const buttonX = GAME_CONFIG.WIDTH / 2 - buttonWidth / 2;
        const buttonY = GAME_CONFIG.HEIGHT / 2 + 20;
        
        if (mouseX >= buttonX && mouseX <= buttonX + buttonWidth &&
            mouseY >= buttonY && mouseY <= buttonY + buttonHeight) {
          this.restart();
        }
      }
    };

    // Handle touch clicks for restart button
    const handleTouchClick = (e: TouchEvent) => {
      if (this.gameData.state === 'gameOver') {
        e.preventDefault();
        const touch = e.touches[0];
        const rect = this.canvas.getBoundingClientRect();
        const touchX = touch.clientX - rect.left;
        const touchY = touch.clientY - rect.top;
        
        // Check if touch is on restart button
        const buttonWidth = 150;
        const buttonHeight = 40;
        const buttonX = GAME_CONFIG.WIDTH / 2 - buttonWidth / 2;
        const buttonY = GAME_CONFIG.HEIGHT / 2 + 20;
        
        if (touchX >= buttonX && touchX <= buttonX + buttonWidth &&
            touchY >= buttonY && touchY <= buttonY + buttonHeight) {
          this.restart();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    this.canvas.addEventListener('touchstart', handleTouchStart, { passive: false });
    this.canvas.addEventListener('touchend', handleTouchEnd, { passive: false });
    this.canvas.addEventListener('click', handleMouseClick);
    this.canvas.addEventListener('touchstart', handleTouchClick, { passive: false });

    // Store cleanup function
    this.cleanup = () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      this.canvas.removeEventListener('touchstart', handleTouchStart);
      this.canvas.removeEventListener('touchend', handleTouchEnd);
      this.canvas.removeEventListener('click', handleMouseClick);
      this.canvas.removeEventListener('touchstart', handleTouchClick);
    };
  }

  private startGame(): void {
    this.gameData.startTime = Date.now();
    this.spawnEnemies();
    this.gameLoop();
  }

  private getLevelSpeedMultiplier(): number {
    return 1 + ((this.gameData.currentLevel - 1) * GAME_CONFIG.LEVEL_SPEED_INCREASE);
  }

  private updateLevel(): void {
    const newLevel = Math.floor(this.gameData.score / GAME_CONFIG.SCORE_PER_LEVEL) + 1;
    if (newLevel > this.gameData.currentLevel) {
      this.gameData.currentLevel = newLevel;
      this.gameData.nextLevel = newLevel + 1;
    }
  }

  private spawnEnemies(): void {
    this.enemySpawnInterval = setInterval(() => {
      if (this.gameData.state !== 'playing') return;

      const levelSpeedMultiplier = this.getLevelSpeedMultiplier();
      const baseSpeed = GAME_CONFIG.ENEMY_MIN_SPEED + Math.random() * (GAME_CONFIG.ENEMY_MAX_SPEED - GAME_CONFIG.ENEMY_MIN_SPEED);
      const adjustedSpeed = baseSpeed * levelSpeedMultiplier;

      this.enemies.push({
        x: Math.random() * (GAME_CONFIG.WIDTH - 40),
        y: -40,
        width: 40,
        height: 40,
        speed: adjustedSpeed,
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
        this.updateLevel(); // Check for level up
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
    if (this.luffyImage && this.luffyImage.complete) {
      // Draw Luffy image
      this.ctx.drawImage(
        this.luffyImage,
        this.player.x,
        this.player.y,
        this.player.width,
        this.player.height
      );
    } else {
      // Fallback: Draw rectangle if image not loaded
      this.ctx.fillStyle = '#FF6B6B';
      this.ctx.fillRect(this.player.x, this.player.y, this.player.width, this.player.height);
      this.ctx.fillStyle = '#000';
      this.ctx.font = '12px Arial';
      this.ctx.fillText('Luffy', this.player.x + 10, this.player.y + 30);
    }
  }

  private renderEnemies(): void {
    // Draw enemies (Akainu)
    this.enemies.forEach(enemy => {
      if (this.akainuImage && this.akainuImage.complete) {
        // Draw Akainu image
        this.ctx.drawImage(
          this.akainuImage,
          enemy.x,
          enemy.y,
          enemy.width,
          enemy.height
        );
      } else {
        // Fallback: Draw rectangle if image not loaded
        this.ctx.fillStyle = '#FF4500';
        this.ctx.fillRect(enemy.x, enemy.y, enemy.width, enemy.height);
        this.ctx.fillStyle = '#000';
        this.ctx.font = '10px Arial';
        this.ctx.fillText('Akainu', enemy.x + 5, enemy.y + 25);
      }
    });
  }

  private renderUI(): void {
    this.ctx.fillStyle = '#000';
    this.ctx.font = '20px Arial';
    this.ctx.fillText(`Score: ${this.gameData.score}`, 10, 30);
    this.ctx.fillText(`Time: ${Math.ceil(this.gameData.timeLeft)}`, 10, 60);
    this.ctx.fillText(`Level: ${this.gameData.currentLevel}`, 10, 90);
    
    // Show level speed multiplier
    const levelSpeedMultiplier = this.getLevelSpeedMultiplier();
    this.ctx.font = '16px Arial';
    this.ctx.fillText(`Speed: ${levelSpeedMultiplier.toFixed(1)}x`, 10, 120);
    
    // Show level progress
    const currentLevelScore = this.gameData.score % GAME_CONFIG.SCORE_PER_LEVEL;
    const progressToNext = currentLevelScore / GAME_CONFIG.SCORE_PER_LEVEL;
    this.ctx.fillText(`Next Level: ${Math.ceil(progressToNext * 100)}%`, 10, 150);
  }

  private renderGameOver(): void {
    this.ctx.fillStyle = '#000';
    this.ctx.font = '30px Arial';
    this.ctx.textAlign = 'center';
    this.ctx.fillText('Game Over!', GAME_CONFIG.WIDTH / 2, GAME_CONFIG.HEIGHT / 2 - 120);
    
    this.ctx.font = '20px Arial';
    this.ctx.fillText(`Final Score: ${this.gameData.score}`, GAME_CONFIG.WIDTH / 2, GAME_CONFIG.HEIGHT / 2 - 80);
    this.ctx.fillText(`Time Survived: ${GAME_CONFIG.TIME_LIMIT - Math.ceil(this.gameData.timeLeft)}s`, GAME_CONFIG.WIDTH / 2, GAME_CONFIG.HEIGHT / 2 - 50);
    this.ctx.fillText(`Current Level: ${this.gameData.currentLevel}`, GAME_CONFIG.WIDTH / 2, GAME_CONFIG.HEIGHT / 2 - 20);
    this.ctx.fillText(`Next Level: ${this.gameData.nextLevel}`, GAME_CONFIG.WIDTH / 2, GAME_CONFIG.HEIGHT / 2 + 10);
    
    // Draw restart button
    const buttonWidth = 150;
    const buttonHeight = 40;
    const buttonX = GAME_CONFIG.WIDTH / 2 - buttonWidth / 2;
    const buttonY = GAME_CONFIG.HEIGHT / 2 + 50;
    
    // Button background
    this.ctx.fillStyle = '#4CAF50';
    this.ctx.fillRect(buttonX, buttonY, buttonWidth, buttonHeight);
    
    // Button border
    this.ctx.strokeStyle = '#2E7D32';
    this.ctx.lineWidth = 2;
    this.ctx.strokeRect(buttonX, buttonY, buttonWidth, buttonHeight);
    
    // Button text
    this.ctx.fillStyle = '#FFF';
    this.ctx.font = '16px Arial';
    this.ctx.fillText('Restart Game', GAME_CONFIG.WIDTH / 2, buttonY + 25);
    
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

  public restart(): void {
    // Stop current game
    this.stopGame();
    
    // Reset game data
    this.gameData = {
      state: 'playing',
      score: 0,
      timeLeft: GAME_CONFIG.TIME_LIMIT,
      startTime: Date.now(),
      currentLevel: 1,
      nextLevel: 2,
    };

    // Reset player position
    this.player = {
      x: GAME_CONFIG.WIDTH / 2 - 25,
      y: GAME_CONFIG.HEIGHT - 100,
      width: 50,
      height: 50,
      speed: GAME_CONFIG.PLAYER_SPEED,
    };

    // Clear enemies
    this.enemies = [];

    // Reset input state
    this.inputState = {
      leftPressed: false,
      rightPressed: false,
    };

    // Start new game (images should already be loaded)
    this.startGame();
  }
}
