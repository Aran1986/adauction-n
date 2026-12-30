import React, { useState, useMemo } from 'react';
import { Transaction, TransactionType, Wallet } from '../types';
import { exportToCsv } from '../utils/csv';

interface WalletSectionProps {
  wallet: Wallet;
  onWalletAction: (type: 'DEPOSIT' | 'WITHDRAW', amount: number) => string | null;
  onResolveWithdrawal?: (transactionId: string, action: 'COMPLETE' | 'CANCEL') => void;
}

const getTxStyle = (type: TransactionType) => {
  switch (type) {
    case 'INCOME':
    case 'DEPOSIT':
    case 'ESCROW_REFUND':
      return { icon: type === 'ESCROW_REFUND' ? '↩️' : '💰', bg: 'bg-emerald-50 text-emerald-600', text: 'text-emerald-600', sign: '+' };
    case 'WITHDRAW':
    case 'ESCROW_LOCK':
      return { icon: type === 'ESCROW_LOCK' ? '🔒' : '📤', bg: 'bg-rose-50 text-rose-600', text: 'text-rose-500', sign: '-' };
    case 'ESCROW_RELEASE':
      return { icon: '✅', bg: 'bg-indigo-50 text-indigo-600', text: 'text-indigo-600', sign: '' };
    case 'PLATFORM_FEE':
      return { icon: '🏷️', bg: 'bg-amber-50 text-amber-600', text: 'text-amber-600', sign: '-' };
  }
};

