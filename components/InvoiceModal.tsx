import React from 'react';
import { Campaign, User } from '../types';

interface InvoiceModalProps {
  campaign: Campaign;
  currentUser: User;
  platformFeePercent: number;
  onClose: () => void;
}

const InvoiceModal: React.FC<InvoiceModalProps> = ({
  campaign,
  currentUser,
  platformFeePercent,
  onClose
}) => {
  const grossAmount = campaign.finalPrice || campaign.budget;
  const feePct = campaign.feePercent ?? platformFeePercent;
  const feeAmount = Math.round((grossAmount * feePct) / 100);
  const netAmount = grossAmount - feeAmount;
  const invoiceNumber = `INV-${campaign.id.toUpperCase()}-${new Date().getFullYear()}`;
  const issuedDate = new Date().toLocaleDateString('fa-IR');

  return (
    <div className="fixed inset-0 z-[90] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 print:bg-white print:p-0">
      <div className="bg-white w-full max-w-2xl rounded-[2rem] shadow-2xl overflow-hidden print:shadow-none print:rounded-none">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50 print:hidden">
          <h3 className="text-sm font-black text-slate-800">پیش‌نمایش فاکتور رسمی</h3>
          <div className="flex gap-2">
            <button
              onClick={() => window.print()}
              className="bg-indigo-600 text-white px-4 py-2 rounded-xl text-xs font-black hover:bg-indigo-700"
            >
              🖨️ چاپ / ذخیره PDF
            </button>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full hover:bg-slate-200 text-slate-500"
            >
              ✕
            </button>
          </div>
        </div>

        <div className="p-8 space-y-6 text-slate-800">
          <div className="flex items-start justify-between border-b border-slate-200 pb-5">
            <div>
              <h2 className="text-2xl font-black text-indigo-700">AdAuction</h2>
              <p className="text-xs text-slate-500 mt-1">صورتحساب خدمات همکاری تبلیغاتی و امانت (Escrow)</p>
            </div>
            <div className="text-left text-xs space-y-1">
              <p className="font-black text-slate-800" dir="ltr">{invoiceNumber}</p>
              <p className="text-slate-500">تاریخ صدور: {issuedDate}</p>
              <span className="inline-block bg-emerald-50 text-emerald-700 font-black px-2.5 py-0.5 rounded-lg text-[10px]">
                {campaign.status}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 text-xs bg-slate-50 p-4 rounded-2xl border border-slate-100">
            <div>
              <p className="text-slate-400 font-bold mb-1">صادر شده برای</p>
              <p className="font-black text-slate-800">{currentUser.name}</p>
              <p className="text-slate-500 mt-0.5">شناسه کمپین: {campaign.id}</p>
            </div>
            <div>
              <p className="text-slate-400 font-bold mb-1">مشخصات اجرا</p>
              <p className="font-black text-slate-800">{campaign.platform} • {campaign.adType}</p>
              <p className="text-slate-500 mt-0.5">ددلاین: {campaign.deadline}</p>
            </div>
          </div>

          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="border-b-2 border-slate-200 text-slate-500 text-right">
                <th className="py-2.5">شرح خدمت</th>
                <th className="py-2.5 text-left">مبلغ (تومان)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr>
                <td className="py-3 font-bold text-slate-800">
                  {campaign.title}
                  {campaign.milestones && campaign.milestones.length > 0 && (
                    <span className="block text-[10px] font-normal text-slate-500 mt-0.5">
                      شامل {campaign.milestones.length} مرحله پرداخت
                    </span>
                  )}
                </td>
                <td className="py-3 text-left font-black">{grossAmount.toLocaleString()}</td>
              </tr>
              <tr>
                <td className="py-3 text-rose-600 font-bold">
                  کارمزد پلتفرم و خدمات صندوق امانت ({feePct}%)
                </td>
                <td className="py-3 text-left font-bold text-rose-600">
                  -{feeAmount.toLocaleString()}
                </td>
              </tr>
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-slate-800">
                <td className="py-3 font-black text-sm">مبلغ خالص قابل پرداخت به مجری</td>
                <td className="py-3 text-left font-black text-base text-emerald-700">
                  {netAmount.toLocaleString()} تومان
                </td>
              </tr>
            </tfoot>
          </table>

          {campaign.utmUrl && (
            <div className="text-[10px] bg-indigo-50 p-3 rounded-xl text-indigo-700 break-all" dir="ltr">
              Tracking URL: {campaign.utmUrl}
            </div>
          )}

          <p className="text-[10px] text-slate-400 text-center pt-4 border-t border-slate-100">
            این صورتحساب به‌صورت خودکار توسط پلتفرم AdAuction صادر شده است.
          </p>
        </div>
      </div>
    </div>
  );
};

export default InvoiceModal;
