import { ArrowLeft, ArrowRight, ShieldCheck } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext.tsx';

interface PrivacyPolicyViewProps {
  onBack: () => void;
}

interface PolicySection {
  title: string;
  body: string[];
  bullets?: string[];
}

const AR_SECTIONS: PolicySection[] = [
  {
    title: '1. البيانات التي يجمعها المتجر',
    body: [
      'عند تقديم طلب عبر متجر LEVEL UP STORE أو متابعة طلبك، نجمع فقط البيانات الأساسية اللازمة لإتمام الخدمة وتنفيذها بدقة:',
    ],
    bullets: [
      'الاسم الكامل للعميل.',
      'رقم الهاتف أو رقم واتساب المستخدم للتواصل وتأكيد الطلب.',
      'تفاصيل الطلب، وتشمل المنتجات المختارة، الكميات، الأسعار، طريقة التفعيل، وطريقة الدفع المفضلة.',
      'رقم الطلب الفريد وحالة الدفع والتفعيل والتسليم.',
      'معرّف حساب غير حساس (مثل البريد الإلكتروني أو اسم المستخدم) فقط عند اختيار العميل طريقة «إرسال حساب العميل لتفعيل الاشتراك».',
      'أي ملاحظة اختيارية يضيفها العميل لتسهيل تنفيذ الطلب.',
      'لا يطلب المتجر ولا يخزن كلمات مرور العملاء أو مفاتيح التفعيل داخل جداول المنتجات أو الطلبات.',
    ],
  },
  {
    title: '2. أسباب جمع البيانات واستخدامها',
    body: ['نستخدم البيانات المذكورة حصرياً للأغراض التالية:'],
    bullets: [
      'استلام طلبات الشراء ومعالجتها والتحقق من توفر المنتجات والأسعار.',
      'تنفيذ التفعيل أو تجهيز تسليم المنتج الرقمي بالطريقة التي اختارها العميل.',
      'التواصل مع العميل لتأكيد الطلب، أو تنسيق التفعيل، أو إبلاغه بحالة الدفع والتسليم.',
      'تمكين العميل من تتبع طلبه باستخدام رقم الطلب ورقم الهاتف المرتبط به.',
      'تقديم الدعم الفني ومعالجة أي استفسار أو طلب بعد البيع.',
    ],
  },
  {
    title: '3. كيفية حماية بيانات العملاء',
    body: [
      'يتبع متجر LEVEL UP STORE إجراءات عملية مناسبة لحماية بيانات العملاء أثناء إرسال الطلبات وإدارتها:',
    ],
    bullets: [
      'لا يتم تخزين كلمات مرور العملاء أو مفاتيح التفعيل كنص داخل قاعدة بيانات المنتجات أو الطلبات.',
      'تبقى مفاتيح الربط السرية الخاصة بالخادم (مثل مفتاح Appwrite السري) داخل الخادم فقط ولا تُعرض في الواجهة الأمامية للمتصفح.',
      'لا تُعرض بيانات الطلب في صفحة تتبع الطلبات إلا بعد مطابقة رقم الطلب ورقم الهاتف المرتبط به معاً.',
      'يُجهَّز مفتاح التفعيل أو تعليمات الاشتراك من لوحة الإدارة للإرسال المباشر لمرة واحدة فقط دون الاحتفاظ بالمفتاح داخل قاعدة البيانات.',
    ],
  },
  {
    title: '4. من يستطيع الوصول إلى بيانات الطلبات',
    body: [
      'يقتصر الاطلاع على بيانات الطلبات الكاملة داخل المتجر على حساب الإدارة الوحيد المصرّح له عبر لوحة الإدارة المحمية بتسجيل دخول وجلسة موقّعة.',
      'أما العميل، فلا يستطيع عرض إلا تفاصيل طلبه الخاص بعد التحقق من رقم الطلب ورقم الهاتف.',
    ],
  },
  {
    title: '5. مشاركة البيانات مع أطراف أخرى',
    body: [
      'لا نبيع بيانات العملاء ولا نؤجرها ولا نشاركها مع أي جهة لأغراض تسويقية.',
      'قد تتطلب عملية تشغيل المتجر وتنفيذ الطلب مرور البيانات الضرورية فقط عبر مزوّدي البنية التحتية والخدمات اللازمة للعمل، وهم:',
    ],
    bullets: [
      'منصة قاعدة البيانات السحابية Appwrite لحفظ بيانات المنتجات وسجلات الطلبات الأساسية.',
      'مزوّد استضافة الموقع الذي يتيح تشغيل المتجر ومعالجة الطلبات.',
      'قنوات التواصل والدفع التي يختارها العميل عند إتمام الطلب أو عند تواصل الإدارة معه لإرسال التعليمات أو رابط الدفع (مثل واتساب).',
    ],
  },
  {
    title: '6. مدة الاحتفاظ بالبيانات',
    body: [
      'نحتفظ ببيانات الطلبات الأساسية طالما كانت ضرورية لإتمام الطلب، وتمكين العميل من تتبعه، وتقديم الدعم الفني، والوفاء بأي متطلبات توثيق أو التزامات نظامية واجبة التطبيق.',
      'ولا نحتفظ بمفاتيح التفعيل أو كلمات المرور داخل جداول قاعدة البيانات في أي وقت.',
    ],
  },
  {
    title: '7. حقوق العميل',
    body: ['يحق لك التواصل مع إدارة المتجر في أي وقت لطلب:'],
    bullets: [
      'الاستعلام عن بيانات طلبك المسجلة لدى المتجر.',
      'تصحيح أي بيانات غير دقيقة (مثل الاسم أو رقم الهاتف).',
      'حذف بياناتك الشخصية عندما يكون ذلك ممكناً ولا يتعارض مع إتمام طلب قائم أو مع التزامات التوثيق والحفظ النظامية.',
    ],
  },
  {
    title: '8. التواصل بخصوص الخصوصية',
    body: [
      'لأي استفسار يتعلق بسياسة الخصوصية أو لطلب تصحيح أو حذف بياناتك، يمكنك التواصل مباشرة مع إدارة LEVEL UP STORE عبر قناة التواصل الرسمية المرتبطة بطلبك (رقم الهاتف أو واتساب المتجر)، مع إرفاق رقم الطلب لتسهيل التحقق من هويتك قبل تنفيذ أي طلب.',
      'قد نقوم بتحديث هذه السياسة عند الحاجة لتعكس أي تطوير في طريقة عمل المتجر، ويُعرض دائماً آخر إصدار متاح في هذه الصفحة.',
    ],
  },
];

