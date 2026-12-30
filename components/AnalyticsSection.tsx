import React, { useMemo } from 'react';
import { Campaign, Chat, DealStatus, Platform, User } from '../types';
import { getPlatformIcon } from '../constants';

interface AnalyticsSectionProps {
  campaigns: Campaign[];
  chats: Chat[];
  user: User;
}

const AnalyticsSection: React.FC<AnalyticsSectionProps> = ({ campaigns, chats, user }) => {
  const analytics = useMemo(() => {
    const totalBudget = campaigns.reduce((sum, c) => sum + (c.finalPrice || c.budget), 0);
    const avgBudget = campaigns.length > 0 ? Math.round(totalBudget / campaigns.length) : 0;
    const totalBids = campaigns.reduce((sum, c) => sum + c.bids.length, 0);
    const avgBidsPerCampaign = campaigns.length > 0 ? (totalBids / campaigns.length).toFixed(1) : '0';
    const totalMessages = chats.reduce((sum, ch) => sum + ch.messages.length, 0);

    const statusCounts = Object.values(DealStatus).map((status) => {
      const count = campaigns.filter((c) => c.status === status).length;
      const pct = campaigns.length > 0 ? Math.round((count / campaigns.length) * 100) : 0;
      return { status, count, pct };
    });

    const platformMap = new Map<Platform, { count: number; budget: number }>();
    campaigns.forEach((c) => {
      const current = platformMap.get(c.platform) || { count: 0, budget: 0 };
      platformMap.set(c.platform, {
        count: current.count + 1,
        budget: current.budget + (c.finalPrice || c.budget)
      });
    });
    const platformStats = Array.from(platformMap.entries()).sort((a, b) => b[1].budget - a[1].budget);

    const nicheMap = new Map<string, number>();
    campaigns.forEach((c) => {
      const key = c.niche || 'دسته‌بندی‌نشده';
      nicheMap.set(key, (nicheMap.get(key) || 0) + 1);
    });
    const nicheStats = Array.from(nicheMap.entries()).sort((a, b) => b[1] - a[1]);

    const completedCount = campaigns.filter((c) => c.status === DealStatus.COMPLETED).length;
    const lockedCount = campaigns.filter((c) =>
      c.status === DealStatus.ESCROW_LOCKED || c.status === DealStatus.WORK_SUBMITTED
    ).length;

    return {
      totalBudget,
      avgBudget,
      totalBids,
      avgBidsPerCampaign,
      totalMessages,
      statusCounts,
      platformStats,
      nicheStats,
      completedCount,
      lockedCount
    };
  }, [campaigns, chats]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-xs">
          <p className="text-[11px] font-bold text-slate-400 mb-1">ارزش کل کمپین‌ها</p>
          <p className="text-xl font-black text-indigo-700">
            {analytics.totalBudget.toLocaleString()} <span className="text-[10px] font-normal text-slate-400">تومان</span>
          </p>
          <p className="text-[10px] text-slate-500 mt-2">میانگین هر کمپین: {analytics.avgBudget.toLocaleString()} تومان</p>
        </div>

        <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-xs">
          <p className="text-[11px] font-bold text-slate-400 mb-1">میانگین پیشنهاد به ازای کمپین</p>
          <p className="text-xl font-black text-emerald-700">{analytics.avgBidsPerCampaign}</p>
          <p className="text-[10px] text-slate-500 mt-2">مجموع پیشنهادها: {analytics.totalBids} مورد</p>
        </div>

        <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-xs">
          <p className="text-[11px] font-bold text-slate-400 mb-1">پیام‌های مذاکره</p>
          <p className="text-xl font-black text-sky-700">{analytics.totalMessages}</p>
          <p className="text-[10px] text-slate-500 mt-2">در {chats.filter((c) => c.messages.length > 0).length} گفتگوی فعال</p>
        </div>

        <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-xs">
          <p className="text-[11px] font-bold text-slate-400 mb-1">امتیاز کیفی حساب</p>
          <p className="text-xl font-black text-amber-600">{user.averageRating} / 5</p>
          <p className="text-[10px] text-slate-500 mt-2">از {user.reviewsCount} نظر ثبت‌شده</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-6 sm:p-8 rounded-[2.5rem] border border-slate-100 shadow-xs space-y-5">
          <h3 className="text-base font-black text-slate-800">وضعیت قراردادها</h3>
          <div className="space-y-4">
            {analytics.statusCounts.map((row) => (
              <div key={row.status} className="space-y-1.5">
                <div className="flex justify-between text-xs font-bold">
                  <span className="text-slate-700">{row.status}</span>
                  <span className="text-slate-500">{row.count} مورد ({row.pct}%)</span>
                </div>
                <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-indigo-600 rounded-full transition-all duration-500"
                    style={{ width: `${row.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white p-6 sm:p-8 rounded-[2.5rem] border border-slate-100 shadow-xs space-y-5">
          <h3 className="text-base font-black text-slate-800">عملکرد به تفکیک پلتفرم</h3>
          <div className="space-y-3">
            {analytics.platformStats.length === 0 ? (
              <p className="text-xs text-slate-400 font-bold">داده‌ای وجود ندارد.</p>
            ) : (
              analytics.platformStats.map(([platform, data]) => {
                const share = analytics.totalBudget > 0 ? Math.round((data.budget / analytics.totalBudget) * 100) : 0;
                return (
                  <div key={platform} className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-black text-slate-800 flex items-center gap-2">
                        <span>{getPlatformIcon(platform)}</span>
                        {platform}
                      </span>
                      <span className="font-bold text-indigo-700">
                        {data.budget.toLocaleString()} تومان ({data.count} کمپین)
                      </span>
                    </div>
                    <div className="h-2 bg-white rounded-full overflow-hidden border border-slate-100">
                      <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${share}%` }} />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      <div className="bg-white p-6 sm:p-8 rounded-[2.5rem] border border-slate-100 shadow-xs">
        <h3 className="text-base font-black text-slate-800 mb-4">پراکندگی حوزه‌های فعالیت (Niches)</h3>
        <div className="flex flex-wrap gap-3">
          {analytics.nicheStats.map(([niche, count]) => (
            <div key={niche} className="bg-indigo-50 border border-indigo-100 rounded-2xl px-4 py-3 flex items-center gap-3">
              <span className="text-xs font-black text-indigo-800">#{niche}</span>
              <span className="text-xs font-bold bg-white text-indigo-600 px-2 py-0.5 rounded-lg">{count} کمپین</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default AnalyticsSection;
