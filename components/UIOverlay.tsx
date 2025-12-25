
import React from 'react';
import { GameState, GameStatus } from '../types';

interface UIOverlayProps {
  gameState: GameState;
  onStart: () => void;
  isLoading: boolean;
}

const UIOverlay: React.FC<UIOverlayProps> = ({ gameState, onStart, isLoading }) => {
  if (gameState.status === GameStatus.START) {
    return (
      <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 z-20 text-white p-8">
        <h1 className="text-4xl md:text-6xl mb-8 text-cyan-400 text-center tracking-tighter animate-pulse retro-font">
          GALACTIC<br/>VANGUARD
        </h1>
        <div className="text-[10px] md:text-sm mb-12 text-gray-400 text-center max-w-md retro-font leading-loose border border-gray-800 p-4 bg-gray-900/50">
          <p className="mb-2 text-cyan-500">CONTROL SCHEME:</p>
          [ A / D ] or MOUSE TO MOVE<br/>
          [ SPACE ] or CLICK TO SHOOT
        </div>
        <button
          onClick={(e) => { e.stopPropagation(); onStart(); }}
          disabled={isLoading}
          className="bg-cyan-600 hover:bg-cyan-500 text-white px-12 py-4 rounded-sm transition-all transform hover:scale-105 active:scale-95 disabled:opacity-50 retro-font"
        >
          {isLoading ? 'INITIATING...' : 'START MISSION'}
        </button>
      </div>
    );
  }

  if (gameState.status === GameStatus.GAME_OVER) {
    return (
      <div className="absolute inset-0 flex flex-col items-center justify-center bg-red-900/60 z-20 text-white backdrop-blur-sm">
        <h2 className="text-6xl mb-4 text-white retro-font animate-bounce">MISSION FAILED</h2>
        <div className="bg-black/80 p-6 rounded border-2 border-red-500 text-center mb-8">
          <p className="text-xl mb-2 retro-font">FINAL SCORE: {gameState.player.score}</p>
          {gameState.taunt && <p className="text-sm italic text-red-400 max-w-sm mt-4 retro-font">"{gameState.taunt}"</p>}
        </div>
        <button
          onClick={(e) => { e.stopPropagation(); onStart(); }}
          className="bg-white text-black px-12 py-4 rounded-sm hover:bg-gray-200 transition-all retro-font"
        >
          RETRY
        </button>
      </div>
    );
  }

  if (gameState.status === GameStatus.VICTORY) {
    return (
      <div className="absolute inset-0 flex flex-col items-center justify-center bg-cyan-900/60 z-20 text-white backdrop-blur-sm">
        <h2 className="text-6xl mb-4 text-cyan-300 retro-font animate-pulse">VICTORY</h2>
        <div className="bg-black/80 p-6 rounded border-2 border-cyan-500 text-center mb-8">
          <p className="text-xl mb-2 retro-font">LEVEL {gameState.level} CLEARED</p>
          <p className="text-lg retro-font">SCORE: {gameState.player.score}</p>
        </div>
        <button
          onClick={(e) => { e.stopPropagation(); onStart(); }}
          className="bg-cyan-500 text-white px-12 py-4 rounded-sm hover:bg-cyan-400 transition-all retro-font"
        >
          NEXT LEVEL
        </button>
      </div>
    );
  }

  return (
    <div className="absolute top-0 left-0 w-full p-6 flex justify-between items-start pointer-events-none z-10 text-white retro-font">
      <div className="flex flex-col gap-2">
        <div className="text-xl tracking-widest text-cyan-400">SCORE: {gameState.player.score}</div>
        <div className="text-sm text-gray-400">LEVEL: {gameState.level}</div>
      </div>
      <div className="flex flex-col items-end gap-2">
        <div className="flex gap-2">
          {Array.from({ length: gameState.player.lives }).map((_, i) => (
            <i key={i} className="fas fa-space-shuttle text-cyan-500 text-xl" />
          ))}
        </div>
        {gameState.taunt && gameState.status === GameStatus.BOSS_INTRO && (
            <div className="mt-4 bg-red-900/80 p-3 border-l-4 border-red-500 animate-slide-in">
                <span className="text-[10px] text-red-200 uppercase block mb-1">Incoming Transmission:</span>
                <span className="text-xs text-white">"{gameState.taunt}"</span>
            </div>
        )}
      </div>
    </div>
  );
};

export default UIOverlay;
