import { useState, type ReactNode } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  FileText,
  HelpCircle,
  Info,
  MessageCircle,
  PackageSearch,
  RefreshCcw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import type { AppView } from './Navbar.tsx';

interface InfoPageProps {
  onBack: () => void;
  onNavigate?: (view: AppView) => void;
}

interface TextSection {
  title: string;
  body: string[];
  bullets?: string[];
}

interface InfoShellProps {
  icon: ReactNode;
  eyebrow: string;
  title: string;
  intro: string;
  onBack: () => void;
  children: ReactNode;
}

function InfoShell({ icon, eyebrow, title, intro, onBack, children }: InfoShellProps) {
  const { isRtl } = useLanguage();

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
            <span className="text-[#7C3AED]">{icon}</span>
            <span>{eyebrow}</span>
          </p>
          <h1 className="titanium-gradient-text text-[30px] sm:text-[38px] font-extrabold leading-tight">
            {title}
          </h1>
          <p className="mt-3 text-[14.5px] leading-[1.85] text-[#B8BBCB] max-w-[68ch]">
            {intro}
          </p>
        </div>

        {children}
      </div>
    </div>
  );
}

function SectionList({ sections }: { sections: TextSection[] }) {
  return (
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
              key={para.slice(0, 28)}
              className="text-[14.5px] leading-[1.9] text-[#C8CBD6] mb-3 last:mb-0"
            >
              {para}
            </p>
          ))}
          {section.bullets && (
            <ul className="mt-3 space-y-2 text-[14px] leading-[1.85] text-[#B8BBCB]">
              {section.bullets.map((bullet) => (
                <li key={bullet.slice(0, 28)} className="flex items-start gap-2.5">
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
  );
}

/* -------------------------------------------------------------------------- */
/* 1. About Us — من نحن                                                       */
/* -------------------------------------------------------------------------- */
export function AboutView({ onBack, onNavigate }: InfoPageProps) {
  const { isRtl } = useLanguage();

  const sections: TextSection[] = isRtl
    ? [
        {
          title: 'هويتنا الرقمية',
          body: [
            'متجر LEVEL UP STORE هو متجر رقمي متخصص في توفير الألعاب والاشتراكات والبطاقات الرقمية الرسمية بسهولة ووضوح، وتجربة استخدام حديثة ومريحة تليق باللاعبين والمستخدمين الباحثين عن الموثوقية.',
            'نلتزم بتقديم منتجات رقمية رسمية وأصلية مخصصة لحساب العميل الشخصي.',
          ],
        },
        {
          title: 'الخدمات التي نوفرها',
          body: ['يضم المتجر مجموعة منتقاة من الأقسام الرقمية، منها:'],
          bullets: [
            'ألعاب Xbox الرقمية واشتراكات Game Pass الرسمية.',
            'عضوية Fortnite Crew وسكنات وحزم Fortnite الأصلية.',
            'عضويات PlayStation Plus بباقاتها الرسمية.',
            'البطاقات الرقمية الأصلية لمختلف المنصات والمتاجر.',
            'عالم الترفيه والاشتراكات الخاصة لأشهر منصات البث والموسيقى والإنتاجية مثل Netflix وDisney+ وShahid وSpotify وYouTube Premium وChatGPT Plus.',
          ],
        },
        {
          title: 'رسالتنا واهتمامنا بالعملاء',
          body: [
            'نسعى في LEVEL UP STORE إلى جعل تجربة شراء المنتجات الرقمية أكثر وضوحاً وأماناً، بدءاً من تصفح الكتالوج الفعلي للمنتجات المتوفرة، ومروراً باختيار طريقة التفعيل المناسبة لكل منتج، وحتى متابعة الطلب خطوة بخطوة.',
            'لا يطلب المتجر ولا يخزن كلمات مرور العملاء أو مفاتيح التفعيل داخل قاعدة البيانات، ويتم التنسيق مع العميل مباشرة عند الحاجة لتنفيذ التفعيل أو تسليم الطلب.',
          ],
        },
      ]
    : [
        {
          title: 'Who We Are',
          body: [
            'LEVEL UP STORE is a digital storefront specializing in official games, subscriptions, and digital gift cards — built around a refined, straightforward shopping experience for gamers and digital users who value clarity and trust.',
            'We are committed to official, original digital products dedicated to the customer’s personal account.',
          ],
        },
        {
          title: 'What We Offer',
          body: ['Our store brings together curated digital departments including:'],
          bullets: [
            'Xbox digital games and official Game Pass subscriptions.',
            'Fortnite Crew memberships, skins, and original bundles.',
            'Official PlayStation Plus membership tiers.',
            'Authorized digital top-up and gift cards.',
            'Entertainment & private subscriptions for leading streaming, music, and productivity platforms such as Netflix, Disney+, Shahid, Spotify, YouTube Premium, and ChatGPT Plus.',
          ],
        },
        {
          title: 'Our Mission & Commitment',
          body: [
            'Our mission is to make buying digital products clear, dependable, and smooth — from browsing our live product catalog and selecting the activation option that suits you, to tracking every order step by step.',
            'We never ask for or store customer passwords or activation keys inside our database, and any activation coordination happens directly with you during fulfillment.',
          ],
        },
      ];

  return (
    <InfoShell
      icon={<Info className="h-4 w-4" />}
      eyebrow={isRtl ? 'LEVEL UP STORE · عن المتجر' : 'LEVEL UP STORE · About'}
      title={isRtl ? 'من نحن' : 'About Us'}
      intro={
        isRtl
          ? 'وجهتك الرقمية للألعاب والاشتراكات والبطاقات الرسمية الخاصة 100% — بوضوح واهتمام حقيقي بتجربة كل عميل.'
          : 'Your destination for 100% private official games, subscriptions, and digital cards — built around clarity and customer care.'
      }
      onBack={onBack}
    >
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-9">
        <div className="rounded-2xl border border-white/[0.08] bg-[#0B0816]/80 p-5">
          <ShieldCheck className="h-5 w-5 text-[#7C3AED] mb-2.5" />
          <h3 className="text-[14px] font-bold text-white mb-1">
            {isRtl ? 'حسابات خاصة 100%' : '100% Private'}
          </h3>
          <p className="text-[12.5px] leading-relaxed text-[#9A9DB0]">
            {isRtl
              ? 'جميع المنتجات رسمية ومخصصة لحسابك الشخصي بكل أمان.'
              : 'All items are official and dedicated to your personal account only.'}
          </p>
        </div>
        <div className="rounded-2xl border border-white/[0.08] bg-[#0B0816]/80 p-5">
          <Sparkles className="h-5 w-5 text-[#38BDF8] mb-2.5" />
          <h3 className="text-[14px] font-bold text-white mb-1">
            {isRtl ? 'خيارات تفعيل مرنة' : 'Flexible Delivery'}
          </h3>
          <p className="text-[12.5px] leading-relaxed text-[#9A9DB0]">
            {isRtl
              ? 'اختر طريقة الاستلام أو التفعيل المتاحة لكل منتج بكل وضوح.'
              : 'Choose from the available activation options shown on each product.'}
          </p>
        </div>
        <div className="rounded-2xl border border-white/[0.08] bg-[#0B0816]/80 p-5">
          <PackageSearch className="h-5 w-5 text-[#C8CBD6] mb-2.5" />
          <h3 className="text-[14px] font-bold text-white mb-1">
            {isRtl ? 'متابعة مباشرة للطلب' : 'Order Tracking'}
          </h3>
          <p className="text-[12.5px] leading-relaxed text-[#9A9DB0]">
            {isRtl
              ? 'تحقق من حالة الدفع والتفعيل والتسليم برقم الطلب ورقم الهاتف.'
              : 'Check payment, activation, and delivery status with your order number.'}
          </p>
        </div>
      </div>

      <SectionList sections={sections} />

      {onNavigate && (
        <div className="mt-9 pt-7 border-t border-white/[0.08] flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => onNavigate('catalog')}
            className="btn-primary-lux inline-flex h-11 items-center gap-2 rounded-xl px-6 text-[14px] font-bold text-white cursor-pointer"
          >
            <span>{isRtl ? 'تصفح المنتجات' : 'Browse Products'}</span>
            {isRtl ? <ArrowLeft className="h-4 w-4" /> : <ArrowRight className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('contact')}
            className="btn-titanium inline-flex h-11 items-center gap-2 rounded-xl px-6 text-[14px] font-semibold cursor-pointer"
          >
            <span>{isRtl ? 'تواصل معنا' : 'Contact Us'}</span>
          </button>
        </div>
      )}
    </InfoShell>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. Terms & Conditions — الشروط والأحكام                                    */
/* -------------------------------------------------------------------------- */
export function TermsView({ onBack }: InfoPageProps) {
  const { isRtl } = useLanguage();

  const sections: TextSection[] = isRtl
    ? [
        {
          title: '1. استخدام الموقع',
          body: [
            'باستخدامك لمتجر LEVEL UP STORE وتصفح منتجاته أو تقديم طلب شراء، فإنك توافق على الالتزام بهذه الشروط والأحكام والعمل بها عند إتمام أي طلب.',
            'يُحظر استخدام المتجر لأي غرض غير مشروع أو محاولة إساءة استخدام نظام الطلبات أو إدخال بيانات غير صحيحة أو تخص الغير دون إذن.',
          ],
        },
        {
          title: '2. المنتجات والأسعار والتوفر',
          body: [
            'يتم عرض المنتجات والأسعار وحالة التوفر والخصومات كما هي مسجلة فعلياً لدى المتجر، وتظهر فقط خيارات التفعيل المفعّلة لكل منتج.',
            'في حال تغيّر توفر أحد المنتجات أو السعر قبل تأكيد الطلب، تحتفظ إدارة المتجر بحق التواصل مع العميل لتوضيح ذلك وتأكيد الاستمرار أو الإلغاء قبل التنفيذ.',
            'جميع المنتجات المعروضة رسمية ومخصصة للاستخدام الشخصي للعميل.',
          ],
        },
        {
          title: '3. تقديم الطلبات ومعالجتها',
          body: [
            'عند إرسال الطلب، يصدر للعميل رقم طلب فريد يُستخدم مع رقم الهاتف لمتابعة حالة الدفع والتفعيل والتسليم.',
            'تُعد طريقة الدفع المحددة في السلة (تحويل بنكي، رابط دفع إلكتروني، أو التنسيق عند تواصل الإدارة) طلباً للتنسيق وتأكيد الدفع قبل بدء التسليم أو التفعيل.',
          ],
        },
        {
          title: '4. التفعيل وتسليم المنتجات الرقمية',
          body: ['تتم عملية التسليم وفق الخيار الذي اختاره العميل من الخيارات المتاحة في صفحة المنتج:'],
          bullets: [
            'تفعيل مباشر على حساب العميل الشخصي باستخدام المعرّف غير الحساس (البريد الإلكتروني أو اسم المستخدم).',
            'طلب التفعيل بواسطة إدارة المتجر والتنسيق المباشر مع العميل بعد تأكيد الطلب.',
            'استلام مفتاح تفعيل رقمي رسمي ليستخدمه العميل بنفسه.',
          ],
        },
        {
          title: '5. مسؤوليات العميل',
          bullets: [
            'إدخال اسم صحيح ورقم هاتف أو واتساب فعّال لضمان وصول التحديثات والتنسيق السلس للطلب.',
            'عدم كتابة أي كلمة مرور أو بيانات بنكية حساسة داخل حقول الملاحظات أو معرّف الحساب في الموقع.',
            'الاحتفاظ برقم الطلب وعدم مشاركته مع أطراف غير موثوقة.',
            'التأكد من توافق المنتج والمنصة والمنطقة الجغرافية مع حسابه الشخصي قبل إتمام الطلب.',
          ],
          body: [],
        },
        {
          title: '6. مسؤوليات المتجر والتعديلات',
          body: [
            'يلتزم متجر LEVEL UP STORE بمعالجة الطلبات المؤكدة بوضوح، وتوفير تحديثات الحالة عبر صفحة تتبع الطلب، والتعامل مع بيانات الطلب وفق سياسة الخصوصية المعتمدة في المتجر.',
            'قد يتم تحديث هذه الشروط والأحكام عند الحاجة لتنظيم عمل المتجر بشكل أفضل، وتسري النسخة المنشورة حالياً على الطلبات المقدمة بعد تاريخ التحديث.',
          ],
        },
      ]
    : [
        {
          title: '1. Using the Website',
          body: [
            'By accessing LEVEL UP STORE, browsing products, or placing an order, you agree to these Terms and Conditions.',
            'You may not misuse the store, submit false information, or place orders using someone else’s contact or account details without permission.',
          ],
        },
        {
          title: '2. Products, Pricing & Availability',
          body: [
            'Products, pricing, discounts, and stock availability are displayed as recorded in the store database, alongside only the activation options enabled for each product.',
            'If availability or pricing changes before an order is confirmed, the store administration will contact you before fulfillment so you can confirm or cancel.',
            'All listed products are official and intended for personal use.',
          ],
        },
        {
          title: '3. Placing & Processing Orders',
          body: [
            'Each submitted order receives a unique order number used together with your phone number to track payment, activation, and delivery status.',
            'Selecting a payment method at checkout (bank transfer, payment link, or coordination with the store team) initiates payment confirmation prior to activation or delivery.',
          ],
        },
        {
          title: '4. Activation & Digital Delivery',
          body: ['Fulfillment follows the option you selected on the product page:'],
          bullets: [
            'Direct activation on your personal account using a non-sensitive identifier (email or username).',
            'Activation performed by the store team with direct coordination after confirmation.',
            'Delivery of an official digital activation key for you to redeem yourself.',
          ],
        },
        {
          title: '5. Customer Responsibilities',
          bullets: [
            'Provide an accurate name and active phone/WhatsApp number for order updates and coordination.',
            'Never enter passwords or sensitive payment credentials into the site’s account identifier or notes fields.',
            'Keep your order number safe and do not share it with untrusted parties.',
            'Verify platform, edition, and region compatibility for your personal account before ordering.',
          ],
          body: [],
        },
        {
          title: '6. Store Responsibilities & Updates',
          body: [
            'LEVEL UP STORE commits to processing confirmed orders transparently, updating status through the Order Tracking page, and handling order data in accordance with the published Privacy Policy.',
            'These terms may be updated as needed to reflect store operations. The version published on this page applies to orders placed after the update.',
          ],
        },
      ];

  return (
    <InfoShell
      icon={<FileText className="h-4 w-4" />}
      eyebrow={isRtl ? 'LEVEL UP STORE · السياسات' : 'LEVEL UP STORE · Policies'}
      title={isRtl ? 'الشروط والأحكام' : 'Terms & Conditions'}
      intro={
        isRtl
          ? 'تحدد هذه الصفحة الشروط المنظمة لاستخدام متجر LEVEL UP STORE وطلب المنتجات الرقمية وتنفيذها بما يحفظ وضوح التعامل للعميل والمتجر.'
          : 'These terms outline the rules governing the use of LEVEL UP STORE, purchasing digital products, and order fulfillment for both customers and the store.'
      }
      onBack={onBack}
    >
      <SectionList sections={sections} />
    </InfoShell>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. Refund & Return Policy — سياسة الاسترجاع والاسترداد                     */
/* -------------------------------------------------------------------------- */
export function RefundPolicyView({ onBack }: InfoPageProps) {
  const { isRtl } = useLanguage();

  const sections: TextSection[] = isRtl
    ? [
        {
          title: '1. طبيعة المنتجات الرقمية',
          body: [
            'جميع منتجات متجر LEVEL UP STORE هي منتجات واشتراكات وبطاقات رقمية يتم تفعيلها على حساب العميل الشخصي أو تسليمها كمفاتيح رقمية.',
            'نظراً لطبيعة المنتجات الرقمية، تخضع طلبات الإلغاء والاسترجاع والاسترداد لحالة تنفيذ الطلب وقت تقديم الطلب للإدارة.',
          ],
        },
        {
          title: '2. الإلغاء قبل التنفيذ أو التسليم',
          body: [
            'يمكن للعميل طلب إلغاء الطلب قبل بدء عملية التفعيل أو إرسال مفتاح التفعيل الرقمي.',
            'تراجع إدارة المتجر حالة الطلب أولاً للتأكد من عدم بدء التنفيذ أو التسليم، ثم يتم التنسيق مع العميل بشأن الإلغاء أو الاسترداد عند استحقاقه.',
          ],
        },
        {
          title: '3. الطلبات بعد التفعيل أو تسليم المفتاح',
          body: [
            'بمجرد تسليم مفتاح تفعيل رقمي أو إتمام تفعيل الاشتراك أو اللعبة على حساب العميل الشخصي، لا يكون المنتج قابلاً للإرجاع أو الاسترداد في الحالات المعتادة نظراً لتعذر استعادة الرمز أو إلغاء التفعيل الرقمي بعد استخدامه.',
            'يُستثنى من ذلك الحالات التي يثبت فيها وجود خلل في التنفيذ من طرف المتجر أو عدم مطابقة المنتج المسلّم للطلب، حيث يتم مراجعة الطلب بشكل عادل من قبل الإدارة.',
          ],
        },
        {
          title: '4. الحالات التي قد لا تشملها سياسة الاسترداد',
          bullets: [
            'إدخال العميل لمعرّف حساب أو بيانات غير صحيحة بعد إتمام التفعيل بناءً عليها.',
            'اختيار منتج غير متوافق مع منصة العميل أو منطقة حسابه عند وضوح تفاصيل المنتج قبل الشراء.',
            'تغيير الرأي بعد تسليم المفتاح الرقمي أو تفعيل الاشتراك بنجاح.',
          ],
          body: [],
        },
        {
          title: '5. آلية تقديم طلب الإلغاء أو الاسترداد',
          body: [
            'لتقديم طلب إلغاء أو مراجعة استرداد، يُرجى التواصل مع إدارة المتجر عبر وسيلة التواصل الرسمية المرتبطة بطلبك مع تزويد الإدارة برقم الطلب ورقم الهاتف ووصف واضح للمشكلة.',
            'تقوم الإدارة بدراسة كل حالة بشكل فردي والرد بالقرار المناسب وطريقة التسوية المعتمدة دون أي وعود تلقائية أو رسوم غير معلنة.',
          ],
        },
      ]
    : [
        {
          title: '1. Nature of Digital Products',
          body: [
            'All items sold at LEVEL UP STORE are digital games, subscriptions, or gift cards activated on a personal account or delivered as digital keys.',
            'Because digital goods cannot be physically returned once redeemed, cancellations and refund requests depend on the fulfillment stage of the order.',
          ],
        },
        {
          title: '2. Cancellation Before Fulfillment',
          body: [
            'You may request to cancel an order before activation starts or before a digital activation key is delivered.',
            'Store administration will first verify that fulfillment has not begun, then coordinate the cancellation or refund accordingly if eligible.',
          ],
        },
        {
          title: '3. After Activation or Key Delivery',
          body: [
            'Once a digital key has been delivered or a subscription/game has been activated on your personal account, the order is generally non-returnable and non-refundable because digital codes cannot be revoked after delivery.',
            'Exceptions may be reviewed when there is a verified fulfillment issue on the store’s side or when the delivered item does not match the confirmed order.',
          ],
        },
        {
          title: '4. Cases Typically Excluded',
          bullets: [
            'Incorrect account identifier details supplied by the customer once activation has been completed using those details.',
            'Purchasing an item that is incompatible with the customer’s platform or account region when product details were stated clearly.',
            'Change of mind after a digital key has been delivered or an activation has been completed successfully.',
          ],
          body: [],
        },
        {
          title: '5. How to Request a Review',
          body: [
            'To request cancellation or a refund review, please contact the store administration through the official communication channel linked to your order and include your order number, phone number, and a clear description of the issue.',
            'Each request is reviewed individually by store administration to determine the appropriate resolution.',
          ],
        },
      ];

  return (
    <InfoShell
      icon={<RefreshCcw className="h-4 w-4" />}
      eyebrow={isRtl ? 'LEVEL UP STORE · السياسات' : 'LEVEL UP STORE · Policies'}
      title={isRtl ? 'سياسة الاسترجاع والاسترداد' : 'Refund & Return Policy'}
      intro={
        isRtl
          ? 'سياسة واضحة وعادلة لشرح حالات إلغاء الطلبات الرقمية ومراجعة طلبات الاسترداد وفق حالة تنفيذ كل طلب.'
          : 'A clear, fair overview of cancellation and refund review rules for digital orders based on each order’s fulfillment status.'
      }
      onBack={onBack}
    >
      <SectionList sections={sections} />
    </InfoShell>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. FAQ — الأسئلة الشائعة                                                   */
/* -------------------------------------------------------------------------- */
export function FaqView({ onBack, onNavigate }: InfoPageProps) {
  const { isRtl } = useLanguage();
  const [openIndex, setOpenIndex] = useState<number>(0);

  const items = isRtl
    ? [
        {
          q: 'كيف أشتري منتجاً من متجر LEVEL UP STORE؟',
          a: 'تصفح الأقسام أو استخدم البحث أعلى الصفحة للعثور على المنتج، ثم افتح صفحة المنتج، اختر طريقة التفعيل المتاحة، أضفه إلى السلة، وأدخل الاسم ورقم الهاتف وطريقة الدفع المفضلة لإرسال الطلب واستلام رقم طلبك الفريد.',
        },
        {
          q: 'ما طرق الدفع المتاحة عند الطلب؟',
          a: 'يمكنك اختيار طريقة الدفع المفضلة أثناء إتمام الطلب من الخيارات الظاهرة في السلة: تحويل بنكي، أو رابط دفع إلكتروني / K-Net، أو التنسيق مباشرة عند تواصل الإدارة معك.',
        },
        {
          q: 'كيف يتم تفعيل واستلام المنتجات الرقمية؟',
          a: 'تعرض صفحة كل منتج خيارات التفعيل المفعّلة له فقط، وقد تشمل: التفعيل على حسابك الشخصي باستخدام المعرّف غير الحساس، أو التفعيل بواسطة إدارة المتجر بعد تأكيد الطلب، أو استلام مفتاح تفعيل رسمي تستخدمه بنفسك.',
        },
        {
          q: 'هل أحتاج إلى إدخال كلمة المرور الخاصة بي في الموقع؟',
          a: 'لا أبداً. لا تكتب كلمة المرور داخل أي حقل في الموقع. عند اختيار التفعيل على حسابك يُطلب البريد الإلكتروني أو اسم المستخدم فقط كمعرّف غير حساس، ولا يتم تخزين كلمات المرور أو مفاتيح التفعيل داخل قاعدة البيانات.',
        },
        {
          q: 'كيف أتابع حالة طلبي؟',
          a: 'انتقل إلى صفحة «تتبع الطلب» وأدخل رقم الطلب الفريد الذي حصلت عليه بعد إتمام الطلب مع رقم الهاتف المرتبط به لعرض حالة الدفع والتفعيل والتسليم وأي تحديث من الإدارة.',
        },
        {
          q: 'كيف أطلب إلغاء طلب أو استفسر عن مشكلة؟',
          a: 'يمكنك التواصل مع إدارة المتجر عبر وسيلة التواصل الرسمية المرتبطة بطلبك مع تزويدها برقم الطلب، وتتم مراجعة كل طلب وفق سياسة الاسترجاع والاسترداد وحالة التنفيذ الحالية.',
        },
      ]
    : [
        {
          q: 'How do I place an order at LEVEL UP STORE?',
          a: 'Browse the categories or use the header search to find your item, open the product page, choose an available activation option, add it to your cart, and submit your name, phone number, and preferred payment method to receive a unique order number.',
        },
        {
          q: 'Which payment methods are available?',
          a: 'At checkout you can choose your preferred payment option from those listed in the cart: bank transfer, payment link / K-Net, or coordinating directly with store administration.',
        },
        {
          q: 'How are digital products activated and delivered?',
          a: 'Each product page displays only the activation options enabled for that product, which may include: activation on your account using a non-sensitive identifier, store-managed activation after confirmation, or receiving a direct official activation key to redeem yourself.',
        },
        {
          q: 'Do I need to enter my password on the website?',
          a: 'Never. Do not enter your password anywhere on the site. If you choose account activation, only your email or username is requested as a non-sensitive identifier, and passwords or activation keys are never stored in the database.',
        },
        {
          q: 'How can I track my order?',
          a: 'Open the Order Tracking page and enter the unique order number you received after checkout along with the phone number used on the order to view payment, activation, delivery status, and any store updates.',
        },
        {
          q: 'How do I request a cancellation or get help with an order?',
          a: 'Reach out to store administration through the official communication channel linked to your order and include your order number. Every request is reviewed according to the Refund & Return Policy and the current fulfillment stage.',
        },
      ];

  return (
    <InfoShell
      icon={<HelpCircle className="h-4 w-4" />}
      eyebrow={isRtl ? 'LEVEL UP STORE · خدمة العملاء' : 'LEVEL UP STORE · Customer Care'}
      title={isRtl ? 'الأسئلة الشائعة' : 'Frequently Asked Questions'}
      intro={
        isRtl
          ? 'إجابات واضحة ومباشرة لأهم الأسئلة حول الشراء، الدفع، التفعيل، استلام المنتجات، ومتابعة الطلبات.'
          : 'Clear answers to the most common questions about ordering, payment, activation, delivery, and order tracking.'
      }
      onBack={onBack}
    >
      <div className="space-y-3">
        {items.map((item, idx) => {
          const isOpen = openIndex === idx;
          return (
            <div
              key={item.q}
              className={`rounded-2xl border transition-colors ${
                isOpen
                  ? 'border-[#7C3AED]/45 bg-[#130D26]/55'
                  : 'border-white/[0.08] bg-[#0B0816]/60 hover:border-white/[0.16]'
              }`}
            >
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenIndex(isOpen ? -1 : idx)}
                className={`flex w-full items-center justify-between gap-4 p-5 ${
                  isRtl ? 'text-right' : 'text-left'
                } cursor-pointer`}
              >
                <span className="text-[15.5px] font-bold text-white leading-snug">
                  {item.q}
                </span>
                <ChevronDown
                  className={`h-5 w-5 shrink-0 text-[#C8CBD6] transition-transform duration-200 ${
                    isOpen ? 'rotate-180 text-[#C4B5FD]' : ''
                  }`}
                />
              </button>
              {isOpen && (
                <div className="px-5 pb-5 pt-0">
                  <div className="border-t border-white/[0.06] pt-4 text-[14px] leading-[1.9] text-[#C8CBD6]">
                    {item.a}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {onNavigate && (
        <div className="mt-9 pt-7 border-t border-white/[0.08] flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => onNavigate('track')}
            className="btn-primary-lux inline-flex h-11 items-center gap-2 rounded-xl px-6 text-[14px] font-bold text-white cursor-pointer"
          >
            <PackageSearch className="h-4 w-4" />
            <span>{isRtl ? 'تتبع الطلب' : 'Track Order'}</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('contact')}
            className="btn-titanium inline-flex h-11 items-center gap-2 rounded-xl px-6 text-[14px] font-semibold cursor-pointer"
          >
            <span>{isRtl ? 'تواصل معنا' : 'Contact Us'}</span>
          </button>
        </div>
      )}
    </InfoShell>
  );
}

/* -------------------------------------------------------------------------- */
/* 5. Contact Us — تواصل معنا (strictly real channels, zero invented data)    */
/* -------------------------------------------------------------------------- */
export function ContactView({ onBack, onNavigate }: InfoPageProps) {
  const { isRtl } = useLanguage();

  return (
    <InfoShell
      icon={<MessageCircle className="h-4 w-4" />}
      eyebrow={isRtl ? 'LEVEL UP STORE · عن المتجر' : 'LEVEL UP STORE · Contact'}
      title={isRtl ? 'تواصل معنا' : 'Contact Us'}
      intro={
        isRtl
          ? 'نسعد بخدمتك ومتابعة استفساراتك وطلباتك عبر القنوات الرسمية المعتمدة فعلياً في المتجر.'
          : 'We are here to assist with your orders and inquiries through the official communication flow active in the store.'
      }
      onBack={onBack}
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="rounded-2xl border border-white/[0.08] bg-[#0B0816]/80 p-6 flex flex-col justify-between gap-5">
          <div>
            <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#C8CBD6]/16 bg-[#130D26] text-[#C4B5FD]">
              <MessageCircle className="h-5 w-5" />
            </div>
            <h2 className="text-[18px] font-bold text-white mb-2">
              {isRtl ? 'التواصل المرتبط بطلبك (الهاتف / واتساب)' : 'Order Communication (Phone / WhatsApp)'}
            </h2>
            <p className="text-[14px] leading-[1.85] text-[#B8BBCB]">
              {isRtl
                ? 'عند تقديم طلب جديد، يتواصل معك فريق LEVEL UP STORE مباشرة عبر رقم الهاتف أو واتساب الذي أدخلته في نموذج الطلب لتأكيد الدفع وتنسيق التفعيل أو التسليم.'
                : 'When you place an order, the LEVEL UP STORE team contacts you directly using the phone or WhatsApp number entered at checkout to confirm payment and coordinate activation or delivery.'}
            </p>
            <p className="mt-3 text-[13px] leading-relaxed text-[#8D90A1]">
              {isRtl
                ? 'ملاحظة: لا يتوفر حالياً رقم واتساب عام منشور في إعدادات المتجر، وبإمكان الإدارة إضافته هنا بمجرد اعتماده رسمياً.'
                : 'Note: No public store WhatsApp number is currently configured in the site settings. It can be added here once officially provided.'}
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-white/[0.08] bg-[#0B0816]/80 p-6 flex flex-col justify-between gap-5">
          <div>
            <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#38BDF8]/25 bg-[#130D26] text-[#38BDF8]">
              <PackageSearch className="h-5 w-5" />
            </div>
            <h2 className="text-[18px] font-bold text-white mb-2">
              {isRtl ? 'متابعة حالة الطلب وتحديثات الإدارة' : 'Order Status & Store Updates'}
            </h2>
            <p className="text-[14px] leading-[1.85] text-[#B8BBCB]">
              {isRtl
                ? 'استخدم رقم الطلب الفريد ورقم الهاتف المرتبط به في صفحة تتبع الطلب للاطلاع على آخر حالة للدفع والتفعيل والتسليم وأي ملاحظات أو تحديثات صادرة من إدارة المتجر.'
                : 'Use your unique order number and phone number on the Order Tracking page to view the latest payment, activation, and delivery status along with any updates from store administration.'}
            </p>
          </div>

          {onNavigate && (
            <button
              type="button"
              onClick={() => onNavigate('track')}
              className="btn-primary-lux inline-flex h-11 w-fit items-center gap-2 rounded-xl px-6 text-[14px] font-bold text-white cursor-pointer"
            >
              <PackageSearch className="h-4 w-4" />
              <span>{isRtl ? 'الانتقال إلى تتبع الطلب' : 'Go to Order Tracking'}</span>
            </button>
          )}
        </div>
      </div>

      <div className="mt-6 rounded-2xl border border-[#C8CBD6]/14 bg-[#0D0A1B]/75 p-5 flex items-start gap-3">
        <ShieldCheck className="h-5 w-5 shrink-0 text-[#7C3AED] mt-0.5" />
        <p className="text-[13.5px] leading-[1.85] text-[#C8CBD6]">
          {isRtl
            ? 'لخصوصيتك وأمانك: عند التواصل مع الإدارة بخصوص أي طلب، يُرجى إرفاق رقم الطلب فقط وعدم إرسال كلمات المرور أو البيانات السرية عبر نماذج الموقع.'
            : 'For your privacy and security: when contacting us about an order, share your order number only and never submit passwords or sensitive credentials through website forms.'}
        </p>
      </div>
    </InfoShell>
  );
}
