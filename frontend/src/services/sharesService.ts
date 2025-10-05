import api from './api';

interface ShareRequest {
  recipeId?: string;
  mealPlanId?: string;
  contentType?: string;
  caption?: string;
  platformsShared?: string[];
  communityVisibility?: boolean;
}

export async function recordShare(shareData: ShareRequest) {
  const response = await api.post('/social-shares', shareData);
  return response.data;
}