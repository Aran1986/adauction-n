import {
  Platform,
  UserRole,
  User,
  Campaign,
  DealStatus,
  AdType,
  ApiKeyItem,
  AppSettings
} from './types';

export const CATEGORIES = ['تکنولوژی', 'آرایشی', 'آموزشی', 'سرگرمی', 'غذا', 'ورزشی'];

export const getPlatformIcon = (p: Platform): string => {
  switch (p) {
    case Platform.INSTAGRAM: return '📸';
    case Platform.YOUTUBE: return '🎬';
    case Platform.TELEGRAM: return '✈️';
    case Platform.X: return '🐦';
    case Platform.TIKTOK: return '📱';
    case Platform.FACEBOOK: return '👥';
    default: return '📢';
  }
};

export const getRoleLabel = (role: UserRole): string => {
  switch (role) {
    case UserRole.BRAND: return 'برند (کارفرما)';
    case UserRole.INFLUENCER: return 'اینفلوئنسر';
    case UserRole.ADMIN: return 'مدیر حل اختلاف';
  }
};

export const getStatusBadgeStyle = (status: DealStatus): string => {
  switch (status) {
    case DealStatus.OPEN:
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case DealStatus.NEGOTIATING:
      return 'bg-blue-50 text-blue-700 border-blue-200';
    case DealStatus.ESCROW_LOCKED:
      return 'bg-amber-50 text-amber-700 border-amber-200';
    case DealStatus.WORK_SUBMITTED:
      return 'bg-indigo-50 text-indigo-700 border-indigo-200';
    case DealStatus.COMPLETED:
      return 'bg-teal-50 text-teal-700 border-teal-200';
    case DealStatus.DISPUTED:
      return 'bg-rose-50 text-rose-700 border-rose-200';
    default:
      return 'bg-slate-50 text-slate-600 border-slate-200';
  }
};

export const MOCK_USER: User = {
  id: 'u1',
  name: 'علی محمدی',
  role: UserRole.INFLUENCER,
  isVerified: true,
  avatar: 'https://picsum.photos/seed/u1/200',
  bio: 'تولیدکننده محتوا در حوزه تکنولوژی و لایف‌استایل. بررسی تخصصی گجت‌ها و آموزش ترفندهای موبایل.',
  followersCount: 150000,
  platformStats: [
    { platform: Platform.INSTAGRAM, followers: 85000, handle: '@ali_tech' },
    { platform: Platform.YOUTUBE, followers: 45000, handle: 'AliMohammadiTV' },
    { platform: Platform.TELEGRAM, followers: 20000, handle: '@ali_tech_channel' }
  ],
  niche: ['تکنولوژی', 'آموزشی'],
  averageRating: 4.8,
  reviewsCount: 24,
  ratingBreakdown: {
    completion: 4.9,
    quality: 4.7,
    feedback: 4.8
  },
  wallet: {
    availableBalance: 65000000,
    escrowBalance: 35000000,
    totalEarned: 150000000,
    transactions: [
      {
        id: 't1',
        type: 'ESCROW_LOCK',
        amount: 35000000,
        description: 'واریز به امانت برای کمپین Z-Phone',
        timestamp: '۱۴۰۴/۱۰/۱۲ - ۱۴:۳۰',
        status: 'SUCCESS'
      },
      {
        id: 't2',
        type: 'INCOME',
        amount: 15000000,
        description: 'آزادسازی وجه کمپین تِک‌نو',
        timestamp: '۱۴۰۴/۱۰/۰۵ - ۰۹:۱۵',
        status: 'SUCCESS'
      },
      {
        id: 't3',
        type: 'WITHDRAW',
        amount: 5000000,
        description: 'درخواست برداشت وجه از کیف پول',
        timestamp: '۱۴۰۴/۱۰/۱۵ - ۱۸:۰۰',
        status: 'PENDING'
      },
      {
        id: 't4',
        type: 'DEPOSIT',
        amount: 2000000,
        description: 'افزایش موجودی ناموفق (خطای بانکی)',
        timestamp: '۱۴۰۴/۱۰/۱۸ - ۱۱:۲۰',
        status: 'FAILED'
      }
    ]
  },
  recentReviews: [
    {
      id: 'rev1',
      brandName: 'دیجی‌شاپ',
      brandAvatar: 'https://picsum.photos/seed/brand1/80',
      comment: 'همکاری بسیار عالی بود. محتوا دقیقاً طبق بریف و در زمان مقرر تحویل داده شد.',
      rating: 5,
      timestamp: '۲ هفته پیش'
    }
  ]
};

