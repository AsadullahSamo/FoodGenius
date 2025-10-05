import { useToast } from '../../hooks/useToast';
import api from '../../services/api';
import { Card, CardBody } from '../Common/ui/Card';
import ContentReporting from './ContentReporting';

type Review = {
  id: string;
  userId: string;
  recipeId: string;
  rating: number;
  comment?: string;
  isModerated?: boolean;
  createdAt?: string;
};

export default function ReviewCard({ review }: { review: Review }) {
  const { show } = useToast();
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
