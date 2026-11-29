import React from 'react';
import { RankTier } from '../types/game';
import { RANK_TIERS } from '../utils/ranks';

interface RankLadderProps {
  currentTier?: RankTier | null;
  rankedUp?: boolean;
  previousBestLevel?: number;
}

/**
 * Glowing vertical staircase of all 7 NEON TAP 10 rank tiers.
 * Highest tier ("Neon Legend") sits at the summit; "Rookie" sits at the base.
 */
export const RankLadder: React.FC<RankLadderProps> = ({
  currentTier,
  rankedUp = false,
  previousBestLevel = 0,
}) => {
  // Display top-to-bottom: Neon Legend (7) down to Rookie (1)
  const descendingTiers = [...RANK_TIERS].reverse();

  return (
    <div className="rounded-xl border border-fuchsia-500/35 bg-[#0b0618]/85 p-4 sm:p-5 backdrop-blur-md">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="font-arcade text-xs sm:text-sm tracking-wider text-[#00f3ff] glow-cyan">
          RANK LADDER
        </h3>
        {rankedUp && (
          <span className="animate-rank-up font-arcade rounded border border-[#f5ff00] bg-[#f5ff00]/15 px-2.5 py-1 text-[10px] text-[#f5ff00] glow-yellow whitespace-nowrap">
            RANK UP!
          </span>
        )}
      </div>

      <div className="flex flex-col gap-2">
        {descendingTiers.map((tier) => {
          const isCurrent = currentTier?.id === tier.id;
          const isUnlocked = currentTier ? tier.level <= currentTier.level : false;
          const isNewlySurpassed =
            rankedUp &&
            currentTier &&
            tier.level === currentTier.level &&
            tier.level > previousBestLevel;

          // Subtle horizontal staircase step indent (higher tier steps further right on wider screens)
          const stepOffsetPx = (tier.level - 1) * 6;
          const rangeLabel =
            tier.maxClicks === null
              ? `${tier.minClicks}+`
              : `${tier.minClicks}–${tier.maxClicks}`;

          return (
            <div
              key={tier.id}
              style={{
                marginLeft: `min(${stepOffsetPx}px, 12%)`,
                boxShadow: isCurrent
                  ? `0 0 18px ${tier.color}55, inset 0 0 12px ${tier.color}25`
                  : undefined,
                borderColor: isCurrent ? tier.color : undefined,
              }}
              className={`relative flex items-center justify-between gap-3 rounded-lg border px-3 py-2 transition-all ${
                isCurrent
                  ? `${tier.bgTint} border-2 ${isNewlySurpassed ? 'animate-rank-up' : ''}`
                  : isUnlocked
                    ? 'border-white/20 bg-white/[0.04]'
                    : 'border-white/10 bg-black/30 opacity-60'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className="font-mono-tech inline-flex h-6 w-6 shrink-0 items-center justify-center rounded border text-xs font-bold"
                  style={{
                    borderColor: isCurrent || isUnlocked ? tier.color : 'rgba(255,255,255,0.2)',
                    color: isCurrent || isUnlocked ? tier.color : '#94a3b8',
                    backgroundColor: isCurrent ? `${tier.color}22` : 'transparent',
                  }}
                >
                  {tier.level}
                </span>
                <div className="min-w-0">
                  <div
                    className={`truncate text-sm font-bold tracking-wide ${
                      isCurrent ? tier.glowClass : isUnlocked ? 'text-white' : 'text-slate-400'
                    }`}
                  >
                    {tier.name}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {isCurrent && (
                  <span
                    className="font-arcade text-[9px] tracking-wider uppercase"
                    style={{ color: tier.color }}
                  >
                    {isNewlySurpassed ? 'NEW!' : 'YOU'}
                  </span>
                )}
                <span className="font-mono-tech text-xs font-bold text-slate-300 tabular-nums">
                  {rangeLabel} taps
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
