import React, { useMemo } from 'react';
import { User, Campaign, DealStatus, Platform } from '../types';
import { getPlatformIcon } from '../constants';

interface DashboardProps {
  user: User;
  campaigns: Campaign[];
  showBalance: boolean;
  onNavigate: (tab: string) => void;
}

const Dashboard: React.FC<DashboardProps> = ({ user, campaigns, showBalance, onNavigate }) => {
  const metrics = useMemo(() => {
    const activeDeals = campaigns.filter(
      (c) => c.status !== DealStatus.COMPLETED && c.status !== DealStatus.OPEN
    ).length;
    const completedDeals = campaigns.filter((c) => c.status === DealStatus.COMPLETED).length;
    const closedTotal = activeDeals + completedDeals;
    const completionRate = closedTotal > 0 ? Math.round((completedDeals / closedTotal) * 100) : 0;
    const totalBids = campaigns.reduce((acc, c) => acc + c.bids.length, 0);
    const openCount = campaigns.filter((c) => c.status === DealStatus.OPEN).length;
    const disputedCount = campaigns.filter((c) => c.status === DealStatus.DISPUTED).length;

    const platformBudgetMap = new Map<Platform, number>();
    campaigns.forEach((c) => {
      platformBudgetMap.set(c.platform, (platformBudgetMap.get(c.platform) || 0) + (c.finalPrice || c.budget));
    });
    const maxPlatformBudget = Math.max(1, ...Array.from(platformBudgetMap.values()));
    const platformBreakdown = Array.from(platformBudgetMap.entries()).map(([platform, budget]) => ({
      platform,
      budget,
      pct: Math.max(10, Math.round((budget / maxPlatformBudget) * 100))
    }));

    return {
      activeDeals,
      completedDeals,
      completionRate,
      totalBids,
      openCount,
      disputedCount,
      platformBreakdown
    };
  }, [campaigns]);

  const stats = [
    {
      label: 'کل درآمد ثبت‌شده',
      value: showBalance ? user.wallet.totalEarned.toLocaleString() : '••••••',
      unit: showBalance ? 'تومان' : '',
      icon: '💰',
      sub: `${user.wallet.transactions.length} تراکنش`
    },
    {
      label: 'قراردادهای در جریان',
      value: metrics.activeDeals.toString(),
      unit: 'مورد',
      icon: '🚀',
      sub: `${metrics.openCount} کمپین باز در بازارچه`
    },
    {
      label: 'نرخ تکمیل قراردادها',
      value: metrics.completionRate.toString(),
      unit: 'درصد',
      icon: '📈',
      sub: `${metrics.completedDeals} تکمیل‌شده • ${metrics.disputedCount} اختلاف`
    },
    {
      label: 'مجموع پیشنهادهای ثبت‌شده',
      value: metrics.totalBids.toString(),
      unit: 'پیشنهاد',
      icon: '🤝',
      sub: `در ${campaigns.length} کمپین`
    }
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-xs hover:shadow-md transition-all"
          >
            <div className="flex justify-between items-start mb-4">
              <div className="w-11 h-11 bg-indigo-50 rounded-2xl flex items-center justify-center text-xl">
                {stat.icon}
              </div>
              <span className="text-[10px] font-bold text-slate-400">{stat.sub}</span>
            </div>
            <p className="text-[11px] font-bold text-slate-400 mb-1">{stat.label}</p>
            <h4 className="text-xl font-black text-slate-800">
              {stat.value}{' '}
              {stat.unit && <span className="text-[10px] font-normal text-slate-400">{stat.unit}</span>}
            </h4>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white p-6 sm:p-8 rounded-[2.5rem] border border-slate-100 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
            <h3 className="text-base font-black text-slate-800 flex items-center gap-2">
              <span className="w-8 h-8 bg-indigo-50 rounded-lg flex items-center justify-center text-sm">📊</span>
              توزیع حجم بودجه کمپین‌ها بر اساس پلتفرم
            </h3>
            <button
              onClick={() => onNavigate('analytics')}
              className="text-xs font-bold text-indigo-600 hover:underline"
            >
              تحلیل کامل ←
            </button>
          </div>

          {metrics.platformBreakdown.length === 0 ? (
            <div className="h-56 flex items-center justify-center text-xs text-slate-400 font-bold">
              هنوز کمپینی ثبت نشده است.
            </div>
          ) : (
            <div className="h-60 flex items-end gap-4 sm:gap-6 px-2 pt-8">
              {metrics.platformBreakdown.map((item) => (
                <div key={item.platform} className="flex-1 h-full flex flex-col items-center justify-end group relative">
                  <div className="mb-2 text-[10px] font-black text-slate-600 opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                    {(item.budget / 1000000).toFixed(1)}M
                  </div>
                  <div
                    className="w-full max-w-16 bg-indigo-500/85 hover:bg-indigo-600 rounded-t-2xl transition-all duration-500"
                    style={{ height: `${item.pct}%` }}
                  />
                  <div className="mt-3 text-center">
                    <span className="text-sm block">{getPlatformIcon(item.platform)}</span>
                    <span className="text-[10px] font-bold text-slate-500 whitespace-nowrap">{item.platform}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white p-6 sm:p-8 rounded-[2.5rem] border border-slate-100 shadow-xs flex flex-col justify-between gap-5">
          <div>
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-base font-black text-slate-800">توزیع موجودی</h3>
              <button
                onClick={() => onNavigate('wallet')}
                className="text-xs font-bold text-indigo-600 hover:underline"
              >
                کیف پول
              </button>
            </div>
            <div className="space-y-3.5">
              <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-100">
                <p className="text-[10px] text-emerald-700 font-bold mb-1">قابل برداشت</p>
                <p className="text-lg font-black text-emerald-900">
                  {showBalance ? user.wallet.availableBalance.toLocaleString() : '••••••'}{' '}
                  {showBalance && <span className="text-[10px] font-normal">تومان</span>}
                </p>
              </div>
              <div className="p-4 bg-amber-50 rounded-2xl border border-amber-100">
                <p className="text-[10px] text-amber-700 font-bold mb-1">در صندوق امانت</p>
                <p className="text-lg font-black text-amber-900">
                  {showBalance ? user.wallet.escrowBalance.toLocaleString() : '••••••'}{' '}
                  {showBalance && <span className="text-[10px] font-normal">تومان</span>}
                </p>
              </div>
              <div className="p-4 bg-indigo-50 rounded-2xl border border-indigo-100">
                <p className="text-[10px] text-indigo-700 font-bold mb-1">مجموع درآمد</p>
                <p className="text-lg font-black text-indigo-900">
                  {showBalance ? user.wallet.totalEarned.toLocaleString() : '••••••'}{' '}
                  {showBalance && <span className="text-[10px] font-normal">تومان</span>}
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-2">
            <button
              onClick={() => onNavigate('marketplace')}
              className="py-2.5 rounded-xl bg-slate-900 text-white text-xs font-black hover:bg-indigo-700 transition-colors"
            >
              بازارچه
            </button>
            <button
              onClick={() => onNavigate('my-deals')}
              className="py-2.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-black hover:bg-slate-200 transition-colors"
            >
              قراردادها
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
