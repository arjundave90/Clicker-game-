import React from 'react';

interface ArcadeStageProps {
  cps: number;
  isPanic: boolean;
  isFrozen: boolean;
}

/**
 * Ambient neon arcade cabinet stage:
 * - Perspective synthwave grid floor
 * - Overhead pulsing spotlights and sweeping neon laser beams
 * - CRT scanlines & subtle flicker
 * - Panic red vignette and strobe border in the final 3 seconds
 */
export const ArcadeStage: React.FC<ArcadeStageProps> = ({
  cps,
  isPanic,
  isFrozen,
}) => {
  // Intensity scales stage spotlights & grid speed slightly with CPS
  const intensity = Math.min(1, cps / 13);
  const gridDuration = Math.max(0.45, 1.6 - intensity * 1.05);

  return (
    <div
      className="pointer-events-none fixed inset-0 overflow-hidden select-none"
      aria-hidden="true"
    >
      {/* Deep cosmic arcade backdrop */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse at 50% 35%, rgba(62, 16, 102, 0.45) 0%, rgba(16, 6, 36, 0.85) 55%, #04020a 100%)',
        }}
      />

      {/* Pulsing overhead spotlights */}
      <div
        className="absolute -top-32 left-1/2 -translate-x-1/2 w-[90vw] max-w-[1100px] h-[55vh] rounded-full blur-[90px] transition-opacity duration-200"
        style={{
          opacity: 0.25 + intensity * 0.45,
          background: isPanic
            ? 'radial-gradient(circle, rgba(255,35,75,0.65) 0%, rgba(157,78,221,0.28) 50%, transparent 75%)'
            : 'radial-gradient(circle, rgba(0,243,255,0.45) 0%, rgba(255,42,133,0.3) 48%, transparent 75%)',
        }}
      />

      {/* Left & Right sweeping laser beams */}
      <div
        className="laser-left absolute -top-24 left-[12%] w-[3px] h-[120vh] origin-top"
        style={{
          background:
            'linear-gradient(to bottom, rgba(0,243,255,0.85), rgba(0,243,255,0.12) 65%, transparent)',
          boxShadow: '0 0 18px rgba(0,243,255,0.75)',
        }}
      />
      <div
        className="laser-right absolute -top-24 right-[12%] w-[3px] h-[120vh] origin-top"
        style={{
          background:
            'linear-gradient(to bottom, rgba(255,42,133,0.85), rgba(255,42,133,0.12) 65%, transparent)',
          boxShadow: '0 0 18px rgba(255,42,133,0.75)',
        }}
      />
      <div
        className="laser-right absolute -top-24 left-[30%] w-[2px] h-[115vh] origin-top opacity-40"
        style={{
          animationDelay: '-3s',
          background:
            'linear-gradient(to bottom, rgba(245,255,0,0.7), rgba(157,78,221,0.15) 60%, transparent)',
        }}
      />
      <div
        className="laser-left absolute -top-24 right-[30%] w-[2px] h-[115vh] origin-top opacity-40"
        style={{
          animationDelay: '-2.2s',
          background:
            'linear-gradient(to bottom, rgba(157,78,221,0.8), rgba(0,243,255,0.1) 60%, transparent)',
        }}
      />

      {/* Horizon glow line */}
      <div
        className="absolute left-0 right-0 bottom-[32vh] h-[2px]"
        style={{
          background: isPanic
            ? 'linear-gradient(90deg, transparent, rgba(255,40,70,0.9), transparent)'
            : 'linear-gradient(90deg, transparent, rgba(255,42,133,0.85), rgba(0,243,255,0.9), rgba(255,42,133,0.85), transparent)',
          boxShadow: isPanic
            ? '0 0 24px rgba(255,40,70,0.9)'
            : '0 0 22px rgba(0,243,255,0.7)',
        }}
      />

      {/* Perspective Grid Floor */}
      <div
        className="absolute left-[-30%] right-[-30%] bottom-0 h-[34vh] overflow-hidden"
        style={{
          maskImage: 'linear-gradient(to bottom, rgba(0,0,0,0.95) 15%, rgba(0,0,0,0.25) 100%)',
          WebkitMaskImage:
            'linear-gradient(to bottom, rgba(0,0,0,0.95) 15%, rgba(0,0,0,0.25) 100%)',
        }}
      >
        <div
          className="arcade-grid-floor w-full h-[220%]"
          style={{
            animationDuration: isFrozen ? '99999s' : `${gridDuration}s`,
          }}
        />
      </div>

      {/* Panic closing dark + red vignette in last 3 seconds */}
      {isPanic && (
        <>
          <div
            className="absolute inset-0 transition-opacity duration-200"
            style={{
              background:
                'radial-gradient(circle at center, transparent 32%, rgba(160, 0, 28, 0.42) 72%, rgba(10, 0, 8, 0.88) 100%)',
            }}
          />
          <div
            className="animate-red-strobe absolute inset-0"
            style={{
              boxShadow: 'inset 0 0 85px 18px rgba(255, 25, 55, 0.85)',
              border: '3px solid rgba(255, 45, 75, 0.75)',
            }}
          />
        </>
      )}

      {/* CRT Scanlines + subtle cabinet flicker */}
      <div className="crt-scanlines crt-flicker absolute inset-0 opacity-45" />
    </div>
  );
};
