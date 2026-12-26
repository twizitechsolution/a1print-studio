import React, { useEffect, useState } from 'react';
import { Star, ExternalLink, MessageSquarePlus, CheckCircle2 } from 'lucide-react';
import {
  CustomerReview,
  GOOGLE_BUSINESS_REVIEW_URL,
  getLocalReviews,
  loadReviewsFromCloud,
} from '../../utils/reviewsStore';

const GoogleLogoIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      fill="#4285F4"
      d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
    />
    <path
      fill="#FBBC05"
      d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
    />
    <path
      fill="#EA4335"
      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
    />
  </svg>
);

export const GoogleReviewsCarousel: React.FC = () => {
  const [reviews, setReviews] = useState<CustomerReview[]>(() =>
    getLocalReviews().filter((r) => r.status === 'approved')
  );

  useEffect(() => {
    let active = true;
    loadReviewsFromCloud().then((all) => {
      if (active) {
        setReviews(all.filter((r) => r.status === 'approved'));
      }
    });

    const onUpdate = () => {
      setReviews(getLocalReviews().filter((r) => r.status === 'approved'));
    };
    window.addEventListener('a1print:reviews-updated', onUpdate);
    return () => {
      active = false;
      window.removeEventListener('a1print:reviews-updated', onUpdate);
    };
  }, []);

  const googleReviews = reviews.filter((r) => r.source === 'google');
  const displayReviews = googleReviews.length > 0 ? googleReviews : reviews;

  // Duplicate list for seamless infinite horizontal marquee when reviews exist
  const marqueeList =
    displayReviews.length > 0 ? [...displayReviews, ...displayReviews] : [];

  const avgRating =
    displayReviews.length > 0
      ? (displayReviews.reduce((sum, r) => sum + (r.rating || 5), 0) / displayReviews.length).toFixed(1)
      : null;

  return (
    <section className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-7 font-jost overflow-hidden">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2 text-center md:text-left">
          <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white border border-pink-100 shadow-xs text-xs font-extrabold text-[#160E4B]">
            <GoogleLogoIcon className="w-4 h-4" />
            <span>Google Reviews</span>
            {avgRating && (
              <span className="inline-flex items-center gap-1 text-amber-500 pl-1 border-l border-pink-100">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                {avgRating}
              </span>
            )}
          </span>
          <h2 className="font-playfair text-3xl sm:text-4xl font-bold text-[#160E4B]">
            What Our Customers Say on Google
          </h2>
          <p className="text-sm text-[#54595F]">
            Verified customer feedback from our Google Business profile.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center md:justify-end gap-2.5 shrink-0">
          <a
            href={GOOGLE_BUSINESS_REVIEW_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2.5 bg-white hover:bg-[#FFF5FA] text-[#160E4B] border border-pink-200 rounded-full text-xs font-bold inline-flex items-center gap-1.5 shadow-xs transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5 text-[#F82BA9]" />
            <span>View on Google</span>
          </a>
          <a
            href={GOOGLE_BUSINESS_REVIEW_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="px-5 py-2.5 a1-gradient-btn text-white rounded-full text-xs font-bold inline-flex items-center gap-1.5 shadow-md"
          >
            <MessageSquarePlus className="w-3.5 h-3.5" />
            <span>Write a Google Review</span>
          </a>
        </div>
      </div>

      {/* Horizontal Scrolling Reviews Marquee */}
      {marqueeList.length > 0 ? (
        <div className="relative w-full overflow-hidden py-2">
          <div className="flex gap-4 w-max animate-marquee hover:[animation-play-state:paused]">
            {marqueeList.map((rev, idx) => (
              <article
                key={`${rev.id}-${idx}`}
                className="w-[300px] sm:w-[340px] shrink-0 bg-white rounded-2xl border border-pink-100 shadow-[0_6px_22px_rgba(22,14,75,0.06)] p-5 space-y-3 flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#F82BA9] to-[#3C187B] text-white font-extrabold text-sm flex items-center justify-center shrink-0">
                        {rev.author.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <h4 className="font-bold text-sm text-[#160E4B] truncate flex items-center gap-1">
                          {rev.author}
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                        </h4>
                        <p className="text-[11px] text-slate-400 truncate">
                          {rev.source === 'google' ? 'Google Review' : 'Verified Review'}
                          {rev.date ? ` • ${rev.date}` : ''}
                        </p>
                      </div>
                    </div>
                    <GoogleLogoIcon className="w-4 h-4 shrink-0" />
                  </div>

                  <div className="flex items-center gap-0.5">
                    {[...Array(Math.max(1, Math.min(5, rev.rating || 5)))].map((_, i) => (
                      <Star key={i} className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    ))}
                  </div>

                  <p className="text-xs sm:text-[13px] text-[#333] leading-relaxed line-clamp-4">
                    “{rev.comment}”
                  </p>
                </div>

                {rev.mediaUrl && rev.mediaType === 'image' && (
                  <div className="h-24 w-full rounded-xl overflow-hidden border border-pink-100 bg-[#FFF5FA]">
                    <img
                      src={rev.mediaUrl}
                      alt={`Review by ${rev.author}`}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
              </article>
            ))}
          </div>
        </div>
      ) : (
        /* Clean, honest empty state pointing directly to Google Business Profile (no fake reviews) */
        <div className="bg-white rounded-3xl border border-pink-100 shadow-xs p-8 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-[#FFF5FA] border border-pink-100 flex items-center justify-center mx-auto">
            <GoogleLogoIcon className="w-6 h-6" />
          </div>
          <h3 className="font-bold text-base text-[#160E4B]">
            See Our Verified Reviews on Google Business
          </h3>
          <p className="text-xs text-[#54595F] max-w-lg mx-auto">
            Browse real customer ratings and photos on our Google Business profile, or add reviews directly from Admin Panel → <strong>Customer Reviews</strong>.
          </p>
          <a
            href={GOOGLE_BUSINESS_REVIEW_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-5 py-2.5 a1-gradient-btn text-white rounded-full text-xs font-bold shadow-md"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Open Google Reviews</span>
          </a>
        </div>
      )}
    </section>
  );
};
