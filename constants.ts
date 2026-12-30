import {
  Platform,
  UserRole,
  User,
  Campaign,
  DealStatus,
  AdType,
  ApiKeyItem,
  AppSettings,
  InfluencerProfile,
  Milestone
} from './types';
import { addDaysToNowISO } from './utils/jalali';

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
    case DealStatus.REVISION_REQUESTED:
      return 'bg-orange-50 text-orange-700 border-orange-200';
    case DealStatus.COMPLETED:
      return 'bg-teal-50 text-teal-700 border-teal-200';
    case DealStatus.DISPUTED:
      return 'bg-rose-50 text-rose-700 border-rose-200';
    default:
      return 'bg-slate-50 text-slate-600 border-slate-200';
  }
};

export type MilestonePresetId = 'single' | 'two_stage' | 'three_stage';

export const MILESTONE_PRESETS: {
  id: MilestonePresetId;
  label: string;
  desc: string;
  stages: { title: string; percentage: number }[];
}[] = [
  {
    id: 'single',
    label: 'پرداخت یکجا (۱۰۰٪)',
    desc: 'آزادسازی کامل پس از تایید نهایی محتوا',
    stages: [{ title: 'تحویل و انتشار نهایی', percentage: 100 }]
  },
  {
    id: 'two_stage',
    label: 'دومرحله‌ای (۳۰٪ / ۷۰٪)',
    desc: '۳۰٪ تایید سناریو + ۷۰٪ انتشار نهایی',
    stages: [
      { title: 'تحویل و تایید سناریو', percentage: 30 },
      { title: 'انتشار و تایید نهایی محتوا', percentage: 70 }
    ]
  },
  {
    id: 'three_stage',
    label: 'سه‌مرحله‌ای (۳۰٪ / ۴۰٪ / ۳۰۰٪)',
    desc: 'تایید سناریو، انتشار اولیه و نگهداری ۲۴ ساعته',
    stages: [
      { title: 'تایید سناریو و پیش‌نویس', percentage: 30 },
      { title: 'انتشار رسمی محتوا', percentage: 40 },
      { title: 'نگهداری و ارائه آمار نهایی', percentage: 30 }
    ]
  }
];

// Clean typo in label safely below:
MILESTONE_PRESETS[2].label = 'سه‌مرحله‌ای (۳۰٪ / ۴۰٪ / ۳۰٪)';

export function buildMilestones(presetId: MilestonePresetId, totalBudget: number): Milestone[] | undefined {
  if (presetId === 'single') return undefined;
  const preset = MILESTONE_PRESETS.find((p) => p.id === presetId);
  if (!preset) return undefined;
  let remaining = totalBudget;
  return preset.stages.map((stage, idx) => {
    const isLast = idx === preset.stages.length - 1;
    const amount = isLast ? Math.max(0, remaining) : Math.round((totalBudget * stage.percentage) / 100);
    remaining -= amount;
    return {
      id: `ms-${Date.now()}-${idx}`,
      title: stage.title,
      percentage: stage.percentage,
      amount,
      status: 'PENDING'
    };
  });
}

