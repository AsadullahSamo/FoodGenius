import { useEffect, useState } from 'react';
import api from '../../services/api';
import { moderateReview, bulkModerate } from '../../services/moderationService';
import { useToast } from '../../hooks/useToast';

type Review = { id: string; userId: string; recipeId: string; rating: number; comment?: string; isModerated?: boolean };

export default function ModerationPanel() {
  const [items, setItems] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { show } = useToast();

  const load = async () => {
    setLoading(true);
    try {
      // naive: list recent recipes and fetch their reviews; in real app we'd have dedicated endpoint
      const recs = await api.get('/recipes?limit=10');
      const recipes: any[] = recs.data?.data || [];
      const lists = await Promise.all(recipes.map(r => api.get(`/recipes/${r.id}/reviews`)));
      const flat = lists.flatMap(l => (l.data?.data || []));
      setItems(flat.slice(0, 50));
    } catch { setError('Failed to load'); } finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const moderate = async (id: string) => {
    try { await moderateReview(id); show('Moderated', 'success'); load(); } catch { show('Failed', 'error'); }
  };
  const bulk = async () => {
    try { await bulkModerate(100); show('Bulk moderation triggered', 'success'); load(); } catch { show('Failed', 'error'); }
  };

  if (loading) return <div className="p-4">Loading moderation…</div>;
  if (error) return <div className="p-4 text-red-600">{error}</div>;

  return (
    <div className="p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Moderation Panel</h1>
        <button onClick={bulk} className="px-3 py-1 text-sm bg-gray-100 hover:bg-gray-200 rounded">Bulk Moderate</button>
      </div>
      <div className="space-y-2">
        {items.length === 0 && <div className="text-sm text-gray-500">No items.</div>}
        {items.map(r => (
          <div key={r.id} className="border rounded p-2 flex items-center justify-between">
            <div className="text-sm">{r.comment || '—'} <span className="text-gray-500">• {r.rating}/5</span></div>
            <button onClick={() => moderate(r.id)} className="px-2 py-1 text-xs bg-yellow-100 hover:bg-yellow-200 text-yellow-800 rounded">Moderate</button>
          </div>
        ))}
      </div>
    </div>
  );
}
