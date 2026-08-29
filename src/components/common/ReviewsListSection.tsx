import React, { useState, useEffect } from 'react';
import { Star, MessageSquare, ShieldCheck, CornerDownRight, Send, ThumbsUp, Sparkles, Filter } from 'lucide-react';
import { StarRating } from './StarRating';
import { api } from '../../utils/api';
import { useApp } from '../../context/AppContext';
import type { Review, ReviewSummary, Doctor, Chamber } from '../../types/index';

interface ReviewsListSectionProps {
  doctorId?: string;
  chamberId?: string;
  doctor?: Doctor;
  chamber?: Chamber;
  onOpenFeedbackModal?: () => void;
  canWriteReview?: boolean;
}

export const ReviewsListSection: React.FC<ReviewsListSectionProps> = ({
  doctorId,
  chamberId,
  doctor,
  chamber,
  onOpenFeedbackModal,
  canWriteReview = true,
}) => {
  const { currentUser, showToast } = useApp();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [summary, setSummary] = useState<ReviewSummary | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [filterRating, setFilterRating] = useState<number | null>(null);
  const [replyingToId, setReplyingToId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState<string>('');
  const [isSubmittingReply, setIsSubmittingReply] = useState<boolean>(false);

  const fetchReviewsData = async () => {
    try {
      setLoading(true);
      const [fetchedReviews, fetchedSummary] = await Promise.all([
        api.getReviews({ doctorId, chamberId }),
        api.getReviewSummary({ doctorId, chamberId }),
      ]);
      setReviews(fetchedReviews);
      setSummary(fetchedSummary);
    } catch (err) {
      console.error('Failed to load reviews:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReviewsData();
  }, [doctorId, chamberId]);

  const handleReplySubmit = async (reviewId: string) => {
    if (!replyText.trim()) return;
    try {
      setIsSubmittingReply(true);
      const role = currentUser?.role === 'doctor' ? 'doctor' : 'chamber_admin';
      const authorName =
        currentUser?.name || (role === 'doctor' ? (doctor ? doctor.name : 'Doctor') : (chamber ? `${chamber.name} Desk` : 'Chamber Admin'));

      await api.replyToReview(reviewId, {
        text: replyText.trim(),
        authorRole: role,
        authorName,
      });

      showToast('Reply Posted', 'Your reply is now visible on the public review.', 'success');
      setReplyingToId(null);
      setReplyText('');
      await fetchReviewsData();
    } catch (err: any) {
      showToast('Error', err.message || 'Failed to post reply', 'error');
    } finally {
      setIsSubmittingReply(false);
    }
  };

  const isStaff = currentUser?.role === 'chamber_admin' || currentUser?.role === 'doctor' || currentUser?.role === 'super_admin';

  const filteredReviews = filterRating
    ? reviews.filter((r) => Math.round(r.overallRating || r.doctorRating || 5) === filterRating)
    : reviews;

  return (
    <div className="space-y-6 text-slate-800" id="reviews-section-container">
      {/* Header & Write Review Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-100">
        <div>
          <h4 className="text-lg font-black text-slate-900 flex items-center gap-2">
            <Star className="w-5 h-5 text-amber-500 fill-amber-500" />
            Patient Ratings & Reviews
          </h4>
          <p className="text-xs text-slate-500 mt-0.5">
            Verified patient feedback from OPD consultations
          </p>
        </div>

        {canWriteReview && onOpenFeedbackModal && (
          <button
            type="button"
            onClick={onOpenFeedbackModal}
            className="px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-bold rounded-xl shadow-sm shadow-blue-500/20 active:scale-95 transition-all cursor-pointer flex items-center gap-1.5 shrink-0 self-start sm:self-auto"
            id="btn-open-feedback-modal-from-section"
          >
            <ThumbsUp className="w-3.5 h-3.5" />
            Leave a Review
          </button>
        )}
      </div>

      {/* Summary Score Card */}
      {summary && summary.totalReviews > 0 ? (
        <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200/80 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            {/* Big Rating & Stars */}
            <div className="md:col-span-4 flex flex-col items-center md:items-start text-center md:text-left justify-center border-b md:border-b-0 md:border-r border-slate-200/80 pb-4 md:pb-0 md:pr-4">
              <div className="text-4xl font-black text-slate-900 tracking-tight flex items-baseline gap-1">
                {summary.averageRating.toFixed(1)}
                <span className="text-sm font-semibold text-slate-400">/ 5</span>
              </div>
              <StarRating value={summary.averageRating} readOnly size="md" className="my-1.5" />
              <p className="text-xs font-bold text-slate-600">
                Based on {summary.totalReviews} verified {summary.totalReviews === 1 ? 'review' : 'reviews'}
              </p>
              <div className="mt-2.5 flex flex-wrap gap-1.5 justify-center md:justify-start">
                <span className="text-[11px] font-bold text-teal-700 bg-teal-50 px-2 py-0.5 rounded-md border border-teal-200">
                  Doctor: {summary.doctorAverage.toFixed(1)}★
                </span>
                <span className="text-[11px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-200">
                  Chamber: {summary.chamberAverage.toFixed(1)}★
                </span>
                <span className="text-[11px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
                  Wait Time: {summary.waitTimeAverage.toFixed(1)}★
                </span>
              </div>
            </div>

            {/* Star Distribution Bars */}
            <div className="md:col-span-8 space-y-1.5">
              {[5, 4, 3, 2, 1].map((stars) => {
                const count = summary.starBreakdown[stars as 1 | 2 | 3 | 4 | 5] || 0;
                const percentage = summary.totalReviews > 0 ? (count / summary.totalReviews) * 100 : 0;
                const isSelected = filterRating === stars;

                return (
                  <button
                    key={stars}
                    type="button"
                    onClick={() => setFilterRating(isSelected ? null : stars)}
                    className={`w-full flex items-center gap-3 text-xs p-1 rounded-lg transition-colors cursor-pointer text-left ${
                      isSelected ? 'bg-blue-100/60 font-bold' : 'hover:bg-slate-100/80'
                    }`}
                    id={`btn-filter-star-${stars}`}
                  >
                    <span className="w-10 font-bold text-slate-600 shrink-0 flex items-center gap-1">
                      {stars} <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                    </span>
                    <div className="flex-1 h-2 bg-slate-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-amber-400 rounded-full transition-all duration-500"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                    <span className="w-8 text-right font-medium text-slate-400 shrink-0">
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Top Tags Bar */}
          {summary.topTags && summary.topTags.length > 0 && (
            <div className="pt-3 border-t border-slate-200/80 flex items-center gap-2 flex-wrap">
              <span className="text-[11px] font-bold text-slate-500 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                Highlights:
              </span>
              {summary.topTags.map(({ tag, count }) => (
                <span
                  key={tag}
                  className="text-[11px] font-medium bg-white text-slate-700 px-2.5 py-0.5 rounded-full border border-slate-200/80 shadow-2xs"
                >
                  {tag} <span className="text-slate-400 font-bold">({count})</span>
                </span>
              ))}
            </div>
          )}
        </div>
      ) : null}

      {/* Filter Reset if selected */}
      {filterRating && (
        <div className="flex items-center justify-between bg-blue-50 px-3.5 py-2 rounded-xl border border-blue-200 text-xs text-blue-800">
          <div className="flex items-center gap-2">
            <Filter className="w-3.5 h-3.5 text-blue-600" />
            <span>
              Showing only <strong>{filterRating}-Star</strong> reviews ({filteredReviews.length})
            </span>
          </div>
          <button
            onClick={() => setFilterRating(null)}
            className="font-bold underline hover:text-blue-950 cursor-pointer"
            id="btn-clear-review-filter"
          >
            Show All
          </button>
        </div>
      )}

      {/* Reviews List */}
      {loading ? (
        <div className="p-8 text-center text-slate-400 text-xs space-y-2">
          <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p>Loading patient reviews...</p>
        </div>
      ) : filteredReviews.length === 0 ? (
        <div className="p-8 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200 space-y-2">
          <MessageSquare className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="text-sm font-bold text-slate-700">No reviews found</p>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            {filterRating
              ? `There are no ${filterRating}-star reviews yet.`
              : 'Be the first to share your consultation experience after your visit!'}
          </p>
        </div>
      ) : (
        <div className="space-y-4" id="reviews-list">
          {filteredReviews.map((review) => {
            const isReplying = replyingToId === review.id;
            const dateStr = new Date(review.createdAt).toLocaleDateString('en-IN', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            });

            return (
              <div
                key={review.id}
                className="p-4.5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs space-y-3 transition-all hover:border-slate-300"
                id={`review-item-${review.id}`}
              >
                {/* Author & Header */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-bold text-xs flex items-center justify-center shrink-0">
                      {review.isAnonymous ? '?' : (review.patientName || 'P')[0]?.toUpperCase()}
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs font-bold text-slate-900">
                          {review.isAnonymous ? 'Anonymous Patient' : review.patientName}
                        </span>
                        {!review.isAnonymous && (
                          <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200">
                            <ShieldCheck className="w-3 h-3 text-emerald-600" />
                            Verified Visit
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-400">{dateStr}</p>
                    </div>
                  </div>

                  <div className="flex flex-col items-end">
                    <StarRating value={review.overallRating || review.doctorRating} readOnly size="sm" />
                    <span className="text-[10px] font-bold text-slate-500 mt-0.5">
                      Doctor: {review.doctorRating}★ • Chamber: {review.chamberRating}★
                    </span>
                  </div>
                </div>

                {/* Tags */}
                {review.tags && review.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {review.tags.map((tag) => (
                      <span
                        key={tag}
                        className="text-[10px] font-semibold text-blue-800 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-100"
                      >
                        ✓ {tag}
                      </span>
                    ))}
                  </div>
                )}

                {/* Comment Body */}
                {review.comment && (
                  <p className="text-xs text-slate-700 leading-relaxed font-normal">
                    "{review.comment}"
                  </p>
                )}

                {/* Clinic / Doctor Reply */}
                {review.reply ? (
                  <div className="mt-2 bg-slate-50/90 rounded-xl p-3 border-l-3 border-blue-600 space-y-1 text-xs">
                    <div className="flex items-center justify-between text-slate-500 text-[11px]">
                      <span className="font-bold text-blue-900 flex items-center gap-1">
                        <CornerDownRight className="w-3.5 h-3.5 text-blue-600" />
                        Response from {review.reply.authorName} ({review.reply.authorRole === 'doctor' ? 'Doctor' : 'Clinic Desk'})
                      </span>
                      <span>
                        {new Date(review.reply.repliedAt).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                        })}
                      </span>
                    </div>
                    <p className="text-slate-700 italic pl-4">
                      "{review.reply.text}"
                    </p>
                  </div>
                ) : (
                  isStaff && (
                    <div className="pt-1">
                      {isReplying ? (
                        <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-2">
                          <label className="block text-[11px] font-bold text-slate-700">
                            Reply publicly to this review:
                          </label>
                          <textarea
                            rows={2}
                            value={replyText}
                            onChange={(e) => setReplyText(e.target.value)}
                            placeholder="Thank the patient or address their concerns politely..."
                            className="w-full text-xs p-2 rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                          />
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setReplyingToId(null);
                                setReplyText('');
                              }}
                              className="px-2.5 py-1 text-xs text-slate-600 hover:bg-slate-200 rounded-md cursor-pointer"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              disabled={isSubmittingReply || !replyText.trim()}
                              onClick={() => handleReplySubmit(review.id)}
                              className="px-3 py-1 bg-blue-600 text-white text-xs font-bold rounded-md hover:bg-blue-700 disabled:opacity-50 cursor-pointer flex items-center gap-1"
                            >
                              <Send className="w-3 h-3" />
                              {isSubmittingReply ? 'Posting...' : 'Post Reply'}
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setReplyingToId(review.id);
                            setReplyText('');
                          }}
                          className="text-[11px] font-bold text-blue-600 hover:text-blue-800 flex items-center gap-1 cursor-pointer"
                          id={`btn-reply-review-${review.id}`}
                        >
                          <CornerDownRight className="w-3 h-3" />
                          Reply as Clinic / Doctor
                        </button>
                      )}
                    </div>
                  )
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