const WalletSection: React.FC<WalletSectionProps> = ({ wallet, onWalletAction, onResolveWithdrawal }) => {
  const [showAction, setShowAction] = useState<'DEPOSIT' | 'WITHDRAW' | null>(null);
  const [amount, setAmount] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [filterType, setFilterType] = useState<'ALL' | TransactionType>('ALL');

  const allFilteredTransactions: Transaction[] = useMemo(() => {
    return filterType === 'ALL'
      ? wallet.transactions
      : wallet.transactions.filter((t) => t.type === filterType);
  }, [wallet.transactions, filterType]);

  const filteredTransactions: Transaction[] = useMemo(() => {
    return showAll ? allFilteredTransactions : allFilteredTransactions.slice(0, 6);
  }, [allFilteredTransactions, showAll]);

  const handleExportCsv = () => {
    const typeLabel: Record<TransactionType, string> = {
      DEPOSIT: 'واریز',
      WITHDRAW: 'برداشت',
      ESCROW_LOCK: 'قفل در امانت',
      ESCROW_RELEASE: 'آزادسازی',
      ESCROW_REFUND: 'عودت وجه',
      PLATFORM_FEE: 'کارمزد پلتفرم',
      INCOME: 'درآمد'
    };
    const statusLabel: Record<Transaction['status'], string> = {
      SUCCESS: 'موفق',
      PENDING: 'در انتظار',
      FAILED: 'ناموفق'
    };
    exportToCsv(
      'adauction-transactions',
      ['شناسه', 'تاریخ', 'نوع', 'شرح', 'مبلغ (تومان)', 'وضعیت'],
      allFilteredTransactions.map((t) => [
        t.id,
        t.timestamp,
        typeLabel[t.type] || t.type,
        t.description,
        t.amount,
        statusLabel[t.status] || t.status
      ])
    );
  };

  const handleAction = () => {
    setError(null);
    setSuccessMsg(null);
    const numericAmount = Number(amount);
    if (!numericAmount || numericAmount <= 0) {
      setError('لطفاً مبلغ معتبر و بیشتر از صفر وارد کنید.');
      return;
    }
    if (!showAction) return;

    const err = onWalletAction(showAction, numericAmount);
    if (err) {
      setError(err);
      return;
    }

    setSuccessMsg(
      showAction === 'DEPOSIT'
        ? `مبلغ ${numericAmount.toLocaleString()} تومان به موجودی قابل برداشت اضافه شد (شبیه‌سازی).`
        : `درخواست برداشت ${numericAmount.toLocaleString()} تومان با موفقیت ثبت شد.`
    );
    setShowAction(null);
    setAmount('');
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-16">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="bg-white p-7 rounded-[2.2rem] border border-slate-100 shadow-xs">
          <p className="text-[10px] font-bold text-slate-400 mb-1">موجودی قابل برداشت</p>
          <h4 className="text-2xl font-black text-slate-800 mb-5">
            {wallet.availableBalance.toLocaleString()} <span className="text-[10px] font-normal text-slate-500">تومان</span>
          </h4>
          <div className="flex gap-2">
            <button
              onClick={() => {
                setShowAction('DEPOSIT');
                setError(null);
              }}
              className="flex-1 bg-indigo-600 text-white py-2.5 rounded-xl text-xs font-black hover:bg-indigo-700 transition-all shadow-md shadow-indigo-100"
            >
              واریز وجه
            </button>
            <button
              onClick={() => {
                setShowAction('WITHDRAW');
                setError(null);
              }}
              className="flex-1 bg-slate-100 text-slate-700 py-2.5 rounded-xl text-xs font-black hover:bg-slate-200 transition-all"
            >
              برداشت
            </button>
          </div>
        </div>

        <div className="bg-amber-500 p-7 rounded-[2.2rem] shadow-lg shadow-amber-100 text-white relative overflow-hidden">
          <div className="absolute -left-2 -top-2 text-white/20 text-6xl">🔒</div>
          <p className="text-[10px] font-bold text-white/80 mb-1">صندوق امانت (Escrow)</p>
          <h4 className="text-2xl font-black mb-3">{wallet.escrowBalance.toLocaleString()} <span className="text-xs font-normal">تومان</span></h4>
          <p className="text-[11px] font-medium leading-relaxed opacity-90">
            این مبالغ تا زمان تایید نهایی محتوا یا صدور رأی داوری مسدود می‌ماند.
          </p>
        </div>

        <div className="bg-indigo-900 p-7 rounded-[2.2rem] shadow-lg shadow-indigo-100 text-white">
          <p className="text-[10px] font-bold text-indigo-300 mb-1">مجموع درآمدهای شما</p>
          <h4 className="text-2xl font-black mb-3">{wallet.totalEarned.toLocaleString()} <span className="text-xs font-normal">تومان</span></h4>
          <p className="text-[11px] text-indigo-200">
            تعداد کل تراکنش‌ها: {wallet.transactions.length}
          </p>
        </div>
      </div>

      {successMsg && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold flex items-center justify-between">
          <span>{successMsg}</span>
          <button onClick={() => setSuccessMsg(null)}>✕</button>
        </div>
      )}

      {showAction && (
        <div className="bg-indigo-50 border border-indigo-200 p-7 rounded-[2.2rem] space-y-4">
          <div className="flex justify-between items-center">
            <h5 className="font-black text-indigo-900 text-base flex items-center gap-2">
              {showAction === 'DEPOSIT' ? '💳 شارژ کیف پول (شبیه‌سازی درگاه)' : '🏦 ثبت درخواست برداشت وجه'}
            </h5>
            <button
              onClick={() => {
                setShowAction(null);
                setError(null);
              }}
              className="w-8 h-8 bg-white text-slate-400 rounded-full flex items-center justify-center hover:text-indigo-600"
            >
              ✕
            </button>
          </div>
          {error && (
            <p className="text-xs font-bold text-rose-600 bg-rose-50 px-3 py-2 rounded-xl border border-rose-200">
              {error}
            </p>
          )}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1 relative">
              <input
                type="number"
                min="1"
                placeholder="مبلغ مورد نظر (تومان)..."
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full bg-white border border-indigo-200 rounded-2xl px-5 py-3.5 text-sm outline-none font-bold focus:ring-2 focus:ring-indigo-300"
              />
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-400">تومان</span>
            </div>
            <button
              onClick={handleAction}
              className="bg-indigo-600 text-white px-8 py-3.5 rounded-2xl font-black text-xs hover:bg-indigo-700 shadow-lg"
            >
              {showAction === 'DEPOSIT' ? 'افزایش موجودی' : 'تایید و ثبت برداشت'}
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {[2000000, 5000000, 10000000, 25000000].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setAmount(String(preset))}
                className="text-[11px] font-bold bg-white text-indigo-700 border border-indigo-100 px-3 py-1.5 rounded-xl hover:bg-indigo-100"
              >
                {preset.toLocaleString()} تومان
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="bg-white rounded-[2.2rem] border border-slate-100 overflow-hidden shadow-xs">
        <div className="p-5 border-b border-slate-100 flex flex-wrap justify-between items-center gap-3">
          <span className="font-black text-slate-800 text-sm flex items-center gap-2">📜 تاریخچه تراکنش‌ها</span>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value as 'ALL' | TransactionType)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-600 outline-none"
            >
              <option value="ALL">همه نوع تراکنش</option>
              <option value="DEPOSIT">واریز</option>
              <option value="WITHDRAW">برداشت</option>
              <option value="ESCROW_LOCK">قفل در امانت</option>
              <option value="ESCROW_RELEASE">آزادسازی</option>
              <option value="ESCROW_REFUND">عودت وجه</option>
              <option value="PLATFORM_FEE">کارمزد پلتفرم</option>
              <option value="INCOME">درآمد</option>
            </select>
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={allFilteredTransactions.length === 0}
              className="text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-100 px-3 py-1.5 rounded-xl hover:bg-emerald-100 disabled:opacity-40 transition-colors"
            >
              📥 خروجی CSV
            </button>
            {allFilteredTransactions.length > 6 && (
              <button
                onClick={() => setShowAll((prev) => !prev)}
                className="text-xs font-bold bg-indigo-50 text-indigo-600 px-3 py-1.5 rounded-xl hover:bg-indigo-100"
              >
                {showAll ? 'نمایش کمتر' : `مشاهده همه (${allFilteredTransactions.length})`}
              </button>
            )}
          </div>
        </div>

        <div className="divide-y divide-slate-50 max-h-[460px] overflow-y-auto custom-scrollbar">
          {filteredTransactions.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-400 font-bold">
              تراکنشی با این فیلتر یافت نشد.
            </div>
          ) : (
            filteredTransactions.map((t) => {
              const style = getTxStyle(t.type);
              return (
                <div key={t.id} className="p-5 flex items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={`w-11 h-11 rounded-2xl flex items-center justify-center text-lg shrink-0 ${style.bg}`}>
                      {style.icon}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-black text-slate-800 truncate">{t.description}</p>
                      <p className="text-[10px] text-slate-400 mt-0.5">{t.timestamp}</p>
                    </div>
                  </div>
                  <div className="text-left shrink-0 flex flex-col items-end gap-1">
                    <p className={`font-black text-sm ${style.text}`}>
                      {style.sign}{t.amount.toLocaleString()}
                    </p>
                    <div className="flex items-center gap-1.5">
                      {t.type === 'WITHDRAW' && t.status === 'PENDING' && onResolveWithdrawal && (
                        <>
                          <button
                            type="button"
                            onClick={() => onResolveWithdrawal(t.id, 'COMPLETE')}
                            className="text-[9px] font-black px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                          >
                            تسویه شد
                          </button>
                          <button
                            type="button"
                            onClick={() => onResolveWithdrawal(t.id, 'CANCEL')}
                            className="text-[9px] font-black px-2 py-0.5 rounded-full bg-rose-50 text-rose-600 hover:bg-rose-100"
                          >
                            لغو و بازگشت
                          </button>
                        </>
                      )}
                      <span
                        className={`text-[9px] font-black px-2 py-0.5 rounded-full ${
                          t.status === 'SUCCESS'
                            ? 'bg-emerald-50 text-emerald-600'
                            : t.status === 'PENDING'
                              ? 'bg-amber-50 text-amber-600'
                              : 'bg-rose-50 text-rose-600'
                        }`}
                      >
                        {t.status === 'SUCCESS' ? 'موفق' : t.status === 'PENDING' ? 'در انتظار' : 'ناموفق'}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

export default WalletSection;
