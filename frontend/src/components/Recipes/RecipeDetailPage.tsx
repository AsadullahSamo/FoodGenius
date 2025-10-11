import { useParams, Link } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import {
  Clock,
  Users,
  Leaf,
  ChefHat,
  ArrowLeft,
  Star,
  Zap,
  Globe2,
  Apple,
  ListChecks,
  DollarSign,
  MapPin,
  MessageSquare,
} from "lucide-react";
import { Card, CardBody, CardHeader } from "../Common/ui/Card";
import { Skeleton } from "../Common/ui/Skeleton";
import ReviewCard from "../Community/ReviewCard";
import SocialShareButtons from "../shared/SocialShareButtons";
import { getRecipeStats } from "../../services/communityApiService";
import api from "../../services/api";
import { userService } from '../../services/userService';
import type { Recipe } from "../../types/dashboard";
import type { RecipeStats } from "../../types/community";
import SeoTags from "../shared/SeoTags";
import type { ShareData } from "../../services/socialSharingService";
import useAuthStore from "../../stores/authStore";
import recipesService from "../../services/recipesService";
import { useToast } from "../../hooks/useToast";

interface Review {
  id: string;
  userId: string;
  recipeId: string;
  rating: number;
  comment?: string;
  isModerated?: boolean;
  createdAt?: string;
}

