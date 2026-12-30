import React, { useState, useEffect, useMemo, useRef } from 'react';
import Layout from './components/Layout';
import Marketplace from './components/Marketplace';
import DeveloperPortal from './components/DeveloperPortal';
import Dashboard from './components/Dashboard';
import AnalyticsSection from './components/AnalyticsSection';
import MessagesCenter from './components/MessagesCenter';
import ProfileSection from './components/ProfileSection';
import WalletSection from './components/WalletSection';
import SettingsSection from './components/SettingsSection';
import NegotiationModal from './components/NegotiationModal';
import FilterModal from './components/FilterModal';
import CreateCampaignWizard from './components/CreateCampaignWizard';
import InfluencerDirectory from './components/InfluencerDirectory';
import AdminPanel from './components/AdminPanel';
import InvoiceModal from './components/InvoiceModal';
import {
  UserRole,
  Campaign,
  Platform,
  PlatformStat,
  AppNotification,
  FilterState,
  DealStatus,
  User,
  Transaction,
  Chat,
  Message,
  Bid,
  RatingBreakdown,
  ApiKeyItem,
  AppSettings,
  InfluencerProfile,
  SortOption,
  AgreementSummary,
  CampaignMetrics
} from './types';
import {
  MOCK_USER,
  MOCK_CAMPAIGNS,
  MOCK_INFLUENCERS,
  DEFAULT_API_KEYS,
  DEFAULT_SETTINGS,
  getPlatformIcon,
  getRoleLabel
} from './constants';
import { computeMatchScore } from './utils/matchScore';
import { getJalaliSortKey } from './utils/jalali';

const STORAGE_KEYS = {
  campaigns: 'adauction_v3_campaigns',
  user: 'adauction_v3_user',
  chats: 'adauction_v3_chats',
  notifications: 'adauction_v3_notifications',
  apiKeys: 'adauction_v3_api_keys',
  settings: 'adauction_v3_settings',
  bookmarks: 'adauction_v3_bookmarks',
  influencers: 'adauction_v3_influencers'
};

function safeReadStorage<T>(key: string, fallback: T): T {
  try {
    const saved = localStorage.getItem(key);
    return saved ? (JSON.parse(saved) as T) : fallback;
  } catch {
    return fallback;
  }
}

const EMPTY_FILTERS: FilterState = {
  platforms: [],
  adTypes: [],
  minBudget: null,
  maxBudget: null,
  minFollowers: null,
  isAuction: null,
  niche: null,
  bookmarkedOnly: false
};

const nowFa = () =>
  `${new Date().toLocaleDateString('fa-IR')} - ${new Date().toLocaleTimeString('fa-IR', {
    hour: '2-digit',
    minute: '2-digit'
  })}`;

