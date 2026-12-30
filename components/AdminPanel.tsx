import React from 'react';
import { Campaign, DealStatus, InfluencerProfile, Transaction, UserRole } from '../types';
import { getPlatformIcon } from '../constants';

interface AdminPanelProps {
  currentRole: UserRole;
  onSwitchToAdmin: () => void;
  campaigns: Campaign[];
  transactions: Transaction[];
  influencers: InfluencerProfile[];
  platformFeePercent: number;
  onUpdateFeePercent: (fee: number) => void;
  onResolveDispute: (campaignId: string, resolution: 'REFUND_BRAND' | 'RELEASE_INFLUENCER') => void;
  onResolveWithdrawal: (transactionId: string, action: 'COMPLETE' | 'CANCEL') => void;
  onToggleInfluencerVerification: (influencerId: string) => void;
  onOpenCampaign: (campaignId: string) => void;
}

const AdminPanel: React.FC<AdminPanelProps> = ({
  currentRole,
  onSwitchToAdmin,
  campaigns,
  transactions,
  influencers,
  platformFeePercent,
  onUpdateFeePercent,
  onResolveDispute,
  onResolveWithdrawal,
  onToggleInfluencerVerification,
  onOpenCampaign
}) => {
  const disputedCampaigns = campaigns.filter((c) => c.status === DealStatus.DISPUTED);
  const pendingWithdrawals = transactions.filter((t) => t.type === 'WITHDRAW' && t.status === 'PENDING');
  const unverifiedInfluencers = influencers.filter((i) => !i.isVerified);

  if (currentRole !== UserRole.ADMIN) {
    return (
      <div className="max-w-xl mx-auto bg-white p-10 rounded-[2.5rem] border border-slate-100 shadow-xs text-center space-y-5">
        <div className="w-20 h-20 bg-amber-50 text-amber-600 rounded-3xl flex items-center justify-center text-4xl mx-auto">
          🛡️
        </div>
        <h3 className="text-xl font-black text-slate-800">دسترسی ویژه مدیر حل اختلاف</h3>
        <p className="text-xs text-slate-500 leading-relaxed">
          برای مدیریت پرونده‌های اختلاف، تایید برداشت‌های معلق، صدور تیک آبی و تنظیم درصد کارمزد پلتفرم، نقش کاربری خود را به «مدیر حل اختلاف» تغییر دهید.
        </p>
        <button
          onClick={onSwitchToAdmin}
          className="bg-indigo-600 text-white px-7 py-3 rounded-2xl text-xs font-black hover:bg-indigo-700 shadow-lg"
        >
          تغییر نقش به مدیر حل اختلاف
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-16">
      {/* KPI strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-[2rem] border border-rose-100 shadow-xs">
          <p className="text-[11px] font-bold text-slate-400 mb-1">پرونده‌های حل اختلاف</p>
          <p className="text-2xl font-black text-rose-600">{disputedCampaigns.length}</p>
        </div>
        <div className="bg-white p-5 rounded-[2rem] border border-amber-100 shadow-xs">
          <p className="text-[11px] font-bold text-slate-400 mb-1">برداشت‌های معلق</p>
          <p className="text-2xl font-black text-amber-600">{pendingWithdrawals.length}</p>
        </div>
        <div className="bg-white p-5 rounded-[2rem] border border-sky-100 shadow-xs">
          <p className="text-[11px] font-bold text-slate-400 mb-1">در انتظار تیک آبی</p>
          <p className="text-2xl font-black text-sky-600">{unverifiedInfluencers.length}</p>
        </div>
        <div className="bg-white p-5 rounded-[2rem] border border-indigo-100 shadow-xs flex flex-col justify-between">
          <p className="text-[11px] font-bold text-slate-400 mb-2">کارمزد پلتفرم (%)</p>
          <div className="flex items-center gap-2">
            <input
              type="number"
              min="0"
              max="30"
              value={platformFeePercent}
              onChange={(e) => onUpdateFeePercent(Math.min(30, Math.max(0, Number(e.target.value) || 0)))}
              className="w-20 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-sm font-black outline-none"
            />
            <span className="text-xs font-bold text-indigo-700">درصد از هر قرارداد</span>
          </div>
        </div>
      </div>

      {/* Disputes */}
      <div className="bg-white p-6 sm:p-7 rounded-[2.2rem] border border-slate-100 shadow-xs space-y-4">
        <h3 className="text-base font-black text-slate-800 flex items-center gap-2">
          <span>⚖️</span> پرونده‌های اختلاف ({disputedCampaigns.length})
        </h3>
        {disputedCampaigns.length === 0 ? (
          <div className="p-8 text-center text-xs font-bold text-slate-400 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
            هیچ پرونده اختلاف فعالی وجود ندارد.
          </div>
        ) : (
          <div className="space-y-3">
            {disputedCampaigns.map((c) => (
              <div key={c.id} className="p-5 rounded-2xl bg-rose-50/50 border border-rose-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span>{getPlatformIcon(c.platform)}</span>
                    <h4 className="text-sm font-black text-slate-800">{c.title}</h4>
                  </div>
                  <p className="text-xs text-rose-800 font-bold">
                    دلیل: {c.dispute?.reason || 'ثبت نشده'}
                  </p>
                  <p className="text-[10px] text-slate-500">
                    مبلغ مورد اختلاف: {(c.finalPrice || c.budget).toLocaleString()} تومان
                  </p>
                </div>
                <div className="flex flex-wrap gap-2 shrink-0">
                  <button
                    onClick={() => onOpenCampaign(c.id)}
                    className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50"
                  >
                    مشاهده چت/مدارک
                  </button>
                  <button
                    onClick={() => onResolveDispute(c.id, 'REFUND_BRAND')}
                    className="px-4 py-2 rounded-xl bg-amber-500 text-white text-xs font-black hover:bg-amber-600"
                  >
                    عودت به برند
                  </button>
                  <button
                    onClick={() => onResolveDispute(c.id, 'RELEASE_INFLUENCER')}
                    className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-black hover:bg-emerald-700"
                  >
                    آزادسازی برای اینفلوئنسر
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Pending withdrawals */}
      <div className="bg-white p-6 sm:p-7 rounded-[2.2rem] border border-slate-100 shadow-xs space-y-4">
        <h3 className="text-base font-black text-slate-800 flex items-center gap-2">
          <span>🏦</span> درخواست‌های برداشت معلق ({pendingWithdrawals.length})
        </h3>
        {pendingWithdrawals.length === 0 ? (
          <div className="p-8 text-center text-xs font-bold text-slate-400 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
            درخواست برداشت معلقی وجود ندارد.
          </div>
        ) : (
          <div className="space-y-3">
            {pendingWithdrawals.map((tx) => (
              <div key={tx.id} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-black text-slate-800">{tx.description}</p>
                  <p className="text-[10px] text-slate-400 mt-0.5">{tx.timestamp}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-black text-slate-800 ml-2">{tx.amount.toLocaleString()} تومان</span>
                  <button
                    onClick={() => onResolveWithdrawal(tx.id, 'COMPLETE')}
                    className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-black hover:bg-emerald-700"
                  >
                    تایید و تسویه
                  </button>
                  <button
                    onClick={() => onResolveWithdrawal(tx.id, 'CANCEL')}
                    className="px-3.5 py-2 rounded-xl bg-rose-50 text-rose-600 text-xs font-bold hover:bg-rose-100"
                  >
                    رد و عودت
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Verification queue */}
      <div className="bg-white p-6 sm:p-7 rounded-[2.2rem] border border-slate-100 shadow-xs space-y-4">
        <h3 className="text-base font-black text-slate-800 flex items-center gap-2">
          <span>✅</span> مدیریت تیک آبی اینفلوئنسرها
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {influencers.map((inf) => (
            <div key={inf.id} className="p-4 rounded-2xl border border-slate-200 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <img src={inf.avatar} alt={inf.name} className="w-10 h-10 rounded-xl object-cover shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-black text-slate-800 truncate">{inf.name}</p>
                  <p className="text-[10px] text-slate-400">امتیاز: {inf.averageRating.toFixed(1)} • {inf.completedCampaigns} کمپین</p>
                </div>
              </div>
              <button
                onClick={() => onToggleInfluencerVerification(inf.id)}
                className={`px-3.5 py-1.5 rounded-xl text-[11px] font-black transition-colors shrink-0 ${
                  inf.isVerified
                    ? 'bg-sky-50 text-sky-700 hover:bg-rose-50 hover:text-rose-600'
                    : 'bg-emerald-600 text-white hover:bg-emerald-700'
                }`}
              >
                {inf.isVerified ? 'تاییدشده ✓' : 'اعطای تیک آبی'}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default AdminPanel;