export default function RecipeDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [userName, setUserName] = useState<Record<string, string>>({});
  const [stats, setStats] = useState<RecipeStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { user } = useAuthStore();
  const { show } = useToast();
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewRating, setReviewRating] = useState<number>(0);
  const [reviewComment, setReviewComment] = useState<string>("");

  useEffect(() => {
    if (!id) return;
    (async () => {
      try {
        const [recipeRes, reviewsRes, statsRes] = await Promise.all([
          api.get(`/recipes/${id}`),
          api.get(`/recipes/${id}/reviews`),
          getRecipeStats(id),
        ]);
        setRecipe(recipeRes.data.data);
        setReviews(reviewsRes.data.data || []);
        setStats(statsRes);
      } catch (err) {
        setError("Failed to load recipe details");
        console.error("Recipe detail error:", err);
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  useEffect(() => {
    (async () => {
      try {
        const ids = Array.from(new Set(reviews.map(r => r.userId))).filter(Boolean);
        if (ids.length === 0) return;
        const users = await userService.getAllUsers({ limit: 1000 });
        const m: Record<string, string> = {};
        users.forEach(u => { if (ids.includes(u.id)) m[u.id] = u.name; });
        setUserName(prev => ({ ...prev, ...m }));
      } catch (e) {
      }
    })();
  }, [reviews]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      if (recipe) {
        (window as any).prerenderReady = true;
        try {
          document.dispatchEvent(new Event("prerender-ready"));
        } catch {}
      } else {
        (window as any).prerenderReady = false;
      }
    }
  }, [recipe]);

  const getShareData = (): ShareData | null => {
    if (!recipe) return null;

    const description =
      recipe.description ||
      `Check out this delicious ${recipe.title} recipe! Sustainability score: ${
        recipe.sustainabilityScore
      }/100. ${
        recipe.instructions ? recipe.instructions.substring(0, 100) + "..." : ""
      }`;

    return {
      title: recipe.title,
      description,
      url: `${window.location.origin}/recipes/${recipe.id}`,
      ogUrl: `${window.location.origin.replace(/\/$/, "")}/share/${recipe.id}`,
      image: recipe.imageUrl || undefined,
    };
  };

  const formatCurrency = useMemo(() => {
    const currency = user?.currency || "USD";
    return (v: number) => {
      try {
        return new Intl.NumberFormat("en-US", {
          style: "currency",
          currency,
        }).format(v);
      } catch {
        return `$${v.toFixed(2)}`;
      }
    };
  }, [user?.currency]);

  if (loading)
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="space-y-8">
            <Skeleton className="h-80 w-full rounded-2xl" />
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="lg:col-span-2 space-y-6">
                <Skeleton className="h-8 w-3/4" />
                <Skeleton className="h-32 w-full" />
                <Skeleton className="h-48 w-full" />
              </div>
              <div className="space-y-6">
                <Skeleton className="h-32 w-full" />
                <Skeleton className="h-24 w-full" />
              </div>
            </div>
          </div>
        </div>
      </div>
    );

  if (error || !recipe)
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Card className="bg-white/80 backdrop-blur-sm shadow-xl border border-emerald-500">
            <CardBody className="text-center py-20">
              <ChefHat className="h-20 w-20 text-gray-300 mx-auto mb-6" />
              <h2 className="text-2xl font-bold text-gray-900 mb-4">
                Recipe Not Found
              </h2>
              <p className="text-gray-600 mb-8 max-w-md mx-auto">
                {error || "The recipe you're looking for doesn't exist."}
              </p>
              <Link
                to="/community-recipes"
                className="inline-flex items-center space-x-2 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
              >
                <ArrowLeft className="h-5 w-5" />
                <span>Back to Recipes</span>
              </Link>
            </CardBody>
          </Card>
        </div>
      </div>
    );

  const shareData = getShareData();

  return (
    <div
      className="min-h-screen bg-gray-50"
      {...(recipe ? { "data-prerender-ready": "" } : {})}
    >
      {/* SEO Tags for social sharing */}
      {recipe && (
        <SeoTags
          title={recipe.title}
          description={
            recipe.description ||
            `Check out this delicious ${
              recipe.title
            } recipe! Sustainability score: ${
              recipe.sustainabilityScore
            }/100. ${
              recipe.instructions
                ? recipe.instructions.substring(0, 100) + "..."
                : ""
            }`
          }
          image={recipe.imageUrl}
          url={`/recipes/${recipe.id}`}
          keywords={`${recipe.title}, sustainable food, cooking, nutrition`}
        />
      )}
      {/* Hero Section with Image and metadata chips */}
      <div className="relative h-64 sm:h-72 md:h-80 bg-gradient-to-br from-green-100 to-emerald-100 overflow-hidden">
        {recipe.imageUrl ? (
          <>
            <img
              src={recipe.imageUrl}
              alt={recipe.title}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />
          </>
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-green-400 to-emerald-500">
            <ChefHat className="h-24 w-24 text-white/80" />
          </div>
        )}

        {/* Overlay Content */}
        <div className="absolute inset-0 flex items-end">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 w-full pb-6 sm:pb-8 flex flex-col sm:flex-row sm:justify-between sm:items-end gap-4">
            <div className="w-full sm:w-auto">
              <Link
                to="/community-recipes"
                className="inline-flex items-center space-x-2 px-3 py-2 bg-white/10 hover:bg-white/20 rounded-lg transition-colors text-white mb-4"
              >
                <ArrowLeft className="h-4 w-4" />
                <span className="text-sm font-medium">Back to Recipes</span>
              </Link>
              <div className="flex items-center gap-3 mb-2">
                <div className="h-9 w-9 rounded-xl bg-emerald-50/20 text-white flex items-center justify-center ring-1 ring-white/30">
                  <ChefHat className="h-4 w-4" />
                </div>
                <h1 className="text-2xl sm:text-4xl font-bold text-white leading-snug break-words">
                  {recipe.title}
                </h1>
              </div>
              {/* Metadata chips */}
              <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] sm:text-xs">
                {typeof recipe.prepTime === "number" && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/15 text-white px-2.5 py-1 backdrop-blur-sm">
                    <Clock className="h-3.5 w-3.5" />
                    <span>{recipe.prepTime}m prep</span>
                  </span>
                )}
                {typeof recipe.nutritionInfo?.calories === "number" && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/15 text-white px-2.5 py-1 backdrop-blur-sm">
                    <Zap className="h-3.5 w-3.5" />
                    <span>{Math.round(recipe.nutritionInfo.calories)} cal</span>
                  </span>
                )}
                <span className="inline-flex items-center gap-1 rounded-full bg-white/15 text-white px-2.5 py-1 backdrop-blur-sm">
                  <Leaf className="h-3.5 w-3.5" />
                  <span>{recipe.sustainabilityScore}/100 sustainability</span>
                </span>
                {typeof recipe.estimatedCost === "number" && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/15 text-white px-2.5 py-1 backdrop-blur-sm">
                    <DollarSign className="h-3.5 w-3.5" />
                    <span>{formatCurrency(Number(recipe.estimatedCost))}</span>
                  </span>
                )}
                {(recipe.origin_region || recipe.area_region) && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/15 text-white px-2.5 py-1 backdrop-blur-sm">
                    <MapPin className="h-3.5 w-3.5" />
                    <span>
                      {[recipe.origin_region, recipe.area_region]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  </span>
                )}
                {stats && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/15 text-white px-2.5 py-1 backdrop-blur-sm">
                    <Star className="h-3.5 w-3.5" />
                    <span>{stats.averageRating.toFixed(1)} rating</span>
                  </span>
                )}
              </div>
            </div>

            {/* Share Button */}
            <div className="self-start sm:self-auto">
              <SocialShareButtons shareData={shareData} className="" />
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
          {/* Left Column - Main Content */}
          <div className="lg:col-span-2 space-y-8">
            {/* Recipe Stats */}
            <Card className="bg-white/90 backdrop-blur-sm shadow-md border border-emerald-500 pt-3">
              <CardBody>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-6">
                  {recipe.prepTime && (
                    <div className="text-center p-4 rounded-xl border border-emerald-200 bg-white">
                      <div className="h-10 w-10 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center ring-1 ring-blue-200 mx-auto mb-2">
                        <Clock className="h-5 w-5" />
                      </div>
                      <div className="font-bold text-gray-900 text-lg">
                        {recipe.prepTime}m
                      </div>
                      <div className="text-gray-600 text-sm">Prep Time</div>
                    </div>
                  )}

                  <div className="text-center p-4 rounded-xl border border-emerald-200 bg-white">
                    <div className="h-10 w-10 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center ring-1 ring-emerald-200 mx-auto mb-2">
                      <Leaf className="h-5 w-5" />
                    </div>
                    <div className="font-bold text-gray-900 text-lg">
                      {recipe.sustainabilityScore}/100
                    </div>
                    <div className="text-gray-600 text-sm">Sustainability</div>
                  </div>

                  {recipe.nutritionInfo?.calories && (
                    <div className="text-center p-4 rounded-xl border border-emerald-200 bg-white">
                      <div className="h-10 w-10 rounded-lg bg-orange-50 text-orange-700 flex items-center justify-center ring-1 ring-orange-200 mx-auto mb-2">
                        <Zap className="h-5 w-5" />
                      </div>
                      <div className="font-bold text-gray-900 text-lg">
                        {Math.round(recipe.nutritionInfo.calories)}
                      </div>
                      <div className="text-gray-600 text-sm">Calories</div>
                    </div>
                  )}

                  {stats && (
                    <div className="text-center p-4 rounded-xl border border-emerald-200 bg-white">
                      <div className="h-10 w-10 rounded-lg bg-yellow-50 text-yellow-700 flex items-center justify-center ring-1 ring-yellow-200 mx-auto mb-2">
                        <Star className="h-5 w-5" />
                      </div>
                      <div className="font-bold text-gray-900 text-lg">
                        {stats.averageRating.toFixed(1)}
                      </div>
                      <div className="text-gray-600 text-sm">Rating</div>
                    </div>
                  )}
                </div>
              </CardBody>
            </Card>

            {/* Nutrition Details */}
            {recipe.nutritionInfo && (
              <Card className="bg-white/90 border border-emerald-500 backdrop-blur-sm shadow-md">
                <CardHeader
                  title={
                    <div className="flex items-center gap-2">
                      <div className="h-8 w-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center ring-1 ring-emerald-200">
                        <Apple className="h-4 w-4" />
                      </div>
                      <h2 className="text-lg sm:text-xl font-semibold text-gray-900">
                        Nutrition Information
                      </h2>
                    </div>
                  }
                />
                <CardBody>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                    <div className="text-center p-3 rounded-lg border border-emerald-200 bg-white">
                      <div className="font-bold text-gray-900 text-lg">
                        {recipe.nutritionInfo.protein || 0}g
                      </div>
                      <div className="text-gray-600 text-sm">Protein</div>
                    </div>
                    <div className="text-center p-3 rounded-lg border border-emerald-200 bg-white">
                      <div className="font-bold text-gray-900 text-lg">
                        {recipe.nutritionInfo.carbohydrates || 0}g
                      </div>
                      <div className="text-gray-600 text-sm">Carbs</div>
                    </div>
                    <div className="text-center p-3 rounded-lg border border-emerald-200 bg-white">
                      <div className="font-bold text-gray-900 text-lg">
                        {recipe.nutritionInfo.fat || 0}g
                      </div>
                      <div className="text-gray-600 text-sm">Fat</div>
                    </div>
                    <div className="text-center p-3 rounded-lg border border-emerald-200 bg-white">
                      <div className="font-bold text-gray-900 text-lg">
                        {recipe.nutritionInfo.fiber || 0}g
                      </div>
                      <div className="text-gray-600 text-sm">Fiber</div>
                    </div>
                  </div>
                </CardBody>
              </Card>
            )}

            {/* Ingredients */}
            <Card className="bg-white/90 backdrop-blur-sm shadow-md border border-emerald-500">
              <CardHeader
                title={
                  <div className="flex items-center gap-2">
                    <div className="h-8 w-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center ring-1 ring-emerald-200">
                      <ChefHat className="h-4 w-4" />
                    </div>
                    <h2 className="text-lg sm:text-xl font-semibold text-gray-900">
                      Ingredients
                    </h2>
                  </div>
                }
              />
              <CardBody>
                <div className="grid gap-3">
                  {recipe.ingredients?.map((ing, idx) => (
                    <div
                      key={idx}
                      className="flex items-center space-x-3 p-3 rounded-lg border border-emerald-200 hover:border-emerald-200 transition-colors"
                    >
                      <div className="w-6 h-6 bg-green-600 rounded-full flex items-center justify-center text-white text-sm font-bold">
                        {idx + 1}
                      </div>
                      <span className="text-gray-800 font-medium">
                        {typeof ing === "string" ? ing : ing.name}
                      </span>
                    </div>
                  ))}
                </div>
              </CardBody>
            </Card>

            {/* Instructions */}
            {recipe.instructions && (
              <Card className="bg-white/90 backdrop-blur-sm shadow-md border border-emerald-500">
                <CardHeader
                  title={
                    <div className="flex items-center gap-2">
                      <div className="h-8 w-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center ring-1 ring-emerald-200">
                        <ListChecks className="h-4 w-4" />
                      </div>
                      <h2 className="text-lg sm:text-xl font-semibold text-gray-900">
                        Instructions
                      </h2>
                    </div>
                  }
                />
                <CardBody>
                  <ol className="list-decimal pl-6 space-y-3 text-gray-800">
                    {recipe.instructions
                      .split(/\r?\n/)
                      .map((s) => s.trim())
                      .filter(Boolean)
                      .map((step, idx) => (
                        <li
                          key={idx}
                          className="bg-white rounded-xl border border-emerald-200 p-4 shadow-sm"
                        >
                          <span className="block leading-relaxed">{step}</span>
                        </li>
                      ))}
                  </ol>
                </CardBody>
              </Card>
            )}
          </div>

          {/* Right Column - Sidebar */}
          <div className="space-y-8 lg:sticky lg:top-24">
            {/* Community Stats */}
            {stats && (
              <Card className="bg-white/90 backdrop-blur-sm shadow-md border border-emerald-500">
                <CardHeader
                  title={
                    <div className="flex items-center gap-2">
                      <div className="h-7 w-7 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center ring-1 ring-emerald-200">
                        <Users className="h-4 w-4" />
                      </div>
                      <h3 className="text-base font-semibold text-gray-900">
                        Community Stats
                      </h3>
                    </div>
                  }
                />
                <CardBody>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-3 rounded-lg border border-emerald-200">
                      <div className="flex items-center gap-2 text-gray-800 font-medium">
                        <Star className="h-5 w-5 text-yellow-600" />
                        <span>Average Rating</span>
                      </div>
                      <span className="text-gray-900 font-semibold">
                        {stats.averageRating.toFixed(1)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between p-3 rounded-lg border border-emerald-200">
                      <div className="flex items-center gap-2 text-gray-800 font-medium">
                        <Users className="h-5 w-5 text-blue-600" />
                        <span>Number of Reviews</span>
                      </div>
                      <span className="text-gray-900 font-semibold">
                        {stats.reviewCount}
                      </span>
                    </div>
                    <div className="flex items-center justify-between p-3 rounded-lg border border-emerald-200">
                      <div className="flex items-center gap-2 text-gray-800 font-medium">
                        <Globe2 className="h-5 w-5 text-emerald-600" />
                        <span>Unique Reviewers</span>
                      </div>
                      <span className="text-gray-500">—</span>
                    </div>
                  </div>
                </CardBody>
              </Card>
            )}

            {/* Write a Review */}
            <Card className="bg-white/90 backdrop-blur-sm shadow-md border border-emerald-500">
              <CardHeader
                title={
                  <div className="flex items-center gap-2">
                    <div className="h-7 w-7 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center ring-1 ring-emerald-200">
                      <Star className="h-4 w-4" />
                    </div>
                    <h3 className="text-base font-semibold text-gray-900">
                      Write a Review
                    </h3>
                  </div>
                }
              />
              <CardBody>
                {!user ? (
                  <div className="text-sm text-gray-600">
                    Please log in to write a review.
                  </div>
                ) : (
                  <form
                    className="space-y-3"
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (!id) return;
                      if (reviewRating <= 0) {
                        show("Please select a rating", "error");
                        return;
                      }
                      try {
                        setSubmittingReview(true);
                        const newReview = await recipesService.createReview(
                          id,
                          {
                            rating: reviewRating,
                            comment: reviewComment || undefined,
                          }
                        );
                        setReviews((r) => [newReview as any, ...r]);
                        setStats((s) =>
                          s
                            ? {
                                reviewCount: s.reviewCount + 1,
                                averageRating:
                                  (s.averageRating * s.reviewCount +
                                    reviewRating) /
                                  (s.reviewCount + 1),
                              }
                            : s
                        );
                        setReviewRating(0);
                        setReviewComment("");
                        show("Review submitted", "success");
                      } catch (err: any) {
                        console.error("submit review error", err);
                        show(
                          err?.message || "Failed to submit review",
                          "error"
                        );
                      } finally {
                        setSubmittingReview(false);
                      }
                    }}
                  >
                    {/* Star rating */}
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => setReviewRating(n)}
                          className="p-1"
                          aria-label={`Set rating ${n}`}
                        >
                          <Star
                            className={`h-5 w-5 ${
                              reviewRating >= n
                                ? "text-yellow-500 fill-yellow-400"
                                : "text-gray-300"
                            }`}
                          />
                        </button>
                      ))}
                      <span className="ml-2 text-sm text-gray-600">
                        {reviewRating > 0
                          ? `${reviewRating} / 5`
                          : "Select rating"}
                      </span>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        Comment (optional)
                      </label>
                      <textarea
                        value={reviewComment}
                        onChange={(e) => setReviewComment(e.target.value)}
                        rows={3}
                        className="w-full rounded-lg border border-emerald-200 focus:ring-2 focus:ring-emerald-300 focus:outline-none p-2 text-sm"
                        placeholder="Share your thoughts..."
                      />
                    </div>
                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={submittingReview}
                        className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-60"
                      >
                        {submittingReview && (
                          <svg
                            className="h-4 w-4 animate-spin"
                            viewBox="0 0 24 24"
                          >
                            <circle
                              className="opacity-25"
                              cx="12"
                              cy="12"
                              r="10"
                              stroke="currentColor"
                              strokeWidth="4"
                              fill="none"
                            />
                            <path
                              className="opacity-75"
                              fill="currentColor"
                              d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
                            />
                          </svg>
                        )}
                        Submit Review
                      </button>
                    </div>
                  </form>
                )}
              </CardBody>
            </Card>

            {/* Reviews */}
            <Card className="bg-white/90 backdrop-blur-sm shadow-md border border-emerald-500">
              <CardHeader
                title={
                  <div className="flex items-center gap-2">
                    <div className="h-7 w-7 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center ring-1 ring-emerald-200">
                      <MessageSquare className="h-4 w-4" />
                    </div>
                    <h3 className="text-base font-semibold text-gray-900">
                      Reviews
                    </h3>
                  </div>
                }
              />
              <CardBody className="space-y-4">
                {reviews.length === 0 && (
                  <div className="text-sm text-gray-600 flex items-center gap-2">
                    <Users className="h-4 w-4 text-gray-500" />
                    <span>No reviews yet. Be the first to review!</span>
                  </div>
                )}
                {reviews.map((review) => (
                  <ReviewCard key={review.id} review={review} reviewerName={userName[review.userId]} />
                ))}
              </CardBody>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
