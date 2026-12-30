import React, { useState, useEffect, useRef } from 'react';
import { Campaign, DealStatus, Platform } from '../types';
import { getPlatformIcon, getStatusBadgeStyle } from '../constants';

interface CampaignCardProps {
  campaign: Campaign;
  onViewDetails: (c: Campaign) => void;
  onNotify?: (message: string) => void;
}

const getPlatformGradient = (p: Platform): string => {
  switch (p) {
    case Platform.INSTAGRAM: return 'from-fuchsia-600 via-pink-500 to-orange-400';
    case Platform.YOUTUBE: return 'from-red-600 via-rose-600 to-orange-500';
    case Platform.TELEGRAM: return 'from-sky-600 via-cyan-500 to-blue-500';
    case Platform.X: return 'from-slate-900 via-slate-800 to-slate-700';
    case Platform.TIKTOK: return 'from-cyan-600 via-slate-900 to-pink-600';
    case Platform.FACEBOOK: return 'from-blue-700 via-blue-600 to-indigo-500';
    default: return 'from-indigo-600 via-violet-600 to-purple-500';
  }
};

const CampaignCard: React.FC<CampaignCardProps> = ({ campaign, onViewDetails, onNotify }) => {
  const [imageError, setImageError] = useState(false);
  const [showShareMenu, setShowShareMenu] = useState(false);
  const [copied, setCopied] = useState(false);
  const shareMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (shareMenuRef.current && !shareMenuRef.current.contains(event.target as Node)) {
        setShowShareMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const hasValidThumbnail = Boolean(
    campaign.thumbnailUrl &&
      /^https?:\/\//i.test(campaign.thumbnailUrl) &&
      !imageError
  );

  const shareCampaign = async (platform: string) => {
    const baseUrl = window.location.origin;
    const url = `${baseUrl}/?campaign=${encodeURIComponent(campaign.id)}`;
    const text = encodeURIComponent(`این کمپین در AdAuction: ${campaign.title}`);

    if (platform === 'copy') {
      try {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
        onNotify?.('لینک کمپین در حافظه کپی شد.');
      } catch {
        onNotify?.('امکان کپی خودکار وجود نداشت.');
      }
      setShowShareMenu(false);
      return;
    }

    let shareUrl = '';
    switch (platform) {
      case 'telegram':
        shareUrl = `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${text}`;
        break;
      case 'whatsapp':
        shareUrl = `https://wa.me/?text=${text}%20${encodeURIComponent(url)}`;
        break;
      case 'x':
        shareUrl = `https://twitter.com/intent/tweet?url=${encodeURIComponent(url)}&text=${text}`;
        break;
    }

    if (shareUrl) {
      const a = document.createElement('a');
      a.href = shareUrl;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.click();
    }
    setShowShareMenu(false);
  };

  return (
    <div className="bg-white rounded-[2rem] shadow-xs border border-slate-100 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 group relative overflow-hidden flex flex-col h-full">
      {/* Cover Visual */}
      <div className="relative w-full aspect-[16/9] overflow-hidden shrink-0">
        {hasValidThumbnail ? (
          <img
            src={campaign.thumbnailUrl}
            alt={campaign.title}
            onError={() => setImageError(true)}
            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
          />
        ) : (
          <div className={`w-full h-full bg-gradient-to-br ${getPlatformGradient(campaign.platform)} flex flex-col items-center justify-center p-6 text-white relative`}>
            <div className="absolute -top-10 -left-10 w-32 h-32 rounded-full bg-white/10 blur-xl" />
            <div className="absolute -bottom-8 -right-8 w-28 h-28 rounded-full bg-black/10 blur-xl" />
            <span className="text-4xl mb-2 drop-shadow-sm">{getPlatformIcon(campaign.platform)}</span>
            <span className="text-xs font-black tracking-wide bg-white/20 backdrop-blur-xs px-3 py-1 rounded-full">
              {campaign.adType} • {campaign.platform}
            </span>
          </div>
        )}

        <div className="absolute top-3 left-3 right-3 flex justify-between items-start z-10">
          <span className="text-[10px] font-black px-3 py-1.5 rounded-xl bg-white/95 text-slate-800 shadow-sm flex items-center gap-1.5">
            <span>{getPlatformIcon(campaign.platform)}</span>
            <span>{campaign.platform}</span>
          </span>
          {campaign.niche && (
            <span className="text-[10px] font-black px-2.5 py-1.5 rounded-xl bg-slate-900/75 text-white backdrop-blur-xs">
              #{campaign.niche}
            </span>
          )}
        </div>
      </div>

      <div className="p-5 flex flex-col flex-1">
        <div className="flex flex-wrap gap-2 mb-3">
          {campaign.isAuction ? (
            <span className="text-[10px] bg-amber-50 text-amber-700 px-2.5 py-1 rounded-lg border border-amber-200 font-black">
              ⚡ مزایده‌ای
            </span>
          ) : (
            <span className="text-[10px] bg-sky-50 text-sky-700 px-2.5 py-1 rounded-lg border border-sky-200 font-black">
              💎 قیمت ثابت
            </span>
          )}
          <span className={`text-[10px] px-2.5 py-1 rounded-lg border font-black ${getStatusBadgeStyle(campaign.status)}`}>
            {campaign.status}
          </span>
          <span className="text-[10px] bg-slate-50 text-slate-600 px-2.5 py-1 rounded-lg border border-slate-100 font-bold">
            {campaign.adType}
          </span>
        </div>

        <h3 className="font-black text-slate-800 mb-2 group-hover:text-indigo-600 transition-colors leading-snug text-base line-clamp-1">
          {campaign.title}
        </h3>

        <p className="text-xs text-slate-500 line-clamp-2 mb-5 leading-relaxed flex-1">
          {campaign.description}
        </p>

        <div className="grid grid-cols-2 gap-3 mb-5 p-3.5 bg-slate-50 rounded-2xl border border-slate-100">
          <div>
            <p className="text-[9px] text-slate-400 mb-0.5 font-bold">
              {campaign.finalPrice ? 'مبلغ توافق‌شده' : 'بودجه پایه'}
            </p>
            <p className="text-sm font-black text-slate-800">
              {(campaign.finalPrice || campaign.budget).toLocaleString()}{' '}
              <span className="text-[10px] font-normal text-slate-500">تومان</span>
            </p>
          </div>
          <div>
            <p className="text-[9px] text-slate-400 mb-0.5 font-bold">حداقل دنبال‌کننده</p>
            <p className="text-sm font-black text-slate-800">
              {campaign.minFollowers.toLocaleString()}+
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-slate-100 gap-2">
          <div className="flex items-center gap-2 min-w-0">
            {campaign.bids.length > 0 ? (
              <>
                <div className="flex -space-x-2 space-x-reverse shrink-0">
                  {campaign.bids.slice(0, 3).map((bid) => (
                    <div
                      key={bid.id}
                      title={bid.bidderName || 'پیشنهاددهنده'}
                      className="w-7 h-7 rounded-lg border-2 border-white bg-indigo-100 text-indigo-700 text-[10px] font-black flex items-center justify-center overflow-hidden shadow-xs"
                    >
                      {bid.bidderAvatar ? (
                        <img src={bid.bidderAvatar} alt={bid.bidderName || ''} className="w-full h-full object-cover" />
                      ) : (
                        (bid.bidderName || '؟').slice(0, 1)
                      )}
                    </div>
                  ))}
                </div>
                <span className="text-[10px] font-bold text-slate-500 truncate">
                  {campaign.bids.length} پیشنهاد
                </span>
              </>
            ) : (
              <span className="text-[10px] font-bold text-slate-400">
                بدون پیشنهاد
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 relative shrink-0">
            <div className="relative" ref={shareMenuRef}>
              <button
                onClick={() => setShowShareMenu((prev) => !prev)}
                className={`w-9 h-9 flex items-center justify-center rounded-xl transition-all text-sm ${
                  showShareMenu ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
                title="اشتراک‌گذاری"
                aria-label="اشتراک‌گذاری کمپین"
              >
                {copied ? '✓' : '📤'}
              </button>

              {showShareMenu && (
                <div className="absolute bottom-full mb-2 left-0 bg-white rounded-2xl shadow-2xl border border-slate-100 p-2 flex flex-col gap-1 z-50 min-w-[130px]">
                  <button
                    onClick={() => shareCampaign('copy')}
                    className="flex items-center gap-2.5 px-3 py-2 hover:bg-slate-50 rounded-xl text-[11px] font-bold text-slate-700"
                  >
                    <span>🔗</span> کپی لینک
                  </button>
                  <button
                    onClick={() => shareCampaign('telegram')}
                    className="flex items-center gap-2.5 px-3 py-2 hover:bg-slate-50 rounded-xl text-[11px] font-bold text-slate-700"
                  >
                    <span>✈️</span> تلگرام
                  </button>
                  <button
                    onClick={() => shareCampaign('whatsapp')}
                    className="flex items-center gap-2.5 px-3 py-2 hover:bg-slate-50 rounded-xl text-[11px] font-bold text-slate-700"
                  >
                    <span>💬</span> واتس‌اپ
                  </button>
                  <button
                    onClick={() => shareCampaign('x')}
                    className="flex items-center gap-2.5 px-3 py-2 hover:bg-slate-50 rounded-xl text-[11px] font-bold text-slate-700"
                  >
                    <span>🐦</span> X (توییتر)
                  </button>
                </div>
              )}
            </div>

            <button
              onClick={() => onViewDetails(campaign)}
              className="text-xs font-black text-white bg-indigo-600 px-4 py-2.5 rounded-xl hover:bg-indigo-700 transition-all shadow-md shadow-indigo-100 active:scale-95"
            >
              جزئیات
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CampaignCard;
