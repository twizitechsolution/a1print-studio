import React from 'react';
import { CartItem } from '../../types';
import { LiveCustomizedFrameThumbnail } from '../customizer/LiveCustomizedFrameThumbnail';
import { X, Trash2, ArrowRight, ShoppingBag } from 'lucide-react';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  subtotal: number;
  onRemoveItem: (id: string) => void;
  onUpdateQuantity: (id: string, quantity: number) => void;
  onNavigate: (page: string) => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  onClose,
  items,
  subtotal,
  onRemoveItem,
  onUpdateQuantity,
  onNavigate,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end font-jost animate-fadeIn">
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-[#160E4B]/55 backdrop-blur-xs transition-opacity"
      />

      {/* Drawer Panel */}
      <div className="relative w-full max-w-md bg-white h-full shadow-2xl flex flex-col justify-between z-10">
        {/* Header */}
        <div className="px-5 py-4 bg-gradient-to-r from-[#341D61] to-[#F82BA9] text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5" />
            <h3 className="font-bold text-base">Your Cart ({items.length})</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-white/80 hover:text-white rounded-full hover:bg-white/15 transition-colors cursor-pointer"
            aria-label="Close Cart"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-3 bg-[#FFF5FA]/50">
          {items.length === 0 ? (
            <div className="text-center py-20 space-y-4">
              <div className="w-14 h-14 rounded-full bg-[#FEEDF7] text-[#F82BA9] flex items-center justify-center mx-auto">
                <ShoppingBag className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <p className="font-bold text-base text-[#160E4B]">Your cart is empty</p>
                <p className="text-xs text-[#646D82]">Pick a frame design to start customizing your gift.</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onNavigate('catalog');
                }}
                className="h-10 px-7 a1-gradient-btn text-white font-bold text-xs rounded-full shadow-md cursor-pointer"
              >
                Browse Custom Frames
              </button>
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item.id}
                className="p-3.5 bg-white rounded-2xl border border-pink-100 shadow-xs flex items-start gap-3.5"
              >
                <div className="w-16 h-20 shrink-0 rounded-xl overflow-hidden border border-pink-100 bg-[#FFF5FA]">
                  <LiveCustomizedFrameThumbnail item={item} />
                </div>

                <div className="flex-1 min-w-0 space-y-1 text-xs">
                  <h4 className="font-bold text-[#160E4B] line-clamp-1">
                    {item.product?.title || 'Custom Photo Frame'}
                  </h4>
                  <p className="text-[11px] text-[#F82BA9] font-semibold">
                    {item.selectedSize?.name || 'A4 (8x12 Inch)'}
                  </p>
                  <div className="flex items-center justify-between pt-1.5">
                    <div className="inline-flex items-center border border-pink-200 rounded-full bg-[#FFF5FA]">
                      <button
                        type="button"
                        onClick={() => onUpdateQuantity(item.id, Math.max(1, item.quantity - 1))}
                        className="w-6 h-6 text-[#160E4B] hover:bg-pink-100 rounded-l-full font-bold cursor-pointer"
                      >
                        -
                      </button>
                      <span className="px-2.5 text-[11px] font-bold tabular-nums">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => onUpdateQuantity(item.id, item.quantity + 1)}
                        className="w-6 h-6 text-[#160E4B] hover:bg-pink-100 rounded-r-full font-bold cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                    <span className="font-extrabold text-sm text-[#160E4B] tabular-nums">
                      Rs. {item.itemTotalPrice}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onRemoveItem(item.id)}
                  className="p-1.5 text-rose-400 hover:text-rose-600 hover:bg-rose-50 rounded-full transition-colors cursor-pointer"
                  aria-label="Remove item"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="p-5 bg-white border-t border-pink-100 space-y-4">
            <div className="flex justify-between items-baseline">
              <span className="text-sm font-bold text-[#160E4B]">Subtotal:</span>
              <span className="font-extrabold text-xl text-[#F82BA9] tabular-nums">
                Rs. {subtotal}.00
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onNavigate('cart');
                }}
                className="h-11 bg-white border-2 border-pink-200 text-[#160E4B] font-bold text-xs rounded-full hover:border-[#F82BA9] transition-colors cursor-pointer"
              >
                View Cart
              </button>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onNavigate('checkout');
                }}
                className="h-11 a1-gradient-btn text-white font-bold text-xs rounded-full flex items-center justify-center gap-1.5 shadow-md cursor-pointer"
              >
                <span>Checkout</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