const generateSecureKey = (): string => {
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `aa_test_${hex}`;
};

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState('marketplace');
  const [selectedCampaignId, setSelectedCampaignId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const [isCreateWizardOpen, setIsCreateWizardOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const [campaigns, setCampaigns] = useState<Campaign[]>(() =>
    safeReadStorage(STORAGE_KEYS.campaigns, MOCK_CAMPAIGNS)
  );
  const [currentUser, setCurrentUser] = useState<User>(() =>
    safeReadStorage(STORAGE_KEYS.user, MOCK_USER)
  );
  const [chats, setChats] = useState<Chat[]>(() =>
    safeReadStorage(STORAGE_KEYS.chats, [])
  );
  const [notifications, setNotifications] = useState<AppNotification[]>(() =>
    safeReadStorage(STORAGE_KEYS.notifications, [])
  );
  const [apiKeys, setApiKeys] = useState<ApiKeyItem[]>(() =>
    safeReadStorage(STORAGE_KEYS.apiKeys, DEFAULT_API_KEYS)
  );
  const [settings, setSettings] = useState<AppSettings>(() => {
    const saved = safeReadStorage<Partial<AppSettings>>(STORAGE_KEYS.settings, DEFAULT_SETTINGS);
    return {
      ...DEFAULT_SETTINGS,
      ...saved,
      platformFeePercent: typeof saved.platformFeePercent === 'number'
        ? saved.platformFeePercent
        : DEFAULT_SETTINGS.platformFeePercent
    };
  });
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>(() =>
    safeReadStorage(STORAGE_KEYS.bookmarks, [])
  );
  const [influencers, setInfluencers] = useState<InfluencerProfile[]>(() =>
    safeReadStorage(STORAGE_KEYS.influencers, MOCK_INFLUENCERS)
  );
  const [filters, setFilters] = useState<FilterState>(EMPTY_FILTERS);
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [invoiceCampaignId, setInvoiceCampaignId] = useState<string | null>(null);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEYS.campaigns, JSON.stringify(campaigns)); } catch { /* ignore quota */ }
  }, [campaigns]);
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(currentUser)); } catch { /* ignore quota */ }
  }, [currentUser]);
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEYS.chats, JSON.stringify(chats)); } catch { /* ignore quota */ }
  }, [chats]);
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEYS.notifications, JSON.stringify(notifications)); } catch { /* ignore quota */ }
  }, [notifications]);
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEYS.apiKeys, JSON.stringify(apiKeys)); } catch { /* ignore quota */ }
  }, [apiKeys]);
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings)); } catch { /* ignore quota */ }
  }, [settings]);
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEYS.bookmarks, JSON.stringify(bookmarkedIds)); } catch { /* ignore quota */ }
  }, [bookmarkedIds]);
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEYS.influencers, JSON.stringify(influencers)); } catch { /* ignore quota */ }
  }, [influencers]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const linkedCampaignId = params.get('campaign');
    if (linkedCampaignId && campaigns.some((c) => c.id === linkedCampaignId)) {
      setSelectedCampaignId(linkedCampaignId);
    }
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showToast = (message: string) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast(message);
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 3000);
  };

  const addNotification = (title: string, message: string, type: AppNotification['type']) => {
    setNotifications((prev) => [
      { id: `n-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, title, message, type, timestamp: nowFa(), read: false },
      ...prev.slice(0, 29)
    ]);
  };

  const applyWalletEscrowLock = (campaignTitle: string, amount: number): string | null => {
    if (amount <= 0) return 'مبلغ قرارداد باید بیشتر از صفر باشد.';
    if (currentUser.wallet.availableBalance < amount) {
      return `موجودی قابل برداشت کافی نیست (${currentUser.wallet.availableBalance.toLocaleString()} تومان). ابتدا کیف پول را شارژ کنید.`;
    }
    const tx: Transaction = {
      id: `t-${Date.now()}`,
      type: 'ESCROW_LOCK',
      amount,
      description: `مسدودسازی وجه در امانت: ${campaignTitle}`,
      timestamp: nowFa(),
      status: 'SUCCESS'
    };
    setCurrentUser((prev) => ({
      ...prev,
      wallet: {
        ...prev.wallet,
        availableBalance: prev.wallet.availableBalance - amount,
        escrowBalance: prev.wallet.escrowBalance + amount,
        transactions: [tx, ...prev.wallet.transactions]
      }
    }));
    addNotification('قفل وجه در امانت', `مبلغ ${amount.toLocaleString()} تومان برای «${campaignTitle}» قفل شد.`, 'SYSTEM');
    return null;
  };

  const updateCampaignStatus = (
    id: string,
    newStatus: DealStatus,
    additionalData: Partial<Campaign> & { ratings?: RatingBreakdown; comment?: string } = {}
  ): string | null => {
    const target = campaigns.find((c) => c.id === id);
    if (!target) return 'کمپین مورد نظر یافت نشد.';

    if (newStatus === DealStatus.ESCROW_LOCKED) {
      const amount = Number(additionalData.finalPrice || target.budget);
      const lockError = applyWalletEscrowLock(target.title, amount);
      if (lockError) return lockError;
    }

    const { ratings, comment, ...campaignFields } = additionalData;

    setCampaigns((prev) =>
      prev.map((c) =>
        c.id === id
          ? {
              ...c,
              status: newStatus,
              ...campaignFields,
              ...(ratings ? { ratings } : {}),
              ...(comment ? { reviewComment: comment } : {})
            }
          : c
      )
    );

    if (newStatus === DealStatus.WORK_SUBMITTED) {
      addNotification('تحویل محتوا', `لینک محتوای کمپین «${target.title}» ثبت شد.`, 'UPDATE');
    }

    if (newStatus === DealStatus.COMPLETED) {
      const amount = target.finalPrice || target.budget;
      const feePct = target.feePercent ?? settings.platformFeePercent;
      const feeAmount = Math.round((amount * feePct) / 100);
      const netAmount = amount - feeAmount;
      const avgNew = ratings
        ? Number(((ratings.quality + ratings.completion + ratings.feedback) / 3).toFixed(1))
        : 5;

      const releaseTx: Transaction = {
        id: `t-rel-${Date.now()}`,
        type: 'ESCROW_RELEASE',
        amount,
        description: `آزادسازی وجه قرارداد: ${target.title}`,
        timestamp: nowFa(),
        status: 'SUCCESS'
      };
      const feeTx: Transaction = {
        id: `t-fee-${Date.now() + 1}`,
        type: 'PLATFORM_FEE',
        amount: feeAmount,
        description: `کارمزد پلتفرم (${feePct}٪): ${target.title}`,
        timestamp: nowFa(),
        status: 'SUCCESS'
      };
      const incomeTx: Transaction = {
        id: `t-inc-${Date.now() + 2}`,
        type: 'INCOME',
        amount: netAmount,
        description: `تسویه خالص کمپین: ${target.title}`,
        timestamp: nowFa(),
        status: 'SUCCESS'
      };

      setCurrentUser((prev) => {
        const totalReviews = prev.reviewsCount;
        const nextReviewsCount = ratings ? totalReviews + 1 : totalReviews;
        const nextAvg = ratings
          ? Number(((prev.averageRating * totalReviews + avgNew) / nextReviewsCount).toFixed(1))
          : prev.averageRating;
        const nextBreakdown: RatingBreakdown = ratings
          ? {
              completion: Number(((prev.ratingBreakdown.completion * totalReviews + ratings.completion) / nextReviewsCount).toFixed(1)),
              quality: Number(((prev.ratingBreakdown.quality * totalReviews + ratings.quality) / nextReviewsCount).toFixed(1)),
              feedback: Number(((prev.ratingBreakdown.feedback * totalReviews + ratings.feedback) / nextReviewsCount).toFixed(1))
            }
          : prev.ratingBreakdown;
        const nextReviews = ratings && comment
          ? [
              {
                id: `rev-${Date.now()}`,
                brandName: prev.role === UserRole.BRAND ? prev.name : 'کارفرمای کمپین',
                brandAvatar: prev.avatar,
                comment,
                rating: Math.round(avgNew),
                timestamp: 'هم‌اکنون'
              },
              ...(prev.recentReviews || [])
            ]
          : prev.recentReviews;

        const nextEscrow = Math.max(0, prev.wallet.escrowBalance - amount);
        return {
          ...prev,
          averageRating: nextAvg,
          reviewsCount: nextReviewsCount,
          ratingBreakdown: nextBreakdown,
          recentReviews: nextReviews,
          wallet: {
            ...prev.wallet,
            escrowBalance: nextEscrow,
            availableBalance: prev.role === UserRole.INFLUENCER ? prev.wallet.availableBalance + netAmount : prev.wallet.availableBalance,
            totalEarned: prev.role === UserRole.INFLUENCER ? prev.wallet.totalEarned + netAmount : prev.wallet.totalEarned,
            transactions: prev.role === UserRole.INFLUENCER
              ? [incomeTx, ...(feeAmount > 0 ? [feeTx] : []), ...prev.wallet.transactions]
              : [releaseTx, ...prev.wallet.transactions]
          }
        };
      });

      addNotification('پایان پروژه', `قرارداد «${target.title}» با موفقیت تکمیل و تسویه شد.`, 'UPDATE');
    }

    return null;
  };

  const handleCancelEscrow = (campaignId: string) => {
    const target = campaigns.find((c) => c.id === campaignId);
    if (!target) return;
    const refundAmount = target.finalPrice || target.budget;

    setCampaigns((prev) =>
      prev.map((c) =>
        c.id === campaignId
          ? {
              ...c,
              status: DealStatus.OPEN,
              finalPrice: null,
              submissionLink: null,
              bids: c.bids.map((b) => (b.status === 'ACCEPTED' ? { ...b, status: 'PENDING' } : b))
            }
          : c
      )
    );

    const tx: Transaction = {
      id: `t-ref-${Date.now()}`,
      type: 'ESCROW_REFUND',
      amount: refundAmount,
      description: `عودت وجه لغو قرارداد: ${target.title}`,
      timestamp: nowFa(),
      status: 'SUCCESS'
    };

    setCurrentUser((prev) => ({
      ...prev,
      wallet: {
        ...prev.wallet,
        availableBalance: prev.wallet.availableBalance + refundAmount,
        escrowBalance: Math.max(0, prev.wallet.escrowBalance - refundAmount),
        transactions: [tx, ...prev.wallet.transactions]
      }
    }));

    addNotification('عودت وجه', `مبلغ ${refundAmount.toLocaleString()} تومان به کیف پول بازگردانده شد.`, 'SYSTEM');
  };

  const handlePlaceBid = (campaignId: string, amount: number, message: string): string | null => {
    if (!amount || amount <= 0) return 'مبلغ پیشنهادی باید بیشتر از صفر باشد.';
    if (!message.trim()) return 'لطفاً توضیح کوتاهی برای پیشنهاد خود بنویسید.';
    const target = campaigns.find((c) => c.id === campaignId);
    if (!target) return 'کمپین یافت نشد.';

    const alreadyAccepted = target.bids.some((b) => b.userId === currentUser.id && b.status === 'ACCEPTED');
    if (alreadyAccepted) {
      return 'پیشنهاد شما برای این کمپین قبلاً پذیرفته شده است.';
    }

    const autoApprove = settings.toggles.find((t) => t.id === 'auto_approve')?.active;
    const shouldAutoApprove = Boolean(autoApprove && !target.isAuction && amount === target.budget);

    const newBid: Bid = {
      id: `bid-${Date.now()}`,
      userId: currentUser.id,
      bidderName: currentUser.name,
      bidderAvatar: currentUser.avatar,
      amount,
      message: message.trim(),
      timestamp: nowFa(),
      status: shouldAutoApprove ? 'ACCEPTED' : 'PENDING'
    };

    setCampaigns((prev) =>
      prev.map((c) =>
        c.id === campaignId
          ? {
              ...c,
              status: shouldAutoApprove ? DealStatus.NEGOTIATING : c.status,
              finalPrice: shouldAutoApprove ? amount : c.finalPrice,
              influencerId: shouldAutoApprove ? currentUser.id : c.influencerId,
              bids: [newBid, ...c.bids]
            }
          : c
      )
    );

    addNotification(
      shouldAutoApprove ? 'پیشنهاد پذیرفته شد' : 'ثبت پیشنهاد جدید',
      shouldAutoApprove
        ? `پیشنهاد هم‌قیمت بودجه برای «${target.title}» خودکار تایید و به قراردادهای هوشمند منتقل شد.`
        : `پیشنهاد ${amount.toLocaleString()} تومانی برای «${target.title}» ثبت شد.`,
      'BID'
    );
    return null;
  };

  const handleAcceptBid = (campaignId: string, bid: Bid): string | null => {
    const target = campaigns.find((c) => c.id === campaignId);
    if (!target) return 'کمپین یافت نشد.';
    const lockError = applyWalletEscrowLock(target.title, bid.amount);
    if (lockError) return lockError;

    setCampaigns((prev) =>
      prev.map((c) =>
        c.id === campaignId
          ? {
              ...c,
              status: DealStatus.ESCROW_LOCKED,
              influencerId: bid.userId,
              finalPrice: bid.amount,
              bids: c.bids.map((b) => ({
                ...b,
                status: b.id === bid.id ? 'ACCEPTED' : 'REJECTED'
              }))
            }
          : c
      )
    );

    addNotification('پذیرش پیشنهاد', `پیشنهاد ${bid.bidderName || 'اینفلوئنسر'} پذیرفته و وارد مرحله امانت شد.`, 'UPDATE');
    return null;
  };

  const handleRejectBid = (campaignId: string, bidId: string) => {
    setCampaigns((prev) =>
      prev.map((c) =>
        c.id === campaignId
          ? {
              ...c,
              bids: c.bids.map((b) => (b.id === bidId ? { ...b, status: 'REJECTED' } : b))
            }
          : c
      )
    );
    showToast('پیشنهاد رد شد.');
  };

  const handleOpenDispute = (campaignId: string, reason: string) => {
    const target = campaigns.find((c) => c.id === campaignId);
    if (!target) return;
    setCampaigns((prev) =>
      prev.map((c) =>
        c.id === campaignId
          ? {
              ...c,
              status: DealStatus.DISPUTED,
              dispute: {
                reason,
                openedBy: currentUser.role,
                openedAt: nowFa()
              }
            }
          : c
      )
    );
    addNotification('ثبت اختلاف', `پرونده حل اختلاف برای «${target.title}» ایجاد شد.`, 'SYSTEM');
  };

  const handleResolveDispute = (campaignId: string, resolution: 'REFUND_BRAND' | 'RELEASE_INFLUENCER') => {
    const target = campaigns.find((c) => c.id === campaignId);
    if (!target) return;
    const amount = target.finalPrice || target.budget;

    if (resolution === 'REFUND_BRAND') {
      const tx: Transaction = {
        id: `t-dsp-ref-${Date.now()}`,
        type: 'ESCROW_REFUND',
        amount,
        description: `عودت وجه با رأی حل اختلاف: ${target.title}`,
        timestamp: nowFa(),
        status: 'SUCCESS'
      };
      setCurrentUser((prev) => ({
        ...prev,
        wallet: {
          ...prev.wallet,
          availableBalance: prev.wallet.availableBalance + amount,
          escrowBalance: Math.max(0, prev.wallet.escrowBalance - amount),
          transactions: [tx, ...prev.wallet.transactions]
        }
      }));
      setCampaigns((prev) =>
        prev.map((c) =>
          c.id === campaignId
            ? {
                ...c,
                status: DealStatus.OPEN,
                finalPrice: null,
                submissionLink: null,
                bids: c.bids.map((b) => (b.status === 'ACCEPTED' ? { ...b, status: 'PENDING' } : b)),
                dispute: c.dispute ? { ...c.dispute, resolution, resolvedAt: nowFa() } : null
              }
            : c
        )
      );
      addNotification('رأی داوری', `مبلغ کمپین «${target.title}» به برند بازگردانده شد.`, 'UPDATE');
    } else {
      const feePct = target.feePercent ?? settings.platformFeePercent;
      const feeAmount = Math.round((amount * feePct) / 100);
      const netAmount = amount - feeAmount;
      const feeTx: Transaction = {
        id: `t-dsp-fee-${Date.now()}`,
        type: 'PLATFORM_FEE',
        amount: feeAmount,
        description: `کارمزد پلتفرم (${feePct}٪) در رأی داوری: ${target.title}`,
        timestamp: nowFa(),
        status: 'SUCCESS'
      };
      const tx: Transaction = {
        id: `t-dsp-rel-${Date.now() + 1}`,
        type: 'INCOME',
        amount: netAmount,
        description: `آزادسازی خالص با رأی حل اختلاف: ${target.title}`,
        timestamp: nowFa(),
        status: 'SUCCESS'
      };
      setCurrentUser((prev) => ({
        ...prev,
        wallet: {
          ...prev.wallet,
          availableBalance: prev.wallet.availableBalance + netAmount,
          totalEarned: prev.wallet.totalEarned + netAmount,
          escrowBalance: Math.max(0, prev.wallet.escrowBalance - amount),
          transactions: [tx, ...(feeAmount > 0 ? [feeTx] : []), ...prev.wallet.transactions]
        }
      }));
      setCampaigns((prev) =>
        prev.map((c) =>
          c.id === campaignId
            ? {
                ...c,
                status: DealStatus.COMPLETED,
                dispute: c.dispute ? { ...c.dispute, resolution, resolvedAt: nowFa() } : null
              }
            : c
        )
      );
      addNotification('رأی داوری', `مبلغ خالص کمپین «${target.title}» (${netAmount.toLocaleString()} تومان) به اینفلوئنسر آزاد شد.`, 'UPDATE');
    }
  };

  const handleToggleBookmark = (campaignId: string) => {
    setBookmarkedIds((prev) => {
      const exists = prev.includes(campaignId);
      showToast(exists ? 'از نشان‌شده‌ها حذف شد.' : 'به نشان‌شده‌ها اضافه شد.');
      return exists ? prev.filter((id) => id !== campaignId) : [campaignId, ...prev];
    });
  };

  const handleToggleBookmarkedOnly = () => {
    setFilters((prev) => ({ ...prev, bookmarkedOnly: !prev.bookmarkedOnly }));
  };

  const handleInviteInfluencer = (influencer: InfluencerProfile, campaignId: string, note: string) => {
    const target = campaigns.find((c) => c.id === campaignId);
    if (!target) return;

    setCampaigns((prev) =>
      prev.map((c) =>
        c.id === campaignId
          ? {
              ...c,
              invitedInfluencerIds: Array.from(new Set([...(c.invitedInfluencerIds || []), influencer.id]))
            }
          : c
      )
    );

    const inviteMessage = `دعوت به همکاری برای ${influencer.name} در کمپین «${target.title}»${note.trim() ? `: ${note.trim()}` : ''}`;
    handleSendMessage(campaignId, inviteMessage);
    addNotification('دعوت مستقیم', `دعوت‌نامه همکاری برای «${influencer.name}» ارسال شد.`, 'UPDATE');
    showToast(`دعوت‌نامه برای ${influencer.name} ارسال شد.`);
  };

  const handleRequestRevision = (campaignId: string, note: string) => {
    const target = campaigns.find((c) => c.id === campaignId);
    if (!target) return;
    setCampaigns((prev) =>
      prev.map((c) =>
        c.id === campaignId
          ? {
              ...c,
              status: DealStatus.REVISION_REQUESTED,
              revisionNote: note,
              revisionCount: (c.revisionCount || 0) + 1
            }
          : c
      )
    );
    addNotification('درخواست اصلاح محتوا', `یادداشت اصلاح برای «${target.title}» ثبت شد.`, 'UPDATE');
    showToast('درخواست اصلاح محتوا ارسال شد.');
  };

  const handleMilestoneAction = (
    campaignId: string,
    milestoneId: string,
    action: 'SUBMIT' | 'APPROVE',
    link?: string
  ) => {
    const target = campaigns.find((c) => c.id === campaignId);
    if (!target || !target.milestones) return;

    const updatedMilestones = target.milestones.map((m) => {
      if (m.id !== milestoneId) return m;
      if (action === 'SUBMIT') {
        return { ...m, status: 'SUBMITTED' as const, submissionLink: link || m.submissionLink };
      }
      return { ...m, status: 'APPROVED' as const };
    });

    const allApproved = updatedMilestones.length > 0 && updatedMilestones.every((m) => m.status === 'APPROVED');

    setCampaigns((prev) =>
      prev.map((c) =>
        c.id === campaignId
          ? {
              ...c,
              milestones: updatedMilestones,
              status: allApproved ? DealStatus.COMPLETED : c.status
            }
          : c
      )
    );

    if (action === 'SUBMIT') {
      addNotification('تحویل مرحله', `لینک تحویل یک مرحله از «${target.title}» ثبت شد.`, 'UPDATE');
      showToast('مرحله با موفقیت تحویل داده شد.');
      return;
    }

    if (allApproved) {
      const amount = target.finalPrice || target.budget;
      const feePct = target.feePercent ?? settings.platformFeePercent;
      const feeAmount = Math.round((amount * feePct) / 100);
      const netAmount = amount - feeAmount;
      const releaseTx: Transaction = {
        id: `t-ms-rel-${Date.now()}`,
        type: 'ESCROW_RELEASE',
        amount,
        description: `تکمیل مراحل و آزادسازی وجه: ${target.title}`,
        timestamp: nowFa(),
        status: 'SUCCESS'
      };
      const feeTx: Transaction = {
        id: `t-ms-fee-${Date.now() + 1}`,
        type: 'PLATFORM_FEE',
        amount: feeAmount,
        description: `کارمزد پلتفرم (${feePct}٪): ${target.title}`,
        timestamp: nowFa(),
        status: 'SUCCESS'
      };
      const incomeTx: Transaction = {
        id: `t-ms-inc-${Date.now() + 2}`,
        type: 'INCOME',
        amount: netAmount,
        description: `تسویه خالص کمپین مرحله‌ای: ${target.title}`,
        timestamp: nowFa(),
        status: 'SUCCESS'
      };
      setCurrentUser((prev) => ({
        ...prev,
        wallet: {
          ...prev.wallet,
          escrowBalance: Math.max(0, prev.wallet.escrowBalance - amount),
          availableBalance: prev.role === UserRole.INFLUENCER ? prev.wallet.availableBalance + netAmount : prev.wallet.availableBalance,
          totalEarned: prev.role === UserRole.INFLUENCER ? prev.wallet.totalEarned + netAmount : prev.wallet.totalEarned,
          transactions: prev.role === UserRole.INFLUENCER
            ? [incomeTx, ...(feeAmount > 0 ? [feeTx] : []), ...prev.wallet.transactions]
            : [releaseTx, ...prev.wallet.transactions]
        }
      }));
      addNotification('پایان تمام مراحل', `همه مراحل «${target.title}» تایید و قرارداد تکمیل شد.`, 'UPDATE');
      showToast('تمام مراحل تایید شد و قرارداد تسویه گردید.');
    } else {
      addNotification('تایید مرحله', `یک مرحله از «${target.title}» تایید شد.`, 'UPDATE');
      showToast('مرحله مورد نظر تایید شد.');
    }
  };

  const handleSaveAgreement = (campaignId: string, summary: AgreementSummary) => {
    setCampaigns((prev) =>
      prev.map((c) => (c.id === campaignId ? { ...c, agreementSummary: summary } : c))
    );
    showToast('خلاصه توافق هوشمند ذخیره شد.');
  };

  const handleSaveMetrics = (campaignId: string, metrics: CampaignMetrics, utmUrl: string) => {
    setCampaigns((prev) =>
      prev.map((c) => (c.id === campaignId ? { ...c, metrics, utmUrl } : c))
    );
    showToast('آمار عملکرد و لینک UTM بروزرسانی شد.');
  };

  const handleToggleInfluencerVerification = (influencerId: string) => {
    setInfluencers((prev) =>
      prev.map((inf) => (inf.id === influencerId ? { ...inf, isVerified: !inf.isVerified } : inf))
    );
    if (influencerId === currentUser.id) {
      setCurrentUser((prev) => ({ ...prev, isVerified: !prev.isVerified }));
    }
    showToast('وضعیت تیک آبی بروزرسانی شد.');
  };

  const handleUpdateFeePercent = (fee: number) => {
    const safeFee = Math.max(0, Math.min(30, fee));
    setSettings((prev) => ({ ...prev, platformFeePercent: safeFee }));
    showToast(`کارمزد پلتفرم روی ${safeFee}٪ تنظیم شد.`);
  };

  const handleWalletAction = (type: 'DEPOSIT' | 'WITHDRAW', amount: number): string | null => {
    if (type === 'WITHDRAW' && amount > currentUser.wallet.availableBalance) {
      return 'موجودی قابل برداشت شما برای این مبلغ کافی نیست.';
    }
    const tx: Transaction = {
      id: `t-${Date.now()}`,
      type,
      amount,
      description: type === 'DEPOSIT' ? 'افزایش موجودی کیف پول (شبیه‌سازی)' : 'درخواست برداشت وجه از کیف پول',
      timestamp: nowFa(),
      status: type === 'DEPOSIT' ? 'SUCCESS' : 'PENDING'
    };
    setCurrentUser((prev) => ({
      ...prev,
      wallet: {
        ...prev.wallet,
        availableBalance: type === 'DEPOSIT' ? prev.wallet.availableBalance + amount : prev.wallet.availableBalance - amount,
        transactions: [tx, ...prev.wallet.transactions]
      }
    }));
    addNotification(
      type === 'DEPOSIT' ? 'واریز وجه' : 'ثبت برداشت',
      `تراکنش ${amount.toLocaleString()} تومانی ثبت شد.`,
      'SYSTEM'
    );
    return null;
  };

  const handleSendMessage = (campaignId: string, text: string) => {
    const newMessage: Message = {
      id: `m-${Date.now()}`,
      senderId: currentUser.id,
      senderName: currentUser.name,
      senderRole: currentUser.role,
      text,
      timestamp: new Date().toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' })
    };

    setChats((prev) => {
      const idx = prev.findIndex((c) => c.campaignId === campaignId);
      if (idx > -1) {
        const updated = [...prev];
        updated[idx] = { ...updated[idx], messages: [...updated[idx].messages, newMessage] };
        return updated;
      }
      return [...prev, { campaignId, messages: [newMessage] }];
    });
  };

  const handleRemoveFilter = (key: keyof FilterState, value?: string) => {
    setFilters((prev) => {
      const current = prev[key];
      if (Array.isArray(current)) {
        return { ...prev, [key]: value ? current.filter((item) => item !== value) : [] };
      }
      return { ...prev, [key]: null };
    });
  };

  const handleSaveProfile = (updates: {
    name: string;
    bio: string;
    niche: string[];
    platformStats: PlatformStat[];
  }) => {
    const totalFollowers = updates.platformStats.reduce((sum, s) => sum + s.followers, 0);
    setCurrentUser((prev) => ({
      ...prev,
      ...updates,
      followersCount: totalFollowers
    }));
    addNotification('بروزرسانی پروفایل', 'اطلاعات پروفایل شما ذخیره شد.', 'SYSTEM');
    showToast('پروفایل با موفقیت ذخیره شد.');
  };

  const handleToggleSetting = (id: string) => {
    setSettings((prev) => ({
      ...prev,
      toggles: prev.toggles.map((t) => (t.id === id ? { ...t, active: !t.active } : t))
    }));
  };

  const handleResolveWithdrawal = (transactionId: string, action: 'COMPLETE' | 'CANCEL') => {
    setCurrentUser((prev) => {
      const targetTx = prev.wallet.transactions.find((t) => t.id === transactionId);
      if (!targetTx || targetTx.type !== 'WITHDRAW' || targetTx.status !== 'PENDING') return prev;
      return {
        ...prev,
        wallet: {
          ...prev.wallet,
          availableBalance: action === 'CANCEL'
            ? prev.wallet.availableBalance + targetTx.amount
            : prev.wallet.availableBalance,
          transactions: prev.wallet.transactions.map((t) =>
            t.id === transactionId
              ? { ...t, status: action === 'COMPLETE' ? 'SUCCESS' : 'FAILED' }
              : t
          )
        }
      };
    });
    showToast(action === 'COMPLETE' ? 'برداشت به‌عنوان تسویه‌شده ثبت شد.' : 'برداشت لغو و مبلغ به کیف پول بازگشت.');
  };

  const handleTogglePlatform = (platform: Platform, handle?: string) => {
    setSettings((prev) => ({
      ...prev,
      connectedPlatforms: prev.connectedPlatforms.map((p) =>
        p.platform === platform
          ? { ...p, connected: !p.connected, handle: !p.connected ? (handle || p.handle) : '' }
          : p
      )
    }));
    showToast(`وضعیت اتصال ${platform} بروزرسانی شد.`);
  };

  const handleResetDemoData = () => {
    Object.values(STORAGE_KEYS).forEach((k) => {
      try { localStorage.removeItem(k); } catch { /* ignore */ }
    });
    setCampaigns(MOCK_CAMPAIGNS);
    setCurrentUser(MOCK_USER);
    setChats([]);
    setNotifications([]);
    setApiKeys(DEFAULT_API_KEYS);
    setSettings(DEFAULT_SETTINGS);
    setBookmarkedIds([]);
    setInfluencers(MOCK_INFLUENCERS);
    setFilters(EMPTY_FILTERS);
    setSortBy('newest');
    setSearchQuery('');
    setSelectedCampaignId(null);
    setInvoiceCampaignId(null);
    showToast('داده‌های دمو به حالت اولیه بازنشانی شد.');
  };

  const applyFilters = (list: Campaign[]) =>
    list.filter((c) => {
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch = !q || c.title.toLowerCase().includes(q) || c.description.toLowerCase().includes(q);
      const matchesPlatform = filters.platforms.length === 0 || filters.platforms.includes(c.platform);
      const matchesAdType = filters.adTypes.length === 0 || filters.adTypes.includes(c.adType);
      const matchesBudget =
        (filters.minBudget === null || c.budget >= filters.minBudget) &&
        (filters.maxBudget === null || c.budget <= filters.maxBudget);
      const matchesFollowers = filters.minFollowers === null || c.minFollowers >= filters.minFollowers;
      const matchesAuction = filters.isAuction === null || c.isAuction === filters.isAuction;
      const matchesNiche = filters.niche === null || c.niche === filters.niche;
      const matchesBookmark = !filters.bookmarkedOnly || bookmarkedIds.includes(c.id);
      return (
        matchesSearch &&
        matchesPlatform &&
        matchesAdType &&
        matchesBudget &&
        matchesFollowers &&
        matchesAuction &&
        matchesNiche &&
        matchesBookmark
      );
    });

  const sortCampaigns = (list: Campaign[]) => {
    const copy = [...list];
    switch (sortBy) {
      case 'budget_desc':
        return copy.sort((a, b) => (b.finalPrice || b.budget) - (a.finalPrice || a.budget));
      case 'budget_asc':
        return copy.sort((a, b) => (a.finalPrice || a.budget) - (b.finalPrice || b.budget));
      case 'deadline':
        return copy.sort((a, b) => getJalaliSortKey(a.deadline) - getJalaliSortKey(b.deadline));
      case 'bids_desc':
        return copy.sort((a, b) => b.bids.length - a.bids.length);
      case 'match_desc':
        return copy.sort((a, b) => computeMatchScore(b, currentUser).score - computeMatchScore(a, currentUser).score);
      case 'newest':
      default:
        return copy;
    }
  };

  const getMatchResult = (campaign: Campaign) => computeMatchScore(campaign, currentUser);

  const filteredMarketplace = useMemo(
    () => sortCampaigns(applyFilters(campaigns.filter((c) => c.status === DealStatus.OPEN))),
    [campaigns, filters, searchQuery, bookmarkedIds, sortBy, currentUser]
  );

  const filteredMyDeals = useMemo(
    () => sortCampaigns(applyFilters(campaigns.filter((c) => c.status !== DealStatus.OPEN))),
    [campaigns, filters, searchQuery, bookmarkedIds, sortBy, currentUser]
  );

  const selectedCampaign = useMemo(
    () => (selectedCampaignId ? campaigns.find((c) => c.id === selectedCampaignId) ?? null : null),
    [campaigns, selectedCampaignId]
  );

  const invoiceCampaign = useMemo(
    () => (invoiceCampaignId ? campaigns.find((c) => c.id === invoiceCampaignId) ?? null : null),
    [campaigns, invoiceCampaignId]
  );

  const currentChat = selectedCampaign
    ? chats.find((c) => c.campaignId === selectedCampaign.id)
    : undefined;

  const showBalance = settings.toggles.find((t) => t.id === 'show_balance')?.active ?? true;
  const activeDealsCount = campaigns.filter((c) => c.status !== DealStatus.OPEN).length;
  const chatsCount = chats.filter((c) => c.messages.length > 0).length;
  const pendingAdminCount =
    campaigns.filter((c) => c.status === DealStatus.DISPUTED).length +
    currentUser.wallet.transactions.filter((t) => t.type === 'WITHDRAW' && t.status === 'PENDING').length;

  return (
    <Layout
      activeTab={activeTab}
      setActiveTab={setActiveTab}
      currentUser={currentUser}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      notifications={notifications}
      onMarkRead={(id) =>
        setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)))
      }
      onMarkAllRead={() =>
        setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
      }
      onClearNotifications={() => setNotifications([])}
      onCreateCampaign={() => setIsCreateWizardOpen(true)}
      activeDealsCount={activeDealsCount}
      chatsCount={chatsCount}
      influencersCount={influencers.length}
      pendingAdminCount={pendingAdminCount}
    >
      {toast && (
        <div className="fixed bottom-6 left-6 z-[90] bg-slate-900 text-white px-5 py-3 rounded-2xl shadow-2xl text-xs font-bold border border-white/10">
          {toast}
        </div>
      )}

      {activeTab === 'dashboard' && (
        <Dashboard
          user={currentUser}
          campaigns={campaigns}
          showBalance={showBalance}
          onNavigate={setActiveTab}
        />
      )}

      {activeTab === 'marketplace' && (
        <Marketplace
          title="اکتشاف فرصت‌های همکاری"
          campaigns={filteredMarketplace}
          filters={filters}
          sortBy={sortBy}
          onSortChange={setSortBy}
          bookmarkedIds={bookmarkedIds}
          onToggleBookmark={handleToggleBookmark}
          onToggleBookmarkedOnly={handleToggleBookmarkedOnly}
          getMatchResult={getMatchResult}
          onOpenFilters={() => setIsFilterModalOpen(true)}
          onRemoveFilter={handleRemoveFilter}
          onClearAllFilters={() => setFilters(EMPTY_FILTERS)}
          onViewDetails={(c) => setSelectedCampaignId(c.id)}
          onNotify={showToast}
          getPlatformIcon={getPlatformIcon}
        />
      )}

      {activeTab === 'influencers' && (
        <InfluencerDirectory
          influencers={influencers}
          campaigns={campaigns}
          onInvite={handleInviteInfluencer}
        />
      )}

      {activeTab === 'my-deals' && (
        <Marketplace
          title="قراردادهای هوشمند و در جریان"
          emptyMessage="هنوز قراردادی در جریان یا مطابق فیلتر انتخابی ندارید."
          campaigns={filteredMyDeals}
          filters={filters}
          sortBy={sortBy}
          onSortChange={setSortBy}
          bookmarkedIds={bookmarkedIds}
          onToggleBookmark={handleToggleBookmark}
          onToggleBookmarkedOnly={handleToggleBookmarkedOnly}
          getMatchResult={getMatchResult}
          onOpenFilters={() => setIsFilterModalOpen(true)}
          onRemoveFilter={handleRemoveFilter}
          onClearAllFilters={() => setFilters(EMPTY_FILTERS)}
          onViewDetails={(c) => setSelectedCampaignId(c.id)}
          onNotify={showToast}
          getPlatformIcon={getPlatformIcon}
        />
      )}

      {activeTab === 'messages' && (
        <MessagesCenter
          campaigns={campaigns}
          chats={chats}
          currentUser={currentUser}
          onSendMessage={handleSendMessage}
          onOpenCampaign={(campaignId) => setSelectedCampaignId(campaignId)}
        />
      )}

      {activeTab === 'analytics' && (
        <AnalyticsSection campaigns={campaigns} chats={chats} user={currentUser} />
      )}

      {activeTab === 'api-dev' && (
        <DeveloperPortal
          apiKeys={apiKeys}
          onGenerateKey={(label) => {
            const newKey: ApiKeyItem = {
              id: `key-${Date.now()}`,
              key: generateSecureKey(),
              label,
              date: nowFa()
            };
            setApiKeys((prev) => [newKey, ...prev]);
            addNotification('سیستم توسعه‌دهنده', `کلید API «${label}» صادر شد.`, 'SYSTEM');
            showToast('کلید API جدید ایجاد شد.');
          }}
          onDeleteKey={(id) => {
            setApiKeys((prev) => prev.filter((k) => k.id !== id));
            showToast('کلید API حذف شد.');
          }}
          onNotify={showToast}
        />
      )}

      {activeTab === 'profile' && (
        <ProfileSection user={currentUser} onSaveProfile={handleSaveProfile} />
      )}

      {activeTab === 'wallet' && (
        <WalletSection
          wallet={currentUser.wallet}
          onWalletAction={handleWalletAction}
          onResolveWithdrawal={handleResolveWithdrawal}
        />
      )}

      {activeTab === 'settings' && (
        <SettingsSection
          currentUser={currentUser}
          settings={settings}
          onUpdateRole={(newRole) => {
            setCurrentUser((prev) => ({ ...prev, role: newRole }));
            addNotification('تغییر نقش کاربری', `نقش شما به «${getRoleLabel(newRole)}» تغییر یافت.`, 'SYSTEM');
            showToast(`نقش به ${getRoleLabel(newRole)} تغییر یافت.`);
          }}
          onToggleSetting={handleToggleSetting}
          onTogglePlatform={handleTogglePlatform}
          onSaveSettings={() => {
            addNotification('تنظیمات', 'پیکربندی سیستم ذخیره شد.', 'SYSTEM');
            showToast('تنظیمات با موفقیت ذخیره شد.');
          }}
          onResetDemoData={handleResetDemoData}
        />
      )}

      {activeTab === 'admin-panel' && (
        <AdminPanel
          currentRole={currentUser.role}
          onSwitchToAdmin={() => {
            setCurrentUser((prev) => ({ ...prev, role: UserRole.ADMIN }));
            addNotification('تغییر نقش کاربری', 'نقش شما به «مدیر حل اختلاف» تغییر یافت.', 'SYSTEM');
            showToast('نقش به مدیر حل اختلاف تغییر یافت.');
          }}
          campaigns={campaigns}
          transactions={currentUser.wallet.transactions}
          influencers={influencers}
          platformFeePercent={settings.platformFeePercent}
          onUpdateFeePercent={handleUpdateFeePercent}
          onResolveDispute={handleResolveDispute}
          onResolveWithdrawal={handleResolveWithdrawal}
          onToggleInfluencerVerification={handleToggleInfluencerVerification}
          onOpenCampaign={(campaignId) => setSelectedCampaignId(campaignId)}
        />
      )}

      {selectedCampaign && (
        <NegotiationModal
          key={selectedCampaign.id}
          campaign={selectedCampaign}
          userRole={currentUser.role}
          userNiche={currentUser.niche.join(', ')}
          userId={currentUser.id}
          availableBalance={currentUser.wallet.availableBalance}
          platformFeePercent={settings.platformFeePercent}
          onClose={() => setSelectedCampaignId(null)}
          onUpdateStatus={updateCampaignStatus}
          onPlaceBid={handlePlaceBid}
          onAcceptBid={handleAcceptBid}
          onRejectBid={handleRejectBid}
          onCancelEscrow={handleCancelEscrow}
          onRequestRevision={handleRequestRevision}
          onMilestoneAction={handleMilestoneAction}
          onSaveAgreement={handleSaveAgreement}
          onSaveMetrics={handleSaveMetrics}
          onOpenInvoice={(campaignId) => setInvoiceCampaignId(campaignId)}
          onOpenDispute={handleOpenDispute}
          onResolveDispute={handleResolveDispute}
          chatData={currentChat}
          onSendMessage={handleSendMessage}
        />
      )}

      {invoiceCampaign && (
        <InvoiceModal
          campaign={invoiceCampaign}
          currentUser={currentUser}
          platformFeePercent={settings.platformFeePercent}
          onClose={() => setInvoiceCampaignId(null)}
        />
      )}

      {isFilterModalOpen && (
        <FilterModal
          currentFilters={filters}
          onApply={setFilters}
          onClose={() => setIsFilterModalOpen(false)}
        />
      )}

      {isCreateWizardOpen && (
        <CreateCampaignWizard
          brandId={currentUser.id}
          platformFeePercent={settings.platformFeePercent}
          onClose={() => setIsCreateWizardOpen(false)}
          onSave={(newCampaigns) => {
            setCampaigns((prev) => [...newCampaigns, ...prev]);
            setIsCreateWizardOpen(false);
            setActiveTab('marketplace');
            addNotification('انتشار آگهی', `${newCampaigns.length} کمپین جدید منتشر شد.`, 'SYSTEM');
            showToast(`${newCampaigns.length} کمپین جدید منتشر شد.`);
          }}
        />
      )}
    </Layout>
  );
};

export default App;
