import React, { useEffect, useRef } from 'react';
import { RunnerEngine } from '../types/engine';
import { GameScreen } from '../types/game';

interface GameCanvasProps {
  engine: RunnerEngine;
  screen: GameScreen;
  onTogglePause: () => void;
}

export const GameCanvas: React.FC<GameCanvasProps> = ({
  engine,
  screen,
  onTogglePause,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const gestureRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startX: number;
    startY: number;
    currentX: number;
    currentY: number;
    triggered: boolean;
    holdTimer: number | null;
  }>({
    active: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    currentX: 0,
    currentY: 0,
    triggered: false,
    holdTimer: null,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    engine.attachCanvas(canvas);

    const handleResize = () => engine.resizeCanvas();
    window.addEventListener('resize', handleResize);

    // Prevent accidental scroll/pinch/zoom on Android browsers & WebViews
    const preventTouchScroll = (e: TouchEvent) => {
      if (e.cancelable) {
        e.preventDefault();
      }
    };
    canvas.addEventListener('touchstart', preventTouchScroll, { passive: false });
    canvas.addEventListener('touchmove', preventTouchScroll, { passive: false });

    return () => {
      window.removeEventListener('resize', handleResize);
      canvas.removeEventListener('touchstart', preventTouchScroll);
      canvas.removeEventListener('touchmove', preventTouchScroll);
      engine.detachCanvas();
    };
  }, [engine]);

  // Keyboard support for desktop testing & accessibility
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;

      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (screen === 'PLAYING' || screen === 'PAUSED') {
          e.preventDefault();
          onTogglePause();
        }
        return;
      }

      if (screen !== 'PLAYING') return;

      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        engine.handleJumpInput();
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        e.preventDefault();
        engine.handleSlideInput();
      } else if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        e.preventDefault();
        engine.handleMoveInput(-1);
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        e.preventDefault();
        engine.handleMoveInput(1);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [engine, screen, onTogglePause]);

  const clearHoldTimer = () => {
    if (gestureRef.current.holdTimer !== null) {
      window.clearTimeout(gestureRef.current.holdTimer);
      gestureRef.current.holdTimer = null;
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (screen !== 'PLAYING') return;
    e.preventDefault();

    clearHoldTimer();
    const g = gestureRef.current;
    g.active = true;
    g.pointerId = e.pointerId;
    g.startX = e.clientX;
    g.startY = e.clientY;
    g.currentX = e.clientX;
    g.currentY = e.clientY;
    g.triggered = false;

    // Trigger jump after brief hold if user is not swiping down
    g.holdTimer = window.setTimeout(() => {
      if (g.active && !g.triggered && g.currentY - g.startY <= 14 && Math.abs(g.currentX - g.startX) <= 12) {
        g.triggered = true;
        engine.handleJumpInput();
      }
    }, 60);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const g = gestureRef.current;
    if (!g.active || g.pointerId !== e.pointerId || g.triggered) return;
    if (screen !== 'PLAYING') return;

    g.currentX = e.clientX;
    g.currentY = e.clientY;
    const dx = g.currentX - g.startX;
    const dy = g.currentY - g.startY;

    if (Math.abs(dx) > 34 && Math.abs(dx) > Math.abs(dy)) {
      clearHoldTimer();
      g.triggered = true;
      engine.handleMoveInput(dx > 0 ? 1 : -1);
    } else if (dy > 20) {
      clearHoldTimer();
      g.triggered = true;
      engine.handleSlideInput();
    } else if (dy < -22) {
      clearHoldTimer();
      g.triggered = true;
      engine.handleJumpInput();
    }
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const g = gestureRef.current;
    if (!g.active || g.pointerId !== e.pointerId) return;

    clearHoldTimer();
    if (!g.triggered && screen === 'PLAYING') {
      g.triggered = true;
      engine.handleJumpInput();
    }
    g.active = false;
    g.pointerId = null;
  };

  return (
    <canvas
      ref={canvasRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      className="block w-full h-full touch-none select-none cursor-pointer"
      aria-label="Fox Run Adventure game canvas"
    />
  );
};