export const MOCK_CAMPAIGNS: Campaign[] = [
  {
    id: 'c1',
    brandId: 'b1',
    title: 'کمپین معرفی گوشی هوشمند جدید Z-Phone',
    description: 'ما به دنبال ۳ اینفلوئنسر در حوزه تکنولوژی هستیم تا محصول جدید ما را آنباکس و ویژگی‌های دوربین و باتری آن را بررسی کنند.',
    budget: 50000000,
    platform: Platform.INSTAGRAM,
    adType: AdType.REELS,
    minFollowers: 50000,
    deadline: '۱۴۰۵/۰۲/۲۵',
    expirationDate: '۱۴۰۵/۰۳/۱۰',
    status: DealStatus.OPEN,
    isAuction: true,
    niche: 'تکنولوژی',
    bids: [
      {
        id: 'bid-1',
        userId: 'inf-10',
        bidderName: 'سارا رضایی',
        bidderAvatar: 'https://picsum.photos/seed/sara/80',
        amount: 45000000,
        message: 'ریلز آنباکس با نورپردازی استودیویی و تدوین حرفه‌ای ظرف ۴ روز کاری.',
        timestamp: '۱۴۰۵/۰۱/۱۲ - ۱۱:۲۰',
        status: 'PENDING'
      },
      {
        id: 'bid-2',
        userId: 'inf-11',
        bidderName: 'مهدی کریمی',
        bidderAvatar: 'https://picsum.photos/seed/mehdi/80',
        amount: 48000000,
        message: 'مقایسه عملی دوربین Z-Phone در شب همراه با ۳ استوری پشتیبان.',
        timestamp: '۱۴۰۵/۰۱/۱۳ - ۱۶:۴۵',
        status: 'PENDING'
      }
    ]
  },
  {
    id: 'c2',
    brandId: 'b2',
    title: 'تبلیغ دوره آموزشی ارز دیجیتال',
    description: 'نیاز به استوری‌های بازدیدی با نرخ کلیک بالا در پلتفرم تلگرام برای معرفی وبینار رایگان.',
    budget: 20000000,
    platform: Platform.TELEGRAM,
    adType: AdType.STORY,
    minFollowers: 10000,
    deadline: '۱۴۰۵/۰۲/۱۰',
    expirationDate: '۱۴۰۵/۰۲/۲۰',
    status: DealStatus.OPEN,
    isAuction: false,
    niche: 'آموزشی',
    bids: []
  },
  {
    id: 'c3',
    brandId: 'b3',
    title: 'بررسی تخصصی روتین مراقبت پوست تابستانه',
    description: 'تولید ویدئوی کوتاه یوتیوب برای معرفی سه محصول ضدآفتاب و آبرسان با کد تخفیف اختصاصی.',
    budget: 35000000,
    platform: Platform.YOUTUBE,
    adType: AdType.VIDEO,
    minFollowers: 25000,
    deadline: '۱۴۰۵/۰۳/۰۵',
    expirationDate: '۱۴۰۵/۰۳/۲۰',
    status: DealStatus.ESCROW_LOCKED,
    influencerId: 'u1',
    finalPrice: 35000000,
    isAuction: true,
    niche: 'آرایشی',
    bids: [
      {
        id: 'bid-3',
        userId: 'u1',
        bidderName: 'علی محمدی',
        bidderAvatar: 'https://picsum.photos/seed/u1/80',
        amount: 35000000,
        message: 'اجرای بررسی کامل با لینک UTM اختصاصی و گزارش آمار پس از ۷۲ ساعت.',
        timestamp: '۱۴۰۵/۰۱/۱۰ - ۰۹:۰۰',
        status: 'ACCEPTED'
      }
    ]
  },
  {
    id: 'c4',
    brandId: 'b4',
    title: 'حمایت از اپیزود تخصصی تغذیه ورزشی',
    description: 'معرفی مکمل پروتئین گیاهی در میانه اپیزود پادکست ورزشی همراه با کد تخفیف ویژه شنوندگان.',
    budget: 18000000,
    platform: Platform.YOUTUBE,
    adType: AdType.PODCAST,
    minFollowers: 10000,
    deadline: '۱۴۰۵/۰۱/۲۸',
    expirationDate: '۱۴۰۵/۰۲/۱۰',
    status: DealStatus.OPEN,
    isAuction: false,
    niche: 'ورزشی',
    bids: []
  }
];

export const DEFAULT_API_KEYS: ApiKeyItem[] = [
  {
    id: 'key-1',
    key: 'aa_live_4839201938bdf2819',
    label: 'تولید (Production)',
    date: '۱۴۰۴/۰۹/۱۵'
  }
];

export const DEFAULT_SETTINGS: AppSettings = {
  toggles: [
    {
      id: '2fa',
      label: 'احراز هویت دو مرحله‌ای (2FA)',
      active: true,
      desc: 'امنیت ورود به حساب را با تایید پیامکی افزایش دهید.'
    },
    {
      id: 'show_balance',
      label: 'نمایش موجودی در پیشخوان',
      active: true,
      desc: 'موجودی کیف پول را در بخش خلاصه آمار نمایش می‌دهد.'
    },
    {
      id: 'auto_approve',
      label: 'تایید خودکار پیشنهادات هم‌قیمت بودجه',
      active: false,
      desc: 'پیشنهاداتی که دقیقاً مطابق بودجه شما هستند فوراً تایید می‌شوند.'
    },
    {
      id: 'notif_email',
      label: 'دریافت اعلان‌ها از طریق ایمیل',
      active: true,
      desc: 'گزارش‌های روزانه و پیام‌های جدید به ایمیل شما ارسال شود.'
    }
  ],
  connectedPlatforms: [
    { platform: Platform.INSTAGRAM, connected: true, handle: '@ali_tech' },
    { platform: Platform.YOUTUBE, connected: false, handle: '' },
    { platform: Platform.TELEGRAM, connected: true, handle: '@ali_tech_channel' },
    { platform: Platform.TIKTOK, connected: false, handle: '' }
  ]
};
