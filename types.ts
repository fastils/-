
export enum GameStatus {
  START = 'START',
  PLAYING = 'PLAYING',
  BOSS_INTRO = 'BOSS_INTRO',
  GAME_OVER = 'GAME_OVER',
  VICTORY = 'VICTORY'
}

export interface Position {
  x: number;
  y: number;
}

export interface Entity {
  pos: Position;
  width: number;
  height: number;
  health: number;
}

export interface Player extends Entity {
  score: number;
  lives: number;
}

export interface Enemy extends Entity {
  type: 'basic' | 'advanced' | 'boss';
  points: number;
  velocity: Position;
  initialX: number;
  phase: number;
  planetIndex?: number; // 0-8 代表九大行星
}

export interface Bullet {
  pos: Position;
  velocity: Position;
  fromPlayer: boolean;
  damage: number;
}

export interface Particle {
  pos: Position;
  velocity: Position;
  life: number;
  color: string;
}

export interface GameState {
  player: Player;
  enemies: Enemy[];
  bullets: Bullet[];
  particles: Particle[];
  level: number;
  status: GameStatus;
  taunt: string | null;
}
