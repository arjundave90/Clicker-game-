export type GamePhase =
  | 'TITLE'
  | 'LEADERBOARD'
  | 'COUNTDOWN'
  | 'ARMED'
  | 'PLAYING'
  | 'TIME_UP'
  | 'RESULTS';

export interface RankTier {
  id: string;
  level: number;
  name: string;
  minClicks: number;
  maxClicks: number | null;
  color: string;
  glowClass: string;
  borderColor: string;
  bgTint: string;
  tagline: string;
}

export interface LeaderboardEntry {
  id: string;
  name: string;
  clicks: number;
  avgCps: number;
  peakCps: number;
  rankName: string;
  timestamp: number;
}

export interface RoundSummary {
  entryId: string;
  playerName: string;
  clicks: number;
  avgCps: number;
  peakCps: number;
  tier: RankTier;
  previousBestTierLevel: number;
  rankedUp: boolean;
  isNewHighScore: boolean;
  leaderboardRank: number | null; // 1..10 if placed in top 10
}
