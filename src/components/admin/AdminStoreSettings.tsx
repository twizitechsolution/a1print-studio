import React, { useState, useEffect, useRef } from 'react';
import {
  Truck,
  Sparkles,
  CheckCircle2,
  Save,
  Share2,
  Globe,
  Image as ImageIcon,
  Phone,
  FileText,
  Upload,
  Layout,
  Loader2,
} from 'lucide-react';
import {
  SiteCmsConfig,
  DEFAULT_SITE_CMS,
  getSiteCmsConfig,
  loadSiteCmsFromCloud,
  saveSiteCmsConfig,
} from '../../utils/siteCms';
import { AdminCMSManager } from './AdminCMSManager';

type CmsSubTab = 'general' | 'pages' | 'banners';

export const AdminStoreSettings: React.FC = () => {
  const [subTab, setSubTab] = useState<CmsSubTab>('general');
  const [cms, setCms] = useState<SiteCmsConfig>(() => getSiteCmsConfig());
  const [isSaving, setIsSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState(false);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const heroInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;
    loadSiteCmsFromCloud().then((loaded) => {
      if (active) setCms(loaded);
    });
    return () => {
      active = false;
    };
  }, []);

  const updateField = <K extends keyof SiteCmsConfig>(key: K, value: SiteCmsConfig[K]) => {
    setCms((prev) => ({ ...prev, [key]: value }));
  };

  const handleImageFileUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    field: 'logoUrl' | 'heroImageUrl'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateField(field, reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSaveSettings = async () => {
    setIsSaving(true);
    try {
      await saveSiteCmsConfig(cms);
      setSavedMsg(true);
      setTimeout(() => setSavedMsg(false), 3000);
    } catch (err) {
      console.error('Failed to save Store CMS settings:', err);
      alert('Failed to save Store CMS settings. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const inputCls =
    'w-full px-3.5 py-2.5 bg-[#FFF5FA] dark:bg-[#1D173A] border border-[#F3D5E8] dark:border-[#342A68] rounded-xl text-xs text-[#160E4B] dark:text-white font-semibold focus:outline-hidden focus:border-[#F82BA9]';
  const labelCls = 'block text-xs text-[#54595F] dark:text-slate-300 font-bold mb-1';
  const cardCls =
    'bg-white dark:bg-[#161033] p-6 rounded-3xl border border-[#F3D5E8] dark:border-[#2C2358] shadow-xs space-y-4';

  return (
    <div className="space-y-6 font-jost">
      {/* Top Unified Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-[#161033] p-6 rounded-3xl border border-[#F3D5E8] dark:border-[#2C2358]">
        <div>
          <h2 className="font-playfair text-2xl sm:text-3xl font-extrabold text-[#160E4B] dark:text-white flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-[#F82BA9]" /> Store CMS
          </h2>
          <p className="text-xs text-[#54595F] dark:text-slate-400 pt-1">
            Manage logo, branding, contact details, homepage hero, About/Contact copy, social media links, shipping &amp; COD rules, and storefront banners in one place.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {savedMsg && (
            <span className="px-3.5 py-2 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-bold text-xs rounded-xl border border-emerald-500/30 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" /> Saved!
            </span>
          )}

          {subTab !== 'banners' && (
            <button
              type="button"
              onClick={handleSaveSettings}
              disabled={isSaving}
              className="px-5 py-2.5 bg-gradient-to-r from-[#F82BA9] to-[#3C187B] hover:opacity-95 disabled:opacity-60 text-white font-extrabold text-xs rounded-xl shadow-md transition-all flex items-center gap-2 cursor-pointer"
            >
              {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              <span>{isSaving ? 'Saving...' : 'Save Store CMS'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Sub-Tabs */}
      <div className="flex flex-wrap items-center gap-2 bg-white dark:bg-[#161033] p-2 rounded-2xl border border-[#F3D5E8] dark:border-[#2C2358] w-fit">
        {[
          { id: 'general' as CmsSubTab, label: 'General & Branding', icon: Globe },
          { id: 'pages' as CmsSubTab, label: 'Homepage & Pages', icon: FileText },
          { id: 'banners' as CmsSubTab, label: 'Banners', icon: Layout },
        ].map((t) => {
          const Icon = t.icon;
          const active = subTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                active
                  ? 'bg-[#F82BA9] text-white shadow-sm'
                  : 'text-[#160E4B] dark:text-slate-300 hover:bg-[#FEEDF7] dark:hover:bg-[#241B52]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: GENERAL, BRANDING, SOCIAL, SHIPPING & COD */}
      {subTab === 'general' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Brand & Logo */}
          <div className={cardCls}>
            <h3 className="font-bold text-sm text-[#160E4B] dark:text-white flex items-center gap-2 border-b border-[#F3D5E8] dark:border-[#2C2358] pb-3">
              <ImageIcon className="w-4 h-4 text-[#F82BA9]" /> Brand Identity &amp; Logo
            </h3>

            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl border border-[#F3D5E8] dark:border-[#342A68] bg-[#FFF5FA] dark:bg-[#1D173A] overflow-hidden flex items-center justify-center shrink-0">
                <img
                  src={cms.logoUrl || DEFAULT_SITE_CMS.logoUrl}
                  alt="Logo preview"
                  className="w-full h-full object-contain p-1.5"
                />
              </div>
              <div className="flex-1 space-y-2">
                <label className={labelCls}>Logo Image URL or Upload</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={cms.logoUrl}
                    onChange={(e) => updateField('logoUrl', e.target.value)}
                    placeholder="/a1-print-mark.png or https://..."
                    className={inputCls}
                  />
                  <button
                    type="button"
                    onClick={() => logoInputRef.current?.click()}
                    className="px-3 py-2 bg-[#FEEDF7] dark:bg-[#241B52] hover:bg-pink-100 dark:hover:bg-[#342A68] text-[#F82BA9] dark:text-pink-300 border border-[#F3D5E8] dark:border-[#342A68] rounded-xl text-xs font-bold flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" /> Upload
                  </button>
                  <input
                    ref={logoInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleImageFileUpload(e, 'logoUrl')}
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>Store Name</label>
                <input
                  type="text"
                  value={cms.siteName}
                  onChange={(e) => updateField('siteName', e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Brand Tagline</label>
                <input
                  type="text"
                  value={cms.tagline}
                  onChange={(e) => updateField('tagline', e.target.value)}
                  className={inputCls}
                />
              </div>
            </div>
          </div>

          {/* Shipping & COD Rules */}
          <div className={cardCls}>
            <h3 className="font-bold text-sm text-[#160E4B] dark:text-white flex items-center gap-2 border-b border-[#F3D5E8] dark:border-[#2C2358] pb-3">
              <Truck className="w-4 h-4 text-sky-500" /> Shipping &amp; COD Rules
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>Free Shipping Threshold (₹)</label>
                <input
                  type="number"
                  value={cms.freeShippingThreshold}
                  onChange={(e) => updateField('freeShippingThreshold', e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Cash On Delivery Charge (₹)</label>
                <input
                  type="number"
                  value={cms.codExtraCharge}
                  onChange={(e) => updateField('codExtraCharge', e.target.value)}
                  className={inputCls}
                />
              </div>
            </div>

            <div>
              <label className={labelCls}>Header Announcement Ticker Text</label>
              <textarea
                rows={3}
                value={cms.announcementText}
                onChange={(e) => updateField('announcementText', e.target.value)}
                className={inputCls}
              />
            </div>
          </div>

          {/* Social Media Links */}
          <div className={`${cardCls} lg:col-span-2`}>
            <h3 className="font-bold text-sm text-[#160E4B] dark:text-white flex items-center gap-2 border-b border-[#F3D5E8] dark:border-[#2C2358] pb-3">
              <Share2 className="w-4 h-4 text-purple-500" /> Storefront Social Media Links
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>Facebook URL</label>
                <input
                  type="url"
                  value={cms.facebookUrl}
                  onChange={(e) => updateField('facebookUrl', e.target.value)}
                  placeholder="https://facebook.com/yourpage"
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Instagram URL</label>
                <input
                  type="url"
                  value={cms.instagramUrl}
                  onChange={(e) => updateField('instagramUrl', e.target.value)}
                  placeholder="https://instagram.com/yourprofile"
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Twitter / X URL</label>
                <input
                  type="url"
                  value={cms.twitterUrl}
                  onChange={(e) => updateField('twitterUrl', e.target.value)}
                  placeholder="https://twitter.com/yourhandle"
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>LinkedIn URL</label>
                <input
                  type="url"
                  value={cms.linkedinUrl}
                  onChange={(e) => updateField('linkedinUrl', e.target.value)}
                  placeholder="https://linkedin.com/company/yourcompany"
                  className={inputCls}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: HOMEPAGE HERO, CONTACT DETAILS, ABOUT & CONTACT COPY */}
      {subTab === 'pages' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Contact Details & Business Address */}
          <div className={cardCls}>
            <h3 className="font-bold text-sm text-[#160E4B] dark:text-white flex items-center gap-2 border-b border-[#F3D5E8] dark:border-[#2C2358] pb-3">
              <Phone className="w-4 h-4 text-emerald-500" /> Contact Details &amp; Address
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>Support Phone / WhatsApp</label>
                <input
                  type="text"
                  value={cms.contactPhone}
                  onChange={(e) => updateField('contactPhone', e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Support Email</label>
                <input
                  type="email"
                  value={cms.contactEmail}
                  onChange={(e) => updateField('contactEmail', e.target.value)}
                  className={inputCls}
                />
              </div>
            </div>

            <div>
              <label className={labelCls}>Business Address</label>
              <textarea
                rows={2}
                value={cms.businessAddress}
                onChange={(e) => updateField('businessAddress', e.target.value)}
                className={inputCls}
              />
            </div>

            <div>
              <label className={labelCls}>Business Hours</label>
              <input
                type="text"
                value={cms.businessHours}
                onChange={(e) => updateField('businessHours', e.target.value)}
                className={inputCls}
              />
            </div>
          </div>

          {/* Homepage Hero */}
          <div className={cardCls}>
            <h3 className="font-bold text-sm text-[#160E4B] dark:text-white flex items-center gap-2 border-b border-[#F3D5E8] dark:border-[#2C2358] pb-3">
              <ImageIcon className="w-4 h-4 text-[#F82BA9]" /> Homepage Hero Section
            </h3>

            <div>
              <label className={labelCls}>Hero Badge / Eyebrow</label>
              <input
                type="text"
                value={cms.heroEyebrow}
                onChange={(e) => updateField('heroEyebrow', e.target.value)}
                className={inputCls}
              />
            </div>

            <div>
              <label className={labelCls}>Hero Headline</label>
              <input
                type="text"
                value={cms.heroTitle}
                onChange={(e) => updateField('heroTitle', e.target.value)}
                className={inputCls}
              />
            </div>

            <div>
              <label className={labelCls}>Hero Subtitle</label>
              <textarea
                rows={2}
                value={cms.heroSubtitle}
                onChange={(e) => updateField('heroSubtitle', e.target.value)}
                className={inputCls}
              />
            </div>

            <div>
              <label className={labelCls}>Hero Image URL or Upload</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={cms.heroImageUrl}
                  onChange={(e) => updateField('heroImageUrl', e.target.value)}
                  placeholder="Optional custom hero image URL"
                  className={inputCls}
                />
                <button
                  type="button"
                  onClick={() => heroInputRef.current?.click()}
                  className="px-3 py-2 bg-[#FEEDF7] dark:bg-[#241B52] hover:bg-pink-100 dark:hover:bg-[#342A68] text-[#F82BA9] dark:text-pink-300 border border-[#F3D5E8] dark:border-[#342A68] rounded-xl text-xs font-bold flex items-center gap-1 shrink-0 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" /> Upload
                </button>
                <input
                  ref={heroInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleImageFileUpload(e, 'heroImageUrl')}
                />
              </div>
            </div>
          </div>

          {/* About Us Content */}
          <div className={cardCls}>
            <h3 className="font-bold text-sm text-[#160E4B] dark:text-white flex items-center gap-2 border-b border-[#F3D5E8] dark:border-[#2C2358] pb-3">
              <FileText className="w-4 h-4 text-purple-500" /> About Us Page Content
            </h3>

            <div>
              <label className={labelCls}>About Heading</label>
              <input
                type="text"
                value={cms.aboutHeading}
                onChange={(e) => updateField('aboutHeading', e.target.value)}
                className={inputCls}
              />
            </div>

            <div>
              <label className={labelCls}>About Story</label>
              <textarea
                rows={4}
                value={cms.aboutStory}
                onChange={(e) => updateField('aboutStory', e.target.value)}
                className={inputCls}
              />
            </div>
          </div>

          {/* Contact Us Content */}
          <div className={cardCls}>
            <h3 className="font-bold text-sm text-[#160E4B] dark:text-white flex items-center gap-2 border-b border-[#F3D5E8] dark:border-[#2C2358] pb-3">
              <Phone className="w-4 h-4 text-[#F82BA9]" /> Contact Us Page Content
            </h3>

            <div>
              <label className={labelCls}>Contact Heading</label>
              <input
                type="text"
                value={cms.contactHeading}
                onChange={(e) => updateField('contactHeading', e.target.value)}
                className={inputCls}
              />
            </div>

            <div>
              <label className={labelCls}>Contact Intro Text</label>
              <textarea
                rows={4}
                value={cms.contactIntro}
                onChange={(e) => updateField('contactIntro', e.target.value)}
                className={inputCls}
              />
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: EMBEDDED BANNERS MANAGER */}
      {subTab === 'banners' && <AdminCMSManager />}
    </div>
  );
};
