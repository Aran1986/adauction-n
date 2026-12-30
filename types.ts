export enum UserRole {
  INFLUENCER = 'INFLUENCER',
  BRAND = 'BRAND',
  ADMIN = 'ADMIN'
}

export enum Platform {
  INSTAGRAM = 'اینستاگرام',
  YOUTUBE = 'یوتیوب',
  TIKTOK = 'تیک‌تاک',
  TELEGRAM = 'تلگرام',
  X = 'X (توییتر)',
  FACEBOOK = 'فیس‌بوک'
}

export enum AdType {
  POST = 'پست',
  STORY = 'استوری',
  REELS = 'ریلز',
  VIDEO = 'ویدئو تبلیغاتی',
  PODCAST = 'حمایت پادکست'
}

export enum DealStatus {
  OPEN = 'باز',
  NEGOTIATING = 'در حال مذاکره',
  ESCROW_LOCKED = 'امانت (در انتظار تحویل)',
  WORK_SUBMITTED = 'کار تحویل شد',
  REVISION_REQUESTED = 'نیاز به اصلاح',
  COMPLETED = 'تکمیل شده',
  DISPUTED = 'مورد اختلاف'
}

export interface Message {
  id: string;
  senderId: string;
  senderName?: string;
  senderRole?: UserRole;
  text: string;
  timestamp: string;
  isAi?: boolean;
}

export interface Chat {
  campaignId: string;
  messages: Message[];
}

export interface PlatformStat {
  platform: Platform;
  followers: number;
  handle: string;
}

export type TransactionType =
  | 'DEPOSIT'
  | 'WITHDRAW'
  | 'ESCROW_LOCK'
  | 'ESCROW_RELEASE'
  | 'ESCROW_REFUND'
  | 'PLATFORM_FEE'
  | 'INCOME';

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  description: string;
  timestamp: string;
  status: 'SUCCESS' | 'PENDING' | 'FAILED';
}

export interface Wallet {
  availableBalance: number;
  escrowBalance: number;
  totalEarned: number;
  transactions: Transaction[];
}

export interface RatingBreakdown {
  completion: number;
  quality: number;
  feedback: number;
}

export interface Review {
  id: string;
  brandName: string;
  brandAvatar: string;
  comment: string;
  rating: number;
  timestamp: string;
}

export interface User {
  id: string;
  name: string;
  role: UserRole;
  avatar: string;
  bio: string;
  isVerified: boolean;
  platformStats: PlatformStat[];
  followersCount?: number;
  niche: string[];
  averageRating: number;
  reviewsCount: number;
  ratingBreakdown: RatingBreakdown;
  recentReviews?: Review[];
  wallet: Wallet;
}

export interface InfluencerProfile {
  id: string;
  name: string;
  avatar: string;
  bio: string;
  isVerified: boolean;
  platformStats: PlatformStat[];
  niche: string[];
  averageRating: number;
  reviewsCount: number;
  baseRate: number;
  responseTime: string;
  completedCampaigns: number;
  engagementRate: number;
}

export interface Bid {
  id: string;
  userId: string;
  bidderName?: string;
  bidderAvatar?: string;
  amount: number;
  message: string;
  timestamp: string;
  status?: 'PENDING' | 'ACCEPTED' | 'REJECTED';
}

export interface DisputeInfo {
  reason: string;
  openedBy: UserRole;
  openedAt: string;
  resolution?: 'REFUND_BRAND' | 'RELEASE_INFLUENCER';
  resolvedAt?: string;
}

export interface Milestone {
  id: string;
  title: string;
  percentage: number;
  amount: number;
  status: 'PENDING' | 'SUBMITTED' | 'APPROVED';
  submissionLink?: string;
}

export interface AgreementSummary {
  title: string;
  deliverables: string[];
  agreedPrice: string;
  deadline: string;
  terms: string[];
  generatedAt: string;
}

export interface CampaignMetrics {
  views: number;
  clicks: number;
  conversions: number;
  revenue: number;
  updatedAt: string;
}

export interface Campaign {
  id: string;
  brandId: string;
  influencerId?: string;
  title: string;
  description: string;
  budget: number;
  platform: Platform;
  adType: AdType;
  minFollowers: number;
  deadline: string;
  expirationDate: string;
  auctionEndsAt?: string;
  status: DealStatus;
  isAuction: boolean;
  bids: Bid[];
  niche?: string;
  finalPrice?: number | null;
  submissionLink?: string | null;
  revisionNote?: string | null;
  revisionCount?: number;
  thumbnailUrl?: string;
  dispute?: DisputeInfo | null;
  ratings?: RatingBreakdown;
  reviewComment?: string;
  milestones?: Milestone[];
  agreementSummary?: AgreementSummary | null;
  metrics?: CampaignMetrics | null;
  utmUrl?: string;
  feePercent?: number;
  invitedInfluencerIds?: string[];
}

export type SortOption =
  | 'newest'
  | 'budget_desc'
  | 'budget_asc'
  | 'deadline'
  | 'bids_desc'
  | 'match_desc';

export interface FilterState {
  platforms: Platform[];
  adTypes: AdType[];
  minBudget: number | null;
  maxBudget: number | null;
  minFollowers: number | null;
  isAuction: boolean | null;
  niche: string | null;
  bookmarkedOnly?: boolean;
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  type: 'BID' | 'UPDATE' | 'SYSTEM';
  timestamp: string;
  read: boolean;
}

export interface ApiKeyItem {
  id: string;
  key: string;
  label: string;
  date: string;
}

export interface SettingItem {
  id: string;
  label: string;
  active: boolean;
  desc: string;
}

export interface ConnectedPlatform {
  platform: Platform;
  connected: boolean;
  handle: string;
}

export interface AppSettings {
  toggles: SettingItem[];
  connectedPlatforms: ConnectedPlatform[];
  platformFeePercent: number;
}
