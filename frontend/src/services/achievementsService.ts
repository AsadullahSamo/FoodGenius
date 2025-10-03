import api from './api';
import type { Achievement } from '../types/achievements';

export async function listAchievements(): Promise<Achievement[]> {
  const res = await api.get('/achievements');
  return res.data?.data || [];
}
