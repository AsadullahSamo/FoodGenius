import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Users, Trophy, Activity, ArrowUpRight, Share2, MessageSquare } from 'lucide-react';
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
  const [activityFilter, setActivityFilter] = useState<'all' | 'shared' | 'review'>('all');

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
      for (const id of ids.slice(0, 30)) {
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
    const timeFiltered = feedItems.filter(i => {
      const t = new Date(i.createdAt || '').getTime();
      return !isNaN(t) ? t >= cutoff : true;
    });
    return timeFiltered.filter(i => {
      if (activityFilter === 'all') return true;
      if (activityFilter === 'shared') return i.activityType === 'recipe_shared';
      // 'review'
      return i.activityType === 'review_created';
    });
  }, [feedItems, timeWindow, activityFilter]);

  const formatRelativeTime = (dateStr?: string) => {
    if (!dateStr) return '';
    const diff = Date.now() - new Date(dateStr).getTime();
    if (isNaN(diff)) return '';
    const sec = Math.floor(diff / 1000);
    if (sec < 60) return `${sec}s ago`;
    const min = Math.floor(sec / 60);
    if (min < 60) return `${min}m ago`;
    const hr = Math.floor(min / 60);
    if (hr < 24) return `${hr}h ago`;
    const day = Math.floor(hr / 24);
    if (day < 30) return `${day}d ago`;
    const mo = Math.floor(day / 30);
    if (mo < 12) return `${mo}mo ago`;
    const yr = Math.floor(mo / 12);
    return `${yr}y ago`;
  };
  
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
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 py-6">
            <div className="flex items-center space-x-4">
              <Link
                to="/dashboard"
                className="flex items-center space-x-2 px-3 py-2 bg-white/10 hover:bg-white/20 rounded-lg transition-colors text-white"
              >
                <ArrowLeft className="h-5 w-5" />
                <span className="font-medium">Back</span>
              </Link>
              
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 sm:w-12 sm:h-12 bg-white rounded-xl flex items-center justify-center shadow-md">
                  <Users className="h-5 w-5 sm:h-6 sm:w-6 text-green-600" />
                </div>
                <div>
                  <h1 className="text-xl sm:text-2xl font-bold text-white">Community</h1>
                  <p className="text-emerald-100 text-xs sm:text-sm">Connect, Share, and Discover</p>
                </div>
              </div>
            </div>
            
            <div className="w-full md:w-auto">
              <div className="overflow-x-auto no-scrollbar -mx-1 px-1">
                <div className="inline-flex items-center space-x-2 md:space-x-4 bg-white/10 rounded-lg p-1 whitespace-nowrap">
                <button
                  onClick={() => setActiveTab('feed')}
                  className={`flex items-center space-x-2 px-3 py-1.5 md:px-4 md:py-2 rounded-lg transition-all ${
                    activeTab === 'feed' 
                      ? 'bg-white text-green-700 shadow-md' 
                      : 'text-white/90 hover:bg-white/20'
                  }`}
                >
                  <Activity className="h-4 w-4" />
                  <span className="font-medium text-xs md:text-sm">Feed</span>
                </button>
                <button
                  onClick={() => { setActiveTab('recipes'); navigate('/community-recipes'); }}
                  className={`flex items-center space-x-2 px-3 py-1.5 md:px-4 md:py-2 rounded-lg transition-all ${
                    activeTab === 'recipes' 
                      ? 'bg-white text-green-700 shadow-md' 
                      : 'text-white/90 hover:bg-white/20'
                  }`}
                >
                  <Activity className="h-4 w-4" />
                  <span className="font-medium text-xs md:text-sm">Recipes</span>
                </button>
                <button
                  onClick={() => setActiveTab('leaderboard')}
                  className={`flex items-center space-x-2 px-3 py-1.5 md:px-4 md:py-2 rounded-lg transition-all ${
                    activeTab === 'leaderboard' 
                      ? 'bg-white text-green-700 shadow-md' 
                      : 'text-white/90 hover:bg-white/20'
                  }`}
                >
                  <Trophy className="h-4 w-4" />
                  <span className="font-medium text-xs md:text-sm">Leaderboard</span>
                </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

    {/* Main Content */}
    <main className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-8">
        {activeTab !== 'leaderboard' ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Main Content Area */}
            <div className="lg:col-span-2 space-y-6">
              <Card className="backdrop-blur-sm shadow-xl border-green-500 bg-gradient-to-br from-green-50 to-emerald-50 shadow-md hover:shadow-lg pb-3">
                <CardHeader
                  title={
                    <div className="flex items-center space-x-3">
                      <Activity className="h-5 w-5 text-green-600" />
                      <h2 className="text-xl font-bold text-gray-900">Community Feed</h2>
                    </div>
                  }
                  actions={
                    <div className="flex items-center gap-3 flex-wrap md:flex-nowrap">
                      <div className="overflow-x-auto no-scrollbar -mx-1 px-1">
                        <div className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white p-1 whitespace-nowrap">
                          <button
                            onClick={() => setActivityFilter('all')}
                            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${activityFilter === 'all' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'text-gray-700 hover:bg-gray-50'}`}
                            aria-pressed={activityFilter === 'all'}
                          >
                            All
                          </button>
                          <button
                            onClick={() => setActivityFilter('shared')}
                            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${activityFilter === 'shared' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'text-gray-700 hover:bg-gray-50'}`}
                            aria-pressed={activityFilter === 'shared'}
                          >
                            <Share2 className="h-3.5 w-3.5" />
                            Shared
                          </button>
                          <button
                            onClick={() => setActivityFilter('review')}
                            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${activityFilter === 'review' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'text-gray-700 hover:bg-gray-50'}`}
                            aria-pressed={activityFilter === 'review'}
                          >
                            <MessageSquare className="h-3.5 w-3.5" />
                            Reviews
                          </button>
                        </div>
                      </div>
                      <CommunityFilters
                        timeWindow={timeWindow}
                        onTimeWindowChange={(value) => setTimeWindow(value)}
                      />
                    </div>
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
                  <Card key={it.id} className="bg-white/60 border-green-300 bg-gradient-to-br from-green-50 to-emerald-50 shadow-md hover:shadow-lg hover:shadow-xl transition-all duration-300 pt-2">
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
                              <div className={`w-9 h-9 sm:w-10 sm:h-10 bg-gradient-to-br ${bg} rounded-full flex items-center justify-center text-white font-semibold`}>
                                {initial}
                              </div>
                            );
                          })()}
                          <div>
                            <div className="text-sm font-semibold text-gray-800">
                              {(userName[it.userId] || `User ${it.userId.slice(0, 8)}`)}
                            </div>
                            <div className="text-xs text-gray-500">
                              {formatRelativeTime(it.createdAt)}
                            </div>
                          </div>
                        </div>
                        <div className="text-sm font-semibold">
                          {it.activityType === 'review_created' && (
                            <span className="px-2 py-1 rounded-full bg-blue-50 text-blue-600">Wrote Review</span>
                          )}
                          {it.activityType === 'recipe_shared' && (
                            <span className="px-2 py-1 rounded-full bg-purple-50 text-purple-600">Shared Recipe</span>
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

                      {/* Quick actions */}
                      {it.resourceType === 'recipe' && it.resourceId && (
                        <div className="pt-2 mt-2 border-t border-gray-100 flex justify-end">
                          <Link
                            to={`/recipes/${it.resourceId}`}
                            className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-3 py-1.5 rounded-lg transition-colors"
                          >
                            View recipe
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </Link>
                        </div>
                      )}
                    </CardBody>
                  </Card>
                );
              })}
            </div>
            
            {/* Sidebar */}
            <div className="space-y-6">
              
              <Card className="backdrop-blur-sm shadow-xl border-green-500 bg-gradient-to-br from-green-50 to-emerald-50 shadow-md">
                <CardHeader  className="pb-4"
                  title={
                    <div className="flex items-center space-x-2">
                      <Users className="h-5 w-5 text-green-600" />
                      <h3 className="font-bold text-gray-900">Top Members</h3>
                    </div>
                  }
                  actions={
                    <button
                      onClick={() => setActiveTab('leaderboard')}
                      className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-2.5 py-1.5 rounded-lg transition-colors"
                    >
                      View leaderboard
                    </button>
                  }
                />
                <CardBody>
                  <div className="space-y-3">
                    {(() => {
                      const topFive = leaderboardItems.slice(0, 5);
                      return topFive.map((entry, index) => {
                        const score = Math.round(entry.score);
                        const label = entry.displayName || `User ${entry.userId.slice(0, 8)}`;
                        const initial = (label.trim()[0] || 'U').toUpperCase();
                        const rankChip = index < 3 ? ['🥇', '🥈', '🥉'][index] : `#${index + 1}`;
                        return (
                          <div key={entry.userId} className="p-3 rounded-xl border border-gray-200 bg-white shadow-md hover:shadow-lg transition-shadow duration-200">
                            <div className="flex items-center gap-3">
                              <span className="inline-flex h-7 min-w-7 px-2 items-center justify-center rounded-full bg-gray-100 text-gray-700 text-xs font-semibold">
                                {rankChip}
                              </span>
                              <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center text-gray-700 font-semibold text-sm">
                                {initial}
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-semibold text-gray-800 truncate">{label}</p>
                              </div>
                              <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 text-xs font-semibold">
                                {score} pts
                              </span>
                            </div>
                          </div>
                        );
                      });
                    })()}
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
                <div className="space-y-3">
                  {leaderboardItems.map((entry, index) => {
                    const score = Math.round(entry.score);
                    const label = entry.displayName || `User ${entry.userId.slice(0, 8)}`;
                    const initial = (label.trim()[0] || 'U').toUpperCase();
                    const rankChip = index < 3 ? ['🥇', '🥈', '🥉'][index] : `#${index + 1}`;
                    return (
                      <div
                        key={entry.userId}
                        className="flex items-center gap-3 p-4 rounded-xl border border-gray-200 bg-white hover:shadow-sm transition-shadow"
                      >
                        <span className="inline-flex h-8 min-w-8 px-2 items-center justify-center rounded-full bg-gray-100 text-gray-700 text-sm font-semibold">
                          {rankChip}
                        </span>
                        <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center text-gray-700 font-semibold">
                          {initial}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm sm:text-base font-semibold text-gray-800 truncate">{label}</p>
                        </div>
                        <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-700 text-xs sm:text-sm font-semibold">
                          {score} pts
                        </span>
                      </div>
                    );
                  })}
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