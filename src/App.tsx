import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Flame,
  Play,
  RotateCcw,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { ArcadeStage } from './components/ArcadeStage';
import { HandAndButton } from './components/HandAndButton';
import { LeaderboardPanel } from './components/LeaderboardPanel';
import { ParticleCanvas, ParticleCanvasHandle } from './components/ParticleCanvas';
import { RankLadder } from './components/RankLadder';
import { GamePhase, LeaderboardEntry, RoundSummary } from './types/game';
import { soundEngine } from './utils/audio';
import {
  clearLeaderboard,
  getRankForClicks,
  loadBestTierLevel,
  loadLeaderboard,
  loadSavedPlayerName,
  saveBestTierLevel,
  saveLeaderboardScore,
  savePlayerName,
} from './utils/ranks';

const ROUND_DURATION_MS = 10_000;
const COUNTDOWN_STEP_MS = 780;
const FREEZE_FRAME_MS = 950;

export default function App() {
  // Navigation & Game State Machine
  const [phase, setPhase] = useState<GamePhase>('TITLE');
  const [playerName, setPlayerName] = useState<string>(() => loadSavedPlayerName());
  const [muted, setMuted] = useState<boolean>(false);

  // Countdown & Active Round HUD State
  const [countdownNum, setCountdownNum] = useState<number>(3);
  const [clicks, setClicks] = useState<number>(0);
  const [timeLeftMs, setTimeLeftMs] = useState<number>(ROUND_DURATION_MS);
  const [liveCps, setLiveCps] = useState<number>(0);
  const [isPressed, setIsPressed] = useState<boolean>(false);
  const [shakeOffset, setShakeOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  // Persistent Data & Results
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>(() => loadLeaderboard());
  const [summary, setSummary] = useState<RoundSummary | null>(null);

  // High-frequency Refs for accurate performance.now() + rAF timing without stale closures
  const phaseRef = useRef<GamePhase>('TITLE');
  const clicksRef = useRef<number>(0);
  const roundStartRef = useRef<number>(0);
  const tapTimestampsRef = useRef<number[]>([]);
  const peakCpsRef = useRef<number>(0);
  const lastWholeSecondRef = useRef<number>(10);
  const lastHeartbeatRef = useRef<number>(0);
  const shakeEnergyRef = useRef<number>(0);
  const spaceHeldRef = useRef<boolean>(false);

  const pressTimerRef = useRef<number | null>(null);
  const countdownTimerRef = useRef<number | null>(null);
  const freezeTimerRef = useRef<number | null>(null);
  const rafIdRef = useRef<number | null>(null);

  const particleRef = useRef<ParticleCanvasHandle | null>(null);
  const tapButtonRef = useRef<HTMLButtonElement | null>(null);

  const setGamePhase = useCallback((next: GamePhase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  // Clean up any active timers/animation frames on unmount or reset
  const clearAllTimers = useCallback(() => {
    if (countdownTimerRef.current !== null) {
      window.clearTimeout(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
    if (freezeTimerRef.current !== null) {
      window.clearTimeout(freezeTimerRef.current);
      freezeTimerRef.current = null;
    }
    if (pressTimerRef.current !== null) {
      window.clearTimeout(pressTimerRef.current);
      pressTimerRef.current = null;
    }
    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => clearAllTimers();
  }, [clearAllTimers]);

  // Toggle audio mute state
  const toggleMute = () => {
    const nextMuted = !muted;
    setMuted(nextMuted);
    soundEngine.setMuted(nextMuted);
    if (!nextMuted) {
      soundEngine.unlock();
    }
  };

  // Finalize the round when time hits 0.00
  const finishRound = useCallback(() => {
    if (phaseRef.current !== 'PLAYING') return;

    setGamePhase('TIME_UP');
    setTimeLeftMs(0);
    setLiveCps(0);
    setShakeOffset({ x: 0, y: 0 });
    shakeEnergyRef.current = 0;

    soundEngine.playBuzzer();

    const finalClicks = clicksRef.current;
    const avgCps = finalClicks / 10;
    const peakCps = Math.max(peakCpsRef.current, avgCps);
    const tier = getRankForClicks(finalClicks);
    const cleanName = playerName.trim().slice(0, 12) || 'PLAYER 1';

    const previousBestLevel = loadBestTierLevel();
    const rankedUp = previousBestLevel > 0 && tier.level > previousBestLevel;
    if (tier.level > previousBestLevel) {
      saveBestTierLevel(tier.level);
    }

    const entryId = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const newEntry: LeaderboardEntry = {
      id: entryId,
      name: cleanName,
      clicks: finalClicks,
      avgCps,
      peakCps,
      rankName: tier.name,
      timestamp: Date.now(),
    };

    const { updated, placedRank, isNewHighScore } = saveLeaderboardScore(newEntry);
    setLeaderboard(updated);

    const roundResult: RoundSummary = {
      entryId,
      playerName: cleanName,
      clicks: finalClicks,
      avgCps,
      peakCps,
      tier,
      previousBestTierLevel: previousBestLevel,
      rankedUp,
      isNewHighScore,
      leaderboardRank: placedRank,
    };
    setSummary(roundResult);

    // Dramatic TIME! freeze-frame before displaying Results Screen
    freezeTimerRef.current = window.setTimeout(() => {
      setGamePhase('RESULTS');

      if (isNewHighScore) {
        soundEngine.playFanfare(true);
        particleRef.current?.spawnFireworks();
        window.setTimeout(() => particleRef.current?.spawnFireworks(), 480);
      } else if (rankedUp) {
        soundEngine.playFanfare(false);
        particleRef.current?.spawnFireworks();
      }
    }, FREEZE_FRAME_MS);
  }, [playerName, setGamePhase]);

  // High-precision requestAnimationFrame loop during PLAYING phase
  const startGameLoop = useCallback(() => {
    const tick = (now: number) => {
      if (phaseRef.current !== 'PLAYING') return;

      const elapsed = now - roundStartRef.current;
      const remaining = Math.max(0, ROUND_DURATION_MS - elapsed);

      // Rolling 1-second CPS window
      const cutoff = now - 1000;
      const recent = tapTimestampsRef.current.filter((t) => t >= cutoff);
      tapTimestampsRef.current = recent;
      const currentCps = recent.length;
      if (currentCps > peakCpsRef.current) {
        peakCpsRef.current = currentCps;
      }

      // Update screen shake smoothly
      if (shakeEnergyRef.current > 0.25) {
        const mag = shakeEnergyRef.current;
        setShakeOffset({
          x: (Math.random() - 0.5) * 2 * mag,
          y: (Math.random() - 0.5) * 2 * mag,
        });
        shakeEnergyRef.current *= 0.8;
      } else if (shakeEnergyRef.current > 0) {
        shakeEnergyRef.current = 0;
        setShakeOffset({ x: 0, y: 0 });
      }

      // Second-by-second clock tick sound
      const wholeSeconds = Math.ceil(remaining / 1000);
      if (wholeSeconds < lastWholeSecondRef.current && wholeSeconds > 0) {
        lastWholeSecondRef.current = wholeSeconds;
        soundEngine.playTick(remaining <= 3000);
      }

      // Panic heartbeat sound during final 3 seconds
      if (remaining <= 3000 && remaining > 0) {
        const beatInterval = remaining <= 1200 ? 330 : 450;
        if (now - lastHeartbeatRef.current >= beatInterval) {
          lastHeartbeatRef.current = now;
          soundEngine.playHeartbeat();
        }
      }

      setTimeLeftMs(remaining);
      setLiveCps(currentCps);

      if (remaining <= 0) {
        finishRound();
        return;
      }

      rafIdRef.current = requestAnimationFrame(tick);
    };

    rafIdRef.current = requestAnimationFrame(tick);
  }, [finishRound]);

  // Begin 3-2-1 countdown sequence, then arm button for first tap
  const startCountdown = useCallback(() => {
    clearAllTimers();
    soundEngine.unlock();

    const sanitized = playerName.trim().slice(0, 12) || 'PLAYER 1';
    setPlayerName(sanitized);
    savePlayerName(sanitized);

    clicksRef.current = 0;
    tapTimestampsRef.current = [];
    peakCpsRef.current = 0;
    lastWholeSecondRef.current = 10;
    lastHeartbeatRef.current = 0;
    shakeEnergyRef.current = 0;

    setClicks(0);
    setLiveCps(0);
    setTimeLeftMs(ROUND_DURATION_MS);
    setShakeOffset({ x: 0, y: 0 });
    setSummary(null);

    setCountdownNum(3);
    setGamePhase('COUNTDOWN');
    soundEngine.playCountdownBeep(3);

    countdownTimerRef.current = window.setTimeout(() => {
      setCountdownNum(2);
      soundEngine.playCountdownBeep(2);

      countdownTimerRef.current = window.setTimeout(() => {
        setCountdownNum(1);
        soundEngine.playCountdownBeep(1);

        countdownTimerRef.current = window.setTimeout(() => {
          setGamePhase('ARMED');
          soundEngine.playGoTone();
        }, COUNTDOWN_STEP_MS);
      }, COUNTDOWN_STEP_MS);
    }, COUNTDOWN_STEP_MS);
  }, [clearAllTimers, playerName, setGamePhase]);

  // Register a single verified tap (mouse, touch, or non-repeat Spacebar)
  const registerTap = useCallback(
    (clientX?: number, clientY?: number) => {
      const currentPhase = phaseRef.current;
      if (currentPhase !== 'ARMED' && currentPhase !== 'PLAYING') return;

      const now = performance.now();

      // First tap starts the 10-second clock immediately
      if (currentPhase === 'ARMED') {
        roundStartRef.current = now;
        lastWholeSecondRef.current = 10;
        setGamePhase('PLAYING');
        startGameLoop();
      }

      clicksRef.current += 1;
      tapTimestampsRef.current.push(now);

      const cutoff = now - 1000;
      const rollingCps = tapTimestampsRef.current.filter((t) => t >= cutoff).length;
      if (rollingCps > peakCpsRef.current) {
        peakCpsRef.current = rollingCps;
      }

      setClicks(clicksRef.current);
      setLiveCps(rollingCps);

      // Trigger hand & button press animation
      setIsPressed(true);
      if (pressTimerRef.current !== null) {
        window.clearTimeout(pressTimerRef.current);
      }
      pressTimerRef.current = window.setTimeout(() => {
        setIsPressed(false);
      }, 75);

      // Screen shake grows with CPS
      shakeEnergyRef.current = Math.min(13, 2.2 + rollingCps * 0.72);

      // Determine particle burst coordinates (click coords or button center for Spacebar)
      let burstX = clientX;
      let burstY = clientY;
      if (burstX === undefined || burstY === undefined) {
        const rect = tapButtonRef.current?.getBoundingClientRect();
        if (rect) {
          burstX = rect.left + rect.width / 2;
          burstY = rect.top + rect.height / 2;
        } else {
          burstX = window.innerWidth / 2;
          burstY = window.innerHeight / 2;
        }
      }
      particleRef.current?.spawnTapBurst(burstX, burstY, rollingCps);

      // Web Audio click blip rising in pitch with CPS
      soundEngine.playTap(rollingCps);
    },
    [setGamePhase, startGameLoop]
  );

  // Spacebar keyboard support with strict anti-hold cheat guard
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (phaseRef.current !== 'ARMED' && phaseRef.current !== 'PLAYING') return;
      if (e.code === 'Space') {
        e.preventDefault();
        // Ignore OS key-repeat events and held-down keys
        if (e.repeat || spaceHeldRef.current) return;
        spaceHeldRef.current = true;
        registerTap();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        spaceHeldRef.current = false;
      }
    };

    const handleWindowBlur = () => {
      spaceHeldRef.current = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleWindowBlur);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleWindowBlur);
    };
  }, [registerTap]);

  const handleReturnToTitle = () => {
    clearAllTimers();
    setShakeOffset({ x: 0, y: 0 });
    setGamePhase('TITLE');
  };

  const handleClearLeaderboard = () => {
    setLeaderboard(clearLeaderboard());
  };

  // Timer color & panic thresholds
  const secondsLeft = timeLeftMs / 1000;
  const isPanic = phase === 'PLAYING' && secondsLeft <= 3.0 && secondsLeft > 0;
  const timerColorClass =
    secondsLeft <= 3.0
      ? 'text-[#ff2a55] glow-red'
      : secondsLeft <= 6.0
        ? 'text-[#f5ff00] glow-yellow'
        : 'text-[#00f3ff] glow-cyan';

  const cpsMeterPct = Math.min(100, (liveCps / 15) * 100);
  const topScore = leaderboard[0]?.clicks ?? null;

  return (
    <div className="relative min-h-[100dvh] w-full overflow-x-hidden bg-[#05030c] text-white">
      {/* Ambient Neon Arcade Stage */}
      <ArcadeStage
        cps={phase === 'PLAYING' ? liveCps : 0}
        isPanic={isPanic}
        isFrozen={phase === 'TIME_UP'}
      />

      {/* Sparks, Shockwaves & Fireworks Canvas */}
      <ParticleCanvas ref={particleRef} />

      {/* Main Cabinet Shell (receives subtle screen shake during taps) */}
      <div
        className="relative z-20 mx-auto flex min-h-[100dvh] w-full max-w-6xl flex-col px-4 py-3 sm:px-6 sm:py-5"
        style={{
          transform: `translate3d(${shakeOffset.x.toFixed(1)}px, ${shakeOffset.y.toFixed(1)}px, 0)`,
        }}
      >
        {/* Top Cabinet Control Strip */}
        <header className="flex items-center justify-between gap-4 border-b border-white/10 pb-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="font-arcade text-xs sm:text-sm tracking-wider text-[#00f3ff] glow-cyan whitespace-nowrap">
              NEON TAP 10
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {(phase === 'COUNTDOWN' || phase === 'ARMED' || phase === 'PLAYING') && (
              <button
                type="button"
                onClick={handleReturnToTitle}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-white/20 bg-black/50 px-3 py-1.5 text-xs font-bold text-slate-200 transition-colors hover:border-fuchsia-400 hover:text-white focus-visible:ring-2 focus-visible:ring-[#00f3ff] whitespace-nowrap shrink-0"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Quit</span>
              </button>
            )}

            <button
              type="button"
              onClick={toggleMute}
              aria-label={muted ? 'Unmute Sound' : 'Mute Sound'}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-cyan-400/40 bg-black/55 px-3 py-1.5 text-xs font-bold text-cyan-200 transition-colors hover:border-[#00f3ff] hover:text-white focus-visible:ring-2 focus-visible:ring-[#00f3ff] whitespace-nowrap shrink-0"
            >
              {muted ? (
                <>
                  <VolumeX className="h-4 w-4 text-rose-400" aria-hidden="true" />
                  <span>Muted</span>
                </>
              ) : (
                <>
                  <Volume2 className="h-4 w-4 text-[#00f3ff]" aria-hidden="true" />
                  <span>Audio On</span>
                </>
              )}
            </button>
          </div>
        </header>

        {/* ===================== SCREEN 1: TITLE SCREEN ===================== */}
        {phase === 'TITLE' && (
          <main className="my-auto flex flex-col items-center justify-center py-6 text-center">
            <div className="w-full max-w-xl rounded-2xl border border-fuchsia-500/40 bg-[#0b0618]/85 p-6 sm:p-10 shadow-[0_0_60px_rgba(157,78,221,0.25)] backdrop-blur-md">
              <p className="font-mono-tech text-xs sm:text-sm font-bold tracking-[0.22em] text-[#00f3ff] uppercase">
                10 Seconds · One Button · Pure Speed
              </p>

              <h1 className="font-arcade mt-4 text-3xl sm:text-5xl leading-tight tracking-wider text-white">
                <span className="text-[#00f3ff] glow-cyan">NEON</span>{' '}
                <span className="text-[#ff2a85] glow-magenta">TAP</span>{' '}
                <span className="text-[#f5ff00] glow-yellow">10</span>
              </h1>

              <p className="mx-auto mt-4 max-w-md text-sm sm:text-base text-slate-300 leading-relaxed">
                Smash the glowing arcade button via click, touch, or spacebar. Beat the 10-second clock and climb to{' '}
                <span className="font-bold text-[#ff2a85]">Neon Legend</span>.
              </p>

              {topScore !== null && (
                <div className="mt-4 inline-flex items-center gap-2 text-xs font-mono-tech text-[#f5ff00]">
                  <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    Cabinet Record: {topScore} clicks ({leaderboard[0].name})
                  </span>
                </div>
              )}

              {/* Player Name Input */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  startCountdown();
                }}
                className="mt-7 flex flex-col gap-4 text-left"
              >
                <div>
                  <label
                    htmlFor="player-name-input"
                    className="font-arcade block text-[10px] tracking-wider text-cyan-300 uppercase"
                  >
                    Enter Challenger Name (Max 12)
                  </label>
                  <input
                    id="player-name-input"
                    type="text"
                    maxLength={12}
                    value={playerName}
                    onChange={(e) => setPlayerName(e.target.value.toUpperCase())}
                    placeholder="PLAYER 1"
                    autoComplete="off"
                    className="mt-2 w-full rounded-xl border-2 border-cyan-400/50 bg-black/70 px-4 py-3 font-display text-lg font-bold tracking-widest text-white uppercase outline-none transition-colors placeholder:text-slate-600 focus:border-[#ff2a85] focus:shadow-[0_0_20px_rgba(255,42,133,0.4)]"
                  />
                </div>

                <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="submit"
                    className="font-arcade inline-flex min-h-[52px] items-center justify-center gap-2.5 rounded-xl border-2 border-[#00f3ff] bg-[#00f3ff]/20 px-6 py-3 text-sm tracking-wider text-white shadow-[0_0_24px_rgba(0,243,255,0.45)] transition-all hover:bg-[#00f3ff]/35 hover:scale-[1.02] active:scale-[0.98] focus-visible:ring-4 focus-visible:ring-[#00f3ff] whitespace-nowrap cursor-pointer"
                  >
                    <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                    <span>START</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setGamePhase('LEADERBOARD')}
                    className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl border-2 border-fuchsia-400/55 bg-fuchsia-500/15 px-5 py-3 text-sm font-bold tracking-wider text-fuchsia-100 transition-all hover:border-[#ff2a85] hover:bg-fuchsia-500/25 focus-visible:ring-4 focus-visible:ring-[#ff2a85] whitespace-nowrap cursor-pointer"
                  >
                    <Trophy className="h-4 w-4 text-[#f5ff00]" aria-hidden="true" />
                    <span>View Leaderboard</span>
                  </button>
                </div>
              </form>
            </div>
          </main>
        )}

        {/* ===================== SCREEN 1B: STANDALONE LEADERBOARD ===================== */}
        {phase === 'LEADERBOARD' && (
          <main className="my-auto py-6">
            <div className="mb-5 flex items-center justify-between gap-4">
              <h2 className="font-arcade text-base sm:text-xl text-[#00f3ff] glow-cyan">
                HALL OF SPEED
              </h2>
              <button
                type="button"
                onClick={() => setGamePhase('TITLE')}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-cyan-400/50 bg-black/60 px-4 py-2 text-sm font-bold text-white transition-colors hover:border-[#00f3ff] focus-visible:ring-2 focus-visible:ring-[#00f3ff] whitespace-nowrap cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Back to Title</span>
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
              <LeaderboardPanel
                entries={leaderboard}
                onClear={handleClearLeaderboard}
              />
              <RankLadder />
            </div>
          </main>
        )}

        {/* ===================== SCREEN 2: ACTIVE GAMEPLAY ===================== */}
        {(phase === 'COUNTDOWN' ||
          phase === 'ARMED' ||
          phase === 'PLAYING' ||
          phase === 'TIME_UP') && (
          <main className="relative flex flex-1 flex-col justify-between py-3 sm:py-5">
            {/* Top Game HUD */}
            <section
              aria-label="Live Game Telemetry"
              className="grid grid-cols-3 items-center gap-2 sm:gap-4 rounded-2xl border border-white/15 bg-[#090514]/80 px-3 py-3 sm:px-6 sm:py-4 backdrop-blur-md"
            >
              {/* Live Click Counter */}
              <div className="text-left">
                <div className="font-mono-tech text-[10px] sm:text-xs font-bold tracking-widest text-slate-400 uppercase">
                  Clicks
                </div>
                <div className="font-display mt-0.5 text-3xl sm:text-5xl font-black text-[#ff2a85] glow-magenta tabular-nums">
                  {clicks}
                </div>
                <div className="truncate text-[11px] font-bold text-slate-300 mt-0.5">
                  {playerName}
                </div>
              </div>

              {/* Giant Panic Countdown Timer */}
              <div className="flex flex-col items-center justify-center text-center">
                <div className="font-mono-tech text-[10px] sm:text-xs font-bold tracking-widest text-slate-400 uppercase">
                  {phase === 'ARMED' ? 'Ready' : isPanic ? 'HURRY!' : 'Time Left'}
                </div>
                <div
                  className={`font-display mt-0.5 text-4xl sm:text-6xl font-black tabular-nums transition-colors ${timerColorClass} ${
                    isPanic ? 'animate-panic-pulse' : ''
                  }`}
                >
                  {secondsLeft.toFixed(2)}
                </div>
                {isPanic && (
                  <div className="font-arcade mt-1 text-[10px] sm:text-xs text-[#ff2a55] glow-red animate-pulse">
                    HURRY!
                  </div>
                )}
              </div>

              {/* Live CPS Meter */}
              <div className="text-right">
                <div className="font-mono-tech text-[10px] sm:text-xs font-bold tracking-widest text-slate-400 uppercase">
                  Live CPS
                </div>
                <div className="font-display mt-0.5 text-3xl sm:text-5xl font-black text-[#00f3ff] glow-cyan tabular-nums">
                  {liveCps}
                </div>
                <div
                  className="mt-1.5 ml-auto h-2.5 w-full max-w-[140px] overflow-hidden rounded-full bg-white/10 border border-white/15"
                  aria-hidden="true"
                >
                  <div
                    className="h-full transition-all duration-75"
                    style={{
                      width: `${cpsMeterPct}%`,
                      background:
                        liveCps >= 10
                          ? 'linear-gradient(90deg, #ff2a85, #f5ff00)'
                          : 'linear-gradient(90deg, #00f3ff, #ff2a85)',
                      boxShadow: '0 0 12px rgba(0, 243, 255, 0.85)',
                    }}
                  />
                </div>
              </div>
            </section>

            {/* Center Stage: Close-up Hand + Giant Illuminated Arcade Button */}
            <section className="relative my-auto flex flex-col items-center justify-center py-4">
              {phase === 'ARMED' && (
                <div className="mb-2 text-center">
                  <span className="font-arcade text-xs sm:text-sm text-[#f5ff00] glow-yellow animate-pulse">
                    TAP OR PRESS SPACE TO START!
                  </span>
                </div>
              )}

              <HandAndButton
                isPressed={isPressed}
                cps={liveCps}
                disabled={phase === 'COUNTDOWN' || phase === 'TIME_UP'}
                isArmed={phase === 'ARMED'}
                isPanic={isPanic}
                onTap={registerTap}
                buttonRef={tapButtonRef}
              />

              {/* 3-2-1 Countdown Overlay */}
              {phase === 'COUNTDOWN' && (
                <div className="pointer-events-none fixed inset-0 z-40 flex items-center justify-center bg-black/55 backdrop-blur-[2px]">
                  <div
                    key={countdownNum}
                    className="animate-time-slam font-arcade text-7xl sm:text-9xl text-[#f5ff00] glow-yellow"
                  >
                    {countdownNum}
                  </div>
                </div>
              )}

              {/* Dramatic TIME! Freeze-Frame Slam Overlay */}
              {phase === 'TIME_UP' && (
                <div className="pointer-events-none fixed inset-0 z-40 flex items-center justify-center bg-black/65">
                  <div className="animate-time-slam text-center">
                    <div className="font-arcade text-6xl sm:text-8xl text-[#ff2a55] glow-red">
                      TIME!
                    </div>
                    <div className="font-mono-tech mt-3 text-base sm:text-xl font-bold tracking-widest text-white uppercase">
                      Locking Final Score...
                    </div>
                  </div>
                </div>
              )}
            </section>

            {/* Bottom Subtle Speed Status */}
            <div className="text-center font-mono-tech text-xs text-slate-400">
              {liveCps >= 10
                ? 'OVERDRIVE SPEED — KEEP TAPPING!'
                : 'Tip: Rapid alternating clicks or crisp Spacebar taps maximize CPS.'}
            </div>
          </main>
        )}

        {/* ===================== SCREEN 3: RESULTS SCREEN ===================== */}
        {phase === 'RESULTS' && summary && (
          <main className="my-auto py-4 sm:py-6">
            {/* High Score / Rank Up Banner */}
            {(summary.isNewHighScore || summary.rankedUp) && (
              <div className="mb-4 flex flex-wrap items-center justify-center gap-3 rounded-xl border-2 border-[#f5ff00] bg-[#f5ff00]/15 px-4 py-3 text-center shadow-[0_0_28px_rgba(245,255,0,0.35)]">
                {summary.isNewHighScore && (
                  <span className="font-arcade inline-flex items-center gap-2 text-xs sm:text-sm text-[#f5ff00] glow-yellow">
                    <Flame className="h-4 w-4 text-[#ff2a85]" aria-hidden="true" />
                    NEW HIGH SCORE! #1 ON CABINET
                  </span>
                )}
                {summary.rankedUp && (
                  <span className="font-arcade inline-flex items-center gap-2 text-xs sm:text-sm text-[#00f3ff] glow-cyan">
                    <Zap className="h-4 w-4 text-[#f5ff00]" aria-hidden="true" />
                    RANK UP! {summary.tier.name.toUpperCase()}
                  </span>
                )}
              </div>
            )}

            {/* Top Results Summary Card */}
            <section className="rounded-2xl border border-cyan-400/40 bg-[#0b0618]/90 p-5 sm:p-7 backdrop-blur-md shadow-[0_0_45px_rgba(0,243,255,0.18)]">
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
                {/* Rank Badge & Player Info */}
                <div>
                  <div className="font-mono-tech text-xs font-bold tracking-widest text-slate-400 uppercase">
                    Round Complete · {summary.playerName}
                    {summary.leaderboardRank ? ` · #${summary.leaderboardRank} Overall` : ''}
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-3">
                    <span
                      className={`font-arcade text-xl sm:text-3xl ${summary.tier.glowClass}`}
                      style={{ color: summary.tier.color }}
                    >
                      {summary.tier.name.toUpperCase()}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-slate-300">{summary.tier.tagline}</p>
                </div>

                {/* 3 Core Stats */}
                <div className="grid grid-cols-3 gap-4 sm:gap-8 border-t lg:border-t-0 lg:border-l border-white/15 pt-4 lg:pt-0 lg:pl-8">
                  <div>
                    <div className="font-mono-tech text-[11px] uppercase tracking-wider text-slate-400">
                      Total Clicks
                    </div>
                    <div className="font-display mt-1 text-2xl sm:text-4xl font-black text-[#ff2a85] glow-magenta tabular-nums">
                      {summary.clicks}
                    </div>
                  </div>
                  <div>
                    <div className="font-mono-tech text-[11px] uppercase tracking-wider text-slate-400">
                      Avg CPS
                    </div>
                    <div className="font-display mt-1 text-2xl sm:text-4xl font-black text-[#00f3ff] glow-cyan tabular-nums">
                      {summary.avgCps.toFixed(1)}
                    </div>
                  </div>
                  <div>
                    <div className="font-mono-tech text-[11px] uppercase tracking-wider text-slate-400">
                      Peak CPS
                    </div>
                    <div className="font-display mt-1 text-2xl sm:text-4xl font-black text-[#f5ff00] glow-yellow tabular-nums">
                      {summary.peakCps}
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-white/10 pt-5">
                <button
                  type="button"
                  onClick={startCountdown}
                  className="font-arcade inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border-2 border-[#00f3ff] bg-[#00f3ff]/20 px-6 py-3 text-xs sm:text-sm text-white shadow-[0_0_22px_rgba(0,243,255,0.45)] transition-all hover:bg-[#00f3ff]/35 hover:scale-[1.02] active:scale-[0.98] focus-visible:ring-4 focus-visible:ring-[#00f3ff] whitespace-nowrap cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  <span>Play Again</span>
                </button>

                <button
                  type="button"
                  onClick={handleReturnToTitle}
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/5 px-5 py-3 text-sm font-bold text-slate-200 transition-colors hover:border-fuchsia-400 hover:text-white focus-visible:ring-2 focus-visible:ring-[#ff2a85] whitespace-nowrap cursor-pointer"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  <span>Change Name / Title</span>
                </button>
              </div>
            </section>

            {/* Bottom 2-Column Proof Grid: Glowing Staircase Rank Ladder + Top 10 Leaderboard */}
            <section className="mt-5 grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
              <RankLadder
                currentTier={summary.tier}
                rankedUp={summary.rankedUp}
                previousBestLevel={summary.previousBestTierLevel}
              />
              <LeaderboardPanel
                entries={leaderboard}
                highlightEntryId={summary.entryId}
                onClear={handleClearLeaderboard}
              />
            </section>
          </main>
        )}
      </div>
    </div>
  );
}
