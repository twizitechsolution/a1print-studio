import React, { useEffect, useState } from 'react';
import {
  Star,
  CheckCircle2,
  XCircle,
  Trash2,
  Plus,
  ExternalLink,
  Image as ImageIcon,
  Video,
  MessageSquareHeart,
  Loader2,
} from 'lucide-react';
import {
  CustomerReview,
  GOOGLE_BUSINESS_REVIEW_URL,
  getLocalReviews,
  loadReviewsFromCloud,
  updateReviewStatus,
  deleteReviewById,
  submitCustomerReview,
} from '../../utils/reviewsStore';

type ReviewTab = 'pending' | 'approved' | 'google' | 'rejected';

export const AdminReviewManager: React.FC = () => {
  const [reviews, setReviews] = useState<CustomerReview[]>(() => getLocalReviews());
  const [activeTab, setActiveTab] = useState<ReviewTab>('pending');
  const [isLoading, setIsLoading] = useState(false);

  // Add Google / Manual review form state
  const [showAddGoogle, setShowAddGoogle] = useState(false);
  const [gAuthor, setGAuthor] = useState('');
  const [gRating, setGRating] = useState(5);
  const [gComment, setGComment] = useState('');
  const [gCity, setGCity] = useState('');
  const [isAdding, setIsAdding] = useState(false);

  const refreshReviews = async () => {
    setIsLoading(true);
    try {
      const list = await loadReviewsFromCloud();
      setReviews(list);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    refreshReviews();
    const onUpdate = () => setReviews(getLocalReviews());
    window.addEventListener('a1print:reviews-updated', onUpdate);
    return () => window.removeEventListener('a1print:reviews-updated', onUpdate);
  }, []);

  const handleStatusChange = async (id: string, status: CustomerReview['status']) => {
    await updateReviewStatus(id, status);
    setReviews(getLocalReviews());
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this review permanently?')) return;
    await deleteReviewById(id);
    setReviews(getLocalReviews());
  };

  const handleAddGoogleReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gAuthor.trim() || !gComment.trim()) return;
    setIsAdding(true);
    try {
      await submitCustomerReview({
        author: gAuthor.trim(),
        city: gCity.trim() || 'Google Local',
        rating: gRating,
        comment: gComment.trim(),
        verified: true,
        source: 'google',
      });
      setGAuthor('');
      setGCity('');
      setGComment('');
      setGRating(5);
      setShowAddGoogle(false);
      setActiveTab('google');
      setReviews(getLocalReviews());
    } finally {
      setIsAdding(false);
    }
  };

  const pendingList = reviews.filter((r) => r.status === 'pending');
  const approvedList = reviews.filter((r) => r.status === 'approved' && r.source !== 'google');
  const googleList = reviews.filter((r) => r.source === 'google');
  const rejectedList = reviews.filter((r) => r.status === 'rejected');

  const currentList =
    activeTab === 'pending'
      ? pendingList
      : activeTab === 'approved'
      ? approvedList
      : activeTab === 'google'
      ? googleList
      : rejectedList;

  return (
    <div className="space-y-6 font-jost">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-[#161033] p-6 rounded-3xl border border-[#F3D5E8] dark:border-[#2C2358]">
        <div>
          <h2 className="font-playfair text-2xl sm:text-3xl font-extrabold text-[#160E4B] dark:text-white flex items-center gap-2">
            <MessageSquareHeart className="w-6 h-6 text-[#F82BA9]" /> Customer &amp; Google Reviews
          </h2>
          <p className="text-xs text-[#54595F] dark:text-slate-400 pt-1">
            Approve customer photo/video reviews before they appear on product pages, and manage Google Reviews shown on the homepage.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <a
            href={GOOGLE_BUSINESS_REVIEW_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2 bg-[#FFF5FA] dark:bg-[#241B52] text-[#160E4B] dark:text-white border border-[#F3D5E8] dark:border-[#342A68] rounded-xl text-xs font-bold inline-flex items-center gap-1.5"
          >
            <ExternalLink className="w-3.5 h-3.5 text-[#F82BA9]" />
            <span>Open Google Profile</span>
          </a>
          <button
            type="button"
            onClick={() => setShowAddGoogle((v) => !v)}
            className="px-4 py-2 bg-gradient-to-r from-[#F82BA9] to-[#3C187B] text-white rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 shadow-md cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Google Review</span>
          </button>
        </div>
      </div>

      {/* Add Google Review Form */}
      {showAddGoogle && (
        <form
          onSubmit={handleAddGoogleReview}
          className="bg-white dark:bg-[#161033] p-6 rounded-3xl border border-[#F82BA9]/40 shadow-sm space-y-4 text-xs"
        >
          <h3 className="font-bold text-sm text-[#160E4B] dark:text-white">
            Add Verified Google Business Review
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <input
              type="text"
              required
              placeholder="Reviewer Name"
              value={gAuthor}
              onChange={(e) => setGAuthor(e.target.value)}
              className="px-3.5 py-2.5 bg-[#FFF5FA] dark:bg-[#1D173A] border border-[#F3D5E8] dark:border-[#342A68] rounded-xl text-[#160E4B] dark:text-white font-semibold"
            />
            <input
              type="text"
              placeholder="City (optional)"
              value={gCity}
              onChange={(e) => setGCity(e.target.value)}
              className="px-3.5 py-2.5 bg-[#FFF5FA] dark:bg-[#1D173A] border border-[#F3D5E8] dark:border-[#342A68] rounded-xl text-[#160E4B] dark:text-white font-semibold"
            />
            <select
              value={gRating}
              onChange={(e) => setGRating(Number(e.target.value))}
              className="px-3.5 py-2.5 bg-[#FFF5FA] dark:bg-[#1D173A] border border-[#F3D5E8] dark:border-[#342A68] rounded-xl text-[#160E4B] dark:text-white font-bold"
            >
              <option value={5}>5 Stars</option>
              <option value={4}>4 Stars</option>
              <option value={3}>3 Stars</option>
              <option value={2}>2 Stars</option>
              <option value={1}>1 Star</option>
            </select>
          </div>
          <textarea
            rows={3}
            required
            placeholder="Paste the exact review text from your Google Business profile..."
            value={gComment}
            onChange={(e) => setGComment(e.target.value)}
            className="w-full px-3.5 py-2.5 bg-[#FFF5FA] dark:bg-[#1D173A] border border-[#F3D5E8] dark:border-[#342A68] rounded-xl text-[#160E4B] dark:text-white font-medium"
          />
          <div className="flex items-center gap-2">
            <button
              type="submit"
              disabled={isAdding}
              className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold cursor-pointer inline-flex items-center gap-1.5"
            >
              {isAdding ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
              <span>Publish to Google Carousel</span>
            </button>
            <button
              type="button"
              onClick={() => setShowAddGoogle(false)}
              className="px-4 py-2.5 bg-slate-100 dark:bg-[#241B52] text-slate-700 dark:text-slate-300 rounded-xl font-bold cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2 bg-white dark:bg-[#161033] p-2 rounded-2xl border border-[#F3D5E8] dark:border-[#2C2358] w-fit">
        {[
          { id: 'pending' as ReviewTab, label: `Pending Approval (${pendingList.length})` },
          { id: 'approved' as ReviewTab, label: `Approved (${approvedList.length})` },
          { id: 'google' as ReviewTab, label: `Google Reviews (${googleList.length})` },
          { id: 'rejected' as ReviewTab, label: `Rejected (${rejectedList.length})` },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === tab.id
                ? 'bg-[#F82BA9] text-white shadow-sm'
                : 'text-[#160E4B] dark:text-slate-300 hover:bg-[#FEEDF7] dark:hover:bg-[#241B52]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Reviews List */}
      {isLoading && currentList.length === 0 ? (
        <div className="p-10 text-center text-xs text-slate-400">Loading reviews...</div>
      ) : currentList.length === 0 ? (
        <div className="bg-white dark:bg-[#161033] rounded-3xl border border-[#F3D5E8] dark:border-[#2C2358] p-10 text-center space-y-2">
          <p className="font-bold text-sm text-[#160E4B] dark:text-white">
            No reviews in this tab yet.
          </p>
          <p className="text-xs text-[#54595F] dark:text-slate-400">
            {activeTab === 'pending'
              ? 'New customer reviews submitted with photos or videos will appear here for approval.'
              : activeTab === 'google'
              ? 'Click "Add Google Review" above to display verified reviews from your Google Business profile.'
              : 'Approved or rejected reviews will be listed here.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {currentList.map((rev) => (
            <div
              key={rev.id}
              className="bg-white dark:bg-[#161033] p-5 rounded-2xl border border-[#F3D5E8] dark:border-[#2C2358] space-y-3 text-xs"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h4 className="font-bold text-sm text-[#160E4B] dark:text-white">
                    {rev.author}
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {rev.source === 'google' ? 'Google Review' : rev.productTitle || 'Product Review'}
                    {rev.date ? ` • ${rev.date}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-0.5 shrink-0">
                  {[...Array(rev.rating)].map((_, i) => (
                    <Star key={i} className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  ))}
                </div>
              </div>

              <p className="text-[#333] dark:text-slate-200 leading-relaxed">{rev.comment}</p>

              {/* Media Preview (Image or Video) */}
              {rev.mediaUrl && (
                <div className="rounded-xl overflow-hidden border border-[#F3D5E8] dark:border-[#342A68] bg-black/5">
                  {rev.mediaType === 'video' ? (
                    <div className="space-y-1">
                      <video
                        src={rev.mediaUrl}
                        controls
                        className="w-full max-h-56 object-contain bg-black"
                      />
                      <span className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-bold text-[#F82BA9]">
                        <Video className="w-3 h-3" /> Customer Video
                      </span>
                    </div>
                  ) : (
                    <div className="space-y-1">
                      <img
                        src={rev.mediaUrl}
                        alt={`Review by ${rev.author}`}
                        className="w-full max-h-56 object-contain bg-[#FFF5FA] dark:bg-[#1D173A]"
                      />
                      <span className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-bold text-[#F82BA9]">
                        <ImageIcon className="w-3 h-3" /> Customer Photo
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* Action Controls */}
              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#F3D5E8] dark:border-[#2C2358]">
                {rev.status !== 'approved' && (
                  <button
                    type="button"
                    onClick={() => handleStatusChange(rev.id, 'approved')}
                    className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                  </button>
                )}
                {rev.status !== 'rejected' && rev.source !== 'google' && (
                  <button
                    type="button"
                    onClick={() => handleStatusChange(rev.id, 'rejected')}
                    className="px-3.5 py-1.5 bg-amber-500 hover:bg-amber-600 text-white rounded-lg font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <XCircle className="w-3.5 h-3.5" /> Reject
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleDelete(rev.id)}
                  className="px-3 py-1.5 bg-rose-50 dark:bg-rose-500/15 hover:bg-rose-100 text-rose-600 dark:text-rose-300 border border-rose-200 dark:border-rose-500/30 rounded-lg font-bold inline-flex items-center gap-1 ml-auto cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
