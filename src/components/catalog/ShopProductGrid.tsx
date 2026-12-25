import React, { useState, useEffect } from 'react';
import { Product } from '../../types';
import { useCartStore, DEFAULT_CATEGORIES } from '../../store/useCartStore';
import { ProductCard, getProductOrientation } from './ProductCard';
import { NoProductsFound } from '../common/NoProductsFound';
import { ChevronDown, Filter, Layers, X, Sparkles } from 'lucide-react';

export const getCleanCategoryIcon = (_cat: { slug: string; icon?: string }) => {
  return '';
};

interface ShopProductGridProps {
  onSelectProduct: (product: Product) => void;
  initialCategory?: string;
}

export const ShopProductGrid: React.FC<ShopProductGridProps> = ({
  onSelectProduct,
  initialCategory = 'all',
}) => {
  const { products, categories } = useCartStore();
  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  useEffect(() => {
    if (initialCategory) {
      setSelectedCategory(initialCategory);
    }
  }, [initialCategory]);

  const activeCategories = categories && categories.length > 0 ? categories : DEFAULT_CATEGORIES;
  const liveProducts = (products || []).filter((p) => p && !p.isDeleted);

  const getCategoryCount = (categorySlug: string, categoryName: string) => {
    const slugLower = categorySlug.toLowerCase();
    const nameLower = categoryName.toLowerCase();
    return liveProducts.filter((p) => {
      const catLower = (p.category || '').toLowerCase();
      const labelLower = (p.categoryLabel || '').toLowerCase();
      return (
        catLower === slugLower ||
        labelLower === nameLower ||
        catLower.replace(/s$/, '') === slugLower.replace(/s$/, '')
      );
    }).length;
  };

  const filteredProducts = liveProducts.filter((product) => {
    if (selectedCategory === 'all') return true;

    const catLower = (product.category || '').toLowerCase();
    const catLabelLower = (product.categoryLabel || '').toLowerCase();
    const selLower = selectedCategory.toLowerCase();

    if (catLower === selLower || catLabelLower === selLower) return true;
    if ((product.title || '').toLowerCase().includes(selLower)) return true;

    const matchedCategory = activeCategories.find(
      (c) =>
        c.slug.toLowerCase() === selLower ||
        c.id.toLowerCase() === selLower ||
        c.name.toLowerCase() === selLower
    );
    if (matchedCategory) {
      if (
        catLower === matchedCategory.slug.toLowerCase() ||
        catLabelLower === matchedCategory.name.toLowerCase()
      ) {
        return true;
      }
    }

    return false;
  });

  return (
    <section id="shop-catalog" className="w-full font-jost space-y-6">
      {/* Offer Banner matching vibrant gifting storefront */}
      <div className="rounded-2xl bg-gradient-to-r from-[#15803D] to-[#16A34A] text-white px-5 py-3.5 shadow-sm flex flex-col sm:flex-row items-center justify-center gap-2 text-xs sm:text-sm font-bold text-center">
        <span className="inline-flex items-center gap-1.5">
          <Sparkles className="w-4 h-4" /> Special Offer:
        </span>
        <span>Get 10% OFF on Prepaid Orders! Use Coupon:</span>
        <span className="px-2.5 py-0.5 rounded-full bg-white text-[#15803D] font-mono-tech text-xs font-extrabold">
          SAVE10
        </span>
      </div>

      {/* Mobile Filter Toggle */}
      <div className="md:hidden flex items-center justify-between bg-white p-4 rounded-2xl border border-pink-100 shadow-xs">
        <button
          type="button"
          onClick={() => setMobileFilterOpen(!mobileFilterOpen)}
          className="flex items-center gap-2 text-xs font-bold text-[#160E4B] cursor-pointer"
        >
          <Filter className="w-4 h-4 text-[#F82BA9]" />
          <span>Filter: {selectedCategory === 'all' ? 'All Categories' : selectedCategory}</span>
        </button>
        <ChevronDown
          className={`w-4 h-4 text-[#F82BA9] transition-transform ${
            mobileFilterOpen ? 'rotate-180' : ''
          }`}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start w-full">
        {/* Left Category Sidebar */}
        <aside
          className={`md:col-span-4 lg:col-span-3 bg-white p-5 rounded-3xl border border-pink-100 shadow-[0_6px_24px_rgba(22,14,75,0.06)] space-y-3 md:sticky md:top-28 ${
            mobileFilterOpen ? 'block' : 'hidden md:block'
          }`}
        >
          <div className="flex items-center justify-between border-b border-pink-100 pb-3">
            <h3 className="font-playfair font-extrabold text-xl text-[#160E4B] flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#F82BA9]" />
              Categories
            </h3>
            {selectedCategory !== 'all' && (
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                className="text-xs font-bold text-[#F82BA9] hover:underline flex items-center gap-0.5 cursor-pointer"
              >
                <X className="w-3 h-3" /> Reset
              </button>
            )}
          </div>

          <div className="space-y-1.5">
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('all');
                setMobileFilterOpen(false);
              }}
              className={`w-full px-3.5 py-2.5 rounded-xl text-left transition-all cursor-pointer flex items-center justify-between text-xs ${
                selectedCategory === 'all'
                  ? 'a1-gradient-btn text-white font-bold shadow-sm'
                  : 'text-[#160E4B] hover:bg-[#FEEDF7] font-semibold'
              }`}
            >
              <span>All Custom Frames</span>
              <span
                className={`text-[11px] font-mono-tech px-2 py-0.5 rounded-full tabular-nums ${
                  selectedCategory === 'all'
                    ? 'bg-white/20 text-white'
                    : 'bg-[#FEEDF7] text-[#F82BA9]'
                }`}
              >
                {liveProducts.length}
              </span>
            </button>

            {activeCategories.map((cat) => {
              const count = getCategoryCount(cat.slug, cat.name);
              const isSelected = selectedCategory === cat.slug || selectedCategory === cat.id;

              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setSelectedCategory(cat.slug);
                    setMobileFilterOpen(false);
                  }}
                  className={`w-full px-3.5 py-2.5 rounded-xl text-left transition-all cursor-pointer flex items-center justify-between text-xs ${
                    isSelected
                      ? 'a1-gradient-btn text-white font-bold shadow-sm'
                      : 'text-[#160E4B] hover:bg-[#FEEDF7] font-medium'
                  }`}
                >
                  <span className="truncate pr-2">{cat.name}</span>
                  <span
                    className={`text-[11px] font-mono-tech px-2 py-0.5 rounded-full shrink-0 tabular-nums ${
                      isSelected
                        ? 'bg-white/20 text-white'
                        : 'bg-[#FEEDF7] text-[#F82BA9]'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Right Product Grid — neatly separates Portrait (4/row) & Landscape (3/row) frames */}
        <div className="md:col-span-8 lg:col-span-9 space-y-8">
          <div className="flex items-center justify-between">
            <p className="text-sm text-[#54595F] font-medium">
              Showing{' '}
              <span className="font-extrabold text-[#160E4B] tabular-nums">
                {filteredProducts.length}
              </span>{' '}
              {filteredProducts.length === 1 ? 'custom frame' : 'custom frames'}
              {selectedCategory !== 'all' && (
                <span>
                  {' '}
                  in <span className="font-bold text-[#F82BA9]">{selectedCategory}</span>
                </span>
              )}
            </p>
          </div>

          {(() => {
            const portraitProducts = filteredProducts.filter((p) => getProductOrientation(p) === 'portrait');
            const landscapeProducts = filteredProducts.filter((p) => getProductOrientation(p) === 'landscape');
            const hasBoth = portraitProducts.length > 0 && landscapeProducts.length > 0;

            return (
              <div className="space-y-8">
                {portraitProducts.length > 0 && (
                  <div className="space-y-4">
                    {hasBoth && (
                      <div className="flex items-center gap-2 border-b border-pink-100 pb-2">
                        <span className="w-2 h-2 rounded-full bg-[#F82BA9]" />
                        <h4 className="font-playfair font-bold text-lg text-[#160E4B]">
                          Portrait Frames
                        </h4>
                        <span className="text-xs font-semibold text-[#3C187B]/60">
                          ({portraitProducts.length})
                        </span>
                      </div>
                    )}
                    <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5">
                      {portraitProducts.map((product) => (
                        <ProductCard
                          key={product.id}
                          product={product}
                          orientationHint="portrait"
                          onSelectProduct={onSelectProduct}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {landscapeProducts.length > 0 && (
                  <div className="space-y-4">
                    {hasBoth && (
                      <div className="flex items-center gap-2 border-b border-pink-100 pb-2">
                        <span className="w-2 h-2 rounded-full bg-[#3C187B]" />
                        <h4 className="font-playfair font-bold text-lg text-[#160E4B]">
                          Landscape Frames
                        </h4>
                        <span className="text-xs font-semibold text-[#3C187B]/60">
                          ({landscapeProducts.length})
                        </span>
                      </div>
                    )}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
                      {landscapeProducts.map((product) => (
                        <ProductCard
                          key={product.id}
                          product={product}
                          orientationHint="landscape"
                          onSelectProduct={onSelectProduct}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })()}

          {filteredProducts.length === 0 && <NoProductsFound />}
        </div>
      </div>
    </section>
  );
};
