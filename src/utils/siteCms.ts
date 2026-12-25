import { firebaseCloudDb } from '../config/firebase';

export interface SiteCmsConfig {
  // Brand & Logo
  siteName: string;
  tagline: string;
  logoUrl: string;
  // Announcement & Rules
  announcementText: string;
  freeShippingThreshold: string;
  codExtraCharge: string;
  // Social Media
  facebookUrl: string;
  instagramUrl: string;
  twitterUrl: string;
  linkedinUrl: string;
  // Contact & Address
  contactPhone: string;
  contactEmail: string;
  businessAddress: string;
  businessHours: string;
  // Homepage Hero
  heroEyebrow: string;
  heroTitle: string;
  heroSubtitle: string;
  heroImageUrl: string;
  // About Us Page
  aboutHeading: string;
  aboutStory: string;
  // Contact Us Page
  contactHeading: string;
  contactIntro: string;
}

export const DEFAULT_SITE_CMS: SiteCmsConfig = {
  siteName: 'A1 Print',
  tagline: 'Print & Gifting',
  logoUrl: '/a1-print-mark.png',
  announcementText:
    'Cash on Delivery Available • Free Delivery Pan India • Up to 33% Off on Custom Frames • Thick 300 GSM Matte Paper Prints',
  freeShippingThreshold: '699',
  codExtraCharge: '0',
  facebookUrl: 'https://facebook.com',
  instagramUrl: 'https://instagram.com',
  twitterUrl: 'https://twitter.com',
  linkedinUrl: 'https://linkedin.com',
  contactPhone: '+91 95836 26786',
  contactEmail: 'support@a1print.com',
  businessAddress: 'Bhubaneswar, Odisha, India',
  businessHours: 'Mon – Sat, 10:00 AM – 7:00 PM IST',
  heroEyebrow: 'Custom Photo Frames & Personalized Gifts',
  heroTitle: 'Turn your favourite photos into framed gifts.',
  heroSubtitle:
    'Upload your photo, add a name or date, preview it live on screen, and we print and frame it on thick 300 GSM matte paper.',
  heroImageUrl: '',
  aboutHeading: 'Real printing, packed with care.',
  aboutStory:
    'We print every frame to order using rich pigment inks on thick 300 GSM matte paper, inspect every detail by hand, and ship safely across India.',
  contactHeading: 'Get in touch with us',
  contactIntro:
    'Questions about a custom frame, bulk order, or delivery? Call, WhatsApp, or write to our team and we will get back to you promptly.',
};

const STORAGE_KEY = 'a1print_site_cms';

export function getSiteCmsConfig(): SiteCmsConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const socialRaw = localStorage.getItem('a1print_social_settings');
    const parsed = raw ? JSON.parse(raw) : {};
    const social = socialRaw ? JSON.parse(socialRaw) : {};
    return {
      ...DEFAULT_SITE_CMS,
      ...social,
      ...parsed,
    };
  } catch {
    return DEFAULT_SITE_CMS;
  }
}

export async function loadSiteCmsFromCloud(): Promise<SiteCmsConfig> {
  try {
    const docs = await firebaseCloudDb.getCollection('store_settings');
    const cmsDoc = docs.find((d: any) => d.id === 'site_cms');
    const socialDoc = docs.find((d: any) => d.id === 'social');
    const merged: SiteCmsConfig = {
      ...DEFAULT_SITE_CMS,
      ...getSiteCmsConfig(),
      ...(socialDoc
        ? {
            facebookUrl: socialDoc.facebookUrl || DEFAULT_SITE_CMS.facebookUrl,
            instagramUrl: socialDoc.instagramUrl || DEFAULT_SITE_CMS.instagramUrl,
            twitterUrl: socialDoc.twitterUrl || DEFAULT_SITE_CMS.twitterUrl,
            linkedinUrl: socialDoc.linkedinUrl || DEFAULT_SITE_CMS.linkedinUrl,
          }
        : {}),
      ...(cmsDoc || {}),
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
    return merged;
  } catch {
    return getSiteCmsConfig();
  }
}

export async function saveSiteCmsConfig(config: SiteCmsConfig): Promise<void> {
  const updatedAt = new Date().toISOString();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  localStorage.setItem(
    'a1print_social_settings',
    JSON.stringify({
      facebookUrl: config.facebookUrl,
      instagramUrl: config.instagramUrl,
      twitterUrl: config.twitterUrl,
      linkedinUrl: config.linkedinUrl,
    })
  );

  await firebaseCloudDb.setDocument('store_settings', 'site_cms', {
    ...config,
    updatedAt,
  });
  await firebaseCloudDb.setDocument('store_settings', 'social', {
    facebookUrl: config.facebookUrl,
    instagramUrl: config.instagramUrl,
    twitterUrl: config.twitterUrl,
    linkedinUrl: config.linkedinUrl,
    updatedAt,
  });

  window.dispatchEvent(new CustomEvent('a1print:cms-updated', { detail: config }));
}
