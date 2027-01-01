import { apiUrl, resolveMediaUrl } from './api.ts';
import { useCallback, useEffect, useState } from 'react';
import type {
  CartItem,
  FulfillmentMethodId,
  Product,
  StoreCategoryId,
} from './types.ts';
import { getCategoryFallbackImage } from './types.ts';
import { AdminDashboard } from './components/AdminDashboard.tsx';
import { CartDrawer } from './components/CartDrawer.tsx';
import { CatalogView } from './components/CatalogView.tsx';
import { Footer } from './components/Footer.tsx';
import { HomeView } from './components/HomeView.tsx';
import {
  AboutView,
  ContactView,
  FaqView,
  RefundPolicyView,
  TermsView,
} from './components/InfoPages.tsx';
import { Navbar, type AppView } from './components/Navbar.tsx';
import { OrderTrackingView } from './components/OrderTrackingView.tsx';
import { PrivacyPolicyView } from './components/PrivacyPolicyView.tsx';
import { ProductDetailView } from './components/ProductDetailView.tsx';
import { SearchOverlay } from './components/SearchOverlay.tsx';

export default function App() {
  const [view, setView] = useState<AppView>('home');
  const [selectedCategory, setSelectedCategory] = useState<StoreCategoryId>('all');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  const [products, setProducts] = useState<Product[]>([]);
  const [categoryImages, setCategoryImages] = useState<Partial<Record<StoreCategoryId, string>>>({});
  const [connected, setConnected] = useState(false);
  const [connectionError, setConnectionError] = useState<string | undefined>();
  const [loadingProducts, setLoadingProducts] = useState(true);

  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const [trackPrefill, setTrackPrefill] = useState<{
    orderNumber: string;
    phone: string;
  }>({ orderNumber: '', phone: '' });

  const loadCatalog = useCallback(async () => {
    setLoadingProducts(true);
    try {
      const res = await fetch(apiUrl('/api/products'));
      const data = await res.json();
      setConnected(Boolean(data.connected));
      setConnectionError(data.error);
      setProducts(
        Array.isArray(data.products)
          ? data.products.map((product: Product) => ({
              ...product,
              imageUrl: resolveMediaUrl(product.imageUrl),
              galleryImages: (product.galleryImages || []).map(resolveMediaUrl),
            }))
          : []
      );
    } catch {
      setConnected(false);
      setConnectionError('تعذر الاتصال بخادم المتجر.');
      setProducts([]);
    } finally {
      setLoadingProducts(false);
    }
  }, []);

  const loadCategoryImages = useCallback(async () => {
    try {
      const res = await fetch(apiUrl('/api/category-images'));
      const data = await res.json();
      if (data && data.images && typeof data.images === 'object') {
        setCategoryImages(
          Object.fromEntries(
            Object.entries(data.images).map(([key, value]) => [
              key,
              typeof value === 'string' ? resolveMediaUrl(value) : value,
            ])
          )
        );
      }
    } catch {
      // Keep default bundled category images silently on fetch error.
    }
  }, []);

  useEffect(() => {
    loadCatalog();
    loadCategoryImages();
  }, [loadCatalog, loadCategoryImages]);

  const handleNavigate = (nextView: AppView, anchor?: string) => {
    if (nextView === 'catalog' && anchor === 'offers') {
      setSelectedCategory('offers');
    } else if (nextView === 'catalog') {
      setSelectedCategory('all');
    }
    setView(nextView);

    if (nextView === 'home' && anchor) {
      setTimeout(() => {
        const el = document.getElementById(anchor);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
        } else {
          // If live products haven't populated anchored section yet, route cleanly to offers/catalog.
          setSelectedCategory(anchor === 'exclusive-offers' ? 'offers' : 'all');
          setView('catalog');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleShopCategory = (catId: StoreCategoryId) => {
    setSelectedCategory(catId);
    setView('catalog');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectProduct = (product: Product) => {
    setSelectedProduct(product);
    setView('product');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAddToCart = (
    product: Product,
    fulfillmentMethod: FulfillmentMethodId,
    accountIdentifier?: string
  ) => {
    const unitPrice =
      product.discountPrice !== null ? product.discountPrice : product.originalPrice;
    setCart((prev) => {
      const existingIdx = prev.findIndex(
        (it) =>
          it.productId === product.id &&
          it.fulfillmentMethod === fulfillmentMethod
      );
      if (existingIdx >= 0) {
        const next = [...prev];
        next[existingIdx] = {
          ...next[existingIdx],
          quantity: Math.min(product.stock, next[existingIdx].quantity + 1),
          accountIdentifier: accountIdentifier || next[existingIdx].accountIdentifier,
        };
        return next;
      }
      return [
        ...prev,
        {
          productId: product.id,
          name: product.name,
          imageUrl:
            product.imageUrl ||
            categoryImages[product.categoryId] ||
            getCategoryFallbackImage(product.categoryId),
          unitPrice,
          originalPrice: product.originalPrice,
          currency: product.currency,
          duration: product.duration,
          productType: product.productType,
          quantity: 1,
          fulfillmentMethod,
          accountIdentifier,
        },
      ];
    });
    setCartOpen(true);
  };

  const handleUpdateQty = (index: number, delta: number) => {
    setCart((prev) => {
      const next = [...prev];
      const target = next[index];
      if (!target) return prev;
      const newQty = target.quantity + delta;
      if (newQty <= 0) {
        next.splice(index, 1);
      } else {
        next[index] = { ...target, quantity: newQty };
      }
      return next;
    });
  };

  const handleRemoveCartItem = (index: number) => {
    setCart((prev) => prev.filter((_, i) => i !== index));
  };

  const handleGoToTrack = (orderNumber: string, phone: string) => {
    setTrackPrefill({ orderNumber, phone });
    setView('track');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const totalCartCount = cart.reduce((acc, it) => acc + it.quantity, 0);

  return (
    <div className="min-h-screen flex flex-col bg-[#040308] text-[#ECEEF4]">
      <Navbar
        activeView={view}
        cartCount={totalCartCount}
        onNavigate={handleNavigate}
        onOpenCart={() => setCartOpen(true)}
        onOpenSearch={() => setSearchOpen(true)}
      />

      <main className="flex-1">
        {view === 'home' && (
          <HomeView
            products={products}
            loading={loadingProducts}
            connected={connected}
            connectionError={connectionError}
            categoryImages={categoryImages}
            onRetryConnection={loadCatalog}
            onShopCategory={handleShopCategory}
            onSelectProduct={handleSelectProduct}
            onOpenAdmin={() => handleNavigate('admin')}
          />
        )}

        {view === 'catalog' && (
          <CatalogView
            products={products}
            selectedCategory={selectedCategory}
            loading={loadingProducts}
            connected={connected}
            connectionError={connectionError}
            onCategoryChange={setSelectedCategory}
            onSelectProduct={handleSelectProduct}
            onRetryConnection={loadCatalog}
          />
        )}

        {view === 'product' && selectedProduct && (
          <ProductDetailView
            product={selectedProduct}
            onBack={() => handleNavigate('catalog')}
            onAddToCart={handleAddToCart}
          />
        )}

        {view === 'track' && (
          <OrderTrackingView
            key={`${trackPrefill.orderNumber}-${trackPrefill.phone}`}
            initialOrderNumber={trackPrefill.orderNumber}
            initialPhone={trackPrefill.phone}
          />
        )}

        {view === 'about' && (
          <AboutView
            onBack={() => handleNavigate('home')}
            onNavigate={(next) => handleNavigate(next)}
          />
        )}

        {view === 'contact' && (
          <ContactView
            onBack={() => handleNavigate('home')}
            onNavigate={(next) => handleNavigate(next)}
          />
        )}

        {view === 'faq' && (
          <FaqView
            onBack={() => handleNavigate('home')}
            onNavigate={(next) => handleNavigate(next)}
          />
        )}

        {view === 'privacy' && (
          <PrivacyPolicyView onBack={() => handleNavigate('home')} />
        )}

        {view === 'terms' && (
          <TermsView onBack={() => handleNavigate('home')} />
        )}

        {view === 'refund' && (
          <RefundPolicyView onBack={() => handleNavigate('home')} />
        )}

        {view === 'admin' && (
          <AdminDashboard
            onCatalogChanged={loadCatalog}
            categoryImages={categoryImages}
            onCategoryImagesChanged={setCategoryImages}
          />
        )}
      </main>

      <Footer onNavigate={handleNavigate} />

      <SearchOverlay
        open={searchOpen}
        products={products}
        onClose={() => setSearchOpen(false)}
        onSelectProduct={handleSelectProduct}
        onSelectCategory={handleShopCategory}
      />

      <CartDrawer
        open={cartOpen}
        items={cart}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemove={handleRemoveCartItem}
        onOrderCreated={() => setCart([])}
        onGoToTrack={handleGoToTrack}
      />
    </div>
  );
}