const EN_SECTIONS: PolicySection[] = [
  {
    title: '1. Data We Collect',
    body: [
      'When you place or track an order at LEVEL UP STORE, we collect only the basic information required to process and fulfill your request:',
    ],
    bullets: [
      'Your full name.',
      'Your phone or WhatsApp number used for order confirmation and communication.',
      'Order details, including selected products, quantities, prices, fulfillment method, and preferred payment method.',
      'Your unique order number along with payment, activation, and delivery status.',
      'A non-sensitive account identifier (such as an email address or username) only when you choose "Send customer account for activation".',
      'Any optional note you provide to help complete your order.',
      'The store does not request or store customer passwords or activation keys inside the products or orders database tables.',
    ],
  },
  {
    title: '2. Why We Collect & Use Data',
    body: ['We use this information solely for the following purposes:'],
    bullets: [
      'Receiving, processing, and verifying orders, product availability, and pricing.',
      'Completing activation or digital delivery according to the method you selected.',
      'Contacting you to confirm the order, coordinate activation, or share payment and delivery updates.',
      'Allowing you to track your order using your unique order number and phone number.',
      'Providing customer support and handling post-purchase inquiries.',
    ],
  },
  {
    title: '3. How We Protect Customer Data',
    body: [
      'LEVEL UP STORE applies practical safeguards suited to how the store operates:',
    ],
    bullets: [
      'Customer passwords and activation keys are never saved in the products or orders database tables.',
      'Server-side secret credentials (such as the Appwrite API key) remain on the server and are never exposed to the browser frontend.',
      'Order tracking displays details only when both the order number and its matching phone number are provided.',
      'Activation keys or instructions prepared in the Admin panel are formatted for direct one-time handoff without storing the key in the database.',
    ],
  },
  {
    title: '4. Who Can Access Order Data',
    body: [
      'Full access to order records inside the store is restricted to the single authorized administrator account via the protected Admin panel.',
      'Customers can only view their own order status after verifying both the order number and matching phone number.',
    ],
  },
  {
    title: '5. Sharing Data With Third Parties',
    body: [
      'We do not sell, rent, or share customer data with third parties for marketing purposes.',
      'Operating the store and fulfilling orders may require passing only the necessary data through essential service providers:',
    ],
    bullets: [
      'Appwrite cloud database for storing product catalog entries and basic order records.',
      'The hosting provider that serves the storefront and processes requests.',
      'Communication or payment channels selected by you to complete the order or receive instructions (such as WhatsApp).',
    ],
  },
  {
    title: '6. Data Retention',
    body: [
      'We retain basic order records only as long as necessary to fulfill the order, support tracking and customer assistance, and meet any applicable documentation obligations.',
      'Activation keys and passwords are never retained inside the database tables at any time.',
    ],
  },
  {
    title: '7. Your Rights',
    body: ['You may contact the store administration at any time to request:'],
    bullets: [
      'Information about your recorded order data.',
      'Correction of inaccurate details (such as your name or phone number).',
      'Deletion of your personal data where feasible and where it does not conflict with completing an active order or required documentation.',
    ],
  },
  {
    title: '8. Contact Regarding Privacy',
    body: [
      'For any privacy question or to request correction or deletion of your data, please contact LEVEL UP STORE administration through the official phone or WhatsApp channel associated with your order and include your order number so we can verify your request.',
      'We may update this policy when needed to reflect changes in store operations. The latest version is always published on this page.',
    ],
  },
];

