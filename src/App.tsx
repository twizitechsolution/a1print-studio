import React, { useState, useEffect } from 'react';
import { Product, Order } from './types';
import { useCartStore } from './store/useCartStore';
import { compressImageBase64 } from './utils/imageCompressor';

import { Header } from './components/layout/Header';
import { Footer } from './components/layout/Footer';
import { FloatingWhatsApp } from './components/layout/FloatingWhatsApp';
import { RecentPurchaseToast } from './components/common/RecentPurchaseToast';

import { HomePage } from './pages/HomePage';
import { ProductPage } from './pages/ProductPage';
import { CartPage } from './pages/CartPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { OrderSuccessPage } from './pages/OrderSuccessPage';
import { CustomerOrdersDashboard } from './pages/CustomerOrdersDashboard';
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { AboutPage } from './pages/AboutPage';
import { ContactPage } from './pages/ContactPage';
import { OrderTrackingPage } from './pages/OrderTrackingPage';

import { CartDrawer } from './components/cart/CartDrawer';
import { ShopProductGrid } from './components/catalog/ShopProductGrid';
import { CustomerAuthModal } from './components/auth/CustomerAuthModal';
import { CanvaFieldSyncApp } from './canva-app/CanvaFieldSyncApp';
import { syncCustomFontsFromCloud } from './utils/customAssets';

