import React from 'react';
import { Product } from '../../types';
import { Sparkles, Star, TrendingUp } from 'lucide-react';
import { ProductFrameDisplay } from './ProductFrameDisplay';

interface ProductCardProps {
  product: Product;
  onSelectProduct: (product: Product) => void;
  orientationHint?: 'portrait' | 'landscape';
}

export const getProductOrientation = (product: Product): 'portrait' | 'landscape' => {
  const explicit = (product as any)?.orientation;
  if (explicit === 'landscape') return 'landscape';
  if (explicit === 'portrait') return 'portrait';
  const dims =
    (product as any)?.documentDimensions ||
    (product as any)?.frameTemplate?.documentDimensions ||
    (product as any)?.templateConfig?.documentDimensions;
  if (dims && dims.width && dims.height) {
    return dims.width / dims.height > 1.08 ? 'landscape' : 'portrait';
  }
  const t = (product.title || '').toLowerCase();
  if (t.includes('booklet') || t.includes('landscape') || t.includes('wide')) {
    return 'landscape';
  }
  return 'portrait';
};

export const ProductCard: React.FC<ProductCardProps> = ({ product, onSelectProduct, orientationHint }) => {
  const defaultSize =
    product.sizes && product.sizes.length > 0
      ? product.sizes[0]
      : {
          price: 699,
          originalPrice: 999,
          discountPercentage: 30,
        };
  const price = defaultSize?.price || 699;
  const originalPrice = defaultSize?.originalPrice || 999;
  const discount =
    defaultSize?.discountPercentage ||
    (originalPrice > price ? Math.round(((originalPrice - price) / originalPrice) * 100) : 0);

  const isLandscape = (orientationHint || getProductOrientation(product)) === 'landscape';

  return (
    <article
      onClick={() => onSelectProduct(product)}
      className="group bg-white rounded-2xl border border-pink-100/90 shadow-[0_4px_18px_rgba(22,14,75,0.06)] hover:shadow-[0_18px_36px_rgba(248,43,169,0.18)] hover:border-[#F82BA9]/60 hover:-translate-y-1 transition-all duration-300 overflow-hidden flex flex-col cursor-pointer font-jost"
    >
      {/* Image Container — tight centered stage so every frame border hugs its exact artwork with zero white gaps */}
      <div
        className={`relative bg-[#FFF5FA] overflow-hidden p-3 flex items-center justify-center ${
          isLandscape ? 'aspect-[4/3]' : 'aspect-[4/5]'
        }`}
      >
        {/* Top-Left Bestseller / Popular Blue Badge */}
        {product.bestseller && (
          <span className="absolute top-2.5 left-2.5 z-20 px-2 py-0.5 bg-[#0B94FC] text-white text-[9.5px] font-bold rounded-full shadow-sm inline-flex items-center gap-1">
            <TrendingUp className="w-2.5 h-2.5" /> BestSeller
          </span>
        )}

        {/* Top-Right Vibrant Pink Discount Badge */}
        {discount > 0 && (
          <span className="absolute top-2.5 right-2.5 z-20 px-2 py-0.5 bg-[#F82BA9] text-white text-[9.5px] font-extrabold rounded-full shadow-sm tabular-nums">
            {discount}% Off
          </span>
        )}

        {/* Bottom-Right Rating Pill (only when product has a real rating) */}
        {typeof product.rating === 'number' && product.rating > 0 && (
          <span className="absolute bottom-2.5 right-2.5 z-20 px-2 py-0.5 bg-[#15803D] text-white text-[10px] font-bold rounded-full shadow-sm inline-flex items-center gap-1 tabular-nums">
            {product.rating.toFixed(1)} <Star className="w-2.5 h-2.5 fill-white text-white" />
          </span>
        )}

        <ProductFrameDisplay
          product={product}
          fitContainer
          className="group-hover:scale-[1.04] transition-transform duration-500"
        />
      </div>

      {/* Details */}
      <div className="p-4 flex-1 flex flex-col justify-between gap-3 text-center">
        <div className="space-y-1">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#3C187B]/65">
            {product.categoryLabel || 'Custom Frame'}
          </p>
          <h3 className="font-jost font-bold text-[14.5px] text-[#160E4B] group-hover:text-[#F82BA9] transition-colors line-clamp-2 leading-snug">
            {product.title}
          </h3>
        </div>

        <div className="space-y-3">
          <div className="flex items-baseline justify-center gap-2 tabular-nums">
            <span className="font-jost font-extrabold text-[17px] text-[#F82BA9]">
              Rs. {price}.00
            </span>
            {originalPrice > price && (
              <span className="text-xs text-slate-400 line-through">Rs. {originalPrice}</span>
            )}
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSelectProduct(product);
            }}
            className="w-full h-10 px-4 a1-gradient-btn text-white text-xs font-bold rounded-xl shadow-md flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Start Design</span>
          </button>
        </div>
      </div>
    </article>
  );
};
