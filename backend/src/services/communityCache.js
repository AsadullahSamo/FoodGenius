// Simple in-memory caches for community service
let trendingCache = { data: null, expiresAt: 0 };
let leaderboardCache = { data: null, expiresAt: 0 };

export function getTrendingCache() { return trendingCache; }
export function setTrendingCache(v) { trendingCache = v; }
export function getLeaderboardCache() { return leaderboardCache; }
export function setLeaderboardCache(v) { leaderboardCache = v; }
export function invalidateCommunityCaches() {
  trendingCache = { data: null, expiresAt: 0 };
  leaderboardCache = { data: null, expiresAt: 0 };
}
