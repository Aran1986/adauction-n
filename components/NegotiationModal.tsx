import React, { useState, useEffect, useRef } from 'react';
import { Campaign, DealStatus, UserRole, Chat, Bid, RatingBreakdown } from '../types';
import { getNegotiationAdvice } from '../services/geminiService';
import { getPlatformIcon, getStatusBadgeStyle } from '../constants';

interface NegotiationModalProps {
  campaign: Campaign;
  userRole: UserRole;
  userNiche?: string;
  userId: string;
  availableBalance: number;
  onClose: () => void;
  onUpdateStatus: (id: string, newStatus: DealStatus, additionalData?: Partial<Campaign> & { ratings?: RatingBreakdown; comment?: string }) => string | null;
  onPlaceBid: (campaignId: string, amount: number, message: string) => string | null;
  onAcceptBid: (campaignId: string, bid: Bid) => string | null;
  onRejectBid: (campaignId: string, bidId: string) => void;
  onCancelEscrow: (campaignId: string) => void;
  onOpenDispute: (campaignId: string, reason: string) => void;
  onResolveDispute: (campaignId: string, resolution: 'REFUND_BRAND' | 'RELEASE_INFLUENCER') => void;
  chatData?: Chat;
  onSendMessage: (campaignId: string, text: string) => void;
}