export const MOCK_INFLUENCERS: InfluencerProfile[] = [
  {
    id: 'u1',
    name: 'علی محمدی',
    avatar: 'https://picsum.photos/seed/u1/200',
    bio: 'تولیدکننده محتوا در حوزه تکنولوژی و لایف‌استایل. بررسی تخصصی گجت‌ها و آموزش ترفندهای موبایل.',
    isVerified: true,
    platformStats: [
      { platform: Platform.INSTAGRAM, followers: 85000, handle: '@ali_tech' },
      { platform: Platform.YOUTUBE, followers: 45000, handle: 'AliMohammadiTV' },
      { platform: Platform.TELEGRAM, followers: 20000, handle: '@ali_tech_channel' }
    ],
    niche: ['تکنولوژی', 'آموزشی'],
    averageRating: 4.8,
    reviewsCount: 24,
    baseRate: 28000000,
    responseTime: 'کمتر از ۲ ساعت',
    completedCampaigns: 31,
    engagementRate: 6.2
  },
  {
    id: 'inf-10',
    name: 'سارا رضایی',
    avatar: 'https://picsum.photos/seed/sara/200',
    bio: 'کارشناس زیبایی، روتین پوستی و تولید ریلزهای آموزشی با نرخ تعامل بالا.',
    isVerified: true,
    platformStats: [
      { platform: Platform.INSTAGRAM, followers: 140000, handle: '@sara_beauty' },
      { platform: Platform.TIKTOK, followers: 60000, handle: '@sarabeauty.ir' }
    ],
    niche: ['آرایشی', 'سرگرمی'],
    averageRating: 4.9,
    reviewsCount: 42,
    baseRate: 42000000,
    responseTime: 'کمتر از ۱ ساعت',
    completedCampaigns: 54,
    engagementRate: 7.4
  },
  {
    id: 'inf-11',
    name: 'مهدی کریمی',
    avatar: 'https://picsum.photos/seed/mehdi/200',
    bio: 'بررسی دوربین موبایل، تجهیزات تولید محتوا و آنباکسینگ حرفه‌ای برای برندهای دیجیتال.',
    isVerified: true,
    platformStats: [
      { platform: Platform.YOUTUBE, followers: 95000, handle: 'MehdiGear' },
      { platform: Platform.INSTAGRAM, followers: 72000, handle: '@mehdi_gear' }
    ],
    niche: ['تکنولوژی'],
    averageRating: 4.7,
    reviewsCount: 19,
    baseRate: 36000000,
    responseTime: 'کمتر از ۴ ساعت',
    completedCampaigns: 23,
    engagementRate: 5.8
  },
  {
    id: 'inf-12',
    name: 'نگار حسینی',
    avatar: 'https://picsum.photos/seed/negar/200',
    bio: 'مربی تغذیه ورزشی، مجری پادکست سلامت و تولیدکننده محتوای تمرین خانگی.',
    isVerified: false,
    platformStats: [
      { platform: Platform.YOUTUBE, followers: 32000, handle: 'NegarFit' },
      { platform: Platform.TELEGRAM, followers: 18000, handle: '@negar_fit' }
    ],
    niche: ['ورزشی', 'غذا'],
    averageRating: 4.6,
    reviewsCount: 12,
    baseRate: 18000000,
    responseTime: 'کمتر از ۶ ساعت',
    completedCampaigns: 15,
    engagementRate: 6.9
  },
  {
    id: 'inf-13',
    name: 'امیر نوری',
    avatar: 'https://picsum.photos/seed/amir/200',
    bio: 'فودبلاگر و منتقد رستوران با ویدیوهای کوتاه پربازدید در اینستاگرام و تیک‌تاک.',
    isVerified: false,
    platformStats: [
      { platform: Platform.INSTAGRAM, followers: 110000, handle: '@amir_tastes' },
      { platform: Platform.TIKTOK, followers: 85000, handle: '@amirtastes' }
    ],
    niche: ['غذا', 'سرگرمی'],
    averageRating: 4.5,
    reviewsCount: 16,
    baseRate: 25000000,
    responseTime: 'کمتر از ۳ ساعت',
    completedCampaigns: 20,
    engagementRate: 8.1
  }
];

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
    totalEarned: 15000000,
    transactions: [
      {
        id: 't1',
        type: 'ESCROW_LOCK',
        amount: 35000000,
        description: 'واریز به امانت برای کمپین Z-Phone',
        timestamp: '۱۴۰۵/۱۰/۱۲ - ۱۴:۳۰',
        status: 'SUCCESS'
      },
      {
        id: 't2',
        type: 'INCOME',
        amount: 15000000,
        description: 'آزادسازی وجه کمپین تِک‌نو',
        timestamp: '۱۴۰۵/۱۰/۰۵ - ۰۹:۱۵',
        status: 'SUCCESS'
      },
      {
        id: 't3',
        type: 'WITHDRAW',
        amount: 5000000,
        description: 'درخواست برداشت وجه از کیف پول',
        timestamp: '۱۴۰۵/۱۰/۱۵ - ۱۸:۰۰',
        status: 'PENDING'
      },
      {
        id: 't4',
        type: 'DEPOSIT',
        amount: 2000000,
        description: 'افزایش موجودی ناموفق (خطای بانکی)',
        timestamp: '۱۴۰۵/۱۰/۱۸ - ۱۱:۲۰',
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
    deadline: '۱۴۰۵/۱۱/۲۵',
    expirationDate: '۱۴۰۵/۱۲/۱۰',
    auctionEndsAt: addDaysToNowISO(3),
    status: DealStatus.OPEN,
    isAuction: true,
    niche: 'تکنولوژی',
    feePercent: 5,
    bids: [
      {
        id: 'bid-1',
        userId: 'inf-10',
        bidderName: 'سارا رضایی',
        bidderAvatar: 'https://picsum.photos/seed/sara/80',
        amount: 45000000,
        message: 'ریلز آنباکس با نورپردازی استودیویی و تدوین حرفه‌ای ظرف ۴ روز کاری.',
        timestamp: '۱۴۰۵/۱۰/۰۱ - ۱۱:۲۰',
        status: 'PENDING'
      },
      {
        id: 'bid-2',
        userId: 'inf-11',
        bidderName: 'مهدی کریمی',
        bidderAvatar: 'https://picsum.photos/seed/mehdi/80',
        amount: 48000000,
        message: 'مقایسه عملی دوربین Z-Phone در شب همراه با ۳ استوری پشتیبان.',
        timestamp: '۱۴۰۵/۱۰/۰۲ - ۱۶:۴۵',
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
    deadline: '۱۴۰۵/۱۱/۱۰',
    expirationDate: '۱۴۰۵/۱۱/۲۰',
    status: DealStatus.OPEN,
    isAuction: false,
    niche: 'آموزشی',
    feePercent: 5,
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
    deadline: '۱۴۰۵/۱۲/۰۵',
    expirationDate: '۱۴۰۵/۱۲/۲۰',
    status: DealStatus.ESCROW_LOCKED,
    influencerId: 'u1',
    finalPrice: 35000000,
    isAuction: true,
    niche: 'آرایشی',
    feePercent: 5,
    milestones: [
      { id: 'ms-c3-1', title: 'تحویل و تایید سناریو', percentage: 30, amount: 10500000, status: 'APPROVED' },
      { id: 'ms-c3-2', title: 'انتشار و تایید نهایی محتوا', percentage: 70, amount: 24500000, status: 'PENDING' }
    ],
    bids: [
      {
        id: 'bid-3',
        userId: 'u1',
        bidderName: 'علی محمدی',
        bidderAvatar: 'https://picsum.photos/seed/u1/80',
        amount: 35000000,
        message: 'اجرای بررسی کامل با لینک UTM اختصاصی و گزارش آمار پس از ۷۲ ساعت.',
        timestamp: '۱۴۰۵/۱۰/۰۱ - ۰۹:۰۰',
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
    deadline: '۱۴۰۵/۱۱/۲۸',
    expirationDate: '۱۴۰۵/۱۲/۱۰',
    status: DealStatus.OPEN,
    isAuction: false,
    niche: 'ورزشی',
    feePercent: 5,
    bids: []
  },
  {
    id: 'c5',
    brandId: 'b5',
    title: 'معرفی اپلیکیشن آموزش زبان هوشمند',
    description: 'تولید ریلز کوتاه معرفی ویژگی مکالمه تعاملی و کد تخفیف اشتراک سه‌ماهه.',
    budget: 24000000,
    platform: Platform.INSTAGRAM,
    adType: AdType.REELS,
    minFollowers: 20000,
    deadline: '۱۴۰۵/۱۰/۲۵',
    expirationDate: '۱۴۰۵/۱۱/۰۱',
    status: DealStatus.COMPLETED,
    influencerId: 'u1',
    finalPrice: 24000000,
    submissionLink: 'https://instagram.com/reel/adauction-demo',
    isAuction: false,
    niche: 'آموزشی',
    feePercent: 5,
    ratings: { completion: 5, quality: 5, feedback: 4 },
    reviewComment: 'بازخورد فوق‌العاده، نرخ کلیک از انتظار ما بالاتر بود.',
    metrics: {
      views: 128000,
      clicks: 4320,
      conversions: 215,
      revenue: 64500000,
      updatedAt: '۱۴۰۵/۱۰/۱۰'
    },
    bids: []
  }
];

export const DEFAULT_API_KEYS: ApiKeyItem[] = [
  {
    id: 'key-1',
    key: 'aa_live_4839201938bdf2819',
    label: 'تولید (Production)',
    date: '۱۴۰۵/۰۹/۱۵'
  }
];

export const DEFAULT_SETTINGS: AppSettings = {
  platformFeePercent: 5,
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
