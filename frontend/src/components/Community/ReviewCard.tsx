import { useState } from 'react';
import api from '../../services/api';
import { useToast } from '../../hooks/useToast';
import { Card, CardBody } from '../Common/ui/Card';
import { Button } from '../Common/ui/Button';
import ContentReporting from './ContentReporting';

type Review = {
  id: string;
  userId: string;
  recipeId: string;
  rating: number;
  comment?: string;
  helpfulnessVotes?: number;
  isModerated?: boolean;
  createdAt?: string;
};

export default function ReviewCard({ review }: { review: Review }) {
  const [helpful, setHelpful] = useState<number>(review.helpfulnessVotes || 0);
  const { show } = useToast();

  const markHelpful = async () => {
    try {
      setHelpful(h => h + 1);
      await api.post(`/reviews/${review.id}/helpful`, { isHelpful: true });
      show('Marked helpful', 'success');
    } catch {
      setHelpful(h => Math.max(0, h - 1));
      show('Failed to mark helpful', 'error');
    }
  };
  return (
    <Card role="article" ariaLabel="Review">
      <CardBody>
        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <div className="font-medium">Rating: {review.rating} / 5</div>
            {review.isModerated && <span className="text-xs bg-yellow-100 text-yellow-700 px-2 py-0.5 rounded">Moderated</span>}
          </div>
          {review.comment && <div className="text-gray-800">{review.comment}</div>}
          <div className="text-xs text-gray-500">{new Date(review.createdAt || '').toLocaleString()}</div>
          <div className="pt-1 flex items-center gap-2">
            <Button onClick={markHelpful} className="text-sm" aria-label="Mark review helpful">Helpful • {helpful}</Button>
            <ContentReporting
              onSubmit={async (reason) => {
                try {
                  await api.post(`/moderation/reviews/${review.id}/moderate`, { reason });
                  show('Report submitted', 'info');
                } catch {
                  show('Failed to submit report', 'error');
                }
              }}
            />
          </div>
        </div>
      </CardBody>
    </Card>
  );
}