const isSafeHttpUrl = (value?: string | null): boolean => {
  if (!value) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

const NegotiationModal: React.FC<NegotiationModalProps> = ({
  campaign,
  userRole,
  userNiche,
  userId,
  availableBalance,
  onClose,
  onUpdateStatus,
  onPlaceBid,
  onAcceptBid,
  onRejectBid,
  onCancelEscrow,
  onOpenDispute,
  onResolveDispute,
  chatData,
  onSendMessage
}) => {
  const [activeStep, setActiveStep] = useState<'details' | 'bids' | 'chat' | 'escrow'>(
    campaign.status === DealStatus.OPEN || campaign.status === DealStatus.NEGOTIATING ? 'details' : 'escrow'
  );
  const [bidAmount, setBidAmount] = useState(campaign.finalPrice || campaign.budget);
  const [proposalAmount, setProposalAmount] = useState(campaign.budget);
  const [proposalMessage, setProposalMessage] = useState('');
  const [submissionLink, setSubmissionLink] = useState(campaign.submissionLink || '');
  const [newMessage, setNewMessage] = useState('');
  const [feedbackBanner, setFeedbackBanner] = useState<{ type: 'error' | 'info' | 'success'; text: string } | null>(null);
  const [confirmAction, setConfirmAction] = useState<'LOCK' | 'CANCEL' | null>(null);

  // Dispute state
  const [showDisputeForm, setShowDisputeForm] = useState(false);
  const [disputeReason, setDisputeReason] = useState('');

  // AI Advice state
  const [aiAdvice, setAiAdvice] = useState<string | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [isLoadingAdvice, setIsLoadingAdvice] = useState(false);
  const [refinementText, setRefinementText] = useState('');

  // Rating state (all 3 dimensions)
  const [showRatingForm, setShowRatingForm] = useState(false);
  const [ratings, setRatings] = useState<RatingBreakdown>({ completion: 5, quality: 5, feedback: 5 });
  const [reviewComment, setReviewComment] = useState('');
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setBidAmount(campaign.finalPrice || campaign.budget);
    setSubmissionLink(campaign.submissionLink || '');
  }, [campaign.finalPrice, campaign.budget, campaign.submissionLink]);

  useEffect(() => {
    if (activeStep === 'chat') {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [activeStep, chatData?.messages.length, aiAdvice, isLoadingAdvice]);

  const acceptedBid = campaign.bids.find((b) => b.status === 'ACCEPTED');
  const userAlreadyHasAcceptedBid = Boolean(acceptedBid && acceptedBid.userId === userId);

  const handleLockFunds = () => {
    setFeedbackBanner(null);
    if (bidAmount <= 0) {
      setFeedbackBanner({ type: 'error', text: 'مبلغ قرارداد باید بیشتر از صفر باشد.' });
      return;
    }
    const err = onUpdateStatus(campaign.id, DealStatus.ESCROW_LOCKED, { finalPrice: bidAmount });
    if (err) {
      setFeedbackBanner({ type: 'error', text: err });
      setConfirmAction(null);
      return;
    }
    setConfirmAction(null);
    setFeedbackBanner({ type: 'success', text: `مبلغ ${bidAmount.toLocaleString()} تومان در صندوق امانت قفل شد.` });
    setActiveStep('escrow');
  };

  const handleCancelEscrowConfirmed = () => {
    onCancelEscrow(campaign.id);
    setConfirmAction(null);
    setFeedbackBanner({ type: 'info', text: 'قرارداد لغو شد و مبلغ مسدودشده به کیف پول بازگردانده شد.' });
  };

  const handleSubmitBid = () => {
    setFeedbackBanner(null);
    const err = onPlaceBid(campaign.id, proposalAmount, proposalMessage);
    if (err) {
      setFeedbackBanner({ type: 'error', text: err });
      return;
    }
    setProposalMessage('');
    setFeedbackBanner({ type: 'success', text: 'پیشنهاد شما با موفقیت ثبت شد.' });
  };

  const handleSubmitWork = () => {
    setFeedbackBanner(null);
    if (!isSafeHttpUrl(submissionLink.trim())) {
      setFeedbackBanner({ type: 'error', text: 'لطفاً یک لینک معتبر که با https:// یا http:// شروع می‌شود وارد کنید.' });
      return;
    }
    onUpdateStatus(campaign.id, DealStatus.WORK_SUBMITTED, { submissionLink: submissionLink.trim() });
    setFeedbackBanner({ type: 'success', text: 'لینک محتوا ثبت و برای بررسی کارفرما ارسال شد.' });
  };

  const handleFinalSubmit = () => {
    onUpdateStatus(campaign.id, DealStatus.COMPLETED, {
      ratings,
      comment: reviewComment.trim()
    });
    setShowRatingForm(false);
    setFeedbackBanner({ type: 'success', text: 'همکاری تکمیل شد، وجه آزاد گردید و امتیاز ثبت شد.' });
  };

  const handleSubmitDispute = () => {
    if (!disputeReason.trim()) {
      setFeedbackBanner({ type: 'error', text: 'لطفاً دلیل ثبت اختلاف را بنویسید.' });
      return;
    }
    onOpenDispute(campaign.id, disputeReason.trim());
    setShowDisputeForm(false);
    setDisputeReason('');
    setFeedbackBanner({ type: 'info', text: 'پرونده اختلاف با موفقیت ثبت شد و منتظر داوری است.' });
  };

  const handleFetchAdvice = async (isRefinement = false) => {
    setIsLoadingAdvice(true);
    setAiError(null);
    if (!isRefinement) setAiAdvice(null);
    try {
      const context = `
        عنوان کمپین: ${campaign.title}
        حوزه: ${campaign.niche || 'نامشخص'}
        پلتفرم: ${campaign.platform} (${campaign.adType})
        حداقل دنبال‌کننده: ${campaign.minFollowers}
        نوع کمپین: ${campaign.isAuction ? 'مزایده‌ای' : 'قیمت ثابت'}
        توضیحات: ${campaign.description}
      `;
      const advice = await getNegotiationAdvice(
        userRole,
        campaign.finalPrice || bidAmount,
        context,
        userNiche,
        isRefinement ? refinementText : undefined,
        aiAdvice || undefined
      );
      setAiAdvice(advice);
      if (isRefinement) setRefinementText('');
    } catch (error) {
      setAiError(error instanceof Error ? error.message : 'دریافت مشاوره هوشمند ناموفق بود.');
    } finally {
      setIsLoadingAdvice(false);
    }
  };

  const handleSend = () => {
    if (!newMessage.trim()) return;
    onSendMessage(campaign.id, newMessage.trim());
    setNewMessage('');
  };

  const steps: { id: 'details' | 'bids' | 'chat' | 'escrow'; label: string; icon: string; badge?: number }[] = [
    { id: 'details', label: 'جزئیات بریف', icon: '📝' },
    { id: 'bids', label: 'پیشنهادها', icon: '⚡', badge: campaign.bids.length },
    { id: 'chat', label: 'چت و مذاکره', icon: '💬', badge: chatData?.messages.length || 0 },
    { id: 'escrow', label: 'امانت و داوری', icon: '🔐' }
  ];

  const isBrandOrAdmin = userRole === UserRole.BRAND || userRole === UserRole.ADMIN;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-3 sm:p-4">
      <div className="bg-white w-full max-w-5xl max-h-[92vh] rounded-[2rem] sm:rounded-[2.5rem] overflow-hidden flex flex-col shadow-2xl">
        {/* Header */}
        <div className="p-5 sm:p-6 border-b border-slate-100 flex justify-between items-center gap-3 bg-white">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl flex items-center justify-center text-2xl bg-indigo-50 shrink-0">
              {getPlatformIcon(campaign.platform)}
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-black text-slate-800 truncate">{campaign.title}</h2>
              <div className="flex flex-wrap items-center gap-2 mt-1">
                <span className={`text-[10px] font-black px-2.5 py-0.5 rounded-lg border ${getStatusBadgeStyle(campaign.status)}`}>
                  {campaign.status}
                </span>
                <span className="text-[10px] font-bold text-slate-500">
                  {campaign.isAuction ? '⚡ مزایده‌ای' : '💎 قیمت ثابت'}
                </span>
                {campaign.niche && (
                  <span className="text-[10px] font-bold text-indigo-600">#{campaign.niche}</span>
                )}
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 flex items-center justify-center hover:bg-slate-100 rounded-full text-slate-500 shrink-0"
            aria-label="بستن"
          >
            ✕
          </button>
        </div>

        <div className="flex-1 overflow-hidden flex flex-col md:flex-row">
          {/* Navigation Rail */}
          <div className="md:w-52 bg-slate-50 border-b md:border-b-0 md:border-l border-slate-100 p-3 md:p-4 flex md:flex-col gap-2 overflow-x-auto shrink-0">
            {steps.map((step) => (
              <button
                key={step.id}
                onClick={() => setActiveStep(step.id)}
                className={`px-3.5 py-2.5 md:p-3.5 rounded-2xl text-xs font-bold transition-all flex items-center justify-between gap-2 whitespace-nowrap shrink-0 ${
                  activeStep === step.id
                    ? 'bg-white shadow-sm text-indigo-600 border border-slate-200'
                    : 'text-slate-500 hover:text-slate-700 hover:bg-white/60'
                }`}
              >
                <span className="flex items-center gap-2">
                  <span>{step.icon}</span>
                  <span>{step.label}</span>
                </span>
                {typeof step.badge === 'number' && step.badge > 0 && (
                  <span className="text-[10px] font-black bg-indigo-50 text-indigo-600 px-1.5 py-0.5 rounded-full">
                    {step.badge}
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* Content Area */}
          <div className="flex-1 p-5 sm:p-7 overflow-y-auto bg-white custom-scrollbar">
            {feedbackBanner && (
              <div
                className={`mb-5 p-3.5 rounded-2xl text-xs font-bold flex items-center justify-between gap-3 border ${
                  feedbackBanner.type === 'error'
                    ? 'bg-rose-50 text-rose-700 border-rose-200'
                    : feedbackBanner.type === 'success'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-sky-50 text-sky-700 border-sky-200'
                }`}
              >
                <span>{feedbackBanner.text}</span>
                <button onClick={() => setFeedbackBanner(null)} className="opacity-60 hover:opacity-100">
                  ✕
                </button>
              </div>
            )}

            {activeStep === 'details' && (
              <div className="space-y-6">
                <div className="bg-slate-50 p-5 rounded-3xl border border-slate-100">
                  <h4 className="font-black text-slate-700 mb-2 text-sm">شرح پروژه</h4>
                  <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-wrap">{campaign.description}</p>
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="p-4 bg-indigo-50 rounded-2xl border border-indigo-100">
                    <p className="text-[10px] text-indigo-500 mb-1 font-bold">بودجه پایه</p>
                    <p className="text-base font-black text-indigo-800">{campaign.budget.toLocaleString()} <span className="text-[10px] font-normal">تومان</span></p>
                  </div>
                  <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                    <p className="text-[10px] text-slate-400 mb-1 font-bold">پلتفرم / فرمت</p>
                    <p className="text-sm font-black text-slate-700">{campaign.platform} • {campaign.adType}</p>
                  </div>
                  <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                    <p className="text-[10px] text-slate-400 mb-1 font-bold">حداقل دنبال‌کننده</p>
                    <p className="text-base font-black text-slate-700">{campaign.minFollowers.toLocaleString()}+</p>
                  </div>
                  <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                    <p className="text-[10px] text-slate-400 mb-1 font-bold">ددلاین اجرا</p>
                    <p className="text-sm font-black text-slate-700">{campaign.deadline}</p>
                  </div>
                </div>

                {/* Influencer CTA on OPEN/NEGOTIATING campaigns */}
                {(campaign.status === DealStatus.OPEN || campaign.status === DealStatus.NEGOTIATING) &&
                  userRole === UserRole.INFLUENCER && (
                    <div className="bg-indigo-50 p-6 rounded-3xl border border-indigo-100 flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <h4 className="text-sm font-black text-indigo-900">آماده همکاری در این کمپین هستید؟</h4>
                        <p className="text-xs text-indigo-600 mt-1">
                          پیشنهاد قیمت و زمان‌بندی خود را ارسال کنید یا مستقیم در چت مذاکره نمایید.
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => setActiveStep('bids')}
                          className="bg-indigo-600 text-white px-5 py-2.5 rounded-xl text-xs font-black hover:bg-indigo-700"
                        >
                          ثبت پیشنهاد همکاری
                        </button>
                        <button
                          onClick={() => setActiveStep('chat')}
                          className="bg-white text-indigo-700 border border-indigo-200 px-5 py-2.5 rounded-xl text-xs font-black hover:bg-indigo-50"
                        >
                          شروع چت
                        </button>
                      </div>
                    </div>
                  )}

                {/* Brand Lock Escrow CTA */}
                {(campaign.status === DealStatus.OPEN || campaign.status === DealStatus.NEGOTIATING) &&
                  userRole === UserRole.BRAND && (
                    <div className="bg-amber-50 p-6 rounded-3xl border border-amber-200 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h4 className="text-sm font-black text-amber-900 flex items-center gap-2">
                          <span>💰</span> تایید نهایی مبلغ و قفل وجه در امانت
                        </h4>
                        <span className="text-xs font-bold text-amber-700">
                          موجودی قابل برداشت: {availableBalance.toLocaleString()} تومان
                        </span>
                      </div>
                      <div className="flex flex-col sm:flex-row gap-3">
                        <input
                          type="number"
                          min="1"
                          disabled={Boolean(acceptedBid)}
                          value={bidAmount}
                          onChange={(e) => setBidAmount(Number(e.target.value))}
                          className="flex-1 bg-white border border-amber-200 rounded-2xl px-4 py-3 text-lg font-black text-slate-800 outline-none focus:ring-2 focus:ring-amber-300 disabled:bg-amber-100/60"
                        />
                        {confirmAction === 'LOCK' ? (
                          <div className="flex gap-2">
                            <button
                              onClick={handleLockFunds}
                              className="bg-emerald-600 text-white px-5 py-3 rounded-2xl font-black text-xs hover:bg-emerald-700"
                            >
                              تایید نهایی قفل
                            </button>
                            <button
                              onClick={() => setConfirmAction(null)}
                              className="bg-white text-slate-600 px-4 py-3 rounded-2xl font-bold text-xs border border-slate-200"
                            >
                              لغو
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => setConfirmAction('LOCK')}
                            className="bg-amber-500 text-white px-7 py-3 rounded-2xl font-black hover:bg-amber-600 shadow-md shadow-amber-200 text-xs"
                          >
                            قفل وجه در امانت
                          </button>
                        )}
                      </div>
                      {acceptedBid && (
                        <p className="text-[11px] font-bold text-amber-800">
                          مبلغ بر اساس پیشنهاد پذیرفته‌شده ({acceptedBid.bidderName || 'اینفلوئنسر'}) قفل می‌شود.
                        </p>
                      )}
                    </div>
                  )}
              </div>
            )}

            {activeStep === 'bids' && (
              <div className="space-y-6">
                {userRole === UserRole.INFLUENCER &&
                  (campaign.status === DealStatus.OPEN || campaign.status === DealStatus.NEGOTIATING) &&
                  !userAlreadyHasAcceptedBid && (
                    <div className="bg-slate-50 p-5 rounded-3xl border border-slate-200 space-y-4">
                      <h4 className="text-sm font-black text-slate-800">
                        {campaign.isAuction ? 'ثبت پیشنهاد قیمت در مزایده' : 'ارسال درخواست همکاری با قیمت پیشنهادی'}
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label className="text-[10px] font-bold text-slate-500 mb-1 block">مبلغ پیشنهادی (تومان)</label>
                          <input
                            type="number"
                            min="1"
                            value={proposalAmount}
                            onChange={(e) => setProposalAmount(Number(e.target.value))}
                            className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-black outline-none focus:border-indigo-500"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="text-[10px] font-bold text-slate-500 mb-1 block">پیام و برنامه اجرایی</label>
                          <input
                            type="text"
                            placeholder="مثلاً: تولید محتوا با تدوین اختصاصی و تحویل ظرف ۴ روز..."
                            value={proposalMessage}
                            onChange={(e) => setProposalMessage(e.target.value)}
                            className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-xs outline-none focus:border-indigo-500"
                          />
                        </div>
                      </div>
                      <button
                        onClick={handleSubmitBid}
                        className="bg-indigo-600 text-white px-6 py-2.5 rounded-xl text-xs font-black hover:bg-indigo-700"
                      >
                        ارسال پیشنهاد
                      </button>
                    </div>
                  )}

                <div>
                  <h4 className="text-sm font-black text-slate-800 mb-3">
                    پیشنهادهای ثبت‌شده ({campaign.bids.length})
                  </h4>
                  {campaign.bids.length === 0 ? (
                    <div className="p-10 text-center bg-slate-50 rounded-3xl border border-dashed border-slate-200 text-xs text-slate-400 font-bold">
                      هنوز پیشنهادی برای این کمپین ثبت نشده است.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {campaign.bids.map((bid) => (
                        <div
                          key={bid.id}
                          className="p-4 rounded-2xl border border-slate-200 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                        >
                          <div className="flex items-start gap-3">
                            <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-700 font-black flex items-center justify-center overflow-hidden shrink-0">
                              {bid.bidderAvatar ? (
                                <img src={bid.bidderAvatar} alt={bid.bidderName || ''} className="w-full h-full object-cover" />
                              ) : (
                                (bid.bidderName || '؟').slice(0, 1)
                              )}
                            </div>
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-xs font-black text-slate-800">{bid.bidderName || 'کاربر'}</span>
                                <span className="text-[10px] text-slate-400">{bid.timestamp}</span>
                                {bid.status === 'ACCEPTED' && (
                                  <span className="text-[10px] font-black bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-lg">
                                    پذیرفته شده
                                  </span>
                                )}
                                {bid.status === 'REJECTED' && (
                                  <span className="text-[10px] font-black bg-rose-50 text-rose-600 px-2 py-0.5 rounded-lg">
                                    رد شده
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-slate-600 mt-1">{bid.message}</p>
                            </div>
                          </div>

                          <div className="flex items-center gap-3 shrink-0 justify-between sm:justify-end">
                            <div className="text-left">
                              <p className="text-sm font-black text-indigo-700">{bid.amount.toLocaleString()}</p>
                              <p className="text-[10px] text-slate-400">تومان</p>
                            </div>
                            {isBrandOrAdmin &&
                              (campaign.status === DealStatus.OPEN || campaign.status === DealStatus.NEGOTIATING) &&
                              bid.status !== 'REJECTED' && (
                                <div className="flex gap-1.5">
                                  <button
                                    onClick={() => {
                                      const err = onAcceptBid(campaign.id, bid);
                                      if (err) setFeedbackBanner({ type: 'error', text: err });
                                      else setFeedbackBanner({ type: 'success', text: `پیشنهاد ${bid.bidderName || ''} پذیرفته و مبلغ در امانت قفل شد.` });
                                    }}
                                    className="bg-emerald-600 text-white px-3 py-2 rounded-xl text-[11px] font-black hover:bg-emerald-700"
                                  >
                                    {bid.status === 'ACCEPTED' ? 'قفل وجه در امانت' : 'پذیرش و اسکرو'}
                                  </button>
                                  {bid.status !== 'ACCEPTED' && (
                                    <button
                                      onClick={() => onRejectBid(campaign.id, bid.id)}
                                      className="bg-rose-50 text-rose-600 px-3 py-2 rounded-xl text-[11px] font-bold hover:bg-rose-100"
                                    >
                                      رد
                                    </button>
                                  )}
                                </div>
                              )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeStep === 'chat' && (
              <div className="h-full min-h-[420px] flex flex-col gap-3">
                <div className="flex-1 flex flex-col bg-slate-50 rounded-3xl p-4 sm:p-5 border border-slate-100 overflow-hidden">
                  <div className="flex-1 space-y-3 overflow-y-auto mb-4 p-1 custom-scrollbar flex flex-col">
                    {!chatData?.messages.length && (
                      <div className="text-center p-10 text-slate-400 italic text-xs">
                        شروع گفتگو برای توافق بر سر جزئیات کمپین...
                      </div>
                    )}
                    {chatData?.messages.map((msg) => (
                      <div
                        key={msg.id}
                        className={`p-3.5 rounded-2xl text-xs leading-relaxed max-w-[85%] shadow-xs ${
                          msg.senderId === userId
                            ? 'bg-indigo-600 text-white self-start rounded-tr-none'
                            : 'bg-white text-slate-700 self-end rounded-tl-none border border-slate-200'
                        }`}
                      >
                        <p>{msg.text}</p>
                        <div className={`text-[9px] mt-1.5 opacity-70 ${msg.senderId === userId ? 'text-indigo-100' : 'text-slate-400'}`}>
                          {msg.senderName ? `${msg.senderName} • ` : ''}{msg.timestamp}
                        </div>
                      </div>
                    ))}

                    {aiError && (
                      <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
                        {aiError}
                      </div>
                    )}

                    {aiAdvice && (
                      <div className="bg-gradient-to-br from-indigo-600 to-violet-600 p-0.5 rounded-3xl shadow-lg">
                        <div className="bg-white rounded-[1.4rem] p-5">
                          <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center gap-2">
                              <span>✨</span>
                              <p className="text-[11px] font-black text-indigo-700">مشاور هوشمند مذاکره</p>
                            </div>
                            <button onClick={() => setAiAdvice(null)} className="text-slate-400 hover:text-rose-500">
                              ✕
                            </button>
                          </div>
                          <div className="text-xs text-slate-700 leading-loose whitespace-pre-wrap">{aiAdvice}</div>
                          <div className="mt-4 pt-3 border-t border-slate-100 flex gap-2">
                            <input
                              placeholder="درخواست اصلاح یا شخصی‌سازی توصیه..."
                              value={refinementText}
                              onChange={(e) => setRefinementText(e.target.value)}
                              className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs outline-none"
                            />
                            <button
                              onClick={() => handleFetchAdvice(true)}
                              disabled={isLoadingAdvice || !refinementText.trim()}
                              className="bg-indigo-600 text-white px-4 rounded-xl text-xs font-black disabled:opacity-50"
                            >
                              اعمال
                            </button>
                          </div>
                        </div>
                      </div>
                    )}

                    {isLoadingAdvice && (
                      <div className="flex flex-col items-center gap-2 p-5 rounded-2xl bg-white border border-slate-100 self-center">
                        <div className="w-7 h-7 border-4 border-indigo-100 border-t-indigo-600 rounded-full animate-spin" />
                        <span className="text-[11px] font-bold text-slate-500">در حال تحلیل...</span>
                      </div>
                    )}
                    <div ref={chatEndRef} />
                  </div>

                  <div className="flex gap-2">
                    <input
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                      className="flex-1 bg-white rounded-2xl px-4 py-3 text-xs outline-none border border-slate-200 focus:ring-2 focus:ring-indigo-200"
                      placeholder="پیام خود را بنویسید..."
                    />
                    <button
                      onClick={handleSend}
                      className="bg-indigo-600 text-white px-5 rounded-2xl font-black text-xs hover:bg-indigo-700"
                    >
                      ارسال
                    </button>
                  </div>
                </div>

                {!aiAdvice && !isLoadingAdvice && (
                  <button
                    onClick={() => handleFetchAdvice(false)}
                    className="w-full bg-slate-900 text-white py-3.5 rounded-2xl font-black text-xs hover:bg-indigo-700 transition-colors flex items-center justify-center gap-2"
                  >
                    <span>✨ دریافت استراتژی مذاکره هوشمند</span>
                  </button>
                )}
              </div>
            )}

            {activeStep === 'escrow' && (
              <div className="flex flex-col items-center justify-center text-center py-6 px-2">
                {showRatingForm ? (
                  <div className="w-full max-w-lg space-y-5 text-right">
                    <h3 className="text-xl font-black text-slate-800 text-center">ثبت بازخورد نهایی و آزادسازی وجه</h3>
                    <div className="space-y-5 bg-slate-50 p-6 rounded-3xl border border-slate-100">
                      <div className="space-y-1.5">
                        <div className="flex justify-between text-xs font-bold text-slate-700">
                          <span>کیفیت محتوا</span>
                          <span className="text-indigo-600">{ratings.quality} / 5</span>
                        </div>
                        <input
                          type="range"
                          min="1"
                          max="5"
                          value={ratings.quality}
                          onChange={(e) => setRatings({ ...ratings, quality: Number(e.target.value) })}
                          className="w-full accent-indigo-600"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <div className="flex justify-between text-xs font-bold text-slate-700">
                          <span>تعهد زمانی</span>
                          <span className="text-emerald-600">{ratings.completion} / 5</span>
                        </div>
                        <input
                          type="range"
                          min="1"
                          max="5"
                          value={ratings.completion}
                          onChange={(e) => setRatings({ ...ratings, completion: Number(e.target.value) })}
                          className="w-full accent-emerald-600"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <div className="flex justify-between text-xs font-bold text-slate-700">
                          <span>پاسخگویی و تعامل</span>
                          <span className="text-amber-600">{ratings.feedback} / 5</span>
                        </div>
                        <input
                          type="range"
                          min="1"
                          max="5"
                          value={ratings.feedback}
                          onChange={(e) => setRatings({ ...ratings, feedback: Number(e.target.value) })}
                          className="w-full accent-amber-500"
                        />
                      </div>
                    </div>
                    <textarea
                      rows={3}
                      placeholder="توضیح تجربه همکاری شما..."
                      value={reviewComment}
                      onChange={(e) => setReviewComment(e.target.value)}
                      className="w-full p-4 bg-white border border-slate-200 rounded-2xl text-xs outline-none focus:border-indigo-400"
                    />
                    <div className="flex gap-3">
                      <button
                        onClick={() => setShowRatingForm(false)}
                        className="px-6 py-3.5 rounded-2xl bg-slate-100 text-slate-600 font-bold text-xs"
                      >
                        بازگشت
                      </button>
                      <button
                        onClick={handleFinalSubmit}
                        className="flex-1 bg-emerald-600 text-white py-3.5 rounded-2xl font-black text-xs hover:bg-emerald-700 shadow-lg"
                      >
                        ثبت امتیاز و آزادسازی نهایی وجه
                      </button>
                    </div>
                  </div>
                ) : showDisputeForm ? (
                  <div className="w-full max-w-md space-y-4 text-right">
                    <div className="text-center">
                      <div className="w-16 h-16 bg-rose-100 text-rose-600 rounded-2xl flex items-center justify-center text-3xl mx-auto mb-3">⚖️</div>
                      <h3 className="text-lg font-black text-slate-800">ثبت شکایت و ارجاع به حل اختلاف</h3>
                      <p className="text-xs text-slate-500 mt-1">مبلغ تا مشخص شدن نتیجه داوری در صندوق امانت قفل می‌ماند.</p>
                    </div>
                    <textarea
                      rows={4}
                      placeholder="دلیل دقیق رد محتوا یا اختلاف را شرح دهید..."
                      value={disputeReason}
                      onChange={(e) => setDisputeReason(e.target.value)}
                      className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl text-xs outline-none focus:border-rose-400"
                    />
                    <div className="flex gap-3">
                      <button
                        onClick={() => setShowDisputeForm(false)}
                        className="px-5 py-3 rounded-xl bg-slate-100 text-slate-600 text-xs font-bold"
                      >
                        انصراف
                      </button>
                      <button
                        onClick={handleSubmitDispute}
                        className="flex-1 bg-rose-600 text-white py-3 rounded-xl text-xs font-black hover:bg-rose-700"
                      >
                        ثبت رسمی اختلاف
                      </button>
                    </div>
                  </div>
                ) : (campaign.status === DealStatus.OPEN || campaign.status === DealStatus.NEGOTIATING) ? (
                  <div className="space-y-5 max-w-sm">
                    <div className="w-24 h-24 bg-slate-50 rounded-full flex items-center justify-center text-5xl mx-auto border border-slate-100">🤝</div>
                    <h3 className="text-xl font-black text-slate-800">در انتظار توافق مالی</h3>
                    <p className="text-xs text-slate-500 leading-relaxed">
                      پس از پذیرش پیشنهاد یا قفل وجه توسط برند، قرارداد وارد مرحله امانت (Escrow) می‌شود.
                    </p>
                    <div className="flex justify-center gap-2">
                      <button onClick={() => setActiveStep('bids')} className="bg-indigo-600 text-white px-5 py-2.5 rounded-xl font-black text-xs">
                        مشاهده پیشنهادها
                      </button>
                      <button onClick={() => setActiveStep('chat')} className="bg-slate-100 text-slate-700 px-5 py-2.5 rounded-xl font-bold text-xs">
                        چت
                      </button>
                    </div>
                  </div>
                ) : campaign.status === DealStatus.ESCROW_LOCKED ? (
                  <div className="w-full max-w-md space-y-5">
                    <div className="w-20 h-20 bg-amber-500 text-white rounded-3xl flex items-center justify-center text-4xl mx-auto shadow-xl shadow-amber-200">
                      🔒
                    </div>
                    <h3 className="text-xl font-black text-slate-800">وجه در امانت قفل شده است</h3>
                    <p className="text-xs text-slate-600 bg-slate-50 inline-block px-4 py-2 rounded-full border border-slate-100">
                      مبلغ توافق‌شده: <span className="text-indigo-700 font-black">{(campaign.finalPrice || campaign.budget).toLocaleString()}</span> تومان
                    </p>

                    {userRole === UserRole.INFLUENCER ? (
                      <div className="space-y-3 pt-2">
                        <input
                          type="url"
                          dir="ltr"
                          placeholder="https://instagram.com/p/..."
                          value={submissionLink}
                          onChange={(e) => setSubmissionLink(e.target.value)}
                          className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-2xl text-xs outline-none focus:border-indigo-500"
                        />
                        <button
                          onClick={handleSubmitWork}
                          className="w-full bg-indigo-600 text-white py-3.5 rounded-2xl font-black shadow-lg hover:bg-indigo-700 text-xs"
                        >
                          تحویل پروژه و درخواست تسویه
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-4 pt-2">
                        <span className="inline-block text-xs text-amber-700 font-black bg-amber-50 px-5 py-2.5 rounded-full border border-amber-200">
                          در انتظار تحویل محتوا توسط اینفلوئنسر...
                        </span>
                        {confirmAction === 'CANCEL' ? (
                          <div className="p-4 bg-rose-50 rounded-2xl border border-rose-200 space-y-3">
                            <p className="text-xs text-rose-700 font-bold">
                              آیا مطمئن هستید؟ قرارداد لغو و مبلغ به کیف پول شما بازگردانده می‌شود.
                            </p>
                            <div className="flex gap-2 justify-center">
                              <button
                                onClick={handleCancelEscrowConfirmed}
                                className="bg-rose-600 text-white px-4 py-2 rounded-xl text-xs font-black"
                              >
                                بله، لغو و عودت وجه
                              </button>
                              <button
                                onClick={() => setConfirmAction(null)}
                                className="bg-white text-slate-600 px-4 py-2 rounded-xl text-xs font-bold border border-slate-200"
                              >
                                انصراف
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div>
                            <button
                              onClick={() => setConfirmAction('CANCEL')}
                              className="text-rose-500 font-black text-xs hover:underline"
                            >
                              لغو قرارداد و عودت وجه به کیف پول
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ) : campaign.status === DealStatus.WORK_SUBMITTED ? (
                  <div className="w-full max-w-md space-y-5">
                    <div className="w-20 h-20 bg-indigo-600 text-white rounded-3xl flex items-center justify-center text-4xl mx-auto shadow-xl">
                      📥
                    </div>
                    <h3 className="text-xl font-black text-slate-800">محتوا تحویل داده شد</h3>

                    {isSafeHttpUrl(campaign.submissionLink) && (
                      <div className="bg-indigo-50 p-4 rounded-2xl border border-indigo-100">
                        <a
                          href={campaign.submissionLink || '#'}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs font-bold text-indigo-700 underline break-all"
                          dir="ltr"
                        >
                          {campaign.submissionLink}
                        </a>
                      </div>
                    )}

                    {isBrandOrAdmin ? (
                      <div className="flex flex-col gap-2.5">
                        <button
                          onClick={() => setShowRatingForm(true)}
                          className="w-full bg-emerald-600 text-white py-3.5 rounded-2xl font-black text-xs hover:bg-emerald-700 shadow-lg"
                        >
                          تایید کیفیت، امتیازدهی و آزادسازی وجه
                        </button>
                        <button
                          onClick={() => setShowDisputeForm(true)}
                          className="w-full bg-rose-50 text-rose-600 py-3 rounded-2xl font-black text-xs hover:bg-rose-100 border border-rose-200"
                        >
                          رد محتوا و ثبت شکایت (حل اختلاف)
                        </button>
                      </div>
                    ) : (
                      <span className="inline-block text-xs text-indigo-700 font-black bg-indigo-50 px-6 py-3 rounded-full border border-indigo-100">
                        در انتظار بررسی و تایید نهایی کارفرما...
                      </span>
                    )}
                  </div>
                ) : campaign.status === DealStatus.DISPUTED ? (
                  <div className="w-full max-w-md space-y-5">
                    <div className="w-20 h-20 bg-rose-600 text-white rounded-3xl flex items-center justify-center text-4xl mx-auto shadow-xl">
                      ⚖️
                    </div>
                    <h3 className="text-xl font-black text-slate-800">پرونده در حال داوری</h3>
                    {campaign.dispute && (
                      <div className="bg-rose-50 p-5 rounded-2xl border border-rose-200 text-right space-y-2">
                        <p className="text-[10px] font-bold text-rose-500">ثبت‌شده در {campaign.dispute.openedAt}</p>
                        <p className="text-xs font-bold text-rose-900 leading-relaxed">{campaign.dispute.reason}</p>
                      </div>
                    )}
                    {userRole === UserRole.ADMIN ? (
                      <div className="space-y-2.5 pt-2">
                        <p className="text-xs text-slate-500 font-bold">رأی نهایی مدیر حل اختلاف:</p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <button
                            onClick={() => {
                              onResolveDispute(campaign.id, 'REFUND_BRAND');
                              setFeedbackBanner({ type: 'info', text: 'پرونده بسته شد و وجه به برند بازگردانده شد.' });
                            }}
                            className="bg-amber-500 text-white py-3 rounded-xl text-xs font-black hover:bg-amber-600"
                          >
                            عودت وجه به برند
                          </button>
                          <button
                            onClick={() => {
                              onResolveDispute(campaign.id, 'RELEASE_INFLUENCER');
                              setFeedbackBanner({ type: 'success', text: 'پرونده بسته شد و وجه به اینفلوئنسر آزاد شد.' });
                            }}
                            className="bg-emerald-600 text-white py-3 rounded-xl text-xs font-black hover:bg-emerald-700"
                          >
                            آزادسازی برای اینفلوئنسر
                          </button>
                        </div>
                      </div>
                    ) : (
                      <p className="text-xs text-slate-500 bg-slate-50 p-4 rounded-2xl border border-slate-100">
                        برای تست صدور رأی داوری، از بخش تنظیمات نقش را به «مدیر حل اختلاف» تغییر دهید.
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="space-y-5 max-w-md w-full">
                    <div className="w-24 h-24 bg-emerald-500 text-white rounded-full flex items-center justify-center text-5xl mx-auto shadow-xl">
                      🏆
                    </div>
                    <h3 className="text-2xl font-black text-slate-800">همکاری با موفقیت تکمیل شد</h3>
                    {campaign.ratings && (
                      <div className="grid grid-cols-3 gap-2 bg-slate-50 p-4 rounded-2xl border border-slate-100 text-xs">
                        <div>
                          <p className="text-[10px] text-slate-400 font-bold">کیفیت</p>
                          <p className="font-black text-indigo-600">{campaign.ratings.quality}/5</p>
                        </div>
                        <div>
                          <p className="text-[10px] text-slate-400 font-bold">زمان‌بندی</p>
                          <p className="font-black text-emerald-600">{campaign.ratings.completion}/5</p>
                        </div>
                        <div>
                          <p className="text-[10px] text-slate-400 font-bold">پاسخگویی</p>
                          <p className="font-black text-amber-600">{campaign.ratings.feedback}/5</p>
                        </div>
                      </div>
                    )}
                    {campaign.dispute?.resolution && (
                      <div className="text-xs font-bold text-sky-700 bg-sky-50 border border-sky-200 rounded-2xl p-3.5">
                        نتیجه داوری: {campaign.dispute.resolution === 'RELEASE_INFLUENCER' ? 'آزادسازی وجه برای اینفلوئنسر' : 'عودت وجه به برند'}
                        {campaign.dispute.resolvedAt ? ` (${campaign.dispute.resolvedAt})` : ''}
                      </div>
                    )}
                    {campaign.reviewComment && (
                      <p className="text-xs text-slate-600 bg-slate-50 p-4 rounded-2xl border border-slate-100 italic">
                        «{campaign.reviewComment}»
                      </p>
                    )}
                    <button
                      onClick={onClose}
                      className="bg-slate-900 text-white px-10 py-3.5 rounded-2xl font-black text-xs hover:bg-black"
                    >
                      بستن پنجره
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default NegotiationModal;
