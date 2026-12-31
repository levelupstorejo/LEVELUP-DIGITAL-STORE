import {
  FileText,
  HelpCircle,
  Info,
  MessageCircle,
  PackageSearch,
  RefreshCcw,
  ShieldCheck,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import type { AppView } from './Navbar.tsx';
import { BrandLogo } from './BrandLogo.tsx';

interface FooterProps {
  onNavigate: (view: AppView, anchor?: string) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  const { isRtl } = useLanguage();

  const groups: Array<{
    title: string;
    links: Array<{ label: string; view: AppView; icon: React.ReactNode }>;
  }> = [
    {
      title: isRtl ? 'عن المتجر' : 'About',
      links: [
        {
          label: isRtl ? 'من نحن' : 'About Us',
          view: 'about',
          icon: <Info className="h-3.5 w-3.5 text-[#C4B5FD]/80" />,
        },
        {
          label: isRtl ? 'تواصل معنا' : 'Contact Us',
          view: 'contact',
          icon: <MessageCircle className="h-3.5 w-3.5 text-[#38BDF8]/80" />,
        },
      ],
    },
    {
      title: isRtl ? 'خدمة العملاء' : 'Customer Service',
      links: [
        {
          label: isRtl ? 'الأسئلة الشائعة' : 'FAQ',
          view: 'faq',
          icon: <HelpCircle className="h-3.5 w-3.5 text-[#C4B5FD]/80" />,
        },
        {
          label: isRtl ? 'تتبع الطلب' : 'Track Order',
          view: 'track',
          icon: <PackageSearch className="h-3.5 w-3.5 text-[#38BDF8]/80" />,
        },
      ],
    },
    {
      title: isRtl ? 'السياسات' : 'Policies',
      links: [
        {
          label: isRtl ? 'سياسة الخصوصية' : 'Privacy Policy',
          view: 'privacy',
          icon: <ShieldCheck className="h-3.5 w-3.5 text-[#C4B5FD]/80" />,
        },
        {
          label: isRtl ? 'الشروط والأحكام' : 'Terms & Conditions',
          view: 'terms',
          icon: <FileText className="h-3.5 w-3.5 text-[#C8CBD6]/75" />,
        },
        {
          label: isRtl ? 'سياسة الاسترجاع والاسترداد' : 'Refund & Return Policy',
          view: 'refund',
          icon: <RefreshCcw className="h-3.5 w-3.5 text-[#38BDF8]/80" />,
        },
      ],
    },
  ];

  return (
    <footer className="relative overflow-hidden border-t border-[#C8CBD6]/12 bg-[#030206]">
      {/* Restrained ambient space glow matching store identity */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 right-1/4 h-56 w-80 rounded-full bg-[#7C3AED]/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 left-12 h-48 w-64 rounded-full bg-[#38BDF8]/6 blur-3xl"
      />

      <div className="relative z-10 mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-10 pt-14 pb-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-8 items-start">
          {/* Brand Summary */}
          <div className="lg:col-span-4 space-y-4">
            <BrandLogo compact onClick={() => onNavigate('home')} />
            <p className="max-w-[38ch] text-[13.5px] leading-[1.85] text-[#9A9DB0]">
              {isRtl
                ? 'ألعاب واشتراكات رقمية وبطاقات أصلية لتجربة ألعاب وترفيه استثنائية.'
                : 'Official digital games, subscriptions, and gift cards for an exceptional gaming and entertainment experience.'}
            </p>
            <div className="flex flex-wrap items-center gap-4 text-[12px] text-[#7F8296] pt-1">
              <button
                type="button"
                onClick={() => onNavigate('catalog')}
                className="hover:text-[#ECEEF4] transition-colors cursor-pointer"
              >
                {isRtl ? 'جميع المنتجات' : 'All Products'}
              </button>
              <span aria-hidden="true" className="text-[#7C3AED]/70">·</span>
              <button
                type="button"
                onClick={() => onNavigate('admin')}
                className="hover:text-[#ECEEF4] transition-colors cursor-pointer"
              >
                {isRtl ? 'الإدارة' : 'Admin'}
              </button>
            </div>
          </div>

          {/* Organized Footer Navigation Groups */}
          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-3 gap-8">
            {groups.map((group) => (
              <div key={group.title} className="space-y-4">
                <h3 className="text-[13px] font-bold tracking-[0.02em] text-white">
                  {group.title}
                </h3>
                <ul className="space-y-2.5">
                  {group.links.map((link) => (
                    <li key={link.view}>
                      <button
                        type="button"
                        onClick={() => onNavigate(link.view)}
                        className={`group inline-flex items-center gap-2.5 text-[13.5px] text-[#A9ACBC] transition-colors hover:text-white cursor-pointer ${
                          isRtl ? 'text-right' : 'text-left'
                        }`}
                      >
                        <span className="flex h-6 w-6 items-center justify-center rounded-md border border-white/[0.06] bg-white/[0.02] transition-colors group-hover:border-[#7C3AED]/40 group-hover:bg-[#130D26]">
                          {link.icon}
                        </span>
                        <span>{link.label}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="metallic-hairline opacity-40 my-9" />

        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-[12px] text-[#8D90A1]">
          <p>
            {isRtl
              ? '© LEVEL UP STORE — جميع الحقوق محفوظة.'
              : '© LEVEL UP STORE — All rights reserved.'}
          </p>
          <p className="text-[#7A7D91] text-center sm:text-end">
            {isRtl
              ? 'لا يتم تخزين كلمات المرور أو مفاتيح التفعيل داخل قاعدة البيانات.'
              : 'Passwords and activation keys are never stored in the database.'}
          </p>
        </div>
      </div>
    </footer>
  );
}
