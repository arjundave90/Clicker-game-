import React, { useState } from 'react';
import { Trash2, Trophy } from 'lucide-react';
import { LeaderboardEntry } from '../types/game';

interface LeaderboardPanelProps {
  entries: LeaderboardEntry[];
  highlightEntryId?: string | null;
  onClear?: () => void;
}

/**
 * Top 10 localStorage Arcade Leaderboard showing Rank, Name, Clicks, and Avg CPS.
 */
export const LeaderboardPanel: React.FC<LeaderboardPanelProps> = ({
  entries,
  highlightEntryId,
  onClear,
}) => {
  const [confirmClear, setConfirmClear] = useState(false);

  const handleClearClick = () => {
    if (!confirmClear) {
      setConfirmClear(true);
      return;
    }
    setConfirmClear(false);
    onClear?.();
  };

  return (
    <div className="rounded-xl border border-cyan-400/35 bg-[#0b0618]/85 p-4 sm:p-5 backdrop-blur-md">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Trophy className="h-4 w-4 text-[#f5ff00]" aria-hidden="true" />
          <h3 className="font-arcade text-xs sm:text-sm tracking-wider text-[#ff2a85] glow-magenta">
            TOP 10 CABINET
          </h3>
        </div>

        {onClear && entries.length > 0 && (
          <button
            type="button"
            onClick={handleClearClick}
            onBlur={() => setConfirmClear(false)}
            className="inline-flex items-center gap-1.5 rounded border border-white/15 px-2.5 py-1 text-xs font-semibold text-slate-300 transition-colors hover:border-red-400/70 hover:text-red-300 focus-visible:ring-2 focus-visible:ring-[#00f3ff] whitespace-nowrap"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{confirmClear ? 'Confirm Reset' : 'Reset'}</span>
          </button>
        )}
      </div>

      {entries.length === 0 ? (
        <div className="flex min-h-[210px] flex-col items-center justify-center rounded-lg border border-dashed border-white/15 bg-black/25 p-6 text-center">
          <p className="font-arcade text-xs text-cyan-300">NO SCORES YET</p>
          <p className="mt-2 text-sm text-slate-400">
            Play a 10-second round to claim #1 on this cabinet.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-white/15 text-[11px] uppercase tracking-wider text-slate-400">
                <th className="py-2 pr-2 font-mono-tech">Rank</th>
                <th className="py-2 px-2 font-mono-tech">Player</th>
                <th className="py-2 px-2 text-right font-mono-tech">Clicks</th>
                <th className="py-2 pl-2 text-right font-mono-tech">CPS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {entries.map((entry, idx) => {
                const rank = idx + 1;
                const isHighlighted = highlightEntryId === entry.id;
                const isFirst = rank === 1;

                return (
                  <tr
                    key={entry.id}
                    className={`transition-colors ${
                      isHighlighted
                        ? 'bg-fuchsia-500/20 shadow-[inset_0_0_16px_rgba(255,42,133,0.3)]'
                        : isFirst
                          ? 'bg-[#f5ff00]/[0.06]'
                          : 'hover:bg-white/[0.04]'
                    }`}
                  >
                    <td className="py-2.5 pr-2 font-mono-tech text-sm font-bold tabular-nums">
                      <span
                        className={
                          isFirst
                            ? 'text-[#f5ff00] glow-yellow'
                            : rank === 2
                              ? 'text-[#00f3ff]'
                              : rank === 3
                                ? 'text-[#ff2a85]'
                                : 'text-slate-400'
                        }
                      >
                        #{rank}
                      </span>
                    </td>
                    <td className="py-2.5 px-2 max-w-[140px]">
                      <div className="flex items-center gap-2">
                        <span
                          className={`truncate text-sm font-bold tracking-wide ${
                            isHighlighted ? 'text-white' : 'text-slate-100'
                          }`}
                        >
                          {entry.name}
                        </span>
                        {isHighlighted && (
                          <span className="font-arcade shrink-0 text-[9px] text-[#00f3ff] glow-cyan">
                            NEW
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono-tech text-sm font-bold text-white tabular-nums">
                      {entry.clicks}
                    </td>
                    <td className="py-2.5 pl-2 text-right font-mono-tech text-sm text-cyan-300 tabular-nums">
                      {entry.avgCps.toFixed(1)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
