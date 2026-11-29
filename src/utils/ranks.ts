import { LeaderboardEntry, RankTier } from '../types/game';

/**
 * Seven ascending arcade rank tiers based on total clicks in 10 seconds.
 */
export const RANK_TIERS: RankTier[] = [
  {
    id: 'rookie',
    level: 1,
    name: 'Rookie',
    minClicks: 0,
    maxClicks: 29,
    color: '#94a3b8',
    glowClass: 'text-slate-300',
    borderColor: 'border-slate-400/50',
    bgTint: 'bg-slate-500/15',
    tagline: 'Warm up those fingers',
  },
  {
    id: 'bronze',
    level: 2,
    name: 'Bronze Tapper',
    minClicks: 30,
    maxClicks: 49,
    color: '#fb923c',
    glowClass: 'text-orange-300',
    borderColor: 'border-orange-400/60',
    bgTint: 'bg-orange-500/15',
    tagline: 'Steady arcade rhythm',
  },
  {
    id: 'silver',
    level: 3,
    name: 'Silver Striker',
    minClicks: 50,
    maxClicks: 64,
    color: '#e2e8f0',
    glowClass: 'text-slate-100',
    borderColor: 'border-slate-200/70',
    bgTint: 'bg-slate-200/15',
    tagline: 'Crisp microswitch precision',
  },
  {
    id: 'gold',
    level: 4,
    name: 'Gold Gunner',
    minClicks: 65,
    maxClicks: 79,
    color: '#f5ff00',
    glowClass: 'text-[#f5ff00] glow-yellow',
    borderColor: 'border-[#f5ff00]/75',
    bgTint: 'bg-[#f5ff00]/15',
    tagline: 'Blistering trigger speed',
  },
  {
    id: 'platinum',
    level: 5,
    name: 'Platinum Pulse',
    minClicks: 80,
    maxClicks: 94,
    color: '#00f3ff',
    glowClass: 'text-[#00f3ff] glow-cyan',
    borderColor: 'border-[#00f3ff]/80',
    bgTint: 'bg-[#00f3ff]/15',
    tagline: 'High-voltage overdrive',
  },
  {
    id: 'diamond',
    level: 6,
    name: 'Diamond Demon',
    minClicks: 95,
    maxClicks: 109,
    color: '#c084fc',
    glowClass: 'text-purple-300',
    borderColor: 'border-purple-400/85',
    bgTint: 'bg-purple-500/20',
    tagline: 'Superhuman finger blur',
  },
  {
    id: 'neon-legend',
    level: 7,
    name: 'Neon Legend',
    minClicks: 110,
    maxClicks: null,
    color: '#ff2a85',
    glowClass: 'text-[#ff2a85] glow-magenta',
    borderColor: 'border-[#ff2a85]',
    bgTint: 'bg-[#ff2a85]/20',
    tagline: 'Cabinet Hall of Fame',
  },
];

const LEADERBOARD_KEY = 'neon_tap_10_leaderboard_v1';
const PLAYER_NAME_KEY = 'neon_tap_10_player_name_v1';
const BEST_TIER_KEY = 'neon_tap_10_best_tier_v1';

export function getRankForClicks(clicks: number): RankTier {
  for (let i = RANK_TIERS.length - 1; i >= 0; i--) {
    if (clicks >= RANK_TIERS[i].minClicks) {
      return RANK_TIERS[i];
    }
  }
  return RANK_TIERS[0];
}

export function loadLeaderboard(): LeaderboardEntry[] {
  try {
    const raw = localStorage.getItem(LEADERBOARD_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item) =>
          item &&
          typeof item.name === 'string' &&
          typeof item.clicks === 'number' &&
          typeof item.avgCps === 'number'
      )
      .slice(0, 10);
  } catch {
    return [];
  }
}

export function saveLeaderboardScore(entry: LeaderboardEntry): {
  updated: LeaderboardEntry[];
  placedRank: number | null;
  isNewHighScore: boolean;
} {
  const current = loadLeaderboard();
  const previousTopClicks = current.length > 0 ? current[0].clicks : -1;

  // Sort descending by clicks, then peakCps, then earlier timestamp
  const combined = [...current, entry].sort((a, b) => {
    if (b.clicks !== a.clicks) return b.clicks - a.clicks;
    if (b.peakCps !== a.peakCps) return b.peakCps - a.peakCps;
    return a.timestamp - b.timestamp;
  });

  const top10 = combined.slice(0, 10);
  const idx = top10.findIndex((item) => item.id === entry.id);
  const placedRank = idx >= 0 ? idx + 1 : null;
  const isNewHighScore = placedRank === 1 && entry.clicks > previousTopClicks;

  try {
    localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(top10));
  } catch {
    // Ignore storage quota errors gracefully
  }

  return { updated: top10, placedRank, isNewHighScore };
}

export function clearLeaderboard(): LeaderboardEntry[] {
  try {
    localStorage.removeItem(LEADERBOARD_KEY);
  } catch {
    // Ignore
  }
  return [];
}

export function loadSavedPlayerName(): string {
  try {
    const saved = localStorage.getItem(PLAYER_NAME_KEY);
    return saved ? saved.slice(0, 12) : 'PLAYER 1';
  } catch {
    return 'PLAYER 1';
  }
}

export function savePlayerName(name: string): void {
  try {
    localStorage.setItem(PLAYER_NAME_KEY, name.slice(0, 12));
  } catch {
    // Ignore
  }
}

export function loadBestTierLevel(): number {
  try {
    const raw = localStorage.getItem(BEST_TIER_KEY);
    const parsed = raw ? parseInt(raw, 10) : 0;
    return Number.isFinite(parsed) ? parsed : 0;
  } catch {
    return 0;
  }
}

export function saveBestTierLevel(level: number): void {
  try {
    localStorage.setItem(BEST_TIER_KEY, String(level));
  } catch {
    // Ignore
  }
}
