import React, { useState, useRef, useEffect } from 'react';
import { AppNotification, User } from '../types';
import { getRoleLabel } from '../constants';

interface LayoutProps {
  children: React.ReactNode;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  currentUser: User;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  notifications: AppNotification[];
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  onClearNotifications: () => void;
  onCreateCampaign: () => void;
  activeDealsCount: number;
  chatsCount: number;
  influencersCount?: number;
  pendingAdminCount?: number;
}

const Layout: React.FC<LayoutProps> = ({
  children,
  activeTab,
  setActiveTab,
  currentUser,
  searchQuery,
  onSearchChange,
  notifications,
  onMarkRead,
  onMarkAllRead,
  onClearNotifications,
  onCreateCampaign,
  activeDealsCount,
  chatsCount,
  influencersCount,
  pendingAdminCount
}) => {
  const [showNotifications, setShowNotifications] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const notificationRef = useRef<HTMLDivElement>(null);
  const unreadCount = notifications.filter((n) => !n.read).length;

  const menuItems = [
    { id: 'dashboard', label: 'پیشخوان مدیریتی', icon: '💎', desc: 'آمار واقعی، وضعیت قراردادها و خلاصه مالی.' },
    { id: 'marketplace', label: 'بازارچه کمپین‌ها', icon: '🛒', desc: 'جستجو و فیلتر آگهی‌های باز.' },
    { id: 'influencers', label: 'دایرکتوری اینفلوئنسرها', icon: '🌟', desc: 'جستجو، مقایسه و دعوت مستقیم به همکاری.', badge: influencersCount },
    { id: 'my-deals', label: 'قراردادهای هوشمند', icon: '📝', desc: 'مدیریت اسکرو، تحویل و اختلاف‌ها.', badge: activeDealsCount },
    { id: 'messages', label: 'مرکز گفتگو', icon: '💬', desc: 'مدیریت تمام گفتگوهای کمپین‌ها.', badge: chatsCount },
    { id: 'analytics', label: 'گزارشات تحلیلی', icon: '📊', desc: 'تحلیل داده‌محور پلتفرم‌ها و حوزه‌ها.' },
    { id: 'wallet', label: 'کیف پول و امانت', icon: '💳', desc: 'واریز، برداشت و تاریخچه تراکنش‌ها.' },
    { id: 'admin-panel', label: 'پنل مدیریت و داوری', icon: '🛡️', desc: 'حل اختلاف‌ها، تایید برداشت‌ها و تیک آبی.', badge: pendingAdminCount },
    { id: 'api-dev', label: 'سرویس‌های API', icon: '🚀', desc: 'مدیریت کلیدها و مستندات فنی.' },
    { id: 'profile', label: 'پروفایل حرفه‌ای', icon: '✨', desc: 'ویرایش مشخصات، شبکه‌ها و نظرات.' },
    { id: 'settings', label: 'پیکربندی سیستم', icon: '⚙️', desc: 'تغییر نقش کاربری و تنظیمات.' }
  ];

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (notificationRef.current && !notificationRef.current.contains(event.target as Node)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelectTab = (tabId: string) => {
    setActiveTab(tabId);
    setMobileMenuOpen(false);
  };

  const getNotificationIcon = (type: AppNotification['type']) => {
    switch (type) {
      case 'BID': return '🤝';
      case 'UPDATE': return '✅';
      default: return '🔔';
    }
  };

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden" dir="rtl">
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-30 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 right-0 w-72 bg-white border-l border-slate-200 flex flex-col shadow-sm z-40 transition-transform duration-300 ${
          mobileMenuOpen ? 'translate-x-0' : 'translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="bg-indigo-600 text-white p-2 rounded-xl text-xl shadow-lg shadow-indigo-100">🚀</span>
            <div>
              <h1 className="text-xl font-black text-slate-800 tracking-tight">AdAuction</h1>
              <p className="text-[10px] font-bold text-slate-400">بازارچه هوشمند تبلیغات</p>
            </div>
          </div>
          <button
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden w-8 h-8 rounded-lg hover:bg-slate-100 text-slate-500 flex items-center justify-center"
            aria-label="بستن منو"
          >
            ✕
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-4 space-y-1.5 custom-scrollbar">
          {menuItems.map((item) => (
            <button
              key={item.id}
              onClick={() => handleSelectTab(item.id)}
              title={item.desc}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl transition-all duration-200 ${
                activeTab === item.id
                  ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-100'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-indigo-600'
              }`}
            >
              <span className="flex items-center gap-3">
                <span className="text-lg">{item.icon}</span>
                <span className="text-sm font-bold">{item.label}</span>
              </span>
              {typeof item.badge === 'number' && item.badge > 0 && (
                <span
                  className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                    activeTab === item.id
                      ? 'bg-white/20 text-white'
                      : 'bg-indigo-50 text-indigo-600'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-slate-100 bg-white">
          <button
            onClick={() => handleSelectTab('profile')}
            className="w-full p-3 rounded-2xl bg-slate-50 border border-slate-200 flex items-center gap-3 hover:border-indigo-200 transition-colors text-right"
          >
            {currentUser.avatar ? (
              <img
                src={currentUser.avatar}
                alt={currentUser.name}
                className="w-10 h-10 rounded-xl object-cover shrink-0 border border-white shadow-sm"
              />
            ) : (
              <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center text-white text-xs font-bold shrink-0">
                {currentUser.name.slice(0, 1)}
              </div>
            )}
            <div className="flex-1 overflow-hidden">
              <p className="text-xs font-black text-slate-800 truncate">{currentUser.name}</p>
              <p className="text-[10px] text-indigo-600 font-bold truncate">{getRoleLabel(currentUser.role)}</p>
            </div>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto relative bg-slate-50/50 custom-scrollbar">
        <header className="sticky top-0 z-20 bg-white/85 backdrop-blur-md border-b border-slate-100 px-4 lg:px-6 py-3.5 flex flex-wrap justify-between items-center gap-3 shadow-xs">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 bg-slate-100 rounded-xl text-slate-600 hover:bg-slate-200"
              aria-label="باز کردن منو"
            >
              ☰
            </button>
            <h2 className="text-base lg:text-lg font-black text-slate-800">
              {menuItems.find((i) => i.id === activeTab)?.label}
            </h2>
            <div className="relative hidden sm:block">
              <input
                type="text"
                placeholder="جستجو در کمپین‌ها..."
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                className="bg-slate-100 border border-transparent focus:border-indigo-200 focus:bg-white rounded-xl pr-4 pl-9 py-2 text-xs outline-none w-52 lg:w-64 transition-all"
              />
              <span className="absolute left-3 top-1/2 -translate-y-1/2 opacity-40 text-xs">🔍</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="relative" ref={notificationRef}>
              <button
                onClick={() => setShowNotifications((prev) => !prev)}
                className={`p-2.5 rounded-xl relative transition-colors ${
                  showNotifications ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                }`}
                aria-label="اعلان‌ها"
              >
                🔔
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 bg-rose-500 text-white text-[9px] flex items-center justify-center rounded-full border-2 border-white font-black">
                    {unreadCount}
                  </span>
                )}
              </button>

              {showNotifications && (
                <div className="absolute left-0 top-full mt-2 w-80 max-w-[calc(100vw-2rem)] bg-white rounded-3xl border border-slate-100 shadow-2xl overflow-hidden z-50">
                  <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
                    <h4 className="text-xs font-black text-slate-800">
                      اعلان‌ها {unreadCount > 0 ? `(${unreadCount} خوانده‌نشده)` : ''}
                    </h4>
                    <div className="flex items-center gap-2">
                      {unreadCount > 0 && (
                        <button
                          onClick={onMarkAllRead}
                          className="text-[10px] font-bold text-indigo-600 hover:underline"
                        >
                          خواندن همه
                        </button>
                      )}
                      {notifications.length > 0 && (
                        <button
                          onClick={onClearNotifications}
                          className="text-[10px] font-bold text-rose-500 hover:underline"
                        >
                          پاک کردن
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-slate-50 custom-scrollbar">
                    {notifications.length === 0 ? (
                      <div className="p-8 text-center text-slate-400 text-xs font-medium">
                        اعلان جدیدی وجود ندارد.
                      </div>
                    ) : (
                      notifications.map((n) => (
                        <button
                          key={n.id}
                          onClick={() => onMarkRead(n.id)}
                          className={`w-full text-right p-4 flex items-start gap-3 hover:bg-slate-50 transition-colors ${
                            !n.read ? 'bg-indigo-50/40' : ''
                          }`}
                        >
                          <span className="w-8 h-8 rounded-xl bg-white border border-slate-100 flex items-center justify-center text-sm shrink-0 shadow-xs">
                            {getNotificationIcon(n.type)}
                          </span>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-xs font-black text-slate-800 truncate">{n.title}</p>
                              {!n.read && <span className="w-2 h-2 rounded-full bg-indigo-600 shrink-0" />}
                            </div>
                            <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">{n.message}</p>
                            <p className="text-[9px] text-slate-400 mt-1">{n.timestamp}</p>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <button
              onClick={onCreateCampaign}
              className="bg-indigo-600 text-white px-4 lg:px-5 py-2.5 rounded-xl text-xs font-black shadow-lg shadow-indigo-100 hover:bg-indigo-700 transition-all active:scale-95 whitespace-nowrap"
            >
              + ثبت کمپین جدید
            </button>
          </div>

          <div className="relative w-full sm:hidden">
            <input
              type="text"
              placeholder="جستجو در کمپین‌ها..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              className="w-full bg-slate-100 border border-transparent focus:border-indigo-200 focus:bg-white rounded-xl pr-4 pl-9 py-2 text-xs outline-none transition-all"
            />
            <span className="absolute left-3 top-1/2 -translate-y-1/2 opacity-40 text-xs">🔍</span>
          </div>
        </header>

        <div className="p-4 sm:p-6 lg:p-8 pb-24">{children}</div>
      </main>
    </div>
  );
};

export default Layout;
