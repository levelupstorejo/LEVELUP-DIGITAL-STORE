import { Globe } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext.tsx';

/**
 * Compact, refined Arabic / English segmented language toggle placed inside
 * the Sidebar / Drawer. Switches direction (RTL <-> LTR) and persists choice.
 */
export function LanguageSwitcher() {
  const { lang, setLang } = useLanguage();

  return (
    <div
      className="flex items-center justify-between gap-2 rounded-xl border border-white/[0.08] bg-white/[0.025] px-3 py-2"
      aria-label={lang === 'ar' ? 'تغيير اللغة' : 'Language'}
    >
      <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#A7AAB8] shrink-0">
        <Globe className="h-3.5 w-3.5 text-[#8D90A1]" />
        <span>{lang === 'ar' ? 'اللغة' : 'Language'}</span>
      </span>

      <div className="inline-flex items-center gap-1 rounded-lg bg-[#05040B] p-0.5 border border-white/[0.06]">
        <button
          type="button"
          onClick={() => setLang('ar')}
          aria-pressed={lang === 'ar'}
          className={`h-7 rounded-md px-2.5 text-[12px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            lang === 'ar'
              ? 'bg-[#7C3AED] text-white'
              : 'text-[#A7AAB8] hover:text-white'
          }`}
        >
          عربي
        </button>
        <button
          type="button"
          onClick={() => setLang('en')}
          aria-pressed={lang === 'en'}
          className={`h-7 rounded-md px-2.5 text-[12px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            lang === 'en'
              ? 'bg-[#7C3AED] text-white'
              : 'text-[#A7AAB8] hover:text-white'
          }`}
        >
          English
        </button>
      </div>
    </div>
  );
}
