import React from 'react';

interface HandAndButtonProps {
  isPressed: boolean;
  cps: number;
  disabled: boolean;
  isArmed: boolean;
  isPanic: boolean;
  onTap: (clientX?: number, clientY?: number) => void;
  buttonRef: React.RefObject<HTMLButtonElement | null>;
}

/**
 * Centerpiece close-up illustration:
 * Stylized cyber-arcade hand hovering over a giant illuminated arcade button.
 * - Hand plunges downward and button cap depresses on every tap.
 * - At higher CPS, motion-blur ghost streaks, aura glow, and trembling intensify.
 */
export const HandAndButton: React.FC<HandAndButtonProps> = ({
  isPressed,
  cps,
  disabled,
  isArmed,
  isPanic,
  onTap,
  buttonRef,
}) => {
  const isFast = cps >= 5;
  const isOverdrive = cps >= 9;
  const isExtreme = cps >= 12;

  // Dynamic glow color based on speed & panic
  const buttonCoreColor = isPanic
    ? '#ff2a55'
    : isOverdrive
      ? '#f5ff00'
      : isFast
        ? '#ff2a85'
        : '#00f3ff';

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (disabled) return;
    // Prevent default browser double-tap behaviors while keeping instant response
    e.preventDefault();
    onTap(e.clientX, e.clientY);
  };

  return (
    <div className="no-select-tap relative flex flex-col items-center justify-center">
      {/* Close-up Hovering Hand Illustration positioned directly above the arcade button */}
      <div
        className={`pointer-events-none relative z-20 -mb-14 sm:-mb-16 transition-transform duration-75 ${
          isExtreme ? 'animate-hand-tremble' : ''
        }`}
        style={{
          transform: isPressed
            ? 'translateY(18px) scale(0.98) rotate(-2deg)'
            : 'translateY(0px) scale(1) rotate(0deg)',
          filter: isOverdrive
            ? 'drop-shadow(0 0 18px rgba(245, 255, 0, 0.75))'
            : isFast
              ? 'drop-shadow(0 0 14px rgba(255, 42, 133, 0.7))'
              : 'drop-shadow(0 0 10px rgba(0, 243, 255, 0.5))',
        }}
      >
        {/* Motion-blur ghost afterimage & speed streaks at high CPS */}
        {isFast && (
          <div
            className="absolute inset-0 -top-6 opacity-45 blur-[1.5px]"
            aria-hidden="true"
          >
            <svg
              viewBox="0 0 220 175"
              className="h-36 w-44 sm:h-44 sm:w-56"
              fill="none"
            >
              <path
                d="M128 8 L178 14 L182 88 L156 118 L120 122 L95 164 L78 158 L98 108 L64 98 L58 80 L94 74 L106 38 Z"
                stroke={isOverdrive ? '#f5ff00' : '#ff2a85'}
                strokeWidth="3"
                strokeDasharray="6 6"
              />
              {/* Vertical speed streaks */}
              <line x1="72" y1="15" x2="72" y2="75" stroke="#00f3ff" strokeWidth="2.5" />
              <line x1="88" y1="6" x2="88" y2="62" stroke="#ff2a85" strokeWidth="2.5" />
              <line x1="188" y1="20" x2="188" y2="95" stroke="#f5ff00" strokeWidth="2.5" />
            </svg>
          </div>
        )}

        {/* Primary Close-up Stylized Arcade Hand SVG */}
        <svg
          viewBox="0 0 220 175"
          className="h-36 w-44 sm:h-44 sm:w-56 overflow-visible"
          fill="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="handFill" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#261447" />
              <stop offset="55%" stopColor="#140929" />
              <stop offset="100%" stopColor="#090414" />
            </linearGradient>
            <linearGradient id="handRim" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#00f3ff" />
              <stop offset="50%" stopColor="#ff2a85" />
              <stop offset="100%" stopColor={isOverdrive ? '#f5ff00' : '#9d4edd'} />
            </linearGradient>
          </defs>

          {/* Wrist / Forearm Sleeve entering from upper-right */}
          <path
            d="M140 -10 L195 4 L186 78 C184 95 173 110 156 116 L124 123 L105 92 L120 42 Z"
            fill="url(#handFill)"
            stroke="url(#handRim)"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />

          {/* Cyber glove wrist cuff stripe */}
          <path
            d="M138 14 L186 26"
            stroke="#00f3ff"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path
            d="M134 26 L183 38"
            stroke="#ff2a85"
            strokeWidth="2"
            strokeLinecap="round"
            opacity="0.8"
          />

          {/* Thumb tucked slightly left */}
          <path
            d="M110 74 C92 70 72 72 62 82 C55 89 62 98 76 98 L104 98"
            fill="url(#handFill)"
            stroke="#00f3ff"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Curled Middle, Ring, Pinky fingers */}
          <path
            d="M116 118 C118 134 134 138 144 128 C152 120 148 106 138 102"
            fill="#190c33"
            stroke="#c084fc"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <path
            d="M138 116 C142 130 157 132 165 122 C172 114 166 102 156 98"
            fill="#190c33"
            stroke="#ff2a85"
            strokeWidth="2.8"
            strokeLinecap="round"
          />

          {/* Striking Index Finger poised directly onto the button cap */}
          <path
            d="M112 88 L90 148 C87 156 90 164 98 166 C106 168 113 162 117 152 L134 102"
            fill="url(#handFill)"
            stroke={isPressed ? '#f5ff00' : '#00f3ff'}
            strokeWidth="3.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Knuckle & finger joint highlights */}
          <path
            d="M103 118 L116 123"
            stroke="#ff2a85"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="M96 142 L107 146"
            stroke="#00f3ff"
            strokeWidth="2"
            strokeLinecap="round"
          />

          {/* Fingertip contact spark halo when pressed */}
          {isPressed && (
            <circle
              cx="100"
              cy="163"
              r="14"
              fill={isPanic ? '#ff2a55' : '#f5ff00'}
              opacity="0.55"
            />
          )}
        </svg>
      </div>

      {/* Giant Illuminated Arcade Button */}
      <div className="relative flex items-center justify-center">
        {/* Outer Ambient Neon Halo */}
        <div
          className="pointer-events-none absolute -inset-6 rounded-full blur-2xl transition-all duration-100"
          style={{
            background: buttonCoreColor,
            opacity: isPressed ? 0.55 : isArmed ? 0.35 : 0.22 + Math.min(0.45, cps * 0.035),
            transform: isPressed ? 'scale(1.08)' : 'scale(0.95)',
          }}
        />

        {/* Metallic Arcade Cabinet Collar / Bezel */}
        <div
          className="relative flex h-52 w-52 sm:h-64 sm:w-64 items-center justify-center rounded-full border-4 bg-[#0d081d] p-4 shadow-2xl"
          style={{
            borderColor: isPanic ? '#ff2a55' : '#2e1b5b',
            boxShadow: `0 18px 45px rgba(0,0,0,0.85), inset 0 0 24px rgba(0, 243, 255, 0.22), 0 0 32px ${buttonCoreColor}44`,
          }}
        >
          {/* Recessed Dark Well */}
          <div className="relative flex h-full w-full items-center justify-center rounded-full bg-[#05020b] p-2.5 shadow-[inset_0_10px_24px_rgba(0,0,0,0.95)]">
            {/* Interactive Plunger Cap */}
            <button
              ref={buttonRef}
              type="button"
              disabled={disabled}
              onPointerDown={handlePointerDown}
              aria-label="Tap Arcade Button"
              className="no-select-tap group relative flex h-full w-full cursor-pointer flex-col items-center justify-center rounded-full border-4 outline-none transition-transform duration-75 focus-visible:ring-4 focus-visible:ring-[#00f3ff] disabled:cursor-not-allowed"
              style={{
                borderColor: isPressed ? '#ffffff' : buttonCoreColor,
                transform: isPressed
                  ? 'translateY(8px) scale(0.94)'
                  : 'translateY(-4px) scale(1)',
                background: isPressed
                  ? `radial-gradient(circle at 50% 42%, #ffffff 0%, ${buttonCoreColor} 45%, #3b0764 100%)`
                  : `radial-gradient(circle at 50% 35%, ${buttonCoreColor}cc 0%, #9d4edd99 52%, #1d083d 100%)`,
                boxShadow: isPressed
                  ? `0 2px 0 #140529, 0 0 42px ${buttonCoreColor}, inset 0 0 28px #ffffff`
                  : `0 12px 0 #1b0938, 0 18px 34px rgba(0,0,0,0.85), 0 0 26px ${buttonCoreColor}88, inset 0 6px 18px rgba(255,255,255,0.45)`,
              }}
            >
              {/* Glossy Arcade Cap Highlight */}
              <div
                className="pointer-events-none absolute top-3 left-1/2 h-10 w-3/5 -translate-x-1/2 rounded-full bg-white/25 blur-[2px]"
                aria-hidden="true"
              />

              <span className="font-arcade relative z-10 text-2xl sm:text-3xl tracking-wider text-white drop-shadow-[0_3px_8px_rgba(0,0,0,0.9)]">
                TAP!
              </span>

              <span className="font-mono-tech relative z-10 mt-2 text-[11px] sm:text-xs font-bold tracking-widest text-white/90 uppercase">
                {isArmed ? 'First tap starts clock' : 'Click · Touch · Space'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
