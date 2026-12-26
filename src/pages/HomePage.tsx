import React, { useState } from 'react';
import { Product } from '../types';
import { useCartStore, DEFAULT_CATEGORIES } from '../store/useCartStore';
import { ProductCard, getProductOrientation } from '../components/catalog/ProductCard';
import { ProductsInMotionReel } from '../components/home/ProductsInMotionReel';
import { GoogleReviewsCarousel } from '../components/home/GoogleReviewsCarousel';
import { DeliveryPincodeChecker } from '../components/cart/DeliveryPincodeChecker';
import {
  ArrowRight,
  Award,
  Heart,
  Truck,
  ShieldCheck,
  Headphones,
  ShoppingBag,
  Sparkles,
  ChevronDown,
  HelpCircle,
  CheckCircle2,
  MapPin,
  Layers,
  Upload,
  Eye,
  Clock,
  Gift,
} from 'lucide-react';

interface HomePageProps {
  onSelectProduct: (product: Product) => void;
  onNavigate: (page: string, param?: string) => void;
}

const HeartDivider: React.FC<{ light?: boolean }> = ({ light = false }) => (
  <div className="flex items-center justify-center gap-3 my-1">
    <span className={`h-[1.5px] w-12 rounded-full ${light ? 'bg-pink-300/60' : 'bg-[#F82BA9]/45'}`} />
    <Heart className={`w-3.5 h-3.5 fill-current ${light ? 'text-pink-300' : 'text-[#F82BA9]'}`} />
    <span className={`h-[1.5px] w-12 rounded-full ${light ? 'bg-pink-300/60' : 'bg-[#F82BA9]/45'}`} />
  </div>
);

