import React, { useMemo } from 'react';
import { Campaign, Chat, DealStatus, Platform, User } from '../types';
import { getPlatformIcon } from '../constants';
import { exportToCsv } from '../utils/csv';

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

    const trackedCampaigns = campaigns.filter((c) => Boolean(c.metrics));
    const totalViews = trackedCampaigns.reduce((sum, c) => sum + (c.metrics?.views || 0), 0);
    const totalClicks = trackedCampaigns.reduce((sum, c) => sum + (c.metrics?.clicks || 0), 0);
    const totalConversions = trackedCampaigns.reduce((sum, c) => sum + (c.metrics?.conversions || 0), 0);
    const totalRevenue = trackedCampaigns.reduce((sum, c) => sum + (c.metrics?.revenue || 0), 0);
    const trackedSpend = trackedCampaigns.reduce((sum, c) => sum + (c.finalPrice || c.budget), 0);

    const ctr = totalViews > 0 ? Number(((totalClicks / totalViews) * 100).toFixed(2)) : 0;
    const cpc = totalClicks > 0 ? Math.round(trackedSpend / totalClicks) : 0;
    const conversionRate = totalClicks > 0 ? Number(((totalConversions / totalClicks) * 100).toFixed(2)) : 0;
    const roi = trackedSpend > 0 ? Number((((totalRevenue - trackedSpend) / trackedSpend) * 100).toFixed(1)) : 0;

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
      lockedCount,
      trackedCampaigns,
      totalViews,
      totalClicks,
      totalConversions,
      totalRevenue,
      trackedSpend,
      ctr,
      cpc,
      conversionRate,
      roi
    };
  }, [campaigns, chats]);

  const handleExportReport = () => {
    exportToCsv(
      'adauction-analytics-report',
      [
        'عنوان کمپین',
        'پلتفرم',
        'حوزه',
        'وضعیت',
        'هزینه (تومان)',
        'بازدید',
        'کلیک',
        'تبدیل',
        'درآمد (تومان)',
        'CTR (%)',
        'CPC (تومان)',
        'ROI (%)'
      ],
      campaigns.map((c) => {
        const spend = c.finalPrice || c.budget;
        const m = c.metrics;
        const cCtr = m && m.views > 0 ? ((m.clicks / m.views) * 100).toFixed(2) : '';
        const cCpc = m && m.clicks > 0 ? Math.round(spend / m.clicks) : '';
        const cRoi = m && spend > 0 ? (((m.revenue - spend) / spend) * 100).toFixed(1) : '';
        return [
          c.title,
          c.platform,
          c.niche || '',
          c.status,
          spend,
          m?.views ?? '',
          m?.clicks ?? '',
          m?.conversions ?? '',
          m?.revenue ?? '',
          cCtr,
          cCpc,
          cRoi
        ];
      })
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-5 rounded-[2rem] border border-slate-100 shadow-xs">
        <div>
          <h3 className="text-base font-black text-slate-800">گزارش جامع عملکرد و بازگشت سرمایه (ROI)</h3>
          <p className="text-[11px] text-slate-400 font-bold mt-0.5">
            {analytics.trackedCampaigns.length} کمپین دارای آمار ثبت‌شده از مجموع {campaigns.length} کمپین
          </p>
        </div>
        <button
          type="button"
          onClick={handleExportReport}
          className="bg-emerald-600 text-white px-4 py-2.5 rounded-xl text-xs font-black hover:bg-emerald-700 transition-colors shadow-sm"
        >
          📥 خروجی CSV گزارش
        </button>
      </div>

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

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <div className="bg-gradient-to-br from-indigo-600 to-indigo-700 text-white p-6 rounded-[2rem] shadow-md">
          <p className="text-[11px] font-bold text-indigo-200 mb-1">نرخ کلیک (CTR)</p>
          <p className="text-2xl font-black">{analytics.ctr}%</p>
          <p className="text-[10px] text-indigo-100 mt-2">
            {analytics.totalClicks.toLocaleString()} کلیک از {analytics.totalViews.toLocaleString()} بازدید
          </p>
        </div>
        <div className="bg-white p-6 rounded-[2rem] border border-indigo-100 shadow-xs">
          <p className="text-[11px] font-bold text-slate-400 mb-1">هزینه به ازای کلیک (CPC)</p>
          <p className="text-xl font-black text-slate-800">
            {analytics.cpc.toLocaleString()} <span className="text-[10px] font-normal text-slate-400">تومان</span>
          </p>
          <p className="text-[10px] text-slate-500 mt-2">بر اساس {analytics.trackedSpend.toLocaleString()} تومان هزینه</p>
        </div>
        <div className="bg-white p-6 rounded-[2rem] border border-emerald-100 shadow-xs">
          <p className="text-[11px] font-bold text-slate-400 mb-1">نرخ تبدیل (Conversion)</p>
          <p className="text-xl font-black text-emerald-700">{analytics.conversionRate}%</p>
          <p className="text-[10px] text-slate-500 mt-2">{analytics.totalConversions.toLocaleString()} خرید / اقدام موفق</p>
        </div>
        <div className={`p-6 rounded-[2rem] border shadow-xs ${analytics.roi >= 0 ? 'bg-emerald-50 border-emerald-200' : 'bg-rose-50 border-rose-200'}`}>
          <p className="text-[11px] font-bold text-slate-500 mb-1">بازگشت سرمایه (ROI)</p>
          <p className={`text-2xl font-black ${analytics.roi >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
            {analytics.roi >= 0 ? `+${analytics.roi}%` : `${analytics.roi}%`}
          </p>
          <p className="text-[10px] text-slate-600 mt-2">درآمد کل: {analytics.totalRevenue.toLocaleString()} تومان</p>
        </div>
      </div>

      {analytics.trackedCampaigns.length > 0 && (
        <div className="bg-white p-6 sm:p-8 rounded-[2.5rem] border border-slate-100 shadow-xs space-y-4">
          <h3 className="text-base font-black text-slate-800">جزئیات کمپین‌های دارای آمار ردیابی (UTM / ROI)</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-slate-400 font-bold">
                  <th className="py-3 px-2">کمپین</th>
                  <th className="py-3 px-2">بازدید</th>
                  <th className="py-3 px-2">کلیک</th>
                  <th className="py-3 px-2">CTR</th>
                  <th className="py-3 px-2">تبدیل</th>
                  <th className="py-3 px-2">درآمد</th>
                  <th className="py-3 px-2">ROI</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {analytics.trackedCampaigns.map((c) => {
                  const m = c.metrics!;
                  const spend = c.finalPrice || c.budget;
                  const cCtr = m.views > 0 ? ((m.clicks / m.views) * 100).toFixed(2) : '0';
                  const cRoi = spend > 0 ? Number((((m.revenue - spend) / spend) * 100).toFixed(1)) : 0;
                  return (
                    <tr key={c.id} className="hover:bg-slate-50/60">
                      <td className="py-3 px-2 font-black text-slate-800 whitespace-nowrap">
                        {getPlatformIcon(c.platform)} {c.title}
                      </td>
                      <td className="py-3 px-2 font-bold text-slate-600">{m.views.toLocaleString()}</td>
                      <td className="py-3 px-2 font-bold text-slate-600">{m.clicks.toLocaleString()}</td>
                      <td className="py-3 px-2 font-bold text-indigo-600">{cCtr}%</td>
                      <td className="py-3 px-2 font-bold text-slate-600">{m.conversions.toLocaleString()}</td>
                      <td className="py-3 px-2 font-bold text-emerald-700">{m.revenue.toLocaleString()}</td>
                      <td className={`py-3 px-2 font-black ${cRoi >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                        {cRoi >= 0 ? `+${cRoi}%` : `${cRoi}%`}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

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
