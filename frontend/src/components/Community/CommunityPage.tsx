import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Users, TrendingUp, Trophy, Activity } from 'lucide-react';
import { getFeed, follow as followApi, unfollow as unfollowApi } from '../../services/communityApiService';
import type { CommunityActivity } from '../../types/community';
import Leaderboard from './Leaderboard';
import ReviewCard from './ReviewCard';
import RecipeStatsWidget from './RecipeStatsWidget';
import { useToast } from '../../hooks/useToast';
import Trending from './Trending';
import { Button } from '../Common/ui/Button';
import { Card, CardBody, CardHeader } from '../Common/ui/Card';
import CommunityFilters from './CommunityFilters';
import RecipeDiscoveryFilters, { type DiscoveryFilter } from '../RecipeDiscovery/RecipeDiscoveryFilters';
import TrendingRecipes from '../RecipeDiscovery/TrendingRecipes';

export default function CommunityPage() {
  const [items, setItems] = useState<CommunityActivity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filterType, setFilterType] = useState<'all' | CommunityActivity['activityType']>('all');
  const [timeWindow, setTimeWindow] = useState<'7d' | '14d' | '30d'>('14d');
  const [discoveryFilter, setDiscoveryFilter] = useState<DiscoveryFilter>('recipes');
  const { show } = useToast();

  useEffect(() => {
    (async () => {
      try {
        const [feed] = await Promise.all([getFeed()]);
        setItems(feed);
      } catch (e) {
        setError('Failed to load community feed');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const filteredItems = useMemo(() => {
    const typeFiltered = filterType === 'all' ? items : items.filter(i => i.activityType === filterType);
    // For now, timeWindow affects only labeling; backend already limits by recency. Could filter client-side by createdAt.
    return typeFiltered;
  }, [items, filterType, timeWindow]);

  const follow = async (userId: string) => {
    try {
      await followApi(userId);
      show('Following user', 'success');
    } catch {
      show('Failed to follow', 'error');
    }
  };
  const unfollow = async (userId: string) => {
    try {
      await unfollowApi(userId);
      show('Unfollowed user', 'success');
    } catch {
      show('Failed to unfollow', 'error');
    }
  };

  if (loading) return (
    <div className="min-h-screen bg-gray-50">
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <Users className="h-12 w-12 text-green-600 mx-auto mb-4 animate-pulse" />
          <p className="text-gray-600">Loading community...</p>
        </div>
      </div>
    </div>
  );
  
  if (error) return (
    <div className="min-h-screen bg-gray-50">
      <div className="p-4 text-center">
        <div className="text-red-600 mb-4">
          <Users className="h-12 w-12 mx-auto mb-2" />
          <p>{error}</p>
        </div>
      </div>
    </div>
  );
  
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Beautiful Header */}
      <header className="bg-gradient-to-r from-emerald-600 via-green-600 to-teal-600 shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between py-6">
            <div className="flex items-center space-x-4">
              <Link
                to="/dashboard"
                className="flex items-center space-x-2 px-3 py-2 bg-white/10 hover:bg-white/20 rounded-lg transition-colors text-white"
              >
                <ArrowLeft className="h-5 w-5" />
                <span className="font-medium">Back</span>
              </Link>
              
              <div className="flex items-center space-x-3">
                <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center shadow-md">
                  <Users className="h-6 w-6 text-green-600" />
                </div>
                <div>
                  <h1 className="text-2xl font-bold text-white">Community</h1>
                  <p className="text-emerald-100 text-sm">Connect, Share, and Discover</p>
                </div>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              <div className="hidden sm:flex items-center space-x-6 text-white/90">
                <div className="text-center">
                  <Activity className="h-5 w-5 mx-auto mb-1" />
                  <p className="text-xs font-medium">Active Feed</p>
                </div>
                <div className="text-center">
                  <TrendingUp className="h-5 w-5 mx-auto mb-1" />
                  <p className="text-xs font-medium">Trending</p>
                </div>
                <div className="text-center">
                  <Trophy className="h-5 w-5 mx-auto mb-1" />
                  <p className="text-xs font-medium">Leaderboard</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Community Feed */}
          <div className="lg:col-span-2 space-y-6">
            <Card className="bg-white/80 backdrop-blur-sm shadow-xl border-0">
              <CardHeader
                title={
                  <div className="flex items-center space-x-3">
                    <Activity className="h-5 w-5 text-green-600" />
                    <h2 className="text-xl font-bold text-gray-900">Community Feed</h2>
                  </div>
                }
                actions={
                  <CommunityFilters
                    filterType={filterType}
                    onFilterChange={(value) => setFilterType(value)}
                    timeWindow={timeWindow}
                    onTimeWindowChange={(value) => setTimeWindow(value)}
                  />
                }
              />
            </Card>
            {filteredItems.length === 0 && (
              <Card className="bg-white/60 backdrop-blur-sm shadow-lg border-0">
                <CardBody className="text-center py-12">
                  <Activity className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-500">No recent activity yet.</p>
                  <p className="text-sm text-gray-400 mt-2">Be the first to share something with the community!</p>
                </CardBody>
              </Card>
            )}
            
            {filteredItems.map((it) => {
              const meta = (it.metadata || {}) as any;
              const isReview = it.activityType === 'review_created' && meta.reviewId;
              return (
                <Card key={it.id} className="bg-white/60 backdrop-blur-sm shadow-lg border-0 hover:shadow-xl transition-all duration-300">
                  <CardBody className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 bg-gradient-to-br from-green-400 to-emerald-500 rounded-full flex items-center justify-center text-white font-semibold">
                          {it.userId.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div className="text-sm font-semibold text-gray-800 capitalize">
                            {it.activityType.replace(/_/g, ' ')}
                          </div>
                          <div className="text-xs text-gray-500">
                            {new Date(it.createdAt || '').toLocaleString()}
                          </div>
                        </div>
                      </div>
                      <div className="flex space-x-2">
                        <Button variant="secondary" className="text-xs py-1 px-3" onClick={() => follow(it.userId)}>Follow</Button>
                        <Button variant="ghost" className="text-xs py-1 px-3" onClick={() => unfollow(it.userId)}>Unfollow</Button>
                      </div>
                    </div>
                    
                    {it.resourceType && (
                      <div className="text-sm text-gray-600 bg-gray-50 px-3 py-2 rounded-lg">
                        <span className="font-medium">{it.resourceType}</span> • {it.resourceId}
                      </div>
                    )}
                    
                    {isReview ? (
                      <div className="border-l-4 border-green-500 pl-4">
                        <ReviewCard
                          review={{
                            id: String(meta.reviewId),
                            userId: it.userId,
                            recipeId: String(it.resourceId || ''),
                            rating: Number(meta.rating || 0),
                            helpfulnessVotes: 0,
                            isModerated: false,
                            createdAt: it.createdAt,
                          }}
                        />
                      </div>
                    ) : null}
                    
                    {it.resourceType === 'recipe' && it.resourceId ? (
                      <div className="bg-green-50 p-3 rounded-lg">
                        <RecipeStatsWidget recipeId={String(it.resourceId)} />
                      </div>
                    ) : null}
                  </CardBody>
                </Card>
              );
            })}
          </div>
          
          {/* Sidebar */}
          <div className="space-y-6" aria-label="Discovery">
            <Card className="bg-white/80 backdrop-blur-sm shadow-xl border-0">
              <CardHeader 
                title={
                  <div className="flex items-center space-x-2">
                    <TrendingUp className="h-5 w-5 text-green-600" />
                    <h3 className="font-bold text-gray-900">Recipe Discovery</h3>
                  </div>
                }
              />
              <CardBody>
                <RecipeDiscoveryFilters value={discoveryFilter} onChange={setDiscoveryFilter} />
              </CardBody>
            </Card>
            
            <Card className="bg-white/80 backdrop-blur-sm shadow-xl border-0">
              <CardBody>
                <TrendingRecipes filter={discoveryFilter} />
              </CardBody>
            </Card>
            
            <Card className="bg-white/80 backdrop-blur-sm shadow-xl border-0">
              <CardHeader 
                title={
                  <div className="flex items-center space-x-2">
                    <Users className="h-5 w-5 text-green-600" />
                    <h3 className="font-bold text-gray-900">Trending Members</h3>
                  </div>
                }
              />
              <CardBody>
                <Trending limit={10} showFollow onFollow={(uid) => follow(uid)} />
              </CardBody>
            </Card>
            
            <Card className="bg-white/80 backdrop-blur-sm shadow-xl border-0">
              <CardHeader 
                title={
                  <div className="flex items-center space-x-2">
                    <Trophy className="h-5 w-5 text-green-600" />
                    <h3 className="font-bold text-gray-900">Leaderboard</h3>
                  </div>
                }
              />
              <CardBody>
                <Leaderboard />
              </CardBody>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}