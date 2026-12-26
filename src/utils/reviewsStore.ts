import { firebaseCloudDb } from '../config/firebase';

export const GOOGLE_BUSINESS_REVIEW_URL = 'https://share.google/f7rYr8JdKxXza1iUf';

export type ReviewStatus = 'pending' | 'approved' | 'rejected';
export type ReviewSource = 'website' | 'google';

export interface CustomerReview {
  id: string;
  productId?: string;
  productTitle?: string;
  author: string;
  city?: string;
  rating: number;
  comment: string;
  date: string;
  verified?: boolean;
  mediaUrl?: string;
  mediaType?: 'image' | 'video';
  status: ReviewStatus;
  source: ReviewSource;
  createdAt: string;
}

const LOCAL_STORAGE_KEY = 'a1print_product_reviews';
const COLLECTION_NAME = 'product_reviews';
const CLOUD_NAME = 'dcnnn0ogm';
const UPLOAD_PRESET = 'a1print_products';

export function getLocalReviews(): CustomerReview[] {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalReviews(reviews: CustomerReview[]) {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(reviews));
    window.dispatchEvent(new CustomEvent('a1print:reviews-updated', { detail: reviews }));
  } catch {
    // ignore storage quota errors
  }
}

export async function loadReviewsFromCloud(): Promise<CustomerReview[]> {
  try {
    const docs = await firebaseCloudDb.getCollection(COLLECTION_NAME);
    const cloudList: CustomerReview[] = (docs || [])
      .filter((d: any) => d && d.id && d.author && d.comment)
      .map((d: any) => ({
        id: d.id,
        productId: d.productId || '',
        productTitle: d.productTitle || '',
        author: d.author,
        city: d.city || '',
        rating: Math.max(1, Math.min(5, Number(d.rating) || 5)),
        comment: d.comment,
        date: d.date || '',
        verified: Boolean(d.verified),
        mediaUrl: d.mediaUrl || undefined,
        mediaType: d.mediaType || undefined,
        status: (d.status as ReviewStatus) || 'pending',
        source: (d.source as ReviewSource) || 'website',
        createdAt: d.createdAt || new Date().toISOString(),
      }));

    // Merge local entries not yet synced
    const localList = getLocalReviews();
    const map = new Map<string, CustomerReview>();
    cloudList.forEach((r) => map.set(r.id, r));
    localList.forEach((r) => {
      if (!map.has(r.id)) map.set(r.id, r);
    });

    const merged = Array.from(map.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    saveLocalReviews(merged);
    return merged;
  } catch {
    return getLocalReviews();
  }
}

/** Upload customer review photo or short video to Cloudinary */
export async function uploadReviewMedia(
  file: File
): Promise<{ url: string; mediaType: 'image' | 'video' }> {
  const isVideo = file.type.startsWith('video/');
  const resourceType = isVideo ? 'video' : 'image';
  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', UPLOAD_PRESET);
  formData.append('folder', 'a1print/reviews');

  const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(
    CLOUD_NAME
  )}/${resourceType}/upload`;

  const response = await fetch(endpoint, { method: 'POST', body: formData });
  const data = await response.json();
  if (!response.ok || data.error) {
    throw new Error(data.error?.message || `Media upload failed (HTTP ${response.status})`);
  }
  return {
    url: data.secure_url || data.url,
    mediaType: isVideo ? 'video' : 'image',
  };
}

export async function submitCustomerReview(
  input: Omit<CustomerReview, 'id' | 'date' | 'status' | 'createdAt'>
): Promise<CustomerReview> {
  const now = new Date();
  const formattedDate = now.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  const review: CustomerReview = {
    ...input,
    id: `rev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    date: formattedDate,
    status: input.source === 'google' ? 'approved' : 'pending',
    createdAt: now.toISOString(),
  };

  const current = getLocalReviews();
  saveLocalReviews([review, ...current]);

  try {
    await firebaseCloudDb.setDocument(COLLECTION_NAME, review.id, review);
  } catch (err) {
    console.warn('Could not sync review to Firestore immediately:', err);
  }

  return review;
}

export async function updateReviewStatus(
  reviewId: string,
  status: ReviewStatus
): Promise<void> {
  const current = getLocalReviews();
  const updated = current.map((r) => (r.id === reviewId ? { ...r, status } : r));
  saveLocalReviews(updated);

  const target = updated.find((r) => r.id === reviewId);
  if (target) {
    try {
      await firebaseCloudDb.setDocument(COLLECTION_NAME, reviewId, target);
    } catch (err) {
      console.warn('Failed to update review status in Firestore:', err);
    }
  }
}

export async function deleteReviewById(reviewId: string): Promise<void> {
  const current = getLocalReviews();
  saveLocalReviews(current.filter((r) => r.id !== reviewId));

  try {
    await firebaseCloudDb.deleteDocument(COLLECTION_NAME, reviewId);
  } catch (err) {
    console.warn('Failed to delete review from Firestore:', err);
  }
}
