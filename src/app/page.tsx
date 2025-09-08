'use client';

import { useEffect, useRef } from 'react';
import { Game, GAME_CONFIG } from './game';

export default function Home() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<Game | null>(null);

  useEffect(() => {
    if (!canvasRef.current) return;

    const canvas = canvasRef.current;
    gameRef.current = new Game(canvas);

    // Cleanup
    return () => {
      if (gameRef.current) {
        gameRef.current.destroy();
      }
    };
  }, []);

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
      <div className="text-center max-w-md mx-auto">
        <h1 className="text-2xl md:text-3xl font-bold mb-4 text-gray-800">Luffy vs Akainu</h1>
        <p className="text-gray-600 mb-4 text-sm md:text-base">
          Desktop: Use ← → arrow keys<br />
          Mobile: Tap left/right side of screen
        </p>
        <div className="relative">
          <canvas
            ref={canvasRef}
            width={GAME_CONFIG.WIDTH}
            height={GAME_CONFIG.HEIGHT}
            className="border-2 border-gray-800 bg-sky-200 w-full max-w-[500px] h-auto max-h-[800px]"
          />
          {/* Mobile touch indicators */}
          <div className="md:hidden absolute inset-0 pointer-events-none">
            <div className="absolute left-0 top-0 w-1/2 h-full bg-red-500 opacity-10"></div>
            <div className="absolute right-0 top-0 w-1/2 h-full bg-blue-500 opacity-10"></div>
            <div className="absolute left-1/2 top-1/2 transform -translate-x-1/2 -translate-y-1/2 text-gray-600 text-xs">
              <div className="text-center">
                <div className="bg-red-500 text-white px-2 py-1 rounded mb-1">LEFT</div>
                <div className="bg-blue-500 text-white px-2 py-1 rounded">RIGHT</div>
              </div>
            </div>
          </div>
        </div>
        <p className="text-sm text-gray-500 mt-4">
          Survive for 30 seconds and avoid the falling Akainu!<br />
          Click the restart button when the game ends to play again.
        </p>
      </div>
    </div>
  );
}