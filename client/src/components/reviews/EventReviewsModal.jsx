import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, Pencil, Trash2, MessageSquare } from 'lucide-react';
import Modal from '../common/Modal';
import StatusBadge from '../common/StatusBadge';
import StarRating from './StarRating';
import { reviewApi } from '../../api/reviewApi';
import { extractErrorMessage } from '../../api/axiosClient';
import { useAuth } from '../../hooks/useAuth';
import { formatShortDate } from '../../utils/formatters';

export default function EventReviewsModal({
  event,
  isOpen,
  onClose,
  onRatingUpdated,
}) {
  const { user, isAdmin } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [summary, setSummary] = useState({
    averageRating: event?.averageRating || 0,
    reviewCount: event?.reviewCount || 0,
    distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
    reviews: [],
  });

  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [editingReviewId, setEditingReviewId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const loadReviews = useCallback(async () => {
    if (!event?._id || !isOpen) return;
    setLoading(true);
    setError('');
    try {
      const data = await reviewApi.getEventReviews(event._id);
      setSummary(data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load reviews'));
    } finally {
      setLoading(false);
    }
  }, [event?._id, isOpen]);

  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  const myReview = useMemo(
    () =>
      summary.reviews.find(
        (rev) => rev.user?._id === user?.id || rev.user === user?.id
      ),
    [summary.reviews, user?.id]
  );

  const resetForm = () => {
    setRating(5);
    setTitle('');
    setComment('');
    setEditingReviewId(null);
  };

  const handleStartEdit = (review) => {
    setEditingReviewId(review._id);
    setRating(review.rating);
    setTitle(review.title || '');
    setComment(review.comment || '');
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!event?._id) return;
    setError('');
    setSubmitting(true);
    try {
      const payload = {
        rating,
        title: title.trim() || undefined,
        comment: comment.trim(),
      };

      const data = editingReviewId
        ? await reviewApi.updateReview(editingReviewId, payload)
        : await reviewApi.createReview(event._id, payload);

      onRatingUpdated?.(event._id, {
        averageRating: data.averageRating,
        reviewCount: data.reviewCount,
      });

      resetForm();
      await loadReviews();
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not submit review'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (reviewId) => {
    setDeletingId(reviewId);
    setError('');
    try {
      const data = await reviewApi.deleteReview(reviewId);
      onRatingUpdated?.(event._id, {
        averageRating: data.averageRating,
        reviewCount: data.reviewCount,
      });
      if (editingReviewId === reviewId) {
        resetForm();
      }
      await loadReviews();
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not delete review'));
    } finally {
      setDeletingId(null);
    }
  };

  if (!event) return null;

  const showForm = !myReview || Boolean(editingReviewId);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Patron Reviews & Ratings"
      subtitle={`${event.eventCode} · ${event.name}`}
    >
      <div className="max-h-[75vh] space-y-5 overflow-y-auto pr-1">
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-[#9E2A2B]/30 bg-[#FFF8F8] px-3 py-2 text-sm text-[#9E2A2B]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Rating Summary & 5-Star Breakdown */}
        <div className="grid gap-4 rounded-xl border border-[#E5DDD0] bg-[#FAF7F2] p-4 sm:grid-cols-12">
          <div className="flex flex-col justify-center sm:col-span-5 sm:border-r sm:border-dashed sm:border-[#D8CEBE] sm:pr-4">
            <div className="flex items-baseline gap-1.5">
              <span className="font-mono text-4xl font-semibold text-[#181615] tabular-nums">
                {summary.reviewCount > 0 ? summary.averageRating.toFixed(1) : '—'}
              </span>
              <span className="font-mono text-xs text-[#5C554E]">/ 5.0</span>
            </div>
            <div className="mt-1.5">
              <StarRating value={summary.averageRating} size="md" />
            </div>
            <p className="font-mono mt-1.5 text-xs text-[#5C554E] tabular-nums">
              {summary.reviewCount} {summary.reviewCount === 1 ? 'review' : 'reviews'}
            </p>
          </div>

          <div className="space-y-1.5 sm:col-span-7">
            {[5, 4, 3, 2, 1].map((star) => {
              const count = summary.distribution?.[star] || 0;
              const pct = summary.reviewCount > 0 ? Math.round((count / summary.reviewCount) * 100) : 0;
              return (
                <div key={star} className="flex items-center gap-2 text-xs">
                  <span className="font-mono w-7 text-[#5C554E] tabular-nums">{star}★</span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#E5DDD0]">
                    <div
                      className="h-full rounded-full bg-[#B87314] transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="font-mono w-6 text-right text-[#5C554E] tabular-nums">
                    {count}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Review Submission / Edit Form */}
        {showForm ? (
          <form onSubmit={handleSubmit} className="space-y-3 rounded-xl border border-[#E5DDD0] bg-white p-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-[#181615]">
                {editingReviewId ? 'Edit Your Review' : 'Write a Review'}
              </h3>
              {editingReviewId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="text-xs font-semibold text-[#5C554E] hover:text-[#181615]"
                >
                  Cancel edit
                </button>
              )}
            </div>

            <div>
              <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#5C554E]">
                Your Rating
              </span>
              <div className="mt-1">
                <StarRating
                  value={rating}
                  interactive
                  onChange={setRating}
                  size="lg"
                  showLabel
                />
              </div>
            </div>

            <div>
              <label htmlFor="review-title" className="block text-[11px] font-semibold uppercase tracking-wider text-[#5C554E]">
                Headline (Optional)
              </label>
              <input
                id="review-title"
                type="text"
                maxLength={120}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Memorable atmosphere, stellar sound..."
                className="mt-1 w-full rounded-lg border border-[#D8CEBE] bg-[#FAF7F2]/60 px-3 py-2 text-sm text-[#181615] focus:border-[#C84B31] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="review-comment" className="block text-[11px] font-semibold uppercase tracking-wider text-[#5C554E]">
                Your Review
              </label>
              <textarea
                id="review-comment"
                required
                minLength={3}
                maxLength={1000}
                rows={3}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share what stood out about the performance, venue, or seating..."
                className="mt-1 w-full rounded-lg border border-[#D8CEBE] bg-[#FAF7F2]/60 px-3 py-2 text-sm text-[#181615] focus:border-[#C84B31] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submitting}
                className="rounded-lg bg-[#C84B31] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#A83B24] disabled:opacity-60"
              >
                {submitting
                  ? 'Publishing...'
                  : editingReviewId
                    ? 'Save Review'
                    : 'Submit Review'}
              </button>
            </div>
          </form>
        ) : (
          <div className="flex items-center justify-between rounded-lg border border-[#1E4D3B]/20 bg-[#F4FAF7] px-4 py-2.5 text-xs text-[#1E4D3B]">
            <span>You have already shared a review for this event.</span>
            <button
              type="button"
              onClick={() => handleStartEdit(myReview)}
              className="font-semibold underline hover:text-[#181615]"
            >
              Edit your review
            </button>
          </div>
        )}

        {/* Reviews Feed */}
        <div className="space-y-3">
          {loading ? (
            <div className="h-24 animate-pulse rounded-xl border border-[#E5DDD0] bg-[#FAF7F2]" />
          ) : summary.reviews.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#D8CEBE] px-4 py-8 text-center">
              <MessageSquare className="mx-auto h-6 w-6 text-[#8C837A]" />
              <p className="mt-2 text-sm font-medium text-[#181615]">No reviews yet</p>
              <p className="text-xs text-[#5C554E]">Be the first patron to rate this event.</p>
            </div>
          ) : (
            summary.reviews.map((rev) => {
              const authorId = rev.user?._id || rev.user;
              const isAuthor = authorId === user?.id;
              const canDelete = isAuthor || isAdmin;

              return (
                <article
                  key={rev._id}
                  className="rounded-xl border border-[#E5DDD0] bg-white p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-[#181615]">
                          {rev.user?.name || 'Patron'}
                        </span>
                        {rev.user?.role === 'admin' && (
                          <StatusBadge tone="ink">Host</StatusBadge>
                        )}
                        <span className="font-mono text-[11px] text-[#8C837A] tabular-nums">
                          {formatShortDate(rev.createdAt)}
                        </span>
                      </div>
                      <div className="mt-1">
                        <StarRating value={rev.rating} size="sm" />
                      </div>
                    </div>

                    {(isAuthor || canDelete) && (
                      <div className="flex items-center gap-1">
                        {isAuthor && (
                          <button
                            type="button"
                            onClick={() => handleStartEdit(rev)}
                            aria-label="Edit review"
                            className="rounded p-1.5 text-[#5C554E] hover:bg-[#F2EDE4] hover:text-[#181615]"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                        )}
                        {canDelete && (
                          <button
                            type="button"
                            disabled={deletingId === rev._id}
                            onClick={() => handleDelete(rev._id)}
                            aria-label="Delete review"
                            className="rounded p-1.5 text-[#9E2A2B] hover:bg-[#FFF8F8] disabled:opacity-40"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {rev.title && (
                    <h4 className="mt-2 text-sm font-semibold text-[#181615]">{rev.title}</h4>
                  )}
                  <p className="mt-1 text-sm leading-relaxed text-[#5C554E]">{rev.comment}</p>
                </article>
              );
            })
          )}
        </div>
      </div>
    </Modal>
  );
}