export const App: React.FC = () => {
  // Check if loaded for Canva App side-panel
  const isCanvaApp =
    window.location.pathname === '/canva-app' ||
    window.location.pathname.startsWith('/canva-app') ||
    window.location.hash === '#canva-app';

  if (isCanvaApp) {
    return <CanvaFieldSyncApp />;
  }

  // Check URL pathname for secret /admin route
  const isInitialAdminPath = window.location.pathname === '/admin' || window.location.hash === '#admin';
  const [currentPage, setCurrentPage] = useState<string>(isInitialAdminPath ? 'admin' : 'home');
  const [currentParam, setCurrentParam] = useState<string | undefined>();
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [isCartDrawerOpen, setIsCartDrawerOpen] = useState<boolean>(false);
  const [completedOrder, setCompletedOrder] = useState<Order | null>(null);

  const {
    products,
    items,
    orders,
    addToCart,
    removeFromCart,
    updateQuantity,
    placeOrder,
    subtotal,
    totalItems,
  } = useCartStore();

  // Default initial product if selectedProduct is null
  const activeProduct = selectedProduct || (products && products.length > 0 ? products[0] : null);

  useEffect(() => {
    syncCustomFontsFromCloud().catch(() => {});
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      if (window.location.pathname === '/admin' || window.location.hash === '#admin') {
        setCurrentPage('admin');
      } else if (currentPage === 'admin') {
        setCurrentPage('home');
      }
    };
    window.addEventListener('popstate', handlePopState);

    // Direct Product Share Link URL Handler (For Ads / Direct Links)
    const params = new URLSearchParams(window.location.search);
    const prodIdParam = params.get('product');
    if (prodIdParam && products && products.length > 0) {
      const found = products.find((p) => p.id === prodIdParam || p.slug === prodIdParam);
      if (found) {
        setSelectedProduct(found);
        setCurrentPage('product');
      }
    }

    return () => window.removeEventListener('popstate', handlePopState);
  }, [products]);

  const handleNavigate = (page: string, param?: string) => {
    if (page === 'admin') {
      window.history.pushState({}, '', '/admin');
    } else if (window.location.pathname === '/admin') {
      window.history.pushState({}, '', '/');
    }

    setCurrentPage(page);
    setCurrentParam(param);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectProduct = (product: Product) => {
    setSelectedProduct(product);
    setCurrentPage('product');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleProceedToCheckout = async (
    photoValues: Record<string, string>,
    textValues: Record<string, string>,
    selectedSize: 'A4' | 'A3',
    customizedFramePreviewUrl?: string,
    frameTemplateId?: string
  ) => {
    try {
      const prod = activeProduct;
      const isA3 = String(selectedSize).toUpperCase().includes('A3');
      const sizeOpt = prod?.sizes?.find((s) =>
        isA3
          ? s.id.toLowerCase().includes('a3') || s.name.toUpperCase().includes('A3')
          : s.id.toLowerCase().includes('a4') || s.name.toUpperCase().includes('A4')
      ) || (isA3
        ? {
            id: 'size-a3',
            name: 'A3 (12x18 Inch)',
            dimensions: '12x18 Inch',
            price: 999,
            originalPrice: 1499,
            discountPercentage: 33,
          }
        : {
            id: 'size-a4',
            name: 'A4 (8x12 Inch)',
            dimensions: '8x12 Inch',
            price: 699,
            originalPrice: 999,
            discountPercentage: 30,
          });
      const frameOpt = prod?.frames?.[0] || {
        id: 'classic-black',
        name: 'Classic Black Wood',
        borderStyle: 'solid',
        frameColor: '#000000',
        borderColorClass: 'border-black',
      };

      // Compress photo slot uploads in parallel with 1.5-second timeout guard
      const compressedPhotoValues: Record<string, string> = {};
      await Promise.all(
        Object.entries(photoValues || {}).map(async ([key, val]) => {
          if (val && val.startsWith('data:image')) {
            try {
              compressedPhotoValues[key] = await Promise.race([
                compressImageBase64(val, 500, 0.65),
                new Promise<string>((res) => setTimeout(() => res(val), 1500)),
              ]);
            } catch (e) {
              compressedPhotoValues[key] = val;
            }
          } else {
            compressedPhotoValues[key] = val;
          }
        })
      );

      const mergedValues = {
        ...compressedPhotoValues,
        ...textValues,
      };

      const firstPhoto =
        Object.values(compressedPhotoValues).find((val) => val && val.length > 0) || '';

      const cartItemData = {
        product: prod,
        selectedSize: sizeOpt,
        selectedFrame: frameOpt,
        uploadedPhotoUrl: firstPhoto,
        customizedFramePreviewUrl:
          customizedFramePreviewUrl &&
          (customizedFramePreviewUrl.startsWith('data:image') ||
            customizedFramePreviewUrl.startsWith('http://') ||
            customizedFramePreviewUrl.startsWith('https://')) &&
          !customizedFramePreviewUrl.includes('[COMPRESSED_FIRESTORE_PREVIEW]')
            ? customizedFramePreviewUrl
            : '',
        customTextValues: mergedValues,
        customPhotoValues: compressedPhotoValues,
        frameTemplateId: frameTemplateId || prod?.linkedFrameTemplateId,
        quantity: 1,
        photoScale: 1,
        photoPosition: { x: 0, y: 0 },
        photoRotation: 0,
        itemTotalPrice: sizeOpt.price,
      };

      addToCart(cartItemData);
      setCurrentPage('cart');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      console.error('Proceed to checkout fallback error:', err);
      setCurrentPage('cart');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleOrderSuccess = (order: Order) => {
    setCompletedOrder(order);
    setCurrentPage('order-success');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-white font-jost text-[#160E4B] flex flex-col justify-between">
      {/* Top Main Navigation Header */}
      {currentPage !== 'admin' && (
        <Header
          cartCount={totalItems}
          currentPage={currentPage}
          onNavigate={handleNavigate}
          onOpenCart={() => setIsCartDrawerOpen(true)}
        />
      )}

      {/* Main Dynamic View Content */}
      <main className="flex-1">
        {currentPage === 'home' && (
          <HomePage
            onSelectProduct={handleSelectProduct}
            onNavigate={handleNavigate}
          />
        )}

        {(currentPage === 'catalog' || currentPage === 'shop') && (
          <div className="bg-[#FFF5FA]/50 min-h-screen">
            <div className="a1-hero-bg border-b border-pink-100 py-10 sm:py-12 px-4 sm:px-6 lg:px-8 text-center">
              <div className="max-w-3xl mx-auto space-y-2">
                <div className="flex items-center justify-center gap-2 text-[#F82BA9]">
                  <span className="h-[1.5px] w-10 bg-[#F82BA9]/60 rounded-full" />
                  <span className="text-xs font-bold uppercase tracking-[0.2em]">A1 Print Shop</span>
                  <span className="h-[1.5px] w-10 bg-[#F82BA9]/60 rounded-full" />
                </div>
                <h1 className="font-playfair text-3xl sm:text-5xl font-extrabold a1-gradient-heading">
                  Shop Custom Frames
                </h1>
                <p className="text-sm text-slate-600 max-w-xl mx-auto">
                  Pick a design, upload your photo, and see the live preview before you order.
                </p>
              </div>
            </div>
            <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
              <ShopProductGrid onSelectProduct={handleSelectProduct} initialCategory={currentParam || 'all'} />
            </div>
          </div>
        )}

        {currentPage === 'product' && activeProduct && (
          <ProductPage
            product={activeProduct}
            onProceedToCheckout={handleProceedToCheckout}
            onNavigate={handleNavigate}
          />
        )}

        {currentPage === 'cart' && (
          <CartPage
            items={items}
            subtotal={subtotal}
            onUpdateQuantity={updateQuantity}
            onRemoveItem={removeFromCart}
            onNavigate={handleNavigate}
          />
        )}

        {currentPage === 'checkout' && (
          <CheckoutPage
            items={items}
            subtotal={subtotal}
            onPlaceOrder={(orderData) => {
              const newOrder = placeOrder(orderData);
              return newOrder;
            }}
            onOrderSuccess={(order) => {
              handleOrderSuccess(order);
            }}
            onNavigate={handleNavigate}
          />
        )}

        {currentPage === 'order-success' && completedOrder && (
          <OrderSuccessPage
            order={completedOrder}
            onNavigate={handleNavigate}
          />
        )}

        {currentPage === 'my-order' && (
          <CustomerOrdersDashboard
            orders={orders}
            onNavigate={handleNavigate}
          />
        )}

        {currentPage === 'order-tracking' && <OrderTrackingPage />}

        {currentPage === 'about' && <AboutPage onNavigate={handleNavigate} />}
        {currentPage === 'contact' && <ContactPage />}

        {currentPage === 'admin' && (
          <AdminDashboard orders={orders} />
        )}
      </main>

      {/* Floating WhatsApp Support Button */}
      {currentPage !== 'admin' && <FloatingWhatsApp />}

      {/* Recent Purchase Toast (disabled on admin) */}
      {currentPage !== 'admin' && <RecentPurchaseToast />}

      {/* Slide-over Shopping Cart Drawer */}
      <CartDrawer
        isOpen={isCartDrawerOpen}
        onClose={() => setIsCartDrawerOpen(false)}
        items={items}
        subtotal={subtotal}
        onUpdateQuantity={updateQuantity}
        onRemoveItem={removeFromCart}
        onNavigate={handleNavigate}
      />

      {/* Customer Authentication Modal */}
      <CustomerAuthModal />

      {/* Footer Navigation */}
      {currentPage !== 'admin' && <Footer onNavigate={handleNavigate} />}
    </div>
  );
};

export default App;
