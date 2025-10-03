import { useEffect, useState } from 'react';
import api from '../../services/api';
import { moderateReview, bulkModerate } from '../../services/moderationService';
import { useToast } from '../../hooks/useToast';
import { Card, CardBody, CardHeader } from '../Common/ui/Card';
import { Button } from '../Common/ui/Button';
import { ErrorCallout } from '../Common/ui/ErrorCallout';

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
  if (error) return <div className="p-4"><ErrorCallout message={error} /></div>;

  return (
    <div className="p-4 space-y-3">
      <Card>
        <CardHeader title={<span>Moderation Panel</span>} actions={<Button onClick={bulk}>Bulk Moderate</Button>} />
        <CardBody>
          <div className="space-y-2">
            {items.length === 0 && <div className="text-sm text-gray-500">No items.</div>}
            {items.map(r => (
              <div key={r.id} className="border rounded p-2 flex items-center justify-between">
                <div className="text-sm">{r.comment || '—'} <span className="text-gray-500">• {r.rating}/5</span></div>
                <Button variant="danger" className="text-xs" onClick={() => moderate(r.id)}>Moderate</Button>
              </div>
            ))}
          </div>
        </CardBody>
      </Card>
    </div>
  );
}
