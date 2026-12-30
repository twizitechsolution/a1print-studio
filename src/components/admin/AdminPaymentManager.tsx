import React, { useState, useEffect } from 'react';
import { PaymentSetting } from '../../types/admin';
import { CreditCard, DollarSign, ShieldCheck, Key, Save, CheckCircle2, RefreshCw } from 'lucide-react';
import { firebaseCloudDb } from '../../config/firebase';

export const AdminPaymentManager: React.FC = () => {
  const [methods, setMethods] = useState<PaymentSetting[]>(() => {
    let rzpEnabled = true;
    let codEnabled = true;
    let savedCodFee = 0;
    try {
      const saved = localStorage.getItem('a1print_payment_methods');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (typeof parsed.razorpayEnabled === 'boolean') rzpEnabled = parsed.razorpayEnabled;
        if (typeof parsed.codEnabled === 'boolean') codEnabled = parsed.codEnabled;
        if (typeof parsed.codFee === 'number') savedCodFee = parsed.codFee;
      }
    } catch {}
    return [
      {
        id: 'p1',
        name: 'Razorpay Payment Gateway (Cards, NetBanking, Wallets, UPI)',
        provider: 'razorpay',
        enabled: rzpEnabled,
        extraFee: 0,
        description: 'Instant online card, UPI, & netbanking gateway integration.',
      },
      {
        id: 'p3',
        name: 'Cash on Delivery (COD) with Extra Handling Fee',
        provider: 'cod',
        enabled: codEnabled,
        extraFee: savedCodFee,
        description: 'Pay cash upon courier delivery.',
      },
    ];
  });

  const [codFee, setCodFee] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('a1print_payment_methods');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (typeof parsed.codFee === 'number') return parsed.codFee;
      }
    } catch {}
    return 0;
  });
  const [keyId, setKeyId] = useState<string>('');
  const [keySecret, setKeySecret] = useState<string>('');
  const [savedStatus, setSavedStatus] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState<boolean>(false);

  useEffect(() => {
    const ACTIVE_KEY_ID = 'rzp_live_TYixCQSVrMZ1et';
    const ACTIVE_SECRET = 'FrL6S0QU2AqHddY2NHCiV706';

    const savedKeyId = localStorage.getItem('razorpay_key_id');
    const savedKeySecret = localStorage.getItem('razorpay_key_secret');
    if (savedKeyId && !savedKeyId.includes('TWrhN46NzOrFA4') && !savedKeyId.includes('TYNgRtF4okt1OS') && !savedKeyId.includes('TYSPQZzQyFvo5R')) {
      setKeyId(savedKeyId);
    } else {
      setKeyId(ACTIVE_KEY_ID);
      localStorage.setItem('razorpay_key_id', ACTIVE_KEY_ID);
    }

    if (savedKeySecret && !savedKeySecret.includes('1OoKv4t5vKRYfYGRRqCpv9H0') && !savedKeySecret.includes('CVrTE63SZWXHNl02pCZ0BXd6') && !savedKeySecret.includes('NsYccXBCP1E6HWC7HlfNPuqZ')) {
      setKeySecret(savedKeySecret);
    } else {
      setKeySecret(ACTIVE_SECRET);
      localStorage.setItem('razorpay_key_secret', ACTIVE_SECRET);
    }

    // Sync credentials from Cloud Firestore
    const syncFromCloud = async () => {
      try {
        const docs = await firebaseCloudDb.getCollection('store_settings');
        const gatewayDoc = docs?.find((d) => d.id === 'payment_gateway');
        if (gatewayDoc) {
          if (gatewayDoc.razorpay_key_id && !gatewayDoc.razorpay_key_id.includes('TWrhN46NzOrFA4') && !gatewayDoc.razorpay_key_id.includes('TYNgRtF4okt1OS') && !gatewayDoc.razorpay_key_id.includes('TYSPQZzQyFvo5R')) {
            setKeyId(gatewayDoc.razorpay_key_id);
            localStorage.setItem('razorpay_key_id', gatewayDoc.razorpay_key_id);
          } else {
            setKeyId(ACTIVE_KEY_ID);
            localStorage.setItem('razorpay_key_id', ACTIVE_KEY_ID);
          }
          if (gatewayDoc.razorpay_key_secret && !gatewayDoc.razorpay_key_secret.includes('1OoKv4t5vKRYfYGRRqCpv9H0') && !gatewayDoc.razorpay_key_secret.includes('CVrTE63SZWXHNl02pCZ0BXd6') && !gatewayDoc.razorpay_key_secret.includes('NsYccXBCP1E6HWC7HlfNPuqZ')) {
            setKeySecret(gatewayDoc.razorpay_key_secret);
            localStorage.setItem('razorpay_key_secret', gatewayDoc.razorpay_key_secret);
          } else {
            setKeySecret(ACTIVE_SECRET);
            localStorage.setItem('razorpay_key_secret', ACTIVE_SECRET);
          }
          if (gatewayDoc.codFee !== undefined) setCodFee(Number(gatewayDoc.codFee));

          const rzpEnabled =
            typeof gatewayDoc.razorpayEnabled === 'boolean' ? gatewayDoc.razorpayEnabled : true;
          const codEnabled =
            typeof gatewayDoc.codEnabled === 'boolean' ? gatewayDoc.codEnabled : true;
          const cloudCodFee =
            gatewayDoc.codFee !== undefined ? Number(gatewayDoc.codFee) : 0;

          setMethods((prev) =>
            prev.map((m) => {
              if (m.provider === 'razorpay') return { ...m, enabled: rzpEnabled };
              if (m.provider === 'cod') return { ...m, enabled: codEnabled, extraFee: cloudCodFee };
              return m;
            })
          );
          localStorage.setItem(
            'a1print_payment_methods',
            JSON.stringify({ razorpayEnabled: rzpEnabled, codEnabled, codFee: cloudCodFee })
          );
        }
      } catch (e) {}
    };
    syncFromCloud();
  }, []);

  const persistPaymentState = async (
    nextRazorpayEnabled: boolean,
    nextCodEnabled: boolean,
    nextCodFee: number,
    toastLabel: string
  ) => {
    const payload = {
      razorpayEnabled: nextRazorpayEnabled,
      codEnabled: nextCodEnabled,
      codFee: nextCodFee,
    };
    localStorage.setItem('a1print_payment_methods', JSON.stringify(payload));
    window.dispatchEvent(new CustomEvent('a1print:payment-settings-updated', { detail: payload }));

    try {
      await firebaseCloudDb.setDocument('store_settings', 'payment_gateway', {
        id: 'payment_gateway',
        razorpay_key_id: keyId.trim(),
        razorpay_key_secret: keySecret.trim(),
        razorpayEnabled: nextRazorpayEnabled,
        codEnabled: nextCodEnabled,
        codFee: nextCodFee,
        updatedAt: new Date().toISOString(),
      });
      setSavedStatus(toastLabel);
    } catch {
      setSavedStatus(`${toastLabel} (saved locally)`);
    }
    setTimeout(() => setSavedStatus(null), 3500);
  };

  const toggleMethod = (id: string) => {
    const nextMethods = methods.map((m) => (m.id === id ? { ...m, enabled: !m.enabled } : m));
    setMethods(nextMethods);
    const rzp = nextMethods.find((m) => m.provider === 'razorpay');
    const cod = nextMethods.find((m) => m.provider === 'cod');
    const toggled = nextMethods.find((m) => m.id === id);
    const label = toggled
      ? `${toggled.provider === 'cod' ? 'Cash on Delivery' : 'Razorpay'} ${
          toggled.enabled ? 'Enabled' : 'Disabled'
        } and synced to cloud!`
      : 'Payment setting updated!';
    persistPaymentState(rzp ? rzp.enabled : true, cod ? cod.enabled : true, codFee, label);
  };

  const handleUpdateCodFee = (newFee: number) => {
    const safeFee = Number.isFinite(newFee) ? Math.max(0, newFee) : 0;
    setCodFee(safeFee);
    const nextMethods = methods.map((m) => (m.provider === 'cod' ? { ...m, extraFee: safeFee } : m));
    setMethods(nextMethods);
    const rzp = nextMethods.find((m) => m.provider === 'razorpay');
    const cod = nextMethods.find((m) => m.provider === 'cod');
    persistPaymentState(
      rzp ? rzp.enabled : true,
      cod ? cod.enabled : true,
      safeFee,
      `COD handling fee updated to ₹${safeFee}!`
    );
  };

  const handleSaveCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    const cleanKeyId = keyId.trim();
    const cleanKeySecret = keySecret.trim();

    localStorage.setItem('razorpay_key_id', cleanKeyId);
    localStorage.setItem('razorpay_key_secret', cleanKeySecret);

    const rzp = methods.find((m) => m.provider === 'razorpay');
    const cod = methods.find((m) => m.provider === 'cod');

    try {
      await firebaseCloudDb.setDocument('store_settings', 'payment_gateway', {
        id: 'payment_gateway',
        razorpay_key_id: cleanKeyId,
        razorpay_key_secret: cleanKeySecret,
        razorpayEnabled: rzp ? rzp.enabled : true,
        codEnabled: cod ? cod.enabled : true,
        codFee,
        updatedAt: new Date().toISOString(),
      });
      setSavedStatus('Live Razorpay API Keys saved and synced globally across all customer devices!');
    } catch (err) {
      setSavedStatus('Razorpay API Keys saved locally!');
    } finally {
      setIsSaving(false);
      setTimeout(() => setSavedStatus(null), 4000);
    }
  };

  return (
    <div className="space-y-6 font-jost">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-playfair text-xl font-bold text-[#160E4B] dark:text-white flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-emerald-400" /> Payment Gateways & COD Rules Manager
          </h3>
          <p className="text-xs text-gray-400">Configure online payment gateways, Razorpay API Keys, UPI QR codes, and Cash on Delivery charges.</p>
        </div>
      </div>

      {savedStatus && (
        <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl text-xs font-bold text-emerald-400 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {savedStatus}
        </div>
      )}

      {/* Razorpay API Keys Settings Card */}
      <form onSubmit={handleSaveCredentials} className="p-6 bg-white dark:bg-[#15112B] rounded-3xl border border-[#F3D5E8] dark:border-slate-700/80 space-y-4 shadow-xl">
        <div className="flex items-center justify-between border-b border-[#F3D5E8] dark:border-slate-700/80 pb-3">
          <h4 className="font-bold text-sm text-[#160E4B] dark:text-white flex items-center gap-2">
            <Key className="w-4 h-4 text-pink-400" /> Razorpay Gateway Credentials Settings
          </h4>
          <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-pink-500/10 text-[#F82BA9] font-bold border border-pink-500/20">
            Active Merchant Gateway
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-bold">
          <div className="space-y-1">
            <label className="text-[#54595F] dark:text-gray-300">RAZORPAY KEY ID :</label>
            <input
              type="text"
              required
              placeholder="rzp_test_..."
              value={keyId}
              onChange={(e) => setKeyId(e.target.value)}
              className="w-full bg-[#FFF5FA] dark:bg-[#1D173A] border border-[#F3D5E8] dark:border-slate-700/80 px-4 py-2.5 rounded-xl text-[#160E4B] dark:text-white font-mono focus:outline-hidden focus:border-[#F82BA9]"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[#54595F] dark:text-gray-300">RAZORPAY KEY SECRET :</label>
            <input
              type="password"
              required
              placeholder="Key Secret from Razorpay Dashboard"
              value={keySecret}
              onChange={(e) => setKeySecret(e.target.value)}
              className="w-full bg-[#FFF5FA] dark:bg-[#1D173A] border border-[#F3D5E8] dark:border-slate-700/80 px-4 py-2.5 rounded-xl text-[#160E4B] dark:text-white font-mono focus:outline-hidden focus:border-[#F82BA9]"
            />
          </div>
        </div>

        <div className="flex items-center justify-between pt-2">
          <p className="text-[11px] text-gray-400">
            Paste your Key ID & Secret from <strong className="text-[#160E4B] dark:text-white">Razorpay Dashboard ➔ Settings ➔ API Keys</strong>.
          </p>
          <button
            type="submit"
            className="px-5 py-2.5 bg-[#F82BA9] hover:bg-[#D61B90] text-white font-bold text-xs rounded-xl shadow-lg transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <Save className="w-4 h-4" /> Save API Keys
          </button>
        </div>
      </form>

      {/* COD Configuration Card */}
      <div className="p-5 bg-white dark:bg-[#15112B] rounded-2xl border border-[#F3D5E8] dark:border-slate-700/80 space-y-3 shadow-xl">
        <h4 className="font-bold text-sm text-[#160E4B] dark:text-white flex items-center gap-2">
          <DollarSign className="w-4 h-4 text-amber-400" /> Cash on Delivery (COD) Handling Charge Rule
        </h4>
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pt-1">
          <div className="space-y-0.5">
            <p className="text-xs text-[#54595F] dark:text-gray-300 font-bold">Extra COD Handling Fee added to Checkout Total:</p>
            <p className="text-[11px] text-gray-400">Protects business against non-delivery / customer rejection risks.</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-[#160E4B] dark:text-white font-extrabold">₹</span>
            <input
              type="number"
              min={0}
              value={codFee}
              onChange={(e) => handleUpdateCodFee(Number(e.target.value))}
              className="w-24 bg-[#FFF5FA] dark:bg-[#1D173A] border border-[#F3D5E8] dark:border-slate-700/80 px-3 py-1.5 rounded-xl text-xs text-[#160E4B] dark:text-white font-bold font-mono focus:outline-hidden focus:border-[#F82BA9]"
            />
            <span className="text-xs text-emerald-400 font-bold">Per Order</span>
          </div>
        </div>
      </div>

      {/* Payment Gateways Toggle List */}
      <div className="p-5 bg-white dark:bg-[#15112B] rounded-2xl border border-[#F3D5E8] dark:border-slate-700/80 shadow-xl space-y-3">
        <h4 className="font-bold text-sm text-[#160E4B] dark:text-white">Active Payment Gateways ({methods.length})</h4>
        <div className="divide-y divide-[#262E4A]">
          {methods.map((m) => (
            <div key={m.id} className="py-4 flex items-center justify-between gap-4 text-xs">
              <div className="flex items-center gap-3">
                <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h5 className="font-bold text-[#160E4B] dark:text-white text-sm">{m.name}</h5>
                  <p className="text-xs text-gray-400">{m.description}</p>
                </div>
              </div>

              <button
                onClick={() => toggleMethod(m.id)}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                  m.enabled
                    ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                    : 'bg-gray-500/10 text-gray-400 border-gray-500/20'
                }`}
              >
                {m.enabled ? 'Enabled' : 'Disabled'}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
