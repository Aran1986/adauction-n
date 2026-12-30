import React from 'react';
import CampaignCard from './CampaignCard';
import { Campaign, FilterState, Platform, SortOption } from '../types';
import { MatchResult } from '../utils/matchScore';

interface MarketplaceProps {
  title?: string;
  emptyMessage?: string;
  campaigns: Campaign[];
  filters: FilterState;
  sortBy: SortOption;
  onSortChange: (sort: SortOption) => void;
  bookmarkedIds: string[];
  onToggleBookmark: (campaignId: string) => void;
  onToggleBookmarkedOnly: () => void;
  getMatchResult?: (campaign: Campaign) => MatchResult;
  onOpenFilters: () => void;
  onRemoveFilter: (key: keyof FilterState, value?: string) => void;
  onClearAllFilters?: () => void;
  onViewDetails: (c: Campaign) => void;
  onNotify?: (message: string) => void;
  getPlatformIcon: (p: Platform) => string;
}

const Marketplace: React.FC<MarketplaceProps> = ({
  title = 'اکتشاف فرصت‌های همکاری',
  emptyMessage = 'موردی یافت نشد. فیلترها یا عبارت جستجو را تغییر دهید.',
  campaigns,
  filters,
  sortBy,
  onSortChange,
  bookmarkedIds,
  onToggleBookmark,
  onToggleBookmarkedOnly,
  getMatchResult,
  onOpenFilters,
  onRemoveFilter,
  onClearAllFilters,
  onViewDetails,
  onNotify,
  getPlatformIcon
}) => {
  const hasActiveFilters =
    filters.platforms.length > 0 ||
    filters.adTypes.length > 0 ||
    filters.minBudget !== null ||
    filters.maxBudget !== null ||
    filters.minFollowers !== null ||
    filters.isAuction !== null ||
    filters.niche !== null ||
    Boolean(filters.bookmarkedOnly);

  return (
    <div className="space-y-6">
      <div className="bg-white p-5 sm:p-6 rounded-[2rem] shadow-xs border border-slate-100">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-lg font-black text-slate-800">{title}</h3>
            <p className="text-xs text-slate-400 font-bold mt-0.5">{campaigns.length} کمپین نمایش داده می‌شود</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={onToggleBookmarkedOnly}
              className={`px-3.5 py-2 rounded-xl text-xs font-black border transition-all flex items-center gap-1.5 ${
                filters.bookmarkedOnly
                  ? 'bg-amber-400 text-slate-900 border-amber-500 shadow-sm'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-amber-300'
              }`}
            >
              <span>{filters.bookmarkedOnly ? '★' : '☆'}</span>
              <span>نشان‌شده‌ها ({bookmarkedIds.length})</span>
            </button>

            <select
              value={sortBy}
              onChange={(e) => onSortChange(e.target.value as SortOption)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 outline-none focus:border-indigo-400"
              aria-label="مرتب‌سازی کمپین‌ها"
            >
              <option value="newest">جدیدترین</option>
              <option value="match_desc">بالاترین تطابق</option>
              <option value="budget_desc">بیشترین بودجه</option>
              <option value="budget_asc">کمترین بودجه</option>
              <option value="deadline">نزدیک‌ترین ددلاین</option>
              <option value="bids_desc">بیشترین پیشنهاد</option>
            </select>

            {hasActiveFilters && onClearAllFilters && (
              <button
                onClick={onClearAllFilters}
                className="text-rose-500 bg-rose-50 hover:bg-rose-100 px-3 py-2 rounded-xl text-xs font-bold transition-colors"
              >
                حذف فیلترها
              </button>
            )}
            <button
              onClick={onOpenFilters}
              className="bg-indigo-50 text-indigo-600 px-4 py-2 rounded-xl text-xs font-black hover:bg-indigo-100 transition-all border border-indigo-100 flex items-center gap-2"
            >
              <span>⚙️</span> فیلتر پیشرفته
            </button>
          </div>
        </div>

        {hasActiveFilters && (
          <div className="flex flex-wrap gap-2">
            {filters.bookmarkedOnly && (
              <span className="bg-amber-400 text-slate-900 px-3 py-1.5 rounded-lg text-[10px] font-black flex items-center gap-1.5 shadow-xs">
                <span>★</span> فقط نشان‌شده‌ها
                <button onClick={() => onToggleBookmarkedOnly()} className="mr-1">✕</button>
              </span>
            )}
            {filters.platforms.map((p) => (
              <span
                key={p}
                className="bg-indigo-600 text-white px-3 py-1.5 rounded-lg text-[10px] font-bold flex items-center gap-1.5 shadow-xs"
              >
                <span>{getPlatformIcon(p)}</span>
                {p}
                <button onClick={() => onRemoveFilter('platforms', p)} className="hover:text-rose-200 mr-1">✕</button>
              </span>
            ))}
            {filters.adTypes.map((t) => (
              <span
                key={t}
                className="bg-emerald-600 text-white px-3 py-1.5 rounded-lg text-[10px] font-bold flex items-center gap-1.5 shadow-xs"
              >
                <span>🎞️</span>
                {t}
                <button onClick={() => onRemoveFilter('adTypes', t)} className="hover:text-rose-200 mr-1">✕</button>
              </span>
            ))}
            {filters.isAuction !== null && (
              <span
                className={`px-3 py-1.5 rounded-lg text-[10px] font-bold flex items-center gap-1.5 shadow-xs text-white ${
                  filters.isAuction ? 'bg-amber-500' : 'bg-sky-500'
                }`}
              >
                <span>{filters.isAuction ? '⚡ مزایده‌ای' : '💎 ثابت'}</span>
                <button onClick={() => onRemoveFilter('isAuction')} className="hover:text-slate-200 mr-1">✕</button>
              </span>
            )}
            {filters.niche && (
              <span className="bg-slate-800 text-white px-3 py-1.5 rounded-lg text-[10px] font-bold flex items-center gap-1.5 shadow-xs">
                <span>🏷️</span> دسته: {filters.niche}
                <button onClick={() => onRemoveFilter('niche')} className="hover:text-rose-200 mr-1">✕</button>
              </span>
            )}
            {filters.minFollowers !== null && (
              <span className="bg-violet-50 text-violet-700 border border-violet-200 px-3 py-1.5 rounded-lg text-[10px] font-bold flex items-center gap-1.5">
                <span>👥</span> حداقل {filters.minFollowers.toLocaleString()}+ فالوئر
                <button onClick={() => onRemoveFilter('minFollowers')} className="hover:text-rose-500 mr-1">✕</button>
              </span>
            )}
            {filters.minBudget !== null && (
              <span className="bg-slate-100 text-slate-700 border border-slate-200 px-3 py-1.5 rounded-lg text-[10px] font-bold flex items-center gap-1.5">
                <span>💰</span> از {filters.minBudget.toLocaleString()}
                <button onClick={() => onRemoveFilter('minBudget')} className="hover:text-rose-500 mr-1">✕</button>
              </span>
            )}
            {filters.maxBudget !== null && (
              <span className="bg-slate-100 text-slate-700 border border-slate-200 px-3 py-1.5 rounded-lg text-[10px] font-bold flex items-center gap-1.5">
                <span>💰</span> تا {filters.maxBudget.toLocaleString()}
                <button onClick={() => onRemoveFilter('maxBudget')} className="hover:text-rose-500 mr-1">✕</button>
              </span>
            )}
          </div>
        )}
      </div>

      {campaigns.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {campaigns.map((c) => {
            const match = getMatchResult?.(c);
            return (
              <CampaignCard
                key={c.id}
                campaign={c}
                onViewDetails={onViewDetails}
                onNotify={onNotify}
                isBookmarked={bookmarkedIds.includes(c.id)}
                onToggleBookmark={onToggleBookmark}
                matchScore={match?.score}
                matchReasons={match?.reasons}
              />
            );
          })}
        </div>
      ) : (
        <div className="p-16 text-center bg-white rounded-[2.5rem] border-2 border-dashed border-slate-200">
          <div className="text-5xl mb-4 opacity-30">📭</div>
          <p className="text-slate-500 font-bold text-sm">{emptyMessage}</p>
        </div>
      )}
    </div>
  );
};

export default Marketplace;