export function PrivacyPolicyView({ onBack }: PrivacyPolicyViewProps) {
  const { lang, isRtl } = useLanguage();
  const sections = lang === 'ar' ? AR_SECTIONS : EN_SECTIONS;

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      className="mx-auto w-full max-w-[920px] px-4 sm:px-6 lg:px-8 pt-[112px] pb-20"
    >
      <button
        type="button"
        onClick={onBack}
        className="mb-8 inline-flex items-center gap-2 text-[14px] font-medium text-[#B8BBCB] hover:text-white transition-colors cursor-pointer"
      >
        {isRtl ? <ArrowRight className="h-4 w-4" /> : <ArrowLeft className="h-4 w-4" />}
        <span>{isRtl ? 'العودة إلى المتجر' : 'Back to Store'}</span>
      </button>

      <div className="surface-obsidian rounded-3xl p-6 sm:p-10 lg:p-12">
        <div className="border-b border-white/[0.08] pb-7 mb-8">
          <p className="inline-flex items-center gap-2 text-[12px] font-medium text-[#C8CBD6] mb-3">
            <ShieldCheck className="h-4 w-4 text-[#7C3AED]" />
            <span>
              {isRtl ? 'LEVEL UP STORE · حماية بيانات العملاء' : 'LEVEL UP STORE · Customer Privacy'}
            </span>
          </p>
          <h1 className="titanium-gradient-text text-[30px] sm:text-[38px] font-extrabold leading-tight">
            {isRtl ? 'سياسة الخصوصية' : 'Privacy Policy'}
          </h1>
          <p className="mt-3 text-[14px] leading-[1.85] text-[#B8BBCB] max-w-[66ch]">
            {isRtl
              ? 'توضح هذه السياسة بكل شفافية كيف يجمع متجر LEVEL UP STORE بياناتك الأساسية عند تقديم الطلب، وكيف تُستخدم وتُحمى وفق طريقة عمل المتجر الفعلية.'
              : 'This policy clearly explains how LEVEL UP STORE collects, uses, and safeguards your essential order information based on how the store actually operates.'}
          </p>
        </div>

        <div className="space-y-8">
          {sections.map((section) => (
            <section
              key={section.title}
              className="border-b border-white/[0.06] pb-7 last:border-b-0 last:pb-0"
            >
              <h2 className="text-[19px] sm:text-[21px] font-bold text-white mb-3">
                {section.title}
              </h2>
              {section.body.map((para) => (
                <p
                  key={para.slice(0, 24)}
                  className="text-[14.5px] leading-[1.9] text-[#C8CBD6] mb-3 last:mb-0"
                >
                  {para}
                </p>
              ))}
              {section.bullets && (
                <ul className="mt-3 space-y-2 text-[14px] leading-[1.85] text-[#B8BBCB]">
                  {section.bullets.map((bullet) => (
                    <li key={bullet.slice(0, 24)} className="flex items-start gap-2.5">
                      <span
                        aria-hidden="true"
                        className="mt-2.5 h-1.5 w-1.5 rounded-full bg-[#7C3AED] shrink-0"
                      />
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
