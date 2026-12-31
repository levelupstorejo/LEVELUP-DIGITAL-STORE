import { useEffect, useState } from 'react';
import {
  Menu,
  Package,
  Search,
  Shield,
  ShoppingBag,
  X,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import { BrandLogo } from './BrandLogo.tsx';
import { LanguageSwitcher } from './LanguageSwitcher.tsx';

export type AppView =
  | 'home'
  | 'catalog'
  | 'product'
  | 'track'
  | 'about'
  | 'contact'
  | 'faq'
  | 'privacy'
  | 'terms'
  | 'refund'
  | 'admin';

interface NavbarProps {
  activeView: AppView;
  cartCount: number;
  onNavigate: (view: AppView, anchor?: string) => void;
  onOpenCart: () => void;
  onOpenSearch: () => void;
}

export function Navbar({
  activeView,
  cartCount,
  onNavigate,
  onOpenCart,
  onOpenSearch,
}: NavbarProps) {
  const { lang, isRtl } = useLanguage();
  const [scrolled, setScrolled] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const navItems: Array<{ label: string; view: AppView; anchor?: string }> = [
    { label: lang === 'ar' ? 'الرئيسية' : 'Home', view: 'home' },
    { label: lang === 'ar' ? 'الأقسام' : 'Categories', view: 'home', anchor: 'categories' },
    { label: lang === 'ar' ? 'العروض' : 'Offers', view: 'home', anchor: 'exclusive-offers' },
    { label: lang === 'ar' ? 'الأكثر مبيعاً' : 'Best Sellers', view: 'home', anchor: 'best-sellers' },
    { label: lang === 'ar' ? 'طلباتي' : 'My Orders', view: 'track' },
  ];

  const handleLink = (view: AppView, anchor?: string) => {
    setDrawerOpen(false);
    onNavigate(view, anchor);
  };

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-40 transition-all duration-300 ${
          scrolled
            ? 'border-b border-[#C8CBD6]/12 bg-[#06040D]/88 backdrop-blur-2xl shadow-[0_12px_40px_-24px_rgba(0,0,0,0.95)]'
            : 'border-b border-white/[0.04] bg-gradient-to-b from-[#040308]/90 via-[#040308]/50 to-transparent backdrop-blur-md'
        }`}
      >
        <div className="mx-auto flex h-[74px] max-w-[1400px] items-center justify-between gap-4 sm:gap-8 px-4 sm:px-6 lg:px-10">
          {/* Brand Logo — prominent, unmodified wordmark with soft orbit */}
          <div className="flex items-center shrink-0">
            <BrandLogo compact={false} onClick={() => handleLink('home')} />
          </div>

          {/* Desktop Navigation */}
          <nav
            className="hidden lg:flex items-center gap-7 text-[14px] font-medium text-[#B8BBCB]"
            aria-label={lang === 'ar' ? 'التنقل الرئيسي' : 'Main Navigation'}
          >
            {navItems.map((item) => {
              const isActive =
                item.anchor === undefined && activeView === item.view;
              return (
                <button
                  key={`${item.view}-${item.anchor || 'root'}`}
                  type="button"
                  onClick={() => handleLink(item.view, item.anchor)}
                  className={`relative py-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    isActive
                      ? 'text-white after:absolute after:inset-x-0 after:-bottom-0.5 after:h-[1.5px] after:bg-gradient-to-l after:from-[#C8CBD6] after:to-[#7C3AED]'
                      : 'hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Desktop Action Cluster */}
          <div className="hidden lg:flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onOpenSearch}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#C8CBD6]/14 bg-white/[0.03] px-3.5 text-[13px] text-[#C8CBD6] transition-colors hover:border-[#C8CBD6]/32 hover:bg-white/[0.07] hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
              aria-label={lang === 'ar' ? 'البحث في المتجر' : 'Search store'}
            >
              <Search className="h-4 w-4" />
              <span>{lang === 'ar' ? 'بحث' : 'Search'}</span>
            </button>

            <button
              type="button"
              onClick={() => handleLink('admin')}
              className={`inline-flex h-10 items-center gap-1.5 rounded-lg border px-3.5 text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeView === 'admin'
                  ? 'border-[#7C3AED]/70 bg-[#7C3AED]/18 text-white'
                  : 'border-[#C8CBD6]/12 bg-transparent text-[#B8BBCB] hover:border-[#C8CBD6]/28 hover:text-white'
              }`}
            >
              <Shield className="h-3.5 w-3.5" />
              <span>{lang === 'ar' ? 'الإدارة' : 'Admin'}</span>
            </button>

            <button
              type="button"
              onClick={onOpenCart}
              className="btn-primary-lux inline-flex h-10 items-center gap-2 rounded-lg px-4 text-[13px] font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShoppingBag className="h-4 w-4 shrink-0" />
              <span>{lang === 'ar' ? 'السلة' : 'Cart'}</span>
              <span className="font-mono tabular-nums text-[12px] text-[#ECEEF4]">
                ({cartCount})
              </span>
            </button>

            {/* Discreet Sidebar toggle on desktop so language switcher & full menu are reachable */}
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#C8CBD6]/12 text-[#C8CBD6] hover:border-[#C8CBD6]/30 hover:text-white transition-colors cursor-pointer"
              aria-label={lang === 'ar' ? 'فتح القائمة الجانبية' : 'Open menu'}
            >
              <Menu className="h-[18px] w-[18px]" />
            </button>
          </div>

          {/* Dedicated Mobile Action Controls */}
          <div className="flex lg:hidden items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onOpenSearch}
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.03] text-[#ECEEF4] hover:bg-white/[0.08] transition-colors cursor-pointer"
              aria-label={lang === 'ar' ? 'بحث' : 'Search'}
            >
              <Search className="h-[18px] w-[18px]" />
            </button>

            <button
              type="button"
              onClick={onOpenCart}
              className="relative flex h-11 items-center gap-1.5 rounded-xl bg-[#7C3AED] px-3 text-[13px] font-semibold text-white cursor-pointer"
              aria-label={lang === 'ar' ? 'سلة المشتريات' : 'Cart'}
            >
              <ShoppingBag className="h-[18px] w-[18px]" />
              <span className="font-mono text-[12px] tabular-nums">{cartCount}</span>
            </button>

            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/[0.1] bg-white/[0.03] text-[#ECEEF4] hover:bg-white/[0.08] transition-colors cursor-pointer"
              aria-label={lang === 'ar' ? 'فتح القائمة' : 'Open menu'}
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Side Drawer (Mobile & Desktop) containing Language Switcher */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50"
          role="dialog"
          aria-modal="true"
          aria-label={lang === 'ar' ? 'القائمة الجانبية' : 'Sidebar Menu'}
        >
          <div
            className="absolute inset-0 bg-[#040308]/80 backdrop-blur-sm"
            onClick={() => setDrawerOpen(false)}
          />
          <aside
            className={`absolute inset-y-0 flex w-[84%] max-w-[330px] flex-col bg-[#080614] p-6 shadow-2xl border-[#C8CBD6]/14 ${
              isRtl ? 'right-0 border-l' : 'left-0 border-r'
            }`}
          >
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-5">
              <BrandLogo compact onClick={() => handleLink('home')} />
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/[0.08] text-[#C8CBD6] hover:text-white cursor-pointer"
                aria-label={lang === 'ar' ? 'إغلاق القائمة' : 'Close menu'}
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav className="mt-6 flex flex-1 flex-col gap-1.5">
              {navItems.map((item) => (
                <button
                  key={`drawer-${item.view}-${item.anchor || 'root'}`}
                  type="button"
                  onClick={() => handleLink(item.view, item.anchor)}
                  className={`flex h-12 items-center justify-between rounded-xl px-4 text-[16px] font-medium text-[#DDE0EC] hover:bg-[#130D26] hover:text-white transition-colors cursor-pointer ${
                    isRtl ? 'text-right' : 'text-left'
                  }`}
                >
                  <span>{item.label}</span>
                </button>
              ))}
              <button
                type="button"
                onClick={() => handleLink('catalog')}
                className={`flex h-12 items-center justify-between rounded-xl px-4 text-[16px] font-medium text-[#DDE0EC] hover:bg-[#130D26] hover:text-white transition-colors cursor-pointer ${
                  isRtl ? 'text-right' : 'text-left'
                }`}
              >
                <span>{lang === 'ar' ? 'تصفح جميع المنتجات' : 'Browse All Products'}</span>
                <Package className="h-4 w-4 text-[#8D90A1]" />
              </button>
              <button
                type="button"
                onClick={() => handleLink('privacy')}
                className={`flex h-12 items-center justify-between rounded-xl px-4 text-[15px] font-medium text-[#B8BBCB] hover:bg-[#130D26] hover:text-white transition-colors cursor-pointer ${
                  isRtl ? 'text-right' : 'text-left'
                }`}
              >
                <span>{lang === 'ar' ? 'سياسة الخصوصية' : 'Privacy Policy'}</span>
              </button>
            </nav>

            <div className="border-t border-white/[0.08] pt-4 space-y-3">
              {/* Compact Language Switcher inside Sidebar */}
              <LanguageSwitcher />

              <button
                type="button"
                onClick={() => handleLink('admin')}
                className="btn-titanium flex h-11 w-full items-center justify-center gap-2 rounded-xl text-[14px] font-semibold cursor-pointer"
              >
                <Shield className="h-4 w-4" />
                <span>{lang === 'ar' ? 'بوابة الإدارة (ADMIN)' : 'Admin Portal'}</span>
              </button>
              <p className="text-center text-[11px] text-[#7D8094]">
                {lang === 'ar'
                  ? 'ألعاب واشتراكات رقمية وبطاقات أصلية'
                  : 'Official digital games, subscriptions & gift cards'}
              </p>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
