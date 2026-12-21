import React, { useState, useEffect } from 'react';
import { Settings, Tag, Truck, Sparkles, Plus, Trash2, CheckCircle2, Save, Share2, Globe } from 'lucide-react';
import { firebaseCloudDb } from '../../config/firebase';

export interface SocialSettings {
  facebookUrl: string;
  instagramUrl: string;
  twitterUrl: string;
  linkedinUrl: string;
}

export const AdminStoreSettings: React.FC = () => {
  const [coupons, setCoupons] = useState([
    { id: 'c1', code: 'RAKSHA9', discount: '9% OFF', minOrder: 699, type: 'Prepaid' },
    { id: 'c2', code: 'WELCOME33', discount: '33% OFF', minOrder: 499, type: 'All Orders' },
  ]);

  const [newCode, setNewCode] = useState('');
  const [newDiscount, setNewDiscount] = useState('');
  
  const [freeShippingMin, setFreeShippingMin] = useState('699');
  const [codExtraCharge, setCodExtraCharge] = useState('0');
  
  const [announcementMsg, setAnnouncementMsg] = useState(
    '💵 Cash on Delivery Available • 🚚 Free Delivery Pan India • 🎁 33% OFF on Custom Photo Frames • 🛒 Shop Now & Save Big!'
  );
  
  // Social Media Profile Links State
  const [facebookUrl, setFacebookUrl] = useState<string>(() => {
    const saved = localStorage.getItem('a1print_social_settings');
    if (saved) { try { return JSON.parse(saved).facebookUrl || 'https://facebook.com'; } catch (e) {} }
    return 'https://facebook.com';
  });
  const [instagramUrl, setInstagramUrl] = useState<string>(() => {
    const saved = localStorage.getItem('a1print_social_settings');
    if (saved) { try { return JSON.parse(saved).instagramUrl || 'https://instagram.com'; } catch (e) {} }
    return 'https://instagram.com';
  });
  const [twitterUrl, setTwitterUrl] = useState<string>(() => {
    const saved = localStorage.getItem('a1print_social_settings');
    if (saved) { try { return JSON.parse(saved).twitterUrl || 'https://twitter.com'; } catch (e) {} }
    return 'https://twitter.com';
  });
  const [linkedinUrl, setLinkedinUrl] = useState<string>(() => {
    const saved = localStorage.getItem('a1print_social_settings');
    if (saved) { try { return JSON.parse(saved).linkedinUrl || 'https://linkedin.com'; } catch (e) {} }
    return 'https://linkedin.com';
  });

  // Google Gemini AI Key (Synced across all admin devices via Firebase)
  const [geminiApiKey, setGeminiApiKey] = useState<string>(() => {
    return localStorage.getItem('A1PRINT_GEMINI_API_KEY') || '';
  });

  const [savedMsg, setSavedMsg] = useState(false);

  useEffect(() => {
    // Load social & AI settings from Firestore on mount
    const loadFromCloud = async () => {
      const docs = await firebaseCloudDb.getCollection('store_settings');
      const socialDoc = docs.find((d) => d.id === 'social');
      if (socialDoc) {
        if (socialDoc.facebookUrl) setFacebookUrl(socialDoc.facebookUrl);
        if (socialDoc.instagramUrl) setInstagramUrl(socialDoc.instagramUrl);
        if (socialDoc.twitterUrl) setTwitterUrl(socialDoc.twitterUrl);
        if (socialDoc.linkedinUrl) setLinkedinUrl(socialDoc.linkedinUrl);
      }

      const aiDoc = docs.find((d) => d.id === 'ai_config');
      if (aiDoc && aiDoc.geminiApiKey) {
        setGeminiApiKey(aiDoc.geminiApiKey);
        localStorage.setItem('A1PRINT_GEMINI_API_KEY', aiDoc.geminiApiKey);
      }
    };
    loadFromCloud();
  }, []);

  const handleAddCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCode || !newDiscount) return;
    setCoupons([...coupons, { id: `c-${Date.now()}`, code: newCode.toUpperCase(), discount: newDiscount, minOrder: 499, type: 'Promotional' }]);
    setNewCode('');
    setNewDiscount('');
  };

  const handleSaveSettings = async () => {
    const socialPayload = { facebookUrl, instagramUrl, twitterUrl, linkedinUrl };
    localStorage.setItem('a1print_social_settings', JSON.stringify(socialPayload));
    await firebaseCloudDb.setDocument('store_settings', 'social', socialPayload);

    if (geminiApiKey.trim()) {
      localStorage.setItem('A1PRINT_GEMINI_API_KEY', geminiApiKey.trim());
      await firebaseCloudDb.setDocument('store_settings', 'ai_config', {
        geminiApiKey: geminiApiKey.trim(),
        updatedAt: new Date().toISOString(),
      });
    }

    setSavedMsg(true);
    setTimeout(() => setSavedMsg(false), 3000);
  };

  return (
    <div className="space-y-8 font-jost select-none">
      
      {/* Top Header */}
      <div className="flex items-center justify-between bg-white dark:bg-[#15112B] p-6 rounded-3xl border border-[#F3D5E8] dark:border-slate-700/80">
        <div>
          <h2 className="font-playfair text-2xl sm:text-3xl font-extrabold text-[#160E4B] dark:text-white flex items-center gap-2">
            <Settings className="w-7 h-7 text-purple-400" /> Store Configuration & Promo Manager
          </h2>
          <p className="text-xs text-gray-400 pt-1">
            Manage promo discount coupons, free shipping rules, social media links, and announcement ticker text.
          </p>
        </div>

        {savedMsg && (
          <span className="px-4 py-2 bg-emerald-500/20 text-emerald-300 font-extrabold text-xs rounded-xl border border-emerald-500/30 flex items-center gap-1.5 animate-fadeIn">
            <CheckCircle2 className="w-4 h-4" /> Settings Saved!
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Promo Coupon Manager & Social Media Settings (7 Cols) */}
        <div className="lg:col-span-7 bg-white dark:bg-[#15112B] p-6 rounded-3xl border border-[#F3D5E8] dark:border-slate-700/80 space-y-6">
          
          {/* Social Media Link Manager */}
          <div className="space-y-4">
            <h3 className="font-bold text-base text-[#160E4B] dark:text-white flex items-center gap-2 border-b border-[#F3D5E8] dark:border-slate-700/80 pb-3">
              <Share2 className="w-4 h-4 text-purple-400" /> Storefront Social Media Handles
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="space-y-1">
                <label className="font-bold text-[#54595F] dark:text-gray-300">Facebook URL :</label>
                <input
                  type="text"
                  placeholder="https://facebook.com/a1print"
                  value={facebookUrl}
                  onChange={(e) => setFacebookUrl(e.target.value)}
                  className="w-full p-2.5 bg-[#FFF5FA] dark:bg-[#1D173A] border border-[#F3D5E8] dark:border-slate-700/80 rounded-xl text-white font-mono"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-[#54595F] dark:text-gray-300">Instagram Profile URL :</label>
                <input
                  type="text"
                  placeholder="https://instagram.com/a1print"
                  value={instagramUrl}
                  onChange={(e) => setInstagramUrl(e.target.value)}
                  className="w-full p-2.5 bg-[#FFF5FA] dark:bg-[#1D173A] border border-[#F3D5E8] dark:border-slate-700/80 rounded-xl text-white font-mono"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-[#54595F] dark:text-gray-300">Twitter / X URL :</label>
                <input
                  type="text"
                  placeholder="https://twitter.com/a1print"
                  value={twitterUrl}
                  onChange={(e) => setTwitterUrl(e.target.value)}
                  className="w-full p-2.5 bg-[#FFF5FA] dark:bg-[#1D173A] border border-[#F3D5E8] dark:border-slate-700/80 rounded-xl text-white font-mono"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-[#54595F] dark:text-gray-300">LinkedIn Company URL :</label>
                <input
                  type="text"
                  placeholder="https://linkedin.com/company/a1print"
                  value={linkedinUrl}
                  onChange={(e) => setLinkedinUrl(e.target.value)}
                  className="w-full p-2.5 bg-[#FFF5FA] dark:bg-[#1D173A] border border-[#F3D5E8] dark:border-slate-700/80 rounded-xl text-white font-mono"
                />
              </div>
            </div>
          </div>

          <div className="border-t border-[#F3D5E8] dark:border-slate-700/80 pt-4 space-y-4">
            <h3 className="font-bold text-base text-[#160E4B] dark:text-white flex items-center gap-2">
              <Tag className="w-4 h-4 text-[#F82BA9]" /> Active Promo Discount Coupons
            </h3>

            {/* Add Coupon Form */}
            <form onSubmit={handleAddCoupon} className="p-4 bg-[#FFF5FA] dark:bg-[#1D173A] rounded-2xl border border-[#F3D5E8] dark:border-slate-700/80 space-y-3 text-xs">
              <span className="font-bold text-[#54595F] dark:text-gray-300 block">Create New Discount Coupon</span>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder="Coupon Code (e.g. FESTIVE10)"
                  value={newCode}
                  onChange={(e) => setNewCode(e.target.value)}
                  className="p-2.5 bg-white dark:bg-[#15112B] border border-gray-600 rounded-xl text-white font-mono uppercase"
                />
                <input
                  type="text"
                  placeholder="Discount (e.g. 10% OFF)"
                  value={newDiscount}
                  onChange={(e) => setNewDiscount(e.target.value)}
                  className="p-2.5 bg-white dark:bg-[#15112B] border border-gray-600 rounded-xl text-white font-bold"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2 bg-[#F82BA9] text-white font-extrabold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Add Coupon
              </button>
            </form>

            {/* Coupons List */}
            <div className="space-y-2 text-xs">
              {coupons.map((c) => (
                <div key={c.id} className="p-3.5 bg-[#FFF5FA] dark:bg-[#1D173A] rounded-xl border border-[#F3D5E8] dark:border-slate-700/80 flex items-center justify-between gap-3 font-bold">
                  <div className="space-y-0.5">
                    <span className="text-pink-400 font-mono text-sm">{c.code}</span>
                    <span className="text-gray-400 block text-[11px]">Type: {c.type} • Min Order: ₹{c.minOrder}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="px-3 py-1 bg-emerald-500/20 text-emerald-300 rounded-full border border-emerald-500/30 text-xs">
                      {c.discount}
                    </span>
                    <button
                      onClick={() => setCoupons(coupons.filter((cp) => cp.id !== c.id))}
                      className="text-rose-400 hover:text-rose-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>

        {/* Shipping & Announcement Bar Editor (5 Cols) */}
        <div className="lg:col-span-5 bg-white dark:bg-[#15112B] p-6 rounded-3xl border border-[#F3D5E8] dark:border-slate-700/80 space-y-6">
          
          {/* Shipping Settings */}
          <div className="space-y-3">
            <h3 className="font-bold text-base text-[#160E4B] dark:text-white flex items-center gap-2">
              <Truck className="w-4 h-4 text-sky-400" /> Shipping & COD Rules
            </h3>

            <div className="space-y-2 text-xs font-bold">
              <div>
                <span className="text-gray-400 block">Free Shipping Threshold (₹) :</span>
                <input
                  type="number"
                  value={freeShippingMin}
                  onChange={(e) => setFreeShippingMin(e.target.value)}
                  className="w-full p-2.5 bg-[#FFF5FA] dark:bg-[#1D173A] border border-gray-600 rounded-xl text-white font-mono mt-1"
                />
              </div>

              <div>
                <span className="text-gray-400 block">Cash On Delivery Charge (₹) :</span>
                <input
                  type="number"
                  value={codExtraCharge}
                  onChange={(e) => setCodExtraCharge(e.target.value)}
                  className="w-full p-2.5 bg-[#FFF5FA] dark:bg-[#1D173A] border border-gray-600 rounded-xl text-white font-mono mt-1"
                />
              </div>
            </div>
          </div>

          {/* Announcement Bar Message Editor */}
          <div className="space-y-3 pt-4 border-t border-[#F3D5E8] dark:border-slate-700/80">
            <h3 className="font-bold text-base text-[#160E4B] dark:text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-400" /> Header Announcement Marquee Text
            </h3>

            <textarea
              rows={3}
              value={announcementMsg}
              onChange={(e) => setAnnouncementMsg(e.target.value)}
              className="w-full p-3 bg-[#FFF5FA] dark:bg-[#1D173A] border border-gray-600 rounded-xl text-xs text-white leading-relaxed focus:outline-hidden"
            />
          </div>

          {/* Google Gemini Vision API Key (Cloud Firestore Persistence) */}
          <div className="space-y-3 pt-4 border-t border-[#F3D5E8] dark:border-slate-700/80">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base text-[#160E4B] dark:text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-pink-400" /> Google Gemini Vision API Key
              </h3>
              <span className="text-[11px] text-emerald-400 font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20">
                Synced to Cloud Firestore
              </span>
            </div>
            <p className="text-xs text-gray-400">
              Stored securely in Firebase (<code className="text-pink-400">store_settings/ai_config</code>). Any admin editing frames from any computer, phone, or laptop automatically shares this key for AI frame detection.
            </p>
            <input
              type="text"
              placeholder="Paste free Gemini API key (e.g. AIzaSy...)"
              value={geminiApiKey}
              onChange={(e) => setGeminiApiKey(e.target.value)}
              className="w-full p-3 bg-[#FFF5FA] dark:bg-[#1D173A] border border-gray-600 rounded-xl text-xs text-white font-mono focus:outline-hidden focus:border-pink-500"
            />
          </div>

          <button
            onClick={handleSaveSettings}
            className="w-full py-3.5 bg-[#3B82F6] hover:bg-blue-600 text-white font-extrabold text-xs rounded-xl shadow-lg flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            <Save className="w-4 h-4" /> Save All Store Settings
          </button>

        </div>

      </div>

      {/* System Data Health & Real-Time Firestore Synchronization Panel */}
      <DataHealthPanel />

    </div>
  );
};

const DataHealthPanel: React.FC = () => {
  const [healthData, setHealthData] = useState<{
    productsCloud: number;
    ordersCloud: number;
    customersCloud: number;
    loading: boolean;
  }>({ productsCloud: 0, ordersCloud: 0, customersCloud: 0, loading: true });

  const refreshHealth = async () => {
    setHealthData((prev) => ({ ...prev, loading: true }));
    try {
      const [prods, ords, custs] = await Promise.all([
        firebaseCloudDb.getCollection('products'),
        firebaseCloudDb.getCollection('orders'),
        firebaseCloudDb.getCollection('customer_users'),
      ]);

      setHealthData({
        productsCloud: (prods || []).filter((p) => !p.isDeleted).length,
        ordersCloud: (ords || []).filter((o) => !o.isDeleted).length,
        customersCloud: (custs || []).length,
        loading: false,
      });
    } catch (e) {
      setHealthData((prev) => ({ ...prev, loading: false }));
    }
  };

  useEffect(() => {
    refreshHealth();
  }, []);

  return (
    <div className="p-6 bg-white dark:bg-[#15112B] rounded-2xl border border-[#F3D5E8] dark:border-slate-700/80 shadow-xl space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-extrabold text-base text-[#160E4B] dark:text-white flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            Cloud Firestore Data Health & Real-Time Sync Status
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Side-by-side comparison of Cloud Firestore DB documents vs active memory state.
          </p>
        </div>

        <button
          onClick={refreshHealth}
          className="px-3 py-1.5 bg-[#FFF5FA] dark:bg-[#1D173A] hover:bg-[#262E4A] text-xs font-bold text-slate-200 rounded-lg border border-slate-700 transition-colors cursor-pointer"
        >
          {healthData.loading ? 'Auditing...' : '🔄 Re-Audit DB'}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
        <div className="p-4 bg-[#FFF5FA] dark:bg-[#1D173A] rounded-xl border border-slate-700/60 space-y-1">
          <span className="text-[11px] font-bold text-slate-400 uppercase">Products Collection</span>
          <div className="flex items-baseline justify-between pt-1">
            <span className="text-sm text-slate-300 font-medium">Cloud Firestore Live:</span>
            <span className="text-lg font-extrabold text-emerald-400 font-mono">
              {healthData.loading ? '...' : healthData.productsCloud}
            </span>
          </div>
        </div>

        <div className="p-4 bg-[#FFF5FA] dark:bg-[#1D173A] rounded-xl border border-slate-700/60 space-y-1">
          <span className="text-[11px] font-bold text-slate-400 uppercase">Orders Collection</span>
          <div className="flex items-baseline justify-between pt-1">
            <span className="text-sm text-slate-300 font-medium">Cloud Firestore Live:</span>
            <span className="text-lg font-extrabold text-blue-400 font-mono">
              {healthData.loading ? '...' : healthData.ordersCloud}
            </span>
          </div>
        </div>

        <div className="p-4 bg-[#FFF5FA] dark:bg-[#1D173A] rounded-xl border border-slate-700/60 space-y-1">
          <span className="text-[11px] font-bold text-slate-400 uppercase">Registered Customers</span>
          <div className="flex items-baseline justify-between pt-1">
            <span className="text-sm text-slate-300 font-medium">Cloud Firestore Live:</span>
            <span className="text-lg font-extrabold text-purple-400 font-mono">
              {healthData.loading ? '...' : healthData.customersCloud}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
