import api from './api';
import type { CommunityActivity, LeaderboardEntry, RecipeStats } from '../types/community';

export async function getFeed(params?: { limit?: number; offset?: number }): Promise<CommunityActivity[]> {
  const res = await api.get('/community/feed', { params });
  return res.data.data || [];
}

export async function getTrending(params?: { limit?: number }): Promise<CommunityActivity[]> {
  const res = await api.get('/community/trending', { params });
  return res.data.data || [];
}

export async function getLeaderboard(params?: { limit?: number }): Promise<LeaderboardEntry[]> {
  const res = await api.get('/community/leaderboard', { params });
  return res.data.data || [];
}

export async function getRecipeStats(recipeId: string): Promise<RecipeStats> {
  const res = await api.get(`/community/recipes/${recipeId}/stats`);
  return res.data.data as RecipeStats;
}

