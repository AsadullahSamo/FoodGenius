import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Users, Trophy, Activity } from 'lucide-react';
import { getTrending, getLeaderboard } from '../../services/communityApiService';
import type { CommunityActivity, LeaderboardEntry } from '../../types/community';
import { Card, CardBody, CardHeader } from '../Common/ui/Card';
import CommunityFilters from './CommunityFilters';
import { userService } from '../../services/userService';
import { recipesService } from '../../services/recipesService';

export default function CommunityPage() {
  const [activeTab, setActiveTab] = useState<'feed' | 'recipes' | 'leaderboard'>('feed');
  const [feedItems, setFeedItems] = useState<CommunityActivity[]>([]);
  const [leaderboardItems, setLeaderboardItems] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [timeWindow, setTimeWindow] = useState<'7d' | '14d' | '30d'>('14d');
  const [userName, setUserName] = useState<Record<string, string>>({});
  const [recipeTitle, setRecipeTitle] = useState<Record<string, string>>({});
  const [reviewComment, setReviewComment] = useState<Record<string, string>>({});

  const navigate = useNavigate();

  useEffect(() => {
    (async () => {
      try {
        const [allActivity, leaderboard] = await Promise.all([
          getTrending({ limit: 50 }),
          getLeaderboard({ limit: 20 })
        ]);
        setFeedItems(allActivity);
        setLeaderboardItems(leaderboard);
      } catch (e) {
        setError('Failed to load community data');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const users = await userService.getAllUsers({ limit: 1000 });
        const m: Record<string, string> = {};
        users.forEach(u => { m[u.id] = u.name; });
        setUserName(m);
      } catch {

      }
    })();
  }, []);

  useEffect(() => {
    (async () => {
      const ids = Array.from(new Set((feedItems || [])
        .filter(i => i.resourceType === 'recipe' && i.resourceId)
        .map(i => String(i.resourceId))));
      if (ids.length === 0) return;
      const m: Record<string, string> = {};
      for (const id of ids.slice(0, 30)) { // cap to avoid too many requests
        try {
          const r = await recipesService.getRecipeById(id);
          m[id] = r.title || id;
        } catch {
          m[id] = id;
        }
      }
      setRecipeTitle(prev => ({ ...prev, ...m }));
    })();
  }, [feedItems]);

  useEffect(() => {
    (async () => {
      const items = (feedItems || []).filter(i => i.activityType === 'review_created' && i.metadata && (i.metadata as any).reviewId && i.resourceId);
      if (items.length === 0) return;
      // Group reviewIds by recipeId to minimize calls
      const byRecipe = new Map<string, string[]>();
      for (const it of items) {
        const rid = String((it.metadata as any).reviewId);
        const recId = String(it.resourceId);
        const arr = byRecipe.get(recId) || [];
        if (!arr.includes(rid)) arr.push(rid);
        byRecipe.set(recId, arr);
      }
      const out: Record<string, string> = {};
      for (const [recId, rids] of byRecipe.entries()) {
        try {
          const reviews = await recipesService.getRecipeReviews(recId, { limit: 100 });
          for (const rid of rids) {
            const rv = reviews.find(x => String(x.id) === rid);
            if (rv && rv.comment) out[rid] = String(rv.comment);
          }
        } catch {}
      }
      if (Object.keys(out).length) setReviewComment(prev => ({ ...prev, ...out }));
    })();
  }, [feedItems]);

  const filteredFeedItems = useMemo(() => {
    const now = Date.now();
    const days = timeWindow === '7d' ? 7 : timeWindow === '14d' ? 14 : 30;
    const cutoff = now - days * 24 * 60 * 60 * 1000;
    return feedItems.filter(i => {
      const t = new Date(i.createdAt || '').getTime();
      return !isNaN(t) ? t >= cutoff : true;
    });
  }, [feedItems, timeWindow]);
  
  const getCurrentItems = () => {
    switch (activeTab) {
      case 'feed':
        return filteredFeedItems;
      default:
        return [];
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
              <div className="flex items-center space-x-4 bg-white/10 rounded-lg p-1">
                <button
                  onClick={() => setActiveTab('feed')}
                  className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-all ${
                    activeTab === 'feed' 
                      ? 'bg-white text-green-700 shadow-md' 
                      : 'text-white/90 hover:bg-white/20'
                  }`}
                >
                  <Activity className="h-4 w-4" />
                  <span className="font-medium">Feed</span>
                </button>
                <button
                  onClick={() => {
                    setActiveTab('recipes')
                      navigate('/community-recipes');

                  }}
                  className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-all ${
                    activeTab === 'recipes' 
                      ? 'bg-white text-green-700 shadow-md' 
                      : 'text-white/90 hover:bg-white/20'
                  }`}
                >
                  <Activity className="h-4 w-4" />
                  <span className="font-medium">Recipes</span>
                </button>
                <button
                  onClick={() => setActiveTab('leaderboard')}
                  className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-all ${
                    activeTab === 'leaderboard' 
                      ? 'bg-white text-green-700 shadow-md' 
                      : 'text-white/90 hover:bg-white/20'
                  }`}
                >
                  <Trophy className="h-4 w-4" />
                  <span className="font-medium">Leaderboard</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab !== 'leaderboard' ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Main Content Area */}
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
                      timeWindow={timeWindow}
                      onTimeWindowChange={(value) => setTimeWindow(value)}
                    />
                  }
                />
              </Card>
              
              {getCurrentItems().length === 0 && (
                <Card className="bg-white/60 backdrop-blur-sm shadow-lg border-0">
                  <CardBody className="text-center py-12">
                    <Activity className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                    <p className="text-gray-500">No activity yet.</p>
                    <p className="text-sm text-gray-400 mt-2">Be the first to share something with the community!</p>
                  </CardBody>
                </Card>
              )}
              
              {getCurrentItems().map((it) => {
                const meta = (it.metadata || {}) as any;
                const isReview = it.activityType === 'review_created' && meta.reviewId;
                return (
                  <Card key={it.id} className="bg-white/60 backdrop-blur-sm shadow-lg border-0 hover:shadow-xl transition-all duration-300">
                    <CardBody className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          {(() => {
                            const name = userName[it.userId] || '';
                            const initial = (name.trim()[0] || it.userId[0] || 'U').toUpperCase();
                            const colors = [
                              'from-green-400 to-emerald-500',
                              'from-blue-400 to-indigo-500',
                              'from-rose-400 to-pink-500',
                              'from-amber-400 to-orange-500',
                              'from-teal-400 to-cyan-500',
                              'from-purple-400 to-fuchsia-500',
                              'from-lime-400 to-green-600',
                              'from-sky-400 to-blue-600',
                            ];
                            const idx = Math.abs(Array.from((name || it.userId)).reduce((a, c) => a + c.charCodeAt(0), 0)) % colors.length;
                            const bg = colors[idx];
                            return (
                              <div className={`w-10 h-10 bg-gradient-to-br ${bg} rounded-full flex items-center justify-center text-white font-semibold`}>
                                {initial}
                              </div>
                            );
                          })()}
                          <div>
                            <div className="text-sm font-semibold text-gray-800">
                              {(userName[it.userId] || `User ${it.userId.slice(0, 8)}`)}
                            </div>
                            <div className="text-xs text-gray-500">
                              {new Date(it.createdAt || '').toLocaleString()}
                            </div>
                          </div>
                        </div>
                        <div className="text-xs font-semibold">
                          {it.activityType === 'review_created' && (
                            <span className="px-2 py-1 rounded-full bg-blue-50 text-blue-600">wrote Review</span>
                          )}
                          {it.activityType === 'recipe_shared' && (
                            <span className="px-2 py-1 rounded-full bg-purple-50 text-purple-600">shared Recipe</span>
                          )}
                        </div>
                      </div>
                      
                      {it.resourceType && (
                        <div className="text-sm text-gray-600 bg-gray-50 px-3 py-2 rounded-lg">
                          {it.resourceType === 'recipe' ? (
                            <span><span className="font-medium">Recipe</span> • {recipeTitle[String(it.resourceId)] || String(it.resourceId)}</span>
                          ) : (
                            <span><span className="font-medium">{it.resourceType}</span> • {it.resourceId}</span>
                          )}
                        </div>
                      )}
                      
                      {isReview && (
                        <div className="border-l-4 border-green-500 pl-4 text-sm text-gray-700">
                          {(reviewComment[String(meta.reviewId)] || '').trim().length > 0 ? (
                            <p className="whitespace-pre-wrap">{(reviewComment[String(meta.reviewId)] || '').slice(0, 220)}{(reviewComment[String(meta.reviewId)] || '').length > 220 ? '…' : ''}</p>
                          ) : (
                            <p className="italic text-gray-400">No comment provided.</p>
                          )}
                        </div>
                      )}
                    </CardBody>
                  </Card>
                );
              })}
            </div>
            
            {/* Sidebar */}
            <div className="space-y-6">
              
              <Card className="bg-white/80 backdrop-blur-sm shadow-xl border-0">
                <CardHeader 
                  title={
                    <div className="flex items-center space-x-2">
                      <Users className="h-5 w-5 text-green-600" />
                      <h3 className="font-bold text-gray-900">Top Members</h3>
                    </div>
                  }
                />
                <CardBody>
                  <div className="space-y-3">
                    {leaderboardItems.slice(0, 5).map((entry, index) => (
                      <div key={entry.userId} className="flex items-center space-x-3 p-2 bg-gray-50 rounded-lg">
                        <div className="w-6 h-6 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-full flex items-center justify-center text-white text-xs font-bold">
                          {index + 1}
                        </div>
                        <div className="w-8 h-8 bg-gradient-to-br from-green-400 to-emerald-500 rounded-full flex items-center justify-center text-white font-semibold text-sm">
                          {(entry.displayName || entry.userId).charAt(0).toUpperCase()}
                        </div>
                        <div className="flex-1">
                          <div className="text-sm font-medium text-gray-800">
                            {entry.displayName || `User ${entry.userId.slice(0, 8)}`}
                          </div>
                          <div className="text-xs text-gray-500">
                            Score: {Math.round(entry.score)}
                          </div>
                        </div>
                      </div>
                    ))}
                    {leaderboardItems.length === 0 && (
                      <p className="text-gray-500 text-sm text-center py-4">No leaderboard data</p>
                    )}
                  </div>
                </CardBody>
              </Card>
            </div>
          </div>
        ) : (
          // Full Leaderboard View
          <div className="max-w-4xl mx-auto">
            <Card className="bg-white/80 backdrop-blur-sm shadow-xl border-0">
              <CardHeader 
                title={
                  <div className="flex items-center space-x-3">
                    <Trophy className="h-6 w-6 text-green-600" />
                    <h2 className="text-2xl font-bold text-gray-900">Community Leaderboard</h2>
                  </div>
                }
              />
              <CardBody>
                <div className="space-y-4">
                  {leaderboardItems.map((entry, index) => (
                    <div 
                      key={entry.userId} 
                      className={`flex items-center space-x-4 p-4 rounded-lg border-2 transition-all ${
                        index === 0 
                          ? 'border-yellow-300 bg-gradient-to-r from-yellow-50 to-orange-50' 
                          : index === 1 
                            ? 'border-gray-300 bg-gradient-to-r from-gray-50 to-slate-50'
                            : index === 2
                              ? 'border-amber-300 bg-gradient-to-r from-amber-50 to-yellow-50'
                              : 'border-gray-200 bg-white'
                      }`}
                    >
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white text-lg font-bold ${
                        index === 0 
                          ? 'bg-gradient-to-br from-yellow-400 to-orange-500' 
                          : index === 1 
                            ? 'bg-gradient-to-br from-gray-400 to-slate-500'
                            : index === 2
                              ? 'bg-gradient-to-br from-amber-400 to-orange-400'
                              : 'bg-gradient-to-br from-green-400 to-emerald-500'
                      }`}>
                        {index < 3 ? ['🥇', '🥈', '🥉'][index] : index + 1}
                      </div>
                      
                      <div className="w-12 h-12 bg-gradient-to-br from-green-400 to-emerald-500 rounded-full flex items-center justify-center text-white font-bold text-lg">
                        {(entry.displayName || entry.userId).charAt(0).toUpperCase()}
                      </div>
                      
                      <div className="flex-1">
                        <div className="text-lg font-semibold text-gray-800">
                          {entry.displayName || `User ${entry.userId.slice(0, 8)}`}
                        </div>
                        <div className="text-sm text-gray-500">
                          Community Score: {Math.round(entry.score)} points
                        </div>
                      </div>
                      
                      <div className="flex items-center space-x-3">
                        <div className={`text-2xl font-bold ${
                          index === 0 
                            ? 'text-yellow-600' 
                            : index === 1 
                              ? 'text-gray-600'
                              : index === 2
                                ? 'text-amber-600'
                                : 'text-green-600'
                        }`}>
                          #{index + 1}
                        </div>
                        
                      </div>
                    </div>
                  ))}
                  
                  {leaderboardItems.length === 0 && (
                    <div className="text-center py-12">
                      <Trophy className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                      <p className="text-gray-500 text-lg">No leaderboard data available</p>
                      <p className="text-gray-400 text-sm mt-2">Start participating to see rankings!</p>
                    </div>
                  )}
                </div>
              </CardBody>
            </Card>
          </div>
        )}
      </main>
    </div>
  );
}