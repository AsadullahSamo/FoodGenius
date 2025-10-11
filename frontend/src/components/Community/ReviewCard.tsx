import { Card, CardBody } from '../Common/ui/Card';

type Review = {
  id: string;
  userId: string;
  recipeId: string;
  rating: number;
  comment?: string;
  isModerated?: boolean;
  createdAt?: string;
};

export default function ReviewCard({ review, reviewerName }: { review: Review; reviewerName?: string }) {
  return (
    <Card role="article" ariaLabel="Review">
      <CardBody>
        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <div>
              {reviewerName ? (
                <div className="text-sm font-semibold text-emerald-700 tracking-wide">{reviewerName}</div>
              ) : null}
              <div className="font-medium inline-flex items-center gap-2 text-yellow-600">
                <svg className="h-4 w-4 text-yellow-500" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                  <path d="M12 .587l3.668 7.431L24 9.748l-6 5.847L19.335 24 12 19.897 4.665 24 6 15.595 0 9.748l8.332-1.73z" />
                </svg>
                <span>Rating: {review.rating} / 5</span>
              </div>
            </div>
            {review.isModerated && <span className="text-xs bg-yellow-100 text-yellow-700 px-2 py-0.5 rounded">Moderated</span>}
          </div>
          {review.comment && <div className="text-gray-800 bg-gray-50 p-3 rounded-lg border border-gray-100 shadow-sm">{review.comment}</div>}
          <div className="text-xs text-gray-600 font-medium">{new Date(review.createdAt || '').toLocaleString()}</div>
          <div className="pt-1 flex items-center gap-2"></div>
        </div>
      </CardBody>
    </Card>
  );
}
