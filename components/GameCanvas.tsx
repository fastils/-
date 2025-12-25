
import React, { useEffect, useRef, useCallback } from 'react';
import { 
  CANVAS_WIDTH, CANVAS_HEIGHT, 
  COLORS, PLAYER_WIDTH, PLAYER_HEIGHT 
} from '../constants';
import { GameState, GameStatus } from '../types';

interface GameCanvasProps {
  gameState: GameState;
  onUpdate: () => void;
}

const GameCanvas: React.FC<GameCanvasProps> = ({ gameState, onUpdate }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const requestRef = useRef<number>();

  const stars = useRef<{x: number, y: number, size: number, speed: number}[]>(
    Array.from({ length: 150 }, () => ({
      x: Math.random() * CANVAS_WIDTH,
      y: Math.random() * CANVAS_HEIGHT,
      size: Math.random() * 2.5,
      speed: 0.2 + Math.random() * 1.5
    }))
  );

  const getPlanetAppearance = (index: number) => {
    const planets = [
      { color: '#A5A5A5', name: 'Mercury', hasRing: false }, // 水星
      { color: '#E3BB76', name: 'Venus', hasRing: false },   // 金星
      { color: '#2D55FF', name: 'Earth', hasRing: false },   // 地球
      { color: '#FF4D4D', name: 'Mars', hasRing: false },    // 火星
      { color: '#D39C7E', name: 'Jupiter', hasRing: false }, // 木星
      { color: '#F4D47A', name: 'Saturn', hasRing: true },   // 土星
      { color: '#B2EBF2', name: 'Uranus', hasRing: false },  // 天王星
      { color: '#3F51B5', name: 'Neptune', hasRing: false }, // 海王星
      { color: '#D7CCC8', name: 'Pluto', hasRing: false }    // 冥王星
    ];
    return planets[index % planets.length] || { color: '#ffffff', name: 'Unknown', hasRing: false };
  };

  const drawSpaceShuttle = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) => {
    ctx.save();
    ctx.translate(x, y);

    // 主機身 (白色)
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(w / 2, 0); // 頂端
    ctx.lineTo(w * 0.2, h * 0.8);
    ctx.lineTo(w * 0.2, h);
    ctx.lineTo(w * 0.8, h);
    ctx.lineTo(w * 0.8, h * 0.8);
    ctx.closePath();
    ctx.fill();

    // 駕駛艙窗戶 (黑色)
    ctx.fillStyle = '#000000';
    ctx.fillRect(w * 0.4, h * 0.2, w * 0.2, h * 0.1);

    // 兩側機翼 (灰色)
    ctx.fillStyle = '#CCCCCC';
    // 左翼
    ctx.beginPath();
    ctx.moveTo(w * 0.2, h * 0.6);
    ctx.lineTo(0, h * 0.9);
    ctx.lineTo(w * 0.2, h * 0.9);
    ctx.fill();
    // 右翼
    ctx.beginPath();
    ctx.moveTo(w * 0.8, h * 0.6);
    ctx.lineTo(w, h * 0.9);
    ctx.lineTo(w * 0.8, h * 0.9);
    ctx.fill();

    // 垂直尾翼
    ctx.fillStyle = '#DDDDDD';
    ctx.fillRect(w * 0.45, h * 0.85, w * 0.1, h * 0.15);

    // 引擎噴火 (動態)
    const fireHeight = 5 + Math.random() * 12;
    const gradient = ctx.createLinearGradient(0, h, 0, h + fireHeight);
    gradient.addColorStop(0, '#FFD54F');
    gradient.addColorStop(1, 'transparent');
    ctx.fillStyle = gradient;
    ctx.fillRect(w * 0.35, h, w * 0.3, fireHeight);

    ctx.restore();
  };

  const drawPlanet = (ctx: CanvasRenderingContext2D, e: any) => {
    const { color, hasRing } = getPlanetAppearance(e.planetIndex ?? 0);
    const centerX = e.pos.x + e.width / 2;
    const centerY = e.pos.y + e.height / 2;
    const radius = Math.min(e.width, e.height) / 2;

    // 陰影/立體感
    const grad = ctx.createRadialGradient(
      centerX - radius * 0.3, centerY - radius * 0.3, radius * 0.1,
      centerX, centerY, radius
    );
    grad.addColorStop(0, color);
    grad.addColorStop(1, '#000000');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
    ctx.fill();

    // 行星裝飾 (如果是地球加一點綠點，木星加線條)
    if (e.planetIndex === 2) { // 地球
      ctx.fillStyle = '#4CAF50';
      ctx.beginPath();
      ctx.arc(centerX + 2, centerY - 2, 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (e.planetIndex === 4) { // 木星條紋
      ctx.strokeStyle = '#A1887F';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(centerX - radius, centerY);
      ctx.lineTo(centerX + radius, centerY);
      ctx.stroke();
    }

    // 行星環 (土星)
    if (hasRing) {
      ctx.strokeStyle = 'rgba(244, 212, 122, 0.6)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(centerX, centerY, radius * 1.8, radius * 0.5, Math.PI / 6, 0, Math.PI * 2);
      ctx.stroke();
    }
  };

  const draw = useCallback((ctx: CanvasRenderingContext2D) => {
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Stars
    stars.current.forEach(star => {
      ctx.fillStyle = `rgba(255, 255, 255, ${0.3 + Math.random() * 0.4})`;
      ctx.fillRect(star.x, star.y, star.size, star.size);
      star.y += star.speed;
      if (star.y > CANVAS_HEIGHT) star.y = 0;
    });

    if (gameState.status === GameStatus.START) return;

    // Particles
    gameState.particles.forEach(p => {
      ctx.fillStyle = p.color;
      ctx.globalAlpha = p.life;
      ctx.fillRect(p.pos.x, p.pos.y, 2.5, 2.5);
    });
    ctx.globalAlpha = 1.0;

    // Player (Space Shuttle)
    drawSpaceShuttle(ctx, gameState.player.pos.x, gameState.player.pos.y, PLAYER_WIDTH, PLAYER_HEIGHT);

    // Enemies (Planets)
    gameState.enemies.forEach(e => {
      if (e.type === 'boss') {
        // 太陽魔王
        const cx = e.pos.x + e.width / 2;
        const cy = e.pos.y + e.height / 2;
        const r = e.width / 2;
        const g = ctx.createRadialGradient(cx, cy, r * 0.1, cx, cy, r);
        g.addColorStop(0, '#FFF176');
        g.addColorStop(0.5, '#FF8F00');
        g.addColorStop(1, 'transparent');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy, r + Math.sin(Date.now() / 100) * 5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        drawPlanet(ctx, e);
      }
    });

    // Bullets (雷射感)
    gameState.bullets.forEach(b => {
      ctx.fillStyle = b.fromPlayer ? '#00E5FF' : '#FF1744';
      ctx.shadowBlur = 12;
      ctx.shadowColor = b.fromPlayer ? '#00E5FF' : '#FF1744';
      ctx.fillRect(b.pos.x, b.pos.y, 3, 15);
      ctx.shadowBlur = 0;
    });

  }, [gameState]);

  const animate = useCallback((time: number) => {
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        onUpdate();
        draw(ctx);
      }
    }
    requestRef.current = requestAnimationFrame(animate);
  }, [onUpdate, draw]);

  useEffect(() => {
    requestRef.current = requestAnimationFrame(animate);
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [animate]);

  return (
    <div className="relative border-4 border-indigo-900/50 rounded-lg shadow-[0_0_50px_rgba(0,0,255,0.2)] overflow-hidden bg-black">
      <canvas
        ref={canvasRef}
        width={CANVAS_WIDTH}
        height={CANVAS_HEIGHT}
        className="block"
      />
    </div>
  );
};

export default GameCanvas;
