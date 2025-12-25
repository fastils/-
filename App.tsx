
import React, { useState, useEffect, useCallback, useRef } from 'react';
import GameCanvas from './components/GameCanvas';
import UIOverlay from './components/UIOverlay';
import { 
  GameState, GameStatus, Player, Enemy, Bullet, Particle, Position 
} from './types';
import { 
  CANVAS_WIDTH, CANVAS_HEIGHT, 
  PLAYER_WIDTH, PLAYER_HEIGHT, PLAYER_SPEED, 
  ENEMY_WIDTH, ENEMY_HEIGHT, 
  BULLET_SPEED, BULLET_WIDTH, BULLET_HEIGHT,
  INITIAL_LIVES
} from './constants';
import { getBossTaunt, getGameOverMessage } from './services/geminiService';

const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>({
    player: {
      pos: { x: CANVAS_WIDTH / 2 - PLAYER_WIDTH / 2, y: CANVAS_HEIGHT - PLAYER_HEIGHT - 20 },
      width: PLAYER_WIDTH,
      height: PLAYER_HEIGHT,
      health: 1,
      score: 0,
      lives: INITIAL_LIVES
    },
    enemies: [],
    bullets: [],
    particles: [],
    level: 1,
    status: GameStatus.START,
    taunt: null
  });

  const keysPressed = useRef<Set<string>>(new Set());
  const isMouseDown = useRef<boolean>(false);
  const mouseX = useRef<number | null>(null);
  const lastShotTime = useRef<number>(0);
  const [loading, setLoading] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const spawnEnemies = useCallback((level: number) => {
    const newEnemies: Enemy[] = [];
    const rows = 3;
    const cols = 9; // 對應九大行星
    const spacingX = 75;
    const spacingY = 60;
    const startX = (CANVAS_WIDTH - (cols * spacingX)) / 2;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const planetIdx = c; // 每一列都是 0-8 的行星
        const isAdvanced = planetIdx === 4 || planetIdx === 5; // 木星與土星較強
        
        newEnemies.push({
          pos: { x: startX + c * spacingX, y: 50 + r * spacingY },
          initialX: startX + c * spacingX,
          width: isAdvanced ? ENEMY_WIDTH * 1.2 : ENEMY_WIDTH,
          height: isAdvanced ? ENEMY_HEIGHT * 1.2 : ENEMY_HEIGHT,
          health: isAdvanced ? 3 : 1,
          type: isAdvanced ? 'advanced' : 'basic',
          points: isAdvanced ? 300 : 100,
          velocity: { x: 1, y: 0 },
          phase: Math.random() * Math.PI * 2,
          planetIndex: planetIdx
        });
      }
    }

    if (level % 5 === 0) {
      newEnemies.push({
        pos: { x: CANVAS_WIDTH / 2 - 60, y: -150 },
        initialX: CANVAS_WIDTH / 2 - 60,
        width: 120,
        height: 120,
        health: 20 + level * 5,
        type: 'boss',
        points: 10000,
        velocity: { x: 2, y: 0 },
        phase: 0,
        planetIndex: 10 // 代表太陽魔王
      });
    }

    return newEnemies;
  }, []);

  const createExplosion = (pos: Position, color: string, count = 10) => {
    const newParticles: Particle[] = [];
    for (let i = 0; i < count; i++) {
      newParticles.push({
        pos: { ...pos },
        velocity: { x: (Math.random() - 0.5) * 6, y: (Math.random() - 0.5) * 6 },
        life: 1.0,
        color
      });
    }
    return newParticles;
  };

  const handleStart = async () => {
    setLoading(true);
    let taunt = null;
    const level = gameState.status === GameStatus.VICTORY ? gameState.level + 1 : 1;
    const score = gameState.status === GameStatus.VICTORY ? gameState.player.score : 0;
    const lives = gameState.status === GameStatus.VICTORY ? gameState.player.lives : INITIAL_LIVES;

    if (level % 5 === 0) {
      taunt = await getBossTaunt(level);
    }

    setGameState(prev => ({
      ...prev,
      player: {
        ...prev.player,
        pos: { x: CANVAS_WIDTH / 2 - PLAYER_WIDTH / 2, y: CANVAS_HEIGHT - PLAYER_HEIGHT - 20 },
        score,
        lives
      },
      enemies: spawnEnemies(level),
      bullets: [],
      particles: [],
      level,
      status: GameStatus.PLAYING,
      taunt
    }));
    setLoading(false);
  };

  const update = useCallback(() => {
    if (gameState.status !== GameStatus.PLAYING && gameState.status !== GameStatus.BOSS_INTRO) return;

    setGameState(prev => {
      const newState = { ...prev };

      // Move Player
      if (keysPressed.current.has('KeyA') || keysPressed.current.has('ArrowLeft')) {
        newState.player.pos.x = Math.max(0, newState.player.pos.x - PLAYER_SPEED);
      }
      if (keysPressed.current.has('KeyD') || keysPressed.current.has('ArrowRight')) {
        newState.player.pos.x = Math.min(CANVAS_WIDTH - PLAYER_WIDTH, newState.player.pos.x + PLAYER_SPEED);
      }

      if (mouseX.current !== null) {
        const targetX = mouseX.current - PLAYER_WIDTH / 2;
        const diff = targetX - newState.player.pos.x;
        newState.player.pos.x += diff * 0.2;
        newState.player.pos.x = Math.max(0, Math.min(CANVAS_WIDTH - PLAYER_WIDTH, newState.player.pos.x));
      }

      // Shoot
      const now = Date.now();
      if ((keysPressed.current.has('Space') || isMouseDown.current) && now - lastShotTime.current > 250) {
        newState.bullets.push({
          pos: { x: newState.player.pos.x + PLAYER_WIDTH / 2 - BULLET_WIDTH / 2, y: newState.player.pos.y },
          velocity: { x: 0, y: -BULLET_SPEED },
          fromPlayer: true,
          damage: 1
        });
        lastShotTime.current = now;
      }

      // Move Enemies
      const enemyMoveX = Math.sin(Date.now() / 1000) * (30 + newState.level * 2);
      
      newState.enemies = newState.enemies.map(e => {
        if (e.type === 'boss') {
            const bossY = e.pos.y < 100 ? e.pos.y + 0.5 : 100 + Math.sin(Date.now() / 800) * 20;
            return {
                ...e,
                pos: { x: e.initialX + Math.cos(Date.now() / 1000) * 150, y: bossY }
            };
        }
        return {
          ...e,
          pos: { x: e.initialX + enemyMoveX, y: e.pos.y }
        };
      });

      // Enemy Shooting
      if (Math.random() < 0.012 + (newState.level * 0.003)) {
        const shooter = newState.enemies[Math.floor(Math.random() * newState.enemies.length)];
        if (shooter) {
          newState.bullets.push({
            pos: { x: shooter.pos.x + shooter.width / 2, y: shooter.pos.y + shooter.height },
            velocity: { x: 0, y: BULLET_SPEED / 1.8 + (newState.level * 0.4) },
            fromPlayer: false,
            damage: 1
          });
        }
      }

      newState.bullets = newState.bullets.map(b => ({
        ...b,
        pos: { x: b.pos.x + b.velocity.x, y: b.pos.y + b.velocity.y }
      })).filter(b => b.pos.y > -20 && b.pos.y < CANVAS_HEIGHT + 20);

      const hitBullets = new Set<number>();
      newState.enemies = newState.enemies.filter((e) => {
        let alive = true;
        newState.bullets.forEach((b, bIdx) => {
          if (b.fromPlayer && !hitBullets.has(bIdx)) {
            if (
              b.pos.x < e.pos.x + e.width &&
              b.pos.x + BULLET_WIDTH > e.pos.x &&
              b.pos.y < e.pos.y + e.height &&
              b.pos.y + BULLET_HEIGHT > e.pos.y
            ) {
              e.health -= b.damage;
              hitBullets.add(bIdx);
              if (e.health <= 0) {
                alive = false;
                newState.player.score += e.points;
                newState.particles.push(...createExplosion(e.pos, '#ffffff', 20));
              }
            }
          }
        });
        return alive;
      });
      newState.bullets = newState.bullets.filter((_, idx) => !hitBullets.has(idx));

      let playerHit = false;
      newState.bullets = newState.bullets.filter(b => {
        if (!b.fromPlayer) {
          if (
            b.pos.x < newState.player.pos.x + PLAYER_WIDTH &&
            b.pos.x + BULLET_WIDTH > newState.player.pos.x &&
            b.pos.y < newState.player.pos.y + PLAYER_HEIGHT &&
            b.pos.y + BULLET_HEIGHT > newState.player.pos.y
          ) {
            playerHit = true;
            return false;
          }
        }
        return true;
      });

      if (playerHit) {
        newState.player.lives -= 1;
        newState.particles.push(...createExplosion(newState.player.pos, '#ff9900', 40));
        if (newState.player.lives <= 0) {
          newState.status = GameStatus.GAME_OVER;
        } else {
            newState.player.pos = { x: CANVAS_WIDTH / 2 - PLAYER_WIDTH / 2, y: CANVAS_HEIGHT - PLAYER_HEIGHT - 20 };
        }
      }

      newState.particles = newState.particles.map(p => ({
        ...p,
        pos: { x: p.pos.x + p.velocity.x, y: p.pos.y + p.velocity.y },
        life: p.life - 0.02
      })).filter(p => p.life > 0);

      if (newState.enemies.length === 0 && newState.status === GameStatus.PLAYING) {
        newState.status = GameStatus.VICTORY;
      }

      return newState;
    });
  }, [gameState.status, gameState.level]);

  useEffect(() => {
    if (gameState.status === GameStatus.GAME_OVER) {
        const fetchMsg = async () => {
            const msg = await getGameOverMessage(gameState.player.score);
            setGameState(prev => ({ ...prev, taunt: msg }));
        };
        fetchMsg();
    }
  }, [gameState.status, gameState.player.score]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => keysPressed.current.add(e.code);
    const handleKeyUp = (e: KeyboardEvent) => keysPressed.current.delete(e.code);
    const handleMouseDown = (e: MouseEvent) => {
      if (gameState.status === GameStatus.PLAYING) isMouseDown.current = true;
    };
    const handleMouseUp = () => isMouseDown.current = false;
    const handleMouseMove = (e: MouseEvent) => {
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        const x = e.clientX - rect.left;
        if (x >= 0 && x <= CANVAS_WIDTH) mouseX.current = x;
        else mouseX.current = null;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mouseup', handleMouseUp);
    window.addEventListener('mousemove', handleMouseMove);
    
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('mousemove', handleMouseMove);
    };
  }, [gameState.status]);

  return (
    <div className="min-h-screen bg-black flex items-center justify-center p-4">
      <div 
        ref={containerRef}
        className="relative w-full max-w-4xl"
        style={{ cursor: gameState.status === GameStatus.PLAYING ? 'crosshair' : 'default' }}
      >
        <GameCanvas gameState={gameState} onUpdate={update} />
        <UIOverlay 
            gameState={gameState} 
            onStart={handleStart} 
            isLoading={loading} 
        />
        <div className="absolute -top-10 -left-10 w-24 h-24 border-t-4 border-l-4 border-cyan-500 opacity-30 pointer-events-none"></div>
        <div className="absolute -bottom-10 -right-10 w-24 h-24 border-b-4 border-r-4 border-cyan-500 opacity-30 pointer-events-none"></div>
      </div>
    </div>
  );
};

export default App;