export const HomePage: React.FC<HomePageProps> = ({ onSelectProduct, onNavigate }) => {
  const { products, categories } = useCartStore();
  const safeProducts =
    products && products.length > 0 ? products.filter((p) => p && !p.isDeleted) : [];

  // Homepage displays Portrait products only for a clean, uniform gallery layout
  const portraitProducts = safeProducts.filter((p) => getProductOrientation(p) === 'portrait');
  const newArrivals = portraitProducts.slice(0, 4);
  const trendingProducts = portraitProducts
    .filter((p) => p.bestseller)
    .concat(portraitProducts.filter((p) => !p.bestseller))
    .slice(0, 4);

  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  const getCategoryProductCount = (categorySlug: string, categoryName: string) => {
    return safeProducts.filter((p) => {
      const catLower = (p.category || '').toLowerCase();
      const labelLower = (p.categoryLabel || '').toLowerCase();
      const slugLower = categorySlug.toLowerCase();
      const nameLower = categoryName.toLowerCase();
      return (
        catLower === slugLower ||
        labelLower === nameLower ||
        catLower.includes(slugLower) ||
        (slugLower.includes('baby') && catLower.includes('baby'))
      );
    }).length;
  };

  const getCategoryImage = (cat: { imageUrl?: string; slug: string; name: string }) => {
    if (cat.imageUrl) return cat.imageUrl;
    const matchingProd = safeProducts.find((p) => {
      const catLower = (p.category || '').toLowerCase();
      const labelLower = (p.categoryLabel || '').toLowerCase();
      return catLower === cat.slug.toLowerCase() || labelLower === cat.name.toLowerCase();
    });
    if (matchingProd?.thumbnail) return matchingProd.thumbnail;
    if (matchingProd?.baseImageUrl) return matchingProd.baseImageUrl;
    if (matchingProd?.images?.[0]) return matchingProd.images[0];
    return 'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=800&q=80';
  };

  const faqs = [
    {
      q: 'Can I see how my frame will look before I pay?',
      a: 'Yes. Pick any design, upload your photo, type in your text, and you will see the live preview on your screen right before adding it to your cart.',
    },
    {
      q: 'What paper and frame do you use?',
      a: 'We print on thick 300 GSM matte photo paper with inks that don’t fade easily. Each frame has a clear, shatterproof acrylic front and solid black or wood-finish border.',
    },
    {
      q: 'Do you offer Cash on Delivery?',
      a: 'Yes, Cash on Delivery works on most Indian pincodes. You can also pay online with UPI, Google Pay, PhonePe, Paytm, or debit/credit cards.',
    },
    {
      q: 'How many days does delivery take?',
      a: 'We print and pack orders within 24–48 hours. Courier delivery usually takes 3–5 working days depending on your city.',
    },
    {
      q: 'What if the frame gets damaged on the way?',
      a: 'Every frame is wrapped in 5 layers of bubble sheet and corner guards. If anything breaks in transit, just send a photo on WhatsApp (+91 95836 26786) and we will send a free replacement.',
    },
  ];

  const displayCategories =
    categories && categories.length > 0 ? categories : DEFAULT_CATEGORIES;

  return (
    <div className="bg-white font-jost text-[#160E4B]">
      {/* 1. VIBRANT BLUSH HERO SECTION */}
      <section className="relative a1-hero-bg overflow-hidden border-b border-pink-100/80">
        {/* Subtle decorative background rings */}
        <div className="pointer-events-none absolute -top-24 -right-24 w-96 h-96 rounded-full border border-[#F82BA9]/15" />
        <div className="pointer-events-none absolute top-14 right-14 w-64 h-64 rounded-full border border-[#3C187B]/10" />
        <div className="pointer-events-none absolute -bottom-16 -left-16 w-72 h-72 rounded-full bg-[#F82BA9]/10 blur-3xl" />

        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Copy */}
            <div className="lg:col-span-6 space-y-6 text-center lg:text-left">
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/90 border border-[#F82BA9]/35 text-[#3C187B] text-xs font-bold shadow-xs">
                <span>Custom Photo Frames &amp; Printing</span>
              </div>

              <div className="space-y-1.5">
                <h2 className="font-inter text-2xl sm:text-3xl lg:text-4xl font-medium text-[#160E4B] tracking-tight">
                  Frame the Moments
                </h2>
                <h1 className="font-playfair text-4xl sm:text-5xl lg:text-[60px] font-extrabold text-[#F82BA9] leading-[1.08] drop-shadow-[0_3px_10px_rgba(248,43,169,0.2)]">
                  Worth Keeping
                </h1>
              </div>

              <div className="flex items-center justify-center lg:justify-start gap-3">
                <span className="h-[2px] w-14 bg-[#F82BA9]/50 rounded-full" />
                <Heart className="w-4 h-4 text-[#F82BA9] fill-[#F82BA9]" />
                <span className="h-[2px] w-14 bg-[#F82BA9]/50 rounded-full" />
              </div>

              <p className="font-inter text-sm sm:text-base lg:text-[17px] text-[#33334F] max-w-lg mx-auto lg:mx-0 leading-relaxed">
                Pick a frame, drop in your photos, add a name or date, and check how it looks before you order. Printed on thick matte paper and shipped right to your door.
              </p>

              {/* CTAs */}
              <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3.5 pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate('catalog')}
                  className="w-full sm:w-auto h-12 px-8 a1-gradient-btn text-white font-bold text-sm rounded-full shadow-lg inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Shop Now</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('order-tracking')}
                  className="w-full sm:w-auto h-12 px-7 bg-white/90 hover:bg-white text-[#160E4B] border-2 border-pink-200 hover:border-[#F82BA9] font-bold text-sm rounded-full transition-all inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Track My Order</span>
                </button>
              </div>

              {/* 3 Signature White Blush-Bordered Trust Pills */}
              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3 pt-4">
                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white border border-[#F82BA9]/45 shadow-xs text-xs font-bold text-[#160E4B]">
                  <Award className="w-4 h-4 text-[#F82BA9] shrink-0" />
                  <span>Premium Quality</span>
                </div>
                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white border border-[#F82BA9]/45 shadow-xs text-xs font-bold text-[#160E4B]">
                  <Heart className="w-4 h-4 text-[#F82BA9] shrink-0" />
                  <span>Made with Love</span>
                </div>
                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white border border-[#F82BA9]/45 shadow-xs text-xs font-bold text-[#160E4B]">
                  <Truck className="w-4 h-4 text-[#F82BA9] shrink-0" />
                  <span>Fast Delivery</span>
                </div>
              </div>
            </div>

            {/* Right Visual Showcase */}
            <div className="lg:col-span-6 flex items-center justify-center relative">
              <div className="absolute inset-x-10 bottom-2 h-14 bg-[#F82BA9]/20 blur-2xl rounded-full" />
              <div
                onClick={() => safeProducts[0] && onSelectProduct(safeProducts[0])}
                className="relative w-full max-w-[490px] cursor-pointer group animate-gentle-float"
              >
                <div className="rounded-[28px] bg-white/65 backdrop-blur-xs border-2 border-white shadow-[0_24px_55px_rgba(60,24,123,0.16)] p-3 sm:p-4">
                  <img
                    src="/hero_model_holding_frame.png"
                    alt="A1 Print personalized photo frame showcase"
                    className="w-full h-auto max-h-[500px] object-contain rounded-[22px] mx-auto"
                  />
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (safeProducts[0]) onSelectProduct(safeProducts[0]);
                    else onNavigate('catalog');
                  }}
                  className="absolute -bottom-4 right-5 px-5 py-2.5 a1-gradient-btn text-white text-xs font-bold rounded-full shadow-xl inline-flex items-center gap-2 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Customize Live Frame</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. EXPLORE TOP CATEGORIES (Wavy Bottom-Mask Blush Cards) */}
      <section className="a1-blush-bg py-16 sm:py-20 px-4 sm:px-6 lg:px-8 border-b border-pink-100/70">
        <div className="max-w-[1380px] mx-auto space-y-10">
          <div className="text-center space-y-2">
            <HeartDivider />
            <h2 className="font-playfair text-3xl sm:text-4xl font-bold text-[#160E4B]">
              Shop by Category
            </h2>
            <p className="text-sm sm:text-base font-medium text-[#54595F]">
              Pick a category for the occasion you&apos;re gifting for
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7">
            {displayCategories.map((cat) => {
              const count = getCategoryProductCount(cat.slug, cat.name);
              const catImage = getCategoryImage(cat);

              return (
                <div
                  key={cat.id}
                  onClick={() => onNavigate('catalog', cat.slug)}
                  className="group bg-white rounded-[22px] border-2 border-transparent hover:border-[#F82BA9] shadow-[0_6px_24px_rgba(22,14,75,0.08)] hover:shadow-[0_20px_40px_rgba(248,43,169,0.22)] hover:-translate-y-1.5 transition-all duration-300 overflow-hidden cursor-pointer flex flex-col justify-between"
                >
                  {/* Full-Frame Image Showcase (shows entire frame from top to bottom without cropping) */}
                  <div className="relative h-72 sm:h-80 w-full bg-[#FFF5FA] overflow-hidden flex items-center justify-center p-4">
                    <span className="absolute top-3.5 left-3.5 z-20 px-3 py-1 bg-[#F82BA9] text-white text-[11px] font-bold rounded-full shadow-md">
                      Starts at Rs. 699
                    </span>

                    <div className="absolute top-3.5 right-3.5 z-20 w-10 h-10 rounded-full bg-gradient-to-br from-[#F82BA9] to-[#160E4B] text-white flex items-center justify-center shadow-lg">
                      <Gift className="w-4 h-4" />
                    </div>

                    <img
                      src={catImage}
                      alt={cat.name}
                      draggable={false}
                      onContextMenu={(e) => e.preventDefault()}
                      className="max-w-full max-h-full w-auto h-auto object-contain rounded-lg shadow-sm group-hover:scale-105 transition-transform duration-500 select-none"
                      loading="lazy"
                    />
                  </div>

                  {/* Card Body */}
                  <div className="px-5 pb-5 pt-2 text-center space-y-3">
                    <div>
                      <h3 className="font-jost text-xl font-extrabold text-[#160E4B] group-hover:text-[#F82BA9] transition-colors">
                        {cat.name}
                      </h3>
                      <HeartDivider />
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="px-3.5 py-1.5 bg-[#FEEDF7] text-[#F82BA9] border border-[#F82BA9]/35 font-bold rounded-full text-xs inline-flex items-center gap-1.5 tabular-nums">
                        <ShoppingBag className="w-3.5 h-3.5" />
                        {count} {count === 1 ? 'item' : 'items'}
                      </span>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onNavigate('catalog', cat.slug);
                        }}
                        className="px-5 py-2 a1-gradient-btn text-white font-bold text-xs rounded-full inline-flex items-center gap-1.5 shadow-md cursor-pointer"
                      >
                        <span>Shop Now</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. NEW ARRIVALS */}
      {newArrivals.length > 0 && (
        <section className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-9">
          <div className="text-center space-y-2">
            <HeartDivider />
            <h2 className="font-playfair text-3xl sm:text-4xl font-bold text-[#160E4B]">
              New Arrivals
            </h2>
            <p className="text-sm sm:text-base font-medium text-[#54595F]">
              New frame designs added to our shop
            </p>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {newArrivals.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onSelectProduct={onSelectProduct}
              />
            ))}
          </div>

          <div className="text-center pt-1">
            <button
              type="button"
              onClick={() => onNavigate('catalog')}
              className="h-11 px-8 a1-gradient-btn text-white font-bold text-xs sm:text-sm rounded-full shadow-lg inline-flex items-center gap-2 cursor-pointer"
            >
              <span>View All New Arrivals</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>
      )}

      {/* 4. TRENDING / POPULAR PRODUCTS */}
      {trendingProducts.length > 0 && (
        <section className="bg-[#FFF5FA]/65 border-y border-pink-100/70 py-16 px-4 sm:px-6 lg:px-8">
          <div className="max-w-[1380px] mx-auto space-y-9">
            <div className="text-center space-y-2">
              <HeartDivider />
              <h2 className="font-playfair text-3xl sm:text-4xl font-bold text-[#160E4B]">
                Best Sellers
              </h2>
              <p className="text-sm sm:text-base font-medium text-[#54595F]">
                Frames our customers order the most
              </p>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              {trendingProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onSelectProduct={onSelectProduct}
                />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 5. PRODUCTS IN MOTION (Preserved Existing Reel Component) */}
      <div className="py-8">
        <ProductsInMotionReel />
      </div>

      {/* 6. EXPERIENCE PREMIUM GIFTS (Asymmetric Split Story) */}
      <section className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5 space-y-4">
            <span className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#F82BA9] block">
              How It Works
            </span>
            <h2 className="font-playfair text-3xl sm:text-4xl font-extrabold a1-gradient-heading leading-tight">
              Good Printing, Zero Guesswork
            </h2>
            <p className="font-inter text-sm sm:text-[15px] text-[#54595F] leading-relaxed">
              We print on thick 300 GSM matte paper so photos stay crisp without harsh glare, add a clear shatterproof acrylic front, and pack every frame carefully so it reaches you ready to hang or gift.
            </p>
            <ul className="space-y-2 text-sm text-[#160E4B] font-medium pt-1">
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#F82BA9] shrink-0" />
                <span>See your exact photo preview before paying</span>
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#F82BA9] shrink-0" />
                <span>5-layer bubble wrap with strong corner guards</span>
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#F82BA9] shrink-0" />
                <span>Printed and dispatched within 24–48 hours</span>
              </li>
            </ul>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => onNavigate('catalog')}
                className="h-11 px-7 a1-gradient-btn text-white font-bold text-xs sm:text-sm rounded-full shadow-md inline-flex items-center gap-2 cursor-pointer"
              >
                <span>Explore Collection</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              {
                icon: Layers,
                title: '1. Pick a Design',
                desc: 'Select from baby birth, anniversary, birthday, or collage frames.',
                step: '01',
              },
              {
                icon: Upload,
                title: '2. Personalize',
                desc: 'Upload photos, crop neatly, and enter custom names or dates.',
                step: '02',
              },
              {
                icon: Eye,
                title: '3. Preview & Order',
                desc: 'Approve your live frame proof and get fast doorstep delivery.',
                step: '03',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="bg-[#FFF5FA] border border-pink-100 hover:border-[#F82BA9]/50 rounded-2xl p-6 space-y-3 transition-all hover:shadow-lg"
                >
                  <div className="flex items-center justify-between">
                    <div className="w-11 h-11 rounded-2xl a1-gradient-btn text-white flex items-center justify-center shadow-md">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="font-mono-tech text-xs font-bold text-[#F82BA9]">
                      {item.step}
                    </span>
                  </div>
                  <h3 className="font-jost text-lg font-bold text-[#160E4B]">{item.title}</h3>
                  <p className="text-xs sm:text-sm text-[#54595F] leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 7. WHY CHOOSE A1 PRINT? (3 Signature Blush Cards) */}
      <section className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
        <div className="text-center space-y-2">
          <HeartDivider />
          <h2 className="font-playfair text-3xl sm:text-4xl font-bold text-[#160E4B]">
            Why Shop With Us
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            {
              icon: Truck,
              title: 'Free Pan-India Delivery',
              desc: 'Tracked courier shipping wrapped safely in bubble protection.',
            },
            {
              icon: ShieldCheck,
              title: 'Safe Payments & COD',
              desc: 'Pay with UPI, cards, wallets, or Cash on Delivery.',
            },
            {
              icon: Headphones,
              title: 'Real Human Support',
              desc: 'Call or WhatsApp us Mon – Sat, 10 AM – 7 PM.',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="bg-[#FEEDF7] border border-pink-200/70 rounded-2xl p-6 flex items-center gap-4 hover:shadow-md transition-shadow"
              >
                <div className="w-13 h-13 rounded-full bg-[#F82BA9] text-white flex items-center justify-center shrink-0 shadow-md">
                  <Icon className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-jost text-lg font-extrabold text-[#160E4B]">
                    {item.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#54595F] mt-0.5 leading-snug">
                    {item.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 8. DELIVERY PINCODE CHECKER SECTION (Blush & Lavender Card) */}
      <section className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="a1-hero-bg rounded-[28px] p-6 sm:p-10 lg:p-12 border border-pink-200/80 shadow-sm grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-5">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-white border border-[#F82BA9]/40 text-[#F82BA9] text-xs font-bold shadow-xs">
              <MapPin className="w-3.5 h-3.5" /> Express Pan-India Delivery
            </span>

            <h2 className="font-playfair text-3xl sm:text-4xl font-extrabold text-[#160E4B] leading-tight">
              Check When It Reaches Your <span className="text-[#F82BA9]">Door</span>
            </h2>

            <p className="font-inter text-sm text-[#54595F] leading-relaxed max-w-lg">
              Enter your 6-digit pincode to see estimated delivery dates and whether Cash on Delivery is available in your area.
            </p>

            {/* Real Production Turnaround Highlights (No fake stats) */}
            <div className="grid grid-cols-3 gap-3 pt-1">
              <div className="bg-white rounded-2xl p-3.5 border border-pink-100 text-center shadow-xs">
                <Clock className="w-5 h-5 text-[#F82BA9] mx-auto mb-1" />
                <p className="font-jost font-extrabold text-sm sm:text-base text-[#160E4B]">24–48 hr</p>
                <p className="text-[11px] text-[#646D82] font-medium">Dispatch Time</p>
              </div>
              <div className="bg-white rounded-2xl p-3.5 border border-pink-100 text-center shadow-xs">
                <Award className="w-5 h-5 text-[#F82BA9] mx-auto mb-1" />
                <p className="font-jost font-extrabold text-sm sm:text-base text-[#160E4B]">300 GSM</p>
                <p className="text-[11px] text-[#646D82] font-medium">Archival Paper</p>
              </div>
              <div className="bg-white rounded-2xl p-3.5 border border-pink-100 text-center shadow-xs">
                <ShieldCheck className="w-5 h-5 text-[#F82BA9] mx-auto mb-1" />
                <p className="font-jost font-extrabold text-sm sm:text-base text-[#160E4B]">5-Layer</p>
                <p className="text-[11px] text-[#646D82] font-medium">Safe Packing</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <DeliveryPincodeChecker variant="homepage" />
          </div>
        </div>
      </section>

      {/* 8.5 GOOGLE REVIEWS AUTO-SCROLLING CAROUSEL */}
      <GoogleReviewsCarousel />

      {/* 9. FAQ ACCORDION */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-8">
        <div className="text-center space-y-2">
          <HeartDivider />
          <h2 className="font-playfair text-3xl sm:text-4xl font-bold text-[#160E4B]">
            Common Questions
          </h2>
          <p className="text-sm text-[#54595F]">
            Everything you need to know about our custom frames &amp; printing
          </p>
        </div>

        <div className="space-y-3">
          {faqs.map((faq, idx) => {
            const isOpen = openFaqIndex === idx;
            return (
              <div
                key={idx}
                className={`bg-white rounded-2xl border transition-all overflow-hidden ${
                  isOpen
                    ? 'border-[#F82BA9]/60 shadow-[0_8px_24px_rgba(248,43,169,0.1)]'
                    : 'border-pink-100 shadow-xs hover:border-pink-200'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                  className="w-full px-5 sm:px-6 py-4 text-left font-jost font-bold text-sm sm:text-base text-[#160E4B] flex items-center justify-between gap-4 cursor-pointer"
                >
                  <span className="flex items-center gap-2.5">
                    <HelpCircle className="w-4 h-4 text-[#F82BA9] shrink-0" />
                    {faq.q}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-[#F82BA9]' : 'text-slate-400'
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-5 sm:px-6 pb-5 pt-1 text-xs sm:text-sm text-[#54595F] leading-relaxed border-t border-pink-50">
                    {faq.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
