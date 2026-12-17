import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { setupNative } from './native/capacitorBridge';
import { audioManager } from './audio/AudioManager';
import { GameCanvas } from './components/GameCanvas';
import { GameOverScreen } from './components/GameOverScreen';
import { GameplayHUD } from './components/GameplayHUD';
import { MainMenu } from './components/MainMenu';
import { PauseMenu } from './components/PauseMenu';
import { GameEngine } from './engine/GameEngine';
import { Engine3D } from './game3d/Engine3D';
import { DEFAULT_PREFS, GamePrefs } from './game3d/data';
import { SelectScreen } from './components/SelectScreen';
import { RunnerEngine } from './types/engine';
import { gameStorage } from './storage/gameStorage';
import { GameHUDStats, GameScreen } from './types/game';

/** True when the browser/WebView can create a WebGL context (needed for the 3D engine). */
function webglAvailable(): boolean {
  try {
    const c = document.createElement('canvas');
    return Boolean(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

export default function App() {
  const [initialSave] = useState(() => gameStorage.load());

  const [screen, setScreen] = useState<GameScreen>('MENU');
  const [muted, setMuted] = useState<boolean>(initialSave.soundMuted);
  const [showControlsHint, setShowControlsHint] = useState<boolean>(false);
  const [stats, setStats] = useState<GameHUDStats>({
    score: 0,
    bestScore: initialSave.bestScore,
    coinsThisRun: 0,
    totalCoins: initialSave.totalCoins,
    speedMultiplier: 1,
    isNewBest: false,
  });

  const hintTimerRef = useRef<number | null>(null);
  const screenRef = useRef<GameScreen>(screen);
  screenRef.current = screen;

  // 3D (Three.js) by default; falls back to the classic 2D engine if WebGL is missing or fails.
  const [kind, setKind] = useState<'3d' | '2d'>(() => (webglAvailable() ? '3d' : '2d'));
  const [prefs, setPrefsState] = useState<GamePrefs>(() => ({
    characterId: initialSave.characterId ?? DEFAULT_PREFS.characterId,
    levelId: initialSave.levelId ?? DEFAULT_PREFS.levelId,
    cameraMode: initialSave.cameraMode ?? DEFAULT_PREFS.cameraMode,
  }));
  const [showSelect, setShowSelect] = useState(false);
  const showSelectRef = useRef(false);
  showSelectRef.current = showSelect;

  const engine: RunnerEngine = useMemo(() => {
    const callbacks = {
      onHUDUpdate: (nextStats: GameHUDStats) => setStats(nextStats),
      onGameOver: (finalStats: GameHUDStats) => {
        setStats(finalStats);
        setScreen('GAME_OVER');
      },
    };
    if (kind === '3d') {
      return new Engine3D(callbacks, (err) => {
        console.error('3D engine failed, switching to classic 2D', err);
        setScreen('MENU');
        setKind('2d');
      });
    }
    return new GameEngine(callbacks);
  }, [kind]);

  useEffect(() => {
    engine.setPrefs(prefs);
  }, [engine, prefs]);

  const handlePrefs = useCallback((next: GamePrefs) => {
    setPrefsState(next);
    gameStorage.setPrefs(next);
  }, []);

  useEffect(() => {
    audioManager.setMuted(muted);
  }, [muted]);

  // Auto-pause if player switches away or locks phone screen during a run
  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === 'hidden' && screenRef.current === 'PLAYING') {
        engine.setScreen('PAUSED');
        setScreen('PAUSED');
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      audioManager.stopMusic();
      if (hintTimerRef.current !== null) {
        window.clearTimeout(hintTimerRef.current);
      }
    };
  }, [engine]);

  const triggerControlsHint = useCallback(() => {
    if (hintTimerRef.current !== null) {
      window.clearTimeout(hintTimerRef.current);
    }
    setShowControlsHint(true);
    hintTimerRef.current = window.setTimeout(() => {
      setShowControlsHint(false);
    }, 3200);
  }, []);

  const handleToggleMute = useCallback(() => {
    audioManager.unlock();
    setMuted((prev) => {
      const next = !prev;
      audioManager.setMuted(next);
      gameStorage.setSoundMuted(next);
      if (!next) {
        audioManager.playButton();
      }
      return next;
    });
  }, []);

  const handleStartGame = useCallback(() => {
    audioManager.unlock();
    audioManager.playButton();
    engine.startNewRun();
    setScreen('PLAYING');
    triggerControlsHint();
  }, [engine, triggerControlsHint]);

  const handlePause = useCallback(() => {
    if (screenRef.current !== 'PLAYING') return;
    audioManager.playButton();
    engine.setScreen('PAUSED');
    setScreen('PAUSED');
  }, [engine]);

  const handleResume = useCallback(() => {
    if (screenRef.current !== 'PAUSED') return;
    audioManager.unlock();
    audioManager.playButton();
    engine.setScreen('PLAYING');
    setScreen('PLAYING');
  }, [engine]);

  const handleTogglePause = useCallback(() => {
    if (screenRef.current === 'PLAYING') {
      handlePause();
    } else if (screenRef.current === 'PAUSED') {
      handleResume();
    }
  }, [handlePause, handleResume]);

  const handleMainMenu = useCallback(() => {
    audioManager.playButton();
    engine.setScreen('MENU');
    const saved = gameStorage.load();
    setStats((prev) => ({
      ...prev,
      score: 0,
      coinsThisRun: 0,
      bestScore: saved.bestScore,
      totalCoins: saved.totalCoins,
      isNewBest: false,
    }));
    setScreen('MENU');
  }, [engine]);

  // Android native hooks (no-op in the browser): back button, background pause, portrait lock
  useEffect(() => {
    let cleanup: (() => void) | undefined;
    let cancelled = false;
    setupNative({
      onBack: () => {
        if (showSelectRef.current) { setShowSelect(false); return true; }
        const s = screenRef.current;
        if (s === 'PLAYING') { handlePause(); return true; }
        if (s === 'PAUSED') { handleResume(); return true; }
        if (s === 'GAME_OVER') { handleMainMenu(); return true; }
        return false; // on the menu: let the app exit
      },
      onBackground: () => {
        if (screenRef.current === 'PLAYING') {
          engine.setScreen('PAUSED');
          setScreen('PAUSED');
        }
      },
    }).then((c) => { if (cancelled) c(); else cleanup = c; });
    return () => { cancelled = true; cleanup?.(); };
  }, [engine, handlePause, handleResume, handleMainMenu]);

  return (
    <main className="relative w-screen h-dvh bg-[#0b1911] flex items-center justify-center overflow-hidden select-none">
      {/* 9:16 Mobile Portrait Game Stage */}
      <div className="relative w-[min(100vw,calc(100dvh*9/16))] h-[min(100dvh,calc(100vw*16/9))] sm:h-[min(94dvh,calc(100vw*16/9))] sm:w-[min(100vw,calc(94dvh*9/16))] overflow-hidden bg-[#102518] sm:rounded-3xl sm:border sm:border-amber-200/20 sm:shadow-[0_24px_70px_rgba(0,0,0,0.65)]">
        <GameCanvas
          key={kind}
          engine={engine}
          screen={screen}
          onTogglePause={handleTogglePause}
        />

        {screen === 'MENU' && (
          <MainMenu
            bestScore={stats.bestScore}
            totalCoins={stats.totalCoins}
            muted={muted}
            onPlay={handleStartGame}
            onCustomize={() => setShowSelect(true)}
            onToggleMute={handleToggleMute}
          />
        )}

        {screen === 'MENU' && showSelect && (
          <SelectScreen
            prefs={prefs}
            bestScore={stats.bestScore}
            totalCoins={stats.totalCoins}
            onChange={handlePrefs}
            onClose={() => setShowSelect(false)}
          />
        )}

        {screen === 'PLAYING' && (
          <GameplayHUD
            stats={stats}
            muted={muted}
            showControlsHint={showControlsHint}
            onPause={handlePause}
            onToggleMute={handleToggleMute}
          />
        )}

        {screen === 'PAUSED' && (
          <PauseMenu
            muted={muted}
            onResume={handleResume}
            onRestart={handleStartGame}
            onMainMenu={handleMainMenu}
            onToggleMute={handleToggleMute}
          />
        )}

        {screen === 'GAME_OVER' && (
          <GameOverScreen
            stats={stats}
            muted={muted}
            onPlayAgain={handleStartGame}
            onMainMenu={handleMainMenu}
            onToggleMute={handleToggleMute}
          />
        )}
      </div>
    </main>
  );
}
