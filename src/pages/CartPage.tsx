import React, { useState } from 'react';
import { CartItem } from '../types';
import { LiveCustomizedFrameThumbnail } from '../components/customizer/LiveCustomizedFrameThumbnail';
import { Trash2, ArrowRight, ShoppingBag, Tag, ShieldCheck, CheckCircle2, X } from 'lucide-react';

interface CartPageProps {
  items: CartItem[];
  subtotal: number;
  onRemoveItem: (id: string) => void;
  onUpdateQuantity: (id: string, quantity: number) => void;
  onNavigate: (page: string) => void;
}

export const CartPage: React.FC<CartPageProps> = ({
  items,
  subtotal,
  onRemoveItem,
  onUpdateQuantity,
  onNavigate,
}) => {
  const [couponInput, setCouponInput] = useState('');
  const [couponError, setCouponError] = useState<string | null>(null);
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discountPercent: number } | null>(null);

  const handleApplyCoupon = () => {
    if (!couponInput.trim()) {
      setCouponError('Please enter a coupon code.');
      return;
    }

    const code = couponInput.trim().toUpperCase();

    const storedUserRaw = localStorage.getItem('a1print_customer_user');
    const userEmail = storedUserRaw ? JSON.parse(storedUserRaw).email || 'customer' : 'guest';
    const redemptionsRaw = localStorage.getItem('a1print_coupon_redemptions_v1');
    const redemptionsMap = redemptionsRaw ? JSON.parse(redemptionsRaw) : {};
    const userUsedCount = redemptionsMap[userEmail]?.[code] || 0;

    const perUserLimit = code === 'UNLIMITED20' || code === 'REPEAT5' ? 5 : 1;

    if (userUsedCount >= perUserLimit) {
      setCouponError(`You have already reached the usage limit (${perUserLimit}) for code '${code}'.`);
      return;
    }

    if (code === 'SAVE10' || code === 'FIRST10' || code === 'WELCOME10') {
      setAppliedCoupon({ code, discountPercent: 10 });
      setCouponError(null);
    } else if (code === 'FESTIVE20' || code === 'RAKHI20' || code === 'SPECIAL20' || code === 'UNLIMITED20') {
      setAppliedCoupon({ code, discountPercent: 20 });
      setCouponError(null);
    } else if (code === 'A1PRINT5' || code === 'REPEAT5') {
      setAppliedCoupon({ code, discountPercent: 5 });
      setCouponError(null);
    } else {
      setCouponError('Invalid coupon code. Try "SAVE10" or "FESTIVE20".');
    }
  };

  const discountAmount = appliedCoupon ? Math.round((subtotal * appliedCoupon.discountPercent) / 100) : 0;
  const finalTotal = Math.max(0, subtotal - discountAmount);

  if (items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center font-inter space-y-5">
        <div className="w-16 h-16 bg-white border border-[#F3D5E8] text-slate-400 rounded-md flex items-center justify-center mx-auto">
          <ShoppingBag className="w-7 h-7" />
        </div>
        <div className="space-y-1.5">
          <h2 className="font-jakarta text-2xl sm:text-3xl font-extrabold text-[#160E4B]">
            Your Cart is Empty
          </h2>
          <p className="text-sm text-slate-600 max-w-sm mx-auto">
            Browse our printing catalog to customize a frame and add it to your order.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('catalog')}
          className="h-11 px-7 bg-[#160E4B] hover:bg-[#2F2478] text-white font-semibold text-xs rounded-sm transition-colors cursor-pointer"
        >
          Browse All Products
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8 font-inter">
      <div className="border-b border-[#F3D5E8] pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#F82BA9]">
            Order Review
          </p>
          <h1 className="font-jakarta text-2xl sm:text-3xl font-extrabold text-[#160E4B]">
            Shopping Cart ({items.length})
          </h1>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('catalog')}
          className="text-xs font-semibold text-[#160E4B] hover:text-[#F82BA9] cursor-pointer self-start sm:self-auto"
        >
          Continue Shopping
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Items */}
        <div className="lg:col-span-8 space-y-3">
          {items.map((item) => (
            <div
              key={item.id}
              className="p-5 bg-white rounded-md border border-[#F3D5E8] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5"
            >
              <div className="flex items-start gap-4">
                <div
                  onContextMenu={(e) => e.preventDefault()}
                  onDragStart={(e) => e.preventDefault()}
                  className="w-20 h-24 shrink-0 rounded-sm overflow-hidden border border-[#F3D5E8] bg-[#FFF5FA] select-none"
                >
                  <LiveCustomizedFrameThumbnail item={item} />
                </div>

                <div className="space-y-1 text-xs">
                  <h4 className="font-jakarta font-bold text-sm text-[#160E4B]">
                    {item.product?.title || 'Custom Photo Frame'}
                  </h4>
                  <p className="text-slate-600 font-medium">
                    Size: <span className="text-[#160E4B] font-semibold">{item.selectedSize?.name || 'A4 (8x12 Inch)'}</span>
                  </p>
                  <p className="text-slate-500">
                    Frame: {item.selectedFrame?.name || 'Classic Black Wood'}
                  </p>

                  {item.customTextValues && Object.keys(item.customTextValues).length > 0 && (
                    <div className="p-2.5 bg-[#FFF5FA] rounded-sm text-[11px] space-y-1 mt-2 border border-[#F3D5E8] max-w-sm">
                      {Object.entries(item.customTextValues).map(([k, v]) => {
                        if (!v) return null;
                        const isImage =
                          typeof v === 'string' &&
                          (v.startsWith('data:image') || v.startsWith('http://') || v.startsWith('https://'));

                        // Resolve human-readable field label from product's textZones / photoSlots / template
                        const allTextZones = [
                          ...(item.product?.textZones || []),
                          ...((item.product as any)?.frameTemplate?.textZones || []),
                          ...((item.product as any)?.universalTemplateConfig?.textZones || []),
                        ];
                        const allPhotoSlots = [
                          ...(item.product?.photoSlots || []),
                          ...((item.product as any)?.frameTemplate?.photoSlots || []),
                          ...((item.product as any)?.universalTemplateConfig?.photoSlots || []),
                        ];
                        const matchedZone = allTextZones.find((z: any) => z && z.id === k);
                        const matchedSlot = allPhotoSlots.find((s: any) => s && s.id === k);
                        const rawLabel =
                          matchedZone?.visibility?.userLabel ||
                          matchedZone?.label ||
                          matchedSlot?.visibility?.userLabel ||
                          matchedSlot?.label;
                        const cleanKey =
                          rawLabel ||
                          k
                            .replace(/^(zone|slot)-[a-z0-9]+-\d+$/i, isImage ? 'Photo' : 'Custom Text')
                            .replace(/([A-Z])/g, ' $1')
                            .replace(/[-_]/g, ' ')
                            .replace(/^./, (str) => str.toUpperCase())
                            .trim();

                        if (isImage) {
                          return (
                            <div key={k} className="flex items-center gap-1.5 text-[#160E4B]">
                              <span className="font-semibold text-slate-600">{cleanKey}:</span>
                              <span className="px-1.5 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold text-[10px] rounded-sm inline-flex items-center gap-1">
                                <CheckCircle2 className="w-3 h-3" /> Uploaded
                              </span>
                            </div>
                          );
                        }

                        return (
                          <div key={k} className="text-[#160E4B]">
                            <span className="font-semibold text-slate-500">{cleanKey}:</span>{' '}
                            <span className="font-medium text-[#160E4B]">{v}</span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between w-full sm:w-auto gap-5 border-t sm:border-t-0 pt-3 sm:pt-0 border-[#F3D5E8]">
                <div className="inline-flex items-center border border-[#F3D5E8] rounded-sm bg-[#FFF5FA]">
                  <button
                    type="button"
                    onClick={() => onUpdateQuantity(item.id, Math.max(1, item.quantity - 1))}
                    className="w-8 h-8 font-bold text-slate-700 hover:bg-white cursor-pointer"
                  >
                    -
                  </button>
                  <span className="font-semibold text-xs px-3 tabular-nums">{item.quantity}</span>
                  <button
                    type="button"
                    onClick={() => onUpdateQuantity(item.id, item.quantity + 1)}
                    className="w-8 h-8 font-bold text-slate-700 hover:bg-white cursor-pointer"
                  >
                    +
                  </button>
                </div>

                <span className="font-jakarta font-extrabold text-base text-[#160E4B] tabular-nums">
                  ₹{item.itemTotalPrice}
                </span>

                <button
                  type="button"
                  onClick={() => onRemoveItem(item.id)}
                  className="p-2 text-slate-400 hover:text-[#B91C1C] hover:bg-red-50 rounded-sm transition-colors cursor-pointer"
                  aria-label="Remove item"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Summary */}
        <div className="lg:col-span-4 bg-white p-6 rounded-md border border-[#F3D5E8] space-y-5 lg:sticky lg:top-28">
          <h3 className="font-jakarta font-bold text-base text-[#160E4B] border-b border-[#F3D5E8] pb-3">
            Order Summary
          </h3>

          {/* Promo Code */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-[#160E4B] flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5 text-[#F82BA9]" /> Promo Code
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                placeholder="e.g. SAVE10"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                className="flex-1 h-9 px-3 text-xs bg-[#FFF5FA] border border-[#F3D5E8] rounded-sm focus:outline-none focus:border-[#160E4B] font-mono-tech uppercase"
              />
              <button
                type="button"
                onClick={handleApplyCoupon}
                className="h-9 px-4 bg-[#160E4B] hover:bg-[#2F2478] text-white text-xs font-semibold rounded-sm transition-colors cursor-pointer shrink-0"
              >
                Apply
              </button>
            </div>
            {couponError && <p className="text-[11px] text-[#B91C1C] font-medium">{couponError}</p>}
            {appliedCoupon && (
              <div className="flex items-center justify-between text-xs font-medium text-emerald-800 bg-emerald-50 px-3 py-2 rounded-sm border border-emerald-200">
                <span>
                  Code <strong>{appliedCoupon.code}</strong> ({appliedCoupon.discountPercent}% off)
                </span>
                <button
                  type="button"
                  onClick={() => setAppliedCoupon(null)}
                  className="text-slate-500 hover:text-[#B91C1C] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>

          <div className="space-y-2.5 text-xs pt-2 border-t border-[#F3D5E8] tabular-nums">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal</span>
              <span className="font-semibold text-[#160E4B]">₹{subtotal}.00</span>
            </div>
            {appliedCoupon && (
              <div className="flex justify-between text-emerald-700 font-medium">
                <span>Discount ({appliedCoupon.discountPercent}%)</span>
                <span>-₹{discountAmount}.00</span>
              </div>
            )}
            <div className="flex justify-between text-slate-600">
              <span>Shipping (Pan-India)</span>
              <span className="font-semibold text-emerald-700">Free</span>
            </div>
            <div className="flex justify-between text-base font-jakarta font-extrabold text-[#160E4B] pt-3 border-t border-[#F3D5E8]">
              <span>Total</span>
              <span>₹{finalTotal}.00</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('checkout')}
            className="w-full h-11 bg-[#F82BA9] hover:bg-[#D61B90] text-white font-semibold text-xs rounded-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            Proceed to Checkout <ArrowRight className="w-4 h-4" />
          </button>

          <p className="text-[11px] text-slate-500 flex items-center justify-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
            Secure Razorpay Checkout &amp; COD Available
          </p>
        </div>
      </div>
    </div>
  );
};
