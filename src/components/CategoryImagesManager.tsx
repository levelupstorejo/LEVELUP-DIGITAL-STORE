import { apiUrl } from '../api.ts';
import { useEffect, useRef, useState } from 'react';
import { Eye, Save, Upload, X } from 'lucide-react';
import type { StoreCategoryDef, StoreCategoryId } from '../types.ts';
import { STORE_CATEGORIES } from '../types.ts';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import { SafeImage } from './SafeImage.tsx';

interface CategoryImagesManagerProps {
  authFetch: (url: string, options?: RequestInit) => Promise<Response>;
  storageReady: boolean;
  categoryImages: Partial<Record<StoreCategoryId, string>>;
  onImagesChanged: (next: Partial<Record<StoreCategoryId, string>>) => void;
  onFeedback: (fb: { type: 'ok' | 'err'; text: string } | null) => void;
}

interface PendingFile {
  file: File;
  previewUrl: string;
}

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_SIZE_BYTES = 4 * 1024 * 1024;

export function CategoryImagesManager({
  authFetch,
  storageReady,
  categoryImages,
  onImagesChanged,
  onFeedback,
}: CategoryImagesManagerProps) {
  const { isRtl, t } = useLanguage();
  const textStart = isRtl ? 'text-right' : 'text-left';

  const [pendingFiles, setPendingFiles] = useState<
    Partial<Record<StoreCategoryId, PendingFile>>
  >({});
  const [savingId, setSavingId] = useState<StoreCategoryId | null>(null);
  const [previewCategory, setPreviewCategory] = useState<StoreCategoryDef | null>(null);

  const fileInputsRef = useRef<Partial<Record<StoreCategoryId, HTMLInputElement | null>>>({});
  const pendingRef = useRef(pendingFiles);
  pendingRef.current = pendingFiles;

  // Revoke any remaining local object URLs on unmount to avoid memory leaks.
  useEffect(() => {
    return () => {
      Object.values(pendingRef.current).forEach((entry) => {
        if (entry?.previewUrl) URL.revokeObjectURL(entry.previewUrl);
      });
    };
  }, []);

  const handleSelectFile = (categoryId: StoreCategoryId, file: File | undefined) => {
    if (!file) return;
    if (!ALLOWED_TYPES.includes(file.type)) {
      onFeedback({
        type: 'err',
        text: t(
          'صيغة الصورة غير مدعومة. يرجى اختيار JPG أو PNG أو WEBP.',
          'Unsupported image format. Please choose JPG, PNG, or WEBP.'
        ),
      });
      return;
    }
    if (file.size > MAX_SIZE_BYTES) {
      onFeedback({
        type: 'err',
        text: t(
          'حجم الصورة يتجاوز الحد المسموح (4 ميجابايت).',
          'Image size exceeds the 4 MB limit.'
        ),
      });
      return;
    }

    onFeedback(null);
    const nextPreviewUrl = URL.createObjectURL(file);
    setPendingFiles((prev) => {
      const existing = prev[categoryId];
      if (existing?.previewUrl) {
        URL.revokeObjectURL(existing.previewUrl);
      }
      return {
        ...prev,
        [categoryId]: { file, previewUrl: nextPreviewUrl },
      };
    });
  };

  const clearPendingFile = (categoryId: StoreCategoryId) => {
    setPendingFiles((prev) => {
      const existing = prev[categoryId];
      if (existing?.previewUrl) {
        URL.revokeObjectURL(existing.previewUrl);
      }
      const next = { ...prev };
      delete next[categoryId];
      return next;
    });
    const input = fileInputsRef.current[categoryId];
    if (input) input.value = '';
  };

  const handleSaveImage = async (cat: StoreCategoryDef) => {
    const pending = pendingFiles[cat.id];
    if (!pending || savingId) return;

    setSavingId(cat.id);
    onFeedback(null);
    try {
      const fd = new FormData();
      fd.append('image', pending.file);
      const res = await authFetch(
        `/api/admin/category-images/${encodeURIComponent(cat.id)}`,
        {
          method: 'POST',
          body: fd,
        }
      );
      const data = await res.json();
      if (!res.ok) {
        onFeedback({
          type: 'err',
          text:
            data?.error ||
            t('تعذر حفظ صورة القسم.', 'Failed to save category image.'),
        });
      } else if (data.images) {
        onImagesChanged(data.images);
        clearPendingFile(cat.id);
        onFeedback({
          type: 'ok',
          text: t(
            `تم تحديث صورة قسم "${cat.labelAr}" بنجاح وتظهر الآن في المتجر.`,
            `Updated "${cat.labelEn}" image successfully. It is now live on the storefront.`
          ),
        });
      }
    } catch {
      onFeedback({
        type: 'err',
        text: t(
          'حدث خطأ في الاتصال بالخادم أثناء رفع الصورة.',
          'Connection error while uploading image.'
        ),
      });
    } finally {
      setSavingId(null);
    }
  };

  const getDisplayedImage = (cat: StoreCategoryDef): { url: string; isPending: boolean } => {
    const pending = pendingFiles[cat.id];
    if (pending?.previewUrl) {
      return { url: pending.previewUrl, isPending: true };
    }
    return {
      url: categoryImages[cat.id] || cat.image,
      isPending: false,
    };
  };

  return (
    <div className="space-y-5">
      <div className="surface-obsidian rounded-2xl p-5 sm:p-6">
        <h2 className="text-[18px] font-bold text-white">
          {t('إدارة صور الأقسام', 'Category Images Management')}
        </h2>
        <p className="mt-1.5 text-[13px] leading-relaxed text-[#A7AAB8]">
          {t(
            'اختر صورة جديدة من هاتفك أو جهازك لأي قسم، ثم عاينها قبل الحفظ. لن تُحذف الصورة القديمة إلا بعد نجاح رفع الجديدة وحفظ رابطها.',
            'Choose a new image from your phone or computer for any category, preview it, and save. The old image is only removed after the new one is uploaded and saved.'
          )}
        </p>

        {!storageReady && (
          <div className="mt-4 rounded-xl border border-[#7C3AED]/35 bg-[#130D26]/85 p-3.5 text-[12px] leading-relaxed text-[#ECEEF4]">
            {t(
              'ملاحظة: Appwrite Storage غير متصل حالياً على الخادم. عند ضبط APPWRITE_API_KEY و APPWRITE_STORAGE_BUCKET_ID ستعمل عملية الرفع والحفظ مباشرة دون تعديل أي ملفات.',
              'Note: Appwrite Storage is not currently connected on the server. Once APPWRITE_API_KEY and APPWRITE_STORAGE_BUCKET_ID are set, uploads and saving work directly.'
            )}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {STORE_CATEGORIES.map((cat) => {
          const displayed = getDisplayedImage(cat);
          const isSaving = savingId === cat.id;
          const hasPending = displayed.isPending;

          return (
            <div
              key={cat.id}
              className="surface-obsidian rounded-2xl overflow-hidden flex flex-col justify-between"
            >
              <div>
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#05040B] border-b border-white/[0.08]">
                  <SafeImage
                    src={displayed.url}
                    alt={isRtl ? cat.labelAr : cat.labelEn}
                    fallbackTitle={isRtl ? cat.labelAr : cat.labelEn}
                    className="h-full w-full object-cover"
                  />
                  {hasPending && (
                    <div className="absolute top-3 inset-x-3 flex items-center justify-between gap-2">
                      <span className="rounded-md border border-[#38BDF8]/45 bg-[#040308]/85 px-2.5 py-1 text-[11px] font-semibold text-[#ECEEF4] backdrop-blur-sm">
                        {t('معاينة جديدة — غير محفوظة بعد', 'New preview — unsaved')}
                      </span>
                      <button
                        type="button"
                        onClick={() => clearPendingFile(cat.id)}
                        className="flex h-7 w-7 items-center justify-center rounded-md border border-white/20 bg-[#040308]/85 text-[#ECEEF4] hover:text-white cursor-pointer"
                        aria-label={t('إلغاء الصورة المختارة', 'Cancel selected image')}
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                <div className="p-4">
                  <p dir="ltr" className={`${textStart} font-mono text-[11px] text-[#8D90A1] mb-0.5`}>
                    {cat.labelEn}
                  </p>
                  <h3 className="text-[16px] font-bold text-white">
                    {isRtl ? cat.labelAr : cat.labelEn}
                  </h3>
                </div>
              </div>

              <div className="px-4 pb-4 space-y-2.5">
                <input
                  ref={(el) => {
                    fileInputsRef.current[cat.id] = el;
                  }}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => handleSelectFile(cat.id, e.target.files?.[0])}
                />

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() => fileInputsRef.current[cat.id]?.click()}
                    className="btn-titanium inline-flex h-10 items-center justify-center gap-1.5 rounded-xl px-3 text-[12px] font-semibold disabled:opacity-50 cursor-pointer"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    <span>{t('تغيير الصورة', 'Change Image')}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPreviewCategory(cat)}
                    className="btn-titanium inline-flex h-10 items-center justify-center gap-1.5 rounded-xl px-3 text-[12px] font-semibold cursor-pointer"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>{t('معاينة الصورة', 'Preview Image')}</span>
                  </button>
                </div>

                <button
                  type="button"
                  disabled={!hasPending || isSaving}
                  onClick={() => handleSaveImage(cat)}
                  className="btn-primary-lux inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl px-4 text-[13px] font-bold text-white disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                >
                  <Save className="h-4 w-4" />
                  <span>
                    {isSaving
                      ? t('جاري رفع وحفظ الصورة...', 'Uploading & saving...')
                      : t('حفظ التعديل', 'Save Change')}
                  </span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Preview Modal */}
      {previewCategory && (() => {
        const previewInfo = getDisplayedImage(previewCategory);
        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label={t('معاينة صورة القسم', 'Category image preview')}
          >
            <div
              className="absolute inset-0 bg-[#040308]/85 backdrop-blur-sm"
              onClick={() => setPreviewCategory(null)}
            />
            <div className="relative z-10 w-full max-w-[760px] surface-obsidian rounded-2xl overflow-hidden shadow-2xl">
              <div className="flex items-center justify-between gap-3 border-b border-white/[0.08] px-5 py-4">
                <div>
                  <h3 className="text-[16px] font-bold text-white">
                    {isRtl ? previewCategory.labelAr : previewCategory.labelEn}
                  </h3>
                  <p className="text-[12px] text-[#9A9DB0]">
                    {previewInfo.isPending
                      ? t('معاينة الصورة الجديدة قبل الحفظ', 'Preview of the new image before saving')
                      : t('الصورة الحالية الظاهرة في المتجر', 'Current live image on the storefront')}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewCategory(null)}
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-[#B8BBCB] hover:bg-white/[0.08] hover:text-white cursor-pointer"
                  aria-label={t('إغلاق المعاينة', 'Close preview')}
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="bg-[#05040B] p-4 sm:p-5">
                <div className="aspect-[16/10] w-full overflow-hidden rounded-xl border border-white/[0.08]">
                  <SafeImage
                    src={previewInfo.url}
                    alt={isRtl ? previewCategory.labelAr : previewCategory.labelEn}
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
