import React, { useState } from 'react';
import { ApiKeyItem } from '../types';

interface DeveloperPortalProps {
  apiKeys: ApiKeyItem[];
  onGenerateKey: (label: string) => void;
  onDeleteKey: (id: string) => void;
  onNotify: (message: string) => void;
}

const DeveloperPortal: React.FC<DeveloperPortalProps> = ({
  apiKeys,
  onGenerateKey,
  onDeleteKey,
  onNotify
}) => {
  const [newLabel, setNewLabel] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [activeDoc, setActiveDoc] = useState<'quickstart' | 'endpoints' | 'webhooks'>('quickstart');

  const handleCreate = () => {
    onGenerateKey(newLabel.trim() || 'کلید تست جدید');
    setNewLabel('');
  };

  const handleCopy = async (item: ApiKeyItem) => {
    try {
      await navigator.clipboard.writeText(item.key);
      setCopiedId(item.id);
      setTimeout(() => setCopiedId(null), 1800);
      onNotify(`کلید «${item.label}» کپی شد.`);
    } catch {
      onNotify('امکان کپی خودکار در این مرورگر وجود نداشت.');
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-16">
      <div className="bg-slate-900 text-white p-8 sm:p-10 rounded-[2.5rem] shadow-xl relative overflow-hidden">
        <div className="relative z-10 flex flex-col lg:flex-row items-center gap-6">
          <div className="shrink-0 w-20 h-20 bg-white/10 rounded-3xl flex items-center justify-center text-3xl">
            ⚡
          </div>
          <div className="flex-1 text-center lg:text-right">
            <h2 className="text-2xl sm:text-3xl font-black mb-2">مرکز توسعه‌دهندگان AdAuction</h2>
            <p className="text-slate-300 text-xs sm:text-sm max-w-2xl leading-relaxed">
              کلیدهای دسترسی، مستندات سرویس‌ها و نمونه کدهای اتصال را در این بخش مدیریت کنید.
            </p>
          </div>
          <div className="w-full lg:w-auto flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              placeholder="نام کلید (مثلاً سرور تست)"
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              className="bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-xs text-white placeholder:text-slate-400 outline-none focus:border-indigo-400"
            />
            <button
              onClick={handleCreate}
              className="bg-white text-slate-900 px-6 py-3 rounded-xl font-black text-xs hover:bg-indigo-50 transition-colors whitespace-nowrap"
            >
              + تولید کلید جدید
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white p-6 sm:p-8 rounded-[2.5rem] border border-slate-100 shadow-xs">
            <h3 className="text-base font-black text-slate-800 mb-5 flex items-center justify-between">
              <span className="flex items-center gap-2">🔑 مدیریت کلیدهای دسترسی</span>
              <span className="text-xs font-bold text-slate-400">{apiKeys.length} کلید فعال</span>
            </h3>
            <div className="space-y-3">
              {apiKeys.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-400 font-bold bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                  کلیدی تعریف نشده است. از دکمه بالا یک کلید جدید بسازید.
                </div>
              ) : (
                apiKeys.map((k) => (
                  <div
                    key={k.id}
                    className="p-4 bg-slate-50 rounded-2xl border border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 bg-indigo-100 text-indigo-700 rounded-xl flex items-center justify-center font-black text-[10px] shrink-0">
                        KEY
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-black text-slate-800 truncate">{k.label}</p>
                        <p className="text-[11px] text-slate-500 font-mono truncate mt-0.5" dir="ltr">{k.key}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 justify-end">
                      <span className="text-[10px] font-bold text-slate-400">{k.date}</span>
                      <button
                        onClick={() => handleCopy(k)}
                        className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-bold text-slate-600 hover:text-indigo-600 hover:border-indigo-200"
                      >
                        {copiedId === k.id ? '✓ کپی شد' : 'کپی'}
                      </button>
                      <button
                        onClick={() => onDeleteKey(k.id)}
                        className="px-3 py-1.5 rounded-lg bg-rose-50 text-xs font-bold text-rose-600 hover:bg-rose-100"
                      >
                        حذف
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="bg-slate-900 p-6 sm:p-8 rounded-[2.5rem] text-white shadow-lg">
            <div className="flex flex-wrap gap-2 mb-5">
              {[
                { id: 'quickstart', label: 'شروع سریع (Node.js)' },
                { id: 'endpoints', label: 'مسیرهای فعال سرور' },
                { id: 'webhooks', label: 'رویدادهای Webhook' }
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveDoc(tab.id as typeof activeDoc)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
                    activeDoc === tab.id ? 'bg-indigo-600 text-white' : 'bg-white/10 text-slate-300 hover:bg-white/20'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {activeDoc === 'quickstart' && (
              <pre
                dir="ltr"
                className="text-[11px] font-mono text-indigo-200 leading-relaxed overflow-x-auto p-4 bg-black/30 rounded-2xl border border-white/10"
              >
{`// تولید بریف کمپین از طریق سرور AdAuction
const res = await fetch('/api/ai/campaign-description', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    productName: 'معرفی اپلیکیشن فیتنس',
    targetAudience: 'علاقه‌مندان به ورزش خانگی',
    niche: 'ورزشی',
    platforms: ['اینستاگرام']
  })
});
const { description } = await res.json();`}
              </pre>
            )}

            {activeDoc === 'endpoints' && (
              <div className="space-y-3 text-xs" dir="ltr">
                <div className="p-3.5 rounded-xl bg-black/30 border border-white/10 flex items-center gap-3">
                  <span className="bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded font-mono text-[10px]">POST</span>
                  <span className="font-mono text-slate-100">/api/ai/campaign-description</span>
                </div>
                <div className="p-3.5 rounded-xl bg-black/30 border border-white/10 flex items-center gap-3">
                  <span className="bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded font-mono text-[10px]">POST</span>
                  <span className="font-mono text-slate-100">/api/ai/negotiation-advice</span>
                </div>
              </div>
            )}

            {activeDoc === 'webhooks' && (
              <pre
                dir="ltr"
                className="text-[11px] font-mono text-emerald-200 leading-relaxed overflow-x-auto p-4 bg-black/30 rounded-2xl border border-white/10"
              >
{`{
  "event": "deal.escrow_locked",
  "campaignId": "c1",
  "amount": 45000000,
  "currency": "IRT",
  "timestamp": "2026-12-30T09:15:00Z"
}`}
              </pre>
            )}
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-indigo-600 p-7 rounded-[2.5rem] text-white shadow-lg">
            <h4 className="text-base font-black mb-4">خلاصه کلیدها</h4>
            <div className="space-y-4">
              <div className="bg-white/10 p-4 rounded-2xl">
                <p className="text-[10px] text-indigo-200 font-bold mb-1">تعداد کلیدهای فعال</p>
                <p className="text-2xl font-black">{apiKeys.length} کلید</p>
              </div>
              <div className="bg-white/10 p-4 rounded-2xl">
                <p className="text-[10px] text-indigo-200 font-bold mb-1">سرویس‌های متصل</p>
                <p className="text-sm font-black">مشاور مذاکره و بریف هوشمند</p>
              </div>
            </div>
          </div>

          <div className="bg-white p-7 rounded-[2.5rem] border border-slate-100 shadow-xs">
            <h4 className="font-black text-slate-800 mb-3 text-sm">مستندات سریع</h4>
            <div className="space-y-2">
              {[
                { id: 'quickstart' as const, label: 'راهنمای شروع سریع' },
                { id: 'endpoints' as const, label: 'فهرست Endpointها' },
                { id: 'webhooks' as const, label: 'نمونه Payload وب‌هوک' }
              ].map((link) => (
                <button
                  key={link.id}
                  onClick={() => setActiveDoc(link.id)}
                  className={`w-full flex justify-between items-center p-3 rounded-xl text-xs font-bold transition-colors ${
                    activeDoc === link.id
                      ? 'bg-indigo-50 text-indigo-700'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <span>{link.label}</span>
                  <span>←</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DeveloperPortal;
