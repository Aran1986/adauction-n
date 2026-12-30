import React, { useState, useEffect, useMemo } from 'react';
import { Platform, AdType, DealStatus, Campaign } from '../types';
import {
  CATEGORIES,
  MILESTONE_PRESETS,
  MilestonePresetId,
  buildMilestones,
  getPlatformIcon
} from '../constants';
import {
  estimateCampaignPrice,
  generateCampaignDescription,
  PriceEstimateResult
} from '../services/geminiService';
import JalaliDatePicker from './JalaliDatePicker';
import { addDaysToNowISO, formatJalali, getTodayJalali, jalaliToEndOfDayISO } from '../utils/jalali';

interface CreateCampaignWizardProps {
  brandId: string;
  platformFeePercent: number;
  onClose: () => void;
  onSave: (campaigns: Campaign[]) => void;
}

interface BatchCampaignInput {
  platform: Platform;
  adType: AdType;
  budget: number;
  minFollowers: number;
  deadline: string;
}

const PLATFORM_AD_TYPE_MAP: Record<Platform, AdType[]> = {
  [Platform.INSTAGRAM]: [AdType.POST, AdType.STORY, AdType.REELS],
  [Platform.YOUTUBE]: [AdType.VIDEO, AdType.PODCAST],
  [Platform.TELEGRAM]: [AdType.POST, AdType.STORY],
  [Platform.TIKTOK]: [AdType.VIDEO, AdType.REELS],
  [Platform.X]: [AdType.POST, AdType.VIDEO],
  [Platform.FACEBOOK]: [AdType.POST, AdType.STORY, AdType.REELS]
};

const getAdTypeIcon = (t: AdType) => {
  switch (t) {
    case AdType.POST: return '🖼️';
    case AdType.STORY: return '⏳';
    case AdType.REELS: return '🎬';
    case AdType.VIDEO: return '📽️';
    case AdType.PODCAST: return '🎙️';
    default: return '📄';
  }
};

