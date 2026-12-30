import React, { useState } from 'react';
import { AppSettings, Platform, User, UserRole } from '../types';
import { getPlatformIcon } from '../constants';

interface SettingsSectionProps {
  currentUser: User;
  settings: AppSettings;
  onUpdateRole: (role: UserRole) => void;
  onToggleSetting: (id: string) => void;
  onTogglePlatform: (platform: Platform, handle?: string) => void;
  onSaveSettings: () => void;
  onResetDemoData: () => void;
}

const SettingsSection: React.FC<SettingsSectionProps> = ({
  currentUser,
  settings,
  onUpdateRole,
  onToggleSetting,
  onTogglePlatform,
  onSaveSettings,
  onResetDemoData
}) => {
  const [savedFeedback, setSavedFeedback] = useState(false);
  const [connectingPlatform, setConnectingPlatform] = useState<Platform | null>(null);
  const [handleInput, setHandleInput] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  const handleSave = () => {
    onSaveSettings();
    setSavedFeedback(true);
    setTimeout(() => setSavedFeedback(false), 2500);
  };

  const handleConnectSubmit = (platform: Platform) => {
    const cleanHandle = handleInput.trim();
    if (!cleanHandle) return;
    onTogglePlatform(platform, cleanHandle.startsWith('@') ? cleanHandle : `@${cleanHandle}`);
    setConnectingPlatform(null);
    setHandleInput('');
  };

  return (
    <div className="max-w-4xl mx-auto bg-white p-6 sm:p-10 rounded-[2.5rem] border border-slate-100 shadow-xs pb-12">
      <h3 className="text-xl sm:text-2xl font-black text-slate-800 mb-8 flex items-center gap-3">
        <span className="w-11 h-11 bg-slate-50 rounded-2xl flex items-center justify-center text-lg">⚙️</span>
        تنظیمات عملیاتی سیستم
      </h3>

      <div className="space-y-10">
        {/* Role Switcher */}
        <section className="bg-indigo-50 p-6 rounded-3xl border border-indigo-100">
          <h4 className="text-sm font-black text-indigo-900 mb-2 flex items-center gap-2">
            <span>🎭</span> تغییر نقش کاربری (تست سناریو)
          </h4>
          <p className="text-xs text-indigo-700 mb-5 leading-relaxed">
            برای تست چرخه کامل مزایده، سیستم امانت (Escrow) و داوری اختلاف‌ها می‌توانید بین نقش‌ها جابه‌جا شوید.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              { role: UserRole.INFLUENCER, label: 'اینفلوئنسر (مجری)' },
              { role: UserRole.BRAND, label: 'برند (کارفرما)' },
              { role: UserRole.ADMIN, label: 'مدیر حل اختلاف' }
            ].map((item) => (
              <button
                key={item.role}
                onClick={() => onUpdateRole(item.role)}
                className={`py-3.5 px-4 rounded-2xl text-xs font-black transition-all ${
                  currentUser.role === item.role
                    ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-200'
                    : 'bg-white text-indigo-600 border border-indigo-100 hover:bg-indigo-100/50'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </section>

        {/* Toggles */}
        <section>
          <h4 className="text-xs font-black text-slate-400 mb-4">تنظیمات امنیتی و نمایش</h4>
          <div className="space-y-3">
            {settings.toggles.map((s) => (
              <button
                type="button"
                key={s.id}
                onClick={() => onToggleSetting(s.id)}
                className="w-full text-right flex justify-between items-center gap-4 p-5 bg-slate-50 rounded-2xl border border-transparent hover:border-indigo-100 transition-all group"
              >
                <div>
                  <span className="text-xs font-black text-slate-800 group-hover:text-indigo-600 block mb-1">
                    {s.label}
                  </span>
                  <p className="text-[11px] text-slate-500">{s.desc}</p>
                </div>
                <div
                  className={`w-12 h-6 rounded-full p-1 transition-colors shrink-0 flex items-center ${
                    s.active ? 'bg-indigo-600 justify-end' : 'bg-slate-300 justify-start'
                  }`}
                >
                  <div className="w-4 h-4 bg-white rounded-full shadow-xs" />
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* External platforms */}
        <section>
          <h4 className="text-xs font-black text-slate-400 mb-4">اتصال شبکه‌های اجتماعی</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {settings.connectedPlatforms.map((item) => {
              const isConnecting = connectingPlatform === item.platform;
              return (
                <div
                  key={item.platform}
                  className="p-4 border border-slate-200 rounded-2xl hover:bg-slate-50 transition-colors space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <span className="text-xl">{getPlatformIcon(item.platform)}</span>
                      <div>
                        <p className="text-xs font-black text-slate-800">{item.platform}</p>
                        <p className="text-[10px] text-slate-400" dir="ltr">
                          {item.connected ? item.handle || 'متصل' : 'غیرمتصل'}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (item.connected) {
                          onTogglePlatform(item.platform);
                        } else {
                          setConnectingPlatform(isConnecting ? null : item.platform);
                          setHandleInput(item.handle || '');
                        }
                      }}
                      className={`text-[11px] font-black px-3.5 py-1.5 rounded-xl transition-colors ${
                        item.connected
                          ? 'text-rose-600 bg-rose-50 hover:bg-rose-100'
                          : 'text-indigo-600 bg-indigo-50 hover:bg-indigo-100'
                      }`}
                    >
                      {item.connected ? 'قطع اتصال' : isConnecting ? 'انصراف' : 'اتصال'}
                    </button>
                  </div>

                  {!item.connected && isConnecting && (
                    <div className="flex gap-2">
                      <input
                        type="text"
                        dir="ltr"
                        placeholder="@your_handle"
                        value={handleInput}
                        onChange={(e) => setHandleInput(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleConnectSubmit(item.platform)}
                        className="flex-1 bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs outline-none focus:border-indigo-400"
                      />
                      <button
                        type="button"
                        onClick={() => handleConnectSubmit(item.platform)}
                        className="bg-indigo-600 text-white px-4 py-2 rounded-xl text-xs font-black hover:bg-indigo-700"
                      >
                        ثبت
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Demo Reset */}
        <section className="p-5 rounded-3xl bg-rose-50/70 border border-rose-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h4 className="text-xs font-black text-rose-800">بازنشانی داده‌های دمو</h4>
            <p className="text-[11px] text-rose-600 mt-1">
              تمام کمپین‌ها، چت‌ها، تراکنش‌ها و تنظیمات محلی به وضعیت اولیه برمی‌گردند.
            </p>
          </div>
          {confirmReset ? (
            <div className="flex gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  onResetDemoData();
                  setConfirmReset(false);
                }}
                className="bg-rose-600 text-white px-4 py-2 rounded-xl text-xs font-black hover:bg-rose-700"
              >
                بله، بازنشانی شود
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="bg-white text-slate-600 px-4 py-2 rounded-xl text-xs font-bold border border-slate-200"
              >
                انصراف
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="bg-white text-rose-600 border border-rose-200 px-5 py-2.5 rounded-xl text-xs font-black hover:bg-rose-100 shrink-0"
            >
              بازنشانی داده‌ها
            </button>
          )}
        </section>

        <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
          {savedFeedback ? (
            <span className="text-xs font-bold text-emerald-600">✓ تنظیمات در حافظه ذخیره شد.</span>
          ) : (
            <span className="text-[11px] text-slate-400">تغییرات به‌صورت خودکار در حافظه مرورگر ذخیره می‌شوند.</span>
          )}
          <button
            onClick={handleSave}
            className="w-full sm:w-auto bg-slate-900 text-white px-8 py-3.5 rounded-2xl font-black text-xs shadow-lg hover:bg-indigo-700 transition-colors"
          >
            ثبت و نمایش تایید
          </button>
        </div>
      </div>
    </div>
  );
};

export default SettingsSection;
