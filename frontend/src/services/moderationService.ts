import api from './api';

export async function moderateReview(reviewId: string) {
  const res = await api.post(`/moderation/reviews/${reviewId}/moderate`);
  return res.data;
}

export async function bulkModerate(limit = 100) {
  const res = await api.post(`/moderation/bulk?limit=${limit}`);
  return res.data;
}