const CreateCampaignWizard: React.FC<CreateCampaignWizardProps> = ({
  brandId,
  platformFeePercent,
  onClose,
  onSave
}) => {
  const today = getTodayJalali();
  const defaultDeadline = formatJalali({
    jy: today.jm === 12 ? today.jy + 1 : today.jy,
    jm: today.jm === 12 ? 1 : today.jm + 1,
    jd: Math.min(28, today.jd)
  });

  const [step, setStep] = useState(1);
  const [baseData, setBaseData] = useState({
    title: '',
    description: '',
    targetAudience: '',
    niche: CATEGORIES[0],
    isAuction: false,
    auctionDays: 3,
    milestonePreset: 'single' as MilestonePresetId,
    thumbnailUrl: '',
    platforms: [] as Platform[],
    adTypes: [] as AdType[],
    globalBudget: 5000000,
    globalFollowers: 10000,
    globalDeadline: defaultDeadline
  });

  const [batchItems, setBatchItems] = useState<BatchCampaignInput[]>([]);
  const [isGeneratingBrief, setIsGeneratingBrief] = useState(false);
  const [isEstimatingPrice, setIsEstimatingPrice] = useState(false);
  const [priceEstimate, setPriceEstimate] = useState<PriceEstimateResult | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [thumbPreviewError, setThumbPreviewError] = useState(false);

  const allowedAdTypes = useMemo(() => {
    if (baseData.platforms.length === 0) return Object.values(AdType);
    const types = new Set<AdType>();
    baseData.platforms.forEach((p) => {
      PLATFORM_AD_TYPE_MAP[p].forEach((t) => types.add(t));
    });
    return Array.from(types);
  }, [baseData.platforms]);

  useEffect(() => {
    if (baseData.platforms.length > 0) {
      const pruned = baseData.adTypes.filter((t) => allowedAdTypes.includes(t));
      if (pruned.length !== baseData.adTypes.length) {
        setBaseData((prev) => ({ ...prev, adTypes: pruned }));
      }
    }
  }, [allowedAdTypes, baseData.platforms.length, baseData.adTypes]);

  const buildCombos = () => {
    const existingMap = new Map<string, BatchCampaignInput>(
      batchItems.map((item) => [`${item.platform}::${item.adType}`, item])
    );
    const combos: BatchCampaignInput[] = [];
    baseData.platforms.forEach((p) => {
      const validTypesForThisPlatform = PLATFORM_AD_TYPE_MAP[p];
      baseData.adTypes.forEach((t) => {
        if (validTypesForThisPlatform.includes(t)) {
          const existing = existingMap.get(`${p}::${t}`);
          combos.push(
            existing ?? {
              platform: p,
              adType: t,
              budget: Math.max(1, baseData.globalBudget),
              minFollowers: Math.max(0, baseData.globalFollowers),
              deadline: baseData.globalDeadline
            }
          );
        }
      });
    });
    return combos;
  };

  const potentialCount = useMemo(() => {
    let count = 0;
    baseData.platforms.forEach((p) => {
      const validTypes = PLATFORM_AD_TYPE_MAP[p];
      baseData.adTypes.forEach((t) => {
        if (validTypes.includes(t)) count++;
      });
    });
    return count;
  }, [baseData.platforms, baseData.adTypes]);

  const handleGenerateBrief = async () => {
    setAiError(null);
    if (!baseData.title.trim()) {
      setAiError('ابتدا عنوان کمپین یا نام محصول را وارد کنید.');
      return;
    }
    setIsGeneratingBrief(true);
    try {
      const generated = await generateCampaignDescription({
        productName: baseData.title.trim(),
        targetAudience: baseData.targetAudience.trim(),
        niche: baseData.niche,
        platforms: baseData.platforms
      });
      setBaseData((prev) => ({ ...prev, description: generated }));
    } catch (error) {
      setAiError(error instanceof Error ? error.message : 'خطا در تولید بریف هوشمند.');
    } finally {
      setIsGeneratingBrief(false);
    }
  };

  const handleEstimatePrice = async () => {
    setAiError(null);
    setIsEstimatingPrice(true);
    try {
      const est = await estimateCampaignPrice({
        title: baseData.title.trim(),
        platform: baseData.platforms[0] || Platform.INSTAGRAM,
        adType: baseData.adTypes[0] || AdType.REELS,
        niche: baseData.niche,
        minFollowers: Math.max(1000, baseData.globalFollowers)
      });
      setPriceEstimate(est);
    } catch (error) {
      setAiError(error instanceof Error ? error.message : 'خطا در تخمین هوشمند قیمت.');
    } finally {
      setIsEstimatingPrice(false);
    }
  };

  const nextStep = () => {
    setFormError(null);
    if (step === 1) {
      if (!baseData.title.trim()) {
        setFormError('وارد کردن عنوان کمپین الزامی است.');
        return;
      }
      if (!baseData.globalBudget || baseData.globalBudget <= 0) {
        setFormError('بودجه پایه باید بیشتر از صفر باشد.');
        return;
      }
      if (baseData.globalFollowers < 0 || Number.isNaN(baseData.globalFollowers)) {
        setFormError('حداقل دنبال‌کننده نمی‌تواند منفی باشد.');
        return;
      }
      if (baseData.thumbnailUrl && !/^https?:\/\//i.test(baseData.thumbnailUrl.trim())) {
        setFormError('آدرس تصویر کاور باید با http:// یا https:// شروع شود.');
        return;
      }
    }
    if (step === 2) {
      const combos = buildCombos();
      if (combos.length === 0) {
        setFormError('حداقل یک ترکیب معتبر از پلتفرم و نوع محتوا انتخاب کنید.');
        return;
      }
      setBatchItems(combos);
    }
    if (step === 3) {
      if (batchItems.some((item) => item.budget <= 0 || item.minFollowers < 0)) {
        setFormError('بودجه همه واحدها باید مثبت و حداقل فالوئر غیرمنفی باشد.');
        return;
      }
    }
    setStep((s) => Math.min(s + 1, 4));
  };

  const prevStep = () => {
    setFormError(null);
    setStep((s) => Math.max(s - 1, 1));
  };

  const handleFinalSave = () => {
    const cleanThumb = baseData.thumbnailUrl.trim();
    const auctionEndsAt = baseData.isAuction
      ? addDaysToNowISO(Math.max(1, baseData.auctionDays))
      : undefined;
    const finalCampaigns: Campaign[] = batchItems.map((item, idx) => ({
      id: `c-${Date.now()}-${idx}`,
      brandId,
      title: batchItems.length > 1
        ? `${baseData.title.trim()} (${item.adType} - ${item.platform})`
        : baseData.title.trim(),
      description: baseData.description.trim() || `کمپین تبلیغاتی ${item.adType} در ${item.platform}`,
      budget: item.budget,
      platform: item.platform,
      adType: item.adType,
      minFollowers: item.minFollowers,
      deadline: item.deadline.trim() || baseData.globalDeadline,
      expirationDate: jalaliToEndOfDayISO(item.deadline) ? item.deadline : baseData.globalDeadline,
      auctionEndsAt,
      status: DealStatus.OPEN,
      isAuction: baseData.isAuction,
      bids: [],
      niche: baseData.niche,
      feePercent: platformFeePercent,
      milestones: buildMilestones(baseData.milestonePreset, item.budget),
      thumbnailUrl: cleanThumb && /^https?:\/\//i.test(cleanThumb) ? cleanThumb : undefined
    }));
    onSave(finalCampaigns);
  };

  const togglePlatform = (p: Platform) => {
    setBaseData((prev) => ({
      ...prev,
      platforms: prev.platforms.includes(p)
        ? prev.platforms.filter((item) => item !== p)
        : [...prev.platforms, p]
    }));
  };

  const toggleAdType = (t: AdType) => {
    setBaseData((prev) => ({
      ...prev,
      adTypes: prev.adTypes.includes(t)
        ? prev.adTypes.filter((item) => item !== t)
        : [...prev.adTypes, t]
    }));
  };

  const totalPlannedBudget = batchItems.reduce((acc, curr) => acc + curr.budget, 0);

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
      <div className="bg-white w-full max-w-4xl rounded-[2.5rem] shadow-2xl flex flex-col overflow-hidden max-h-[95vh]">
        {/* Header */}
        <div className="p-6 sm:p-8 border-b border-slate-100">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-800">ایجاد کمپین هوشمند</h2>
              <p className="text-xs text-slate-400 mt-1">ساخت تکی یا دسته‌ای همراه با تقویم شمسی، مراحل پرداخت و تخمین قیمت AI</p>
            </div>
            <button
              onClick={onClose}
              className="w-10 h-10 flex items-center justify-center hover:bg-slate-100 rounded-full text-slate-400 transition-colors"
            >
              ✕
            </button>
          </div>

          <div className="relative flex justify-between px-4 sm:px-10">
            <div className="absolute top-5 right-6 left-6 h-0.5 bg-slate-100 z-0" />
            <div
              className="absolute top-5 right-6 h-0.5 bg-indigo-600 z-0 transition-all duration-500"
              style={{ width: `calc(${((step - 1) / 3) * 100}% - ${step === 1 ? '0px' : '12px'})` }}
            />
            {['اطلاعات بریف', 'پلتفرم و نوع', 'مدیریت سرمایه', 'تایید نهایی'].map((title, idx) => (
              <div key={idx} className="relative z-10 flex flex-col items-center gap-2 bg-white px-2">
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center font-black text-sm transition-all ${
                    step > idx + 1
                      ? 'bg-indigo-600 text-white'
                      : step === idx + 1
                        ? 'bg-white border-4 border-indigo-600 text-indigo-600 shadow-md'
                        : 'bg-slate-100 text-slate-400'
                  }`}
                >
                  {step > idx + 1 ? '✓' : idx + 1}
                </div>
                <span className={`text-[10px] font-bold ${step === idx + 1 ? 'text-indigo-600' : 'text-slate-400'}`}>
                  {title}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 sm:p-8 custom-scrollbar">
          {formError && (
            <div className="mb-5 p-3.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl text-xs font-bold">
              {formError}
            </div>
          )}

          {step === 1 && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-2">عنوان پایه کمپین *</label>
                  <input
                    type="text"
                    placeholder="مثلاً: معرفی کالکشن تابستانه برند X"
                    value={baseData.title}
                    onChange={(e) => setBaseData({ ...baseData, title: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm focus:ring-2 focus:ring-indigo-300 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-2">مخاطب هدف (برای بریف هوشمند)</label>
                  <input
                    type="text"
                    placeholder="مثلاً: جوانان علاقه‌مند به تکنولوژی و گجت"
                    value={baseData.targetAudience}
                    onChange={(e) => setBaseData({ ...baseData, targetAudience: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm focus:ring-2 focus:ring-indigo-300 outline-none"
                  />
                </div>
              </div>

              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <label className="text-xs font-bold text-slate-700">توضیحات بریف</label>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={handleEstimatePrice}
                      disabled={isEstimatingPrice}
                      className="text-xs font-black bg-indigo-50 text-indigo-700 border border-indigo-200 px-3.5 py-2 rounded-xl hover:bg-indigo-100 transition-colors disabled:opacity-50"
                    >
                      {isEstimatingPrice ? '⏳ در حال تخمین...' : '💡 تخمین قیمت منصفانه (AI)'}
                    </button>
                    <button
                      type="button"
                      onClick={handleGenerateBrief}
                      disabled={isGeneratingBrief}
                      className="text-xs font-black bg-slate-900 text-white px-4 py-2 rounded-xl hover:bg-indigo-700 transition-colors disabled:opacity-50 flex items-center gap-1.5"
                    >
                      <span>{isGeneratingBrief ? '⏳' : '✨'}</span>
                      <span>{isGeneratingBrief ? 'در حال نگارش...' : 'تولید بریف با AI'}</span>
                    </button>
                  </div>
                </div>

                {aiError && (
                  <p className="text-xs text-rose-600 font-bold mb-2 bg-rose-50 px-3 py-2 rounded-xl border border-rose-100">
                    {aiError}
                  </p>
                )}

                {priceEstimate && (
                  <div className="mb-3 p-4 rounded-2xl bg-indigo-50 border border-indigo-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <p className="text-xs font-black text-indigo-900">
                        بازه پیشنهادی: {priceEstimate.minPrice.toLocaleString()} تا {priceEstimate.maxPrice.toLocaleString()} تومان
                      </p>
                      <p className="text-[11px] text-indigo-700">{priceEstimate.reasoning}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setBaseData((prev) => ({ ...prev, globalBudget: priceEstimate.recommendedPrice }))}
                      className="bg-indigo-600 text-white px-4 py-2 rounded-xl text-[11px] font-black shrink-0 hover:bg-indigo-700"
                    >
                      اعمال {priceEstimate.recommendedPrice.toLocaleString()}
                    </button>
                  </div>
                )}

                <textarea
                  rows={4}
                  placeholder="جزئیات سناریو، نکات کلیدی، لحن محتوا و اهداف کمپین را بنویسید یا از دکمه هوش مصنوعی استفاده کنید..."
                  value={baseData.description}
                  onChange={(e) => setBaseData({ ...baseData, description: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm focus:ring-2 focus:ring-indigo-300 outline-none leading-relaxed"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-2">حوزه فعالیت (Niche)</label>
                  <select
                    value={baseData.niche}
                    onChange={(e) => setBaseData({ ...baseData, niche: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm focus:ring-2 focus:ring-indigo-300 outline-none"
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-2">مدل قیمت‌گذاری کمپین</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setBaseData({ ...baseData, isAuction: false })}
                      className={`py-3 rounded-2xl text-xs font-black border transition-all ${
                        !baseData.isAuction
                          ? 'bg-sky-500 text-white border-sky-600 shadow-sm'
                          : 'bg-slate-50 text-slate-500 border-slate-200'
                      }`}
                    >
                      💎 قیمت ثابت
                    </button>
                    <button
                      type="button"
                      onClick={() => setBaseData({ ...baseData, isAuction: true })}
                      className={`py-3 rounded-2xl text-xs font-black border transition-all ${
                        baseData.isAuction
                          ? 'bg-amber-500 text-white border-amber-600 shadow-sm'
                          : 'bg-slate-50 text-slate-500 border-slate-200'
                      }`}
                    >
                      ⚡ مزایده‌ای
                    </button>
                  </div>
                </div>
              </div>

              {baseData.isAuction && (
                <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-black text-amber-900">مدت زمان اعتبار مزایده</p>
                    <p className="text-[11px] text-amber-700">پس از پایان شمارش معکوس، ارسال پیشنهاد جدید بسته می‌شود.</p>
                  </div>
                  <select
                    value={baseData.auctionDays}
                    onChange={(e) => setBaseData({ ...baseData, auctionDays: Number(e.target.value) })}
                    className="bg-white border border-amber-200 rounded-xl px-4 py-2 text-xs font-black text-amber-900 outline-none"
                  >
                    <option value={1}>۱ روز</option>
                    <option value={2}>۲ روز</option>
                    <option value={3}>۳ روز</option>
                    <option value={5}>۵ روز</option>
                    <option value={7}>۷ روز</option>
                  </select>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-2">بودجه پایه هر واحد (تومان) *</label>
                  <input
                    type="number"
                    min="1"
                    value={baseData.globalBudget || ''}
                    onChange={(e) => setBaseData({ ...baseData, globalBudget: Number(e.target.value) })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-indigo-300"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-2">حداقل دنبال‌کننده</label>
                  <input
                    type="number"
                    min="0"
                    value={baseData.globalFollowers}
                    onChange={(e) => setBaseData({ ...baseData, globalFollowers: Number(e.target.value) })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-indigo-300"
                  />
                </div>
                <JalaliDatePicker
                  label="ددلاین اجرا (تقویم شمسی)"
                  value={baseData.globalDeadline}
                  onChange={(d) => setBaseData({ ...baseData, globalDeadline: d })}
                  disablePast
                />
              </div>

              {/* Milestone template */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-2">برنامه پرداخت (Milestones)</label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {MILESTONE_PRESETS.map((preset) => (
                    <button
                      type="button"
                      key={preset.id}
                      onClick={() => setBaseData({ ...baseData, milestonePreset: preset.id })}
                      className={`p-3.5 rounded-2xl border-2 text-right transition-all ${
                        baseData.milestonePreset === preset.id
                          ? 'border-indigo-600 bg-indigo-50'
                          : 'border-slate-100 bg-slate-50 hover:border-slate-300'
                      }`}
                    >
                      <p className="text-xs font-black text-slate-800">{preset.label}</p>
                      <p className="text-[10px] text-slate-500 mt-1">{preset.desc}</p>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-2">لینک تصویر کاور (اختیاری)</label>
                <input
                  type="url"
                  placeholder="https://example.com/cover.jpg"
                  value={baseData.thumbnailUrl}
                  onChange={(e) => {
                    setThumbPreviewError(false);
                    setBaseData({ ...baseData, thumbnailUrl: e.target.value });
                  }}
                  dir="ltr"
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-xs outline-none focus:ring-2 focus:ring-indigo-300"
                />
                {baseData.thumbnailUrl.trim() && /^https?:\/\//i.test(baseData.thumbnailUrl.trim()) && (
                  <div className="mt-3">
                    {thumbPreviewError ? (
                      <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 font-bold">
                        بارگذاری پیش‌نمایش تصویر ناموفق بود؛ لینک را بررسی کنید.
                      </p>
                    ) : (
                      <img
                        src={baseData.thumbnailUrl.trim()}
                        alt="پیش‌نمایش کاور"
                        onError={() => setThumbPreviewError(true)}
                        className="w-full max-w-xs aspect-[16/9] object-cover rounded-2xl border border-slate-200"
                      />
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-8">
              <div>
                <h3 className="text-lg font-black text-slate-800 mb-4 flex items-center gap-2">
                  <span>🌐</span> انتخاب پلتفرم‌ها
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
                  {Object.values(Platform).map((p) => {
                    const isSelected = baseData.platforms.includes(p);
                    return (
                      <button
                        type="button"
                        key={p}
                        onClick={() => togglePlatform(p)}
                        className={`p-4 rounded-2xl border-2 transition-all flex flex-col items-center gap-2 relative ${
                          isSelected
                            ? 'border-indigo-600 bg-indigo-50 shadow-md shadow-indigo-100'
                            : 'border-slate-100 bg-white hover:border-slate-300'
                        }`}
                      >
                        <span className="text-2xl">{getPlatformIcon(p)}</span>
                        <span className={`text-[10px] font-black ${isSelected ? 'text-indigo-700' : 'text-slate-500'}`}>
                          {p}
                        </span>
                        {isSelected && (
                          <span className="absolute top-2 left-2 text-indigo-600 font-black text-xs">✓</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <h3 className={`text-lg font-black mb-4 flex items-center gap-2 ${baseData.platforms.length === 0 ? 'opacity-40' : ''}`}>
                  <span>🎞️</span> انتخاب نوع محتوا
                </h3>
                {baseData.platforms.length === 0 ? (
                  <div className="p-8 text-center bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200">
                    <p className="text-xs font-bold text-slate-400">
                      ابتدا حداقل یک پلتفرم را انتخاب کنید تا فرمت‌های مجاز نمایش داده شوند.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                    {Object.values(AdType).map((t) => {
                      const isAllowed = allowedAdTypes.includes(t);
                      const isSelected = baseData.adTypes.includes(t);
                      if (!isAllowed) return null;
                      return (
                        <button
                          type="button"
                          key={t}
                          onClick={() => toggleAdType(t)}
                          className={`p-4 rounded-2xl border-2 transition-all flex flex-col items-center gap-2 ${
                            isSelected
                              ? 'border-emerald-600 bg-emerald-50 shadow-md shadow-emerald-100'
                              : 'border-slate-100 bg-white hover:border-slate-300'
                          }`}
                        >
                          <span className="text-2xl">{getAdTypeIcon(t)}</span>
                          <span className={`text-[10px] font-black ${isSelected ? 'text-emerald-700' : 'text-slate-500'}`}>
                            {t}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {potentialCount > 0 && (
                <div className="bg-indigo-600 text-white p-5 rounded-3xl flex items-center justify-between shadow-lg shadow-indigo-100">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 bg-white/15 rounded-2xl flex items-center justify-center text-xl">🧩</div>
                    <div>
                      <p className="text-xs font-black">آماده‌سازی خودکار پکیج کمپین</p>
                      <p className="text-[11px] opacity-80">بر اساس انتخاب‌های شما {potentialCount} آگهی مجزا ایجاد می‌شود.</p>
                    </div>
                  </div>
                  <div className="text-2xl font-black">{potentialCount}</div>
                </div>
              )}
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6">
              <div className="bg-amber-50 border border-amber-200 p-4 rounded-2xl flex items-center gap-4">
                <span className="text-3xl">🛡️</span>
                <p className="text-xs text-amber-800 leading-relaxed font-medium">
                  تعداد <span className="font-black underline">{batchItems.length} واحد کمپین</span> آماده است. می‌توانید بودجه، حداقل فالوئر و ددلاین هر واحد را جداگانه تنظیم کنید.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {batchItems.map((item, idx) => (
                  <div key={`${item.platform}-${item.adType}`} className="bg-slate-50 p-5 rounded-3xl border border-slate-200/80 space-y-4">
                    <div className="flex items-center gap-3">
                      <span className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-xl shadow-xs">
                        {getPlatformIcon(item.platform)}
                      </span>
                      <div>
                        <h5 className="text-xs font-black text-slate-800">{item.platform} — {item.adType}</h5>
                        <p className="text-[10px] text-slate-400 font-bold">واحد شماره {idx + 1}</p>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-[10px] font-bold text-slate-500 mb-1 block">بودجه (تومان)</label>
                        <input
                          type="number"
                          min="1"
                          value={item.budget}
                          onChange={(e) => {
                            const updated = [...batchItems];
                            updated[idx] = { ...updated[idx], budget: Number(e.target.value) };
                            setBatchItems(updated);
                          }}
                          className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-black outline-none focus:border-indigo-500"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-slate-500 mb-1 block">حداقل فالوئر</label>
                        <input
                          type="number"
                          min="0"
                          value={item.minFollowers}
                          onChange={(e) => {
                            const updated = [...batchItems];
                            updated[idx] = { ...updated[idx], minFollowers: Number(e.target.value) };
                            setBatchItems(updated);
                          }}
                          className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-black outline-none focus:border-indigo-500"
                        />
                      </div>
                    </div>
                    <JalaliDatePicker
                      label="ددلاین این واحد"
                      value={item.deadline}
                      onChange={(d) => {
                        const updated = [...batchItems];
                        updated[idx] = { ...updated[idx], deadline: d };
                        setBatchItems(updated);
                      }}
                      disablePast
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="text-center space-y-6 py-6">
              <div className="w-20 h-20 bg-indigo-100 text-indigo-600 rounded-3xl flex items-center justify-center text-4xl mx-auto">
                🚀
              </div>
              <div>
                <h3 className="text-2xl font-black text-slate-800 mb-2">آماده انتشار</h3>
                <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
                  با تایید نهایی، <span className="font-black text-indigo-600">{batchItems.length} کمپین</span> با حوزه{' '}
                  <span className="font-black text-slate-700">{baseData.niche}</span> و کارمزد پلتفرم{' '}
                  <span className="font-black text-slate-700">{platformFeePercent}%</span> منتشر می‌شود.
                </p>
              </div>
              <div className="max-w-md mx-auto bg-slate-50 p-6 rounded-3xl border border-slate-100 space-y-3 text-xs">
                <div className="flex justify-between pb-3 border-b border-slate-200">
                  <span className="font-bold text-slate-500">تعداد آگهی‌ها</span>
                  <span className="font-black text-slate-800">{batchItems.length} مورد</span>
                </div>
                <div className="flex justify-between pb-3 border-b border-slate-200">
                  <span className="font-bold text-slate-500">مدل قیمت‌گذاری</span>
                  <span className="font-black text-slate-800">
                    {baseData.isAuction ? `⚡ مزایده (${baseData.auctionDays} روز)` : '💎 ثابت'}
                  </span>
                </div>
                <div className="flex justify-between pb-3 border-b border-slate-200">
                  <span className="font-bold text-slate-500">برنامه پرداخت</span>
                  <span className="font-black text-slate-800">
                    {MILESTONE_PRESETS.find((m) => m.id === baseData.milestonePreset)?.label}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="font-bold text-slate-500">جمع کل بودجه</span>
                  <span className="font-black text-indigo-600">{totalPlannedBudget.toLocaleString()} تومان</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-slate-100 bg-slate-50/50 flex justify-between gap-4">
          <button
            onClick={step === 1 ? onClose : prevStep}
            className="px-6 py-3 rounded-2xl text-xs font-bold text-slate-600 hover:bg-white transition-all"
          >
            {step === 1 ? 'انصراف' : 'مرحله قبلی'}
          </button>

          <button
            disabled={
              (step === 1 && !baseData.title.trim()) ||
              (step === 2 && potentialCount === 0) ||
              (step === 3 && batchItems.length === 0)
            }
            onClick={step === 4 ? handleFinalSave : nextStep}
            className={`px-8 py-3 rounded-2xl text-xs font-black text-white shadow-lg transition-all disabled:opacity-40 disabled:cursor-not-allowed ${
              step === 4 ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-indigo-600 hover:bg-indigo-700'
            }`}
          >
            {step === 4 ? 'تایید و انتشار' : 'ادامه فرآیند'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default CreateCampaignWizard;
