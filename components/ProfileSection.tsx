import React, { useState, useEffect } from 'react';
import { User, Platform, PlatformStat } from '../types';
import { getPlatformIcon } from '../constants';

interface ProfileSectionProps {
  user: User;
  onSaveProfile: (updates: {
    name: string;
    bio: string;
    niche: string[];
    platformStats: PlatformStat[];
  }) => void;
}

const RatingBar = ({ label, value, color }: { label: string; value: number; color: string }) => (
  <div className="space-y-2">
    <div className="flex justify-between items-center text-xs font-bold">
      <span className="text-slate-600">{label}</span>
      <span className={color}>{value.toFixed(1)} / 5</span>
    </div>
    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
      <div
        className={`h-full rounded-full transition-all duration-700 ${color.replace('text-', 'bg-')}`}
        style={{ width: `${Math.min(100, Math.max(0, (value / 5) * 100))}%` }}
      />
    </div>
  </div>
);

const ProfileSection: React.FC<ProfileSectionProps> = ({ user, onSaveProfile }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState(user.name);
  const [bio, setBio] = useState(user.bio);
  const [nicheText, setNicheText] = useState(user.niche.join('، '));
  const [platformStats, setPlatformStats] = useState<PlatformStat[]>(user.platformStats);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setName(user.name);
    setBio(user.bio);
    setNicheText(user.niche.join('، '));
    setPlatformStats(user.platformStats);
  }, [user]);

  const handleSave = () => {
    const parsedNiche = nicheText
      .split(/[,،]/)
      .map((s) => s.trim())
      .filter(Boolean);
    onSaveProfile({
      name: name.trim() || user.name,
      bio: bio.trim(),
      niche: parsedNiche.length > 0 ? parsedNiche : user.niche,
      platformStats: platformStats.filter((s) => s.handle.trim() !== '')
    });
    setIsEditing(false);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  const handleAddPlatform = () => {
    const used = new Set(platformStats.map((s) => s.platform));
    const available = Object.values(Platform).find((p) => !used.has(p));
    if (!available) return;
    setPlatformStats((prev) => [...prev, { platform: available, followers: 0, handle: '' }]);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-16">
      {savedNotice && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold">
          تغییرات پروفایل با موفقیت ذخیره شد.
        </div>
      )}

      <div className="bg-white p-6 sm:p-10 rounded-[2.5rem] shadow-xs border border-slate-100 flex flex-col lg:flex-row items-center gap-8 relative overflow-hidden">
        <div className="relative shrink-0">
          <img
            src={user.avatar}
            className="w-36 h-36 sm:w-44 sm:h-44 rounded-[2.5rem] object-cover border-8 border-slate-50 shadow-xl"
            alt={user.name}
          />
          <button
            onClick={() => (isEditing ? handleSave() : setIsEditing(true))}
            className={`absolute -bottom-2 -left-2 px-4 py-2.5 rounded-2xl shadow-lg text-xs font-black transition-all border-4 border-white ${
              isEditing ? 'bg-emerald-500 text-white hover:bg-emerald-600' : 'bg-indigo-600 text-white hover:bg-indigo-700'
            }`}
          >
            {isEditing ? '💾 ذخیره' : '✏️ ویرایش'}
          </button>
        </div>

        <div className="flex-1 w-full text-center lg:text-right">
          {isEditing ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-black text-slate-400 mb-1 block text-right">نام کاربری / برند</label>
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full text-sm font-black bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 outline-none focus:border-indigo-400"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-black text-slate-400 mb-1 block text-right">دسته‌بندی‌ها (با ویرگول جدا کنید)</label>
                  <input
                    value={nicheText}
                    onChange={(e) => setNicheText(e.target.value)}
                    className="w-full text-xs font-bold bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 outline-none focus:border-indigo-400"
                  />
                </div>
              </div>
              <div>
                <label className="text-[10px] font-black text-slate-400 mb-1 block text-right">بیوگرافی و معرفی</label>
                <textarea
                  value={bio}
                  rows={3}
                  onChange={(e) => setBio(e.target.value)}
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 outline-none focus:border-indigo-400"
                />
              </div>

              <div className="space-y-2 text-right">
                <div className="flex items-center justify-between">
                  <label className="text-[10px] font-black text-slate-400">شبکه‌های اجتماعی</label>
                  <button
                    type="button"
                    onClick={handleAddPlatform}
                    className="text-[11px] font-bold text-indigo-600 hover:underline"
                  >
                    + افزودن پلتفرم
                  </button>
                </div>
                {platformStats.map((stat, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                    <select
                      value={stat.platform}
                      onChange={(e) => {
                        const updated = [...platformStats];
                        updated[idx] = { ...updated[idx], platform: e.target.value as Platform };
                        setPlatformStats(updated);
                      }}
                      className="col-span-4 bg-slate-50 border border-slate-200 rounded-xl px-2 py-2 text-xs font-bold"
                    >
                      {Object.values(Platform).map((p) => {
                        const takenByOther = platformStats.some((other, otherIdx) => otherIdx !== idx && other.platform === p);
                        return (
                          <option key={p} value={p} disabled={takenByOther}>
                            {p}
                          </option>
                        );
                      })}
                    </select>
                    <input
                      placeholder="@handle"
                      dir="ltr"
                      value={stat.handle}
                      onChange={(e) => {
                        const updated = [...platformStats];
                        updated[idx] = { ...updated[idx], handle: e.target.value };
                        setPlatformStats(updated);
                      }}
                      className="col-span-4 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
                    />
                    <input
                      type="number"
                      min="0"
                      placeholder="فالوئر"
                      value={stat.followers}
                      onChange={(e) => {
                        const updated = [...platformStats];
                        updated[idx] = { ...updated[idx], followers: Math.max(0, Number(e.target.value)) };
                        setPlatformStats(updated);
                      }}
                      className="col-span-3 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold"
                    />
                    <button
                      type="button"
                      onClick={() => setPlatformStats((prev) => prev.filter((_, i) => i !== idx))}
                      className="col-span-1 text-rose-500 hover:bg-rose-50 rounded-lg py-1.5 text-xs"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>

              <div className="flex gap-2 justify-end pt-2">
                <button
                  onClick={() => {
                    setIsEditing(false);
                    setName(user.name);
                    setBio(user.bio);
                    setNicheText(user.niche.join('، '));
                    setPlatformStats(user.platformStats);
                  }}
                  className="px-5 py-2.5 rounded-xl bg-slate-100 text-slate-600 text-xs font-bold"
                >
                  انصراف
                </button>
                <button
                  onClick={handleSave}
                  className="px-6 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-black hover:bg-emerald-700"
                >
                  ذخیره تغییرات
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3 mb-3">
                <h2 className="text-2xl sm:text-3xl font-black text-slate-800">{user.name}</h2>
                {user.isVerified && (
                  <span className="bg-emerald-100 text-emerald-700 px-3 py-1 rounded-lg text-[10px] font-black">
                    ✓ حساب تاییدشده
                  </span>
                )}
                <span className="bg-slate-100 text-slate-700 px-3 py-1 rounded-lg text-[10px] font-black">
                  مجموع مخاطبان: {(user.followersCount ?? user.platformStats.reduce((s, p) => s + p.followers, 0)).toLocaleString()}
                </span>
              </div>
              <p className="text-slate-500 mb-6 leading-relaxed text-sm font-medium">{user.bio}</p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
                {user.platformStats.map((stat, idx) => (
                  <div
                    key={`${stat.platform}-${idx}`}
                    className="bg-slate-50 p-4 rounded-2xl border border-slate-100 text-right hover:bg-white hover:shadow-sm transition-all"
                  >
                    <div className="flex justify-between items-center mb-1.5">
                      <span className="text-lg">{getPlatformIcon(stat.platform)}</span>
                      <span className="text-[10px] font-bold text-slate-400">{stat.platform}</span>
                    </div>
                    <p className="text-base font-black text-slate-800">{stat.followers.toLocaleString()}</p>
                    <p className="text-[10px] text-indigo-600 font-bold mt-0.5 truncate" dir="ltr">{stat.handle}</p>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap justify-center lg:justify-start gap-2">
                {user.niche.map((n) => (
                  <span
                    key={n}
                    className="bg-indigo-50 text-indigo-700 px-3.5 py-1.5 rounded-xl text-[11px] font-black border border-indigo-100"
                  >
                    #{n}
                  </span>
                ))}
              </div>
            </>
          )}
        </div>

        <div className="bg-indigo-900 p-7 rounded-[2.2rem] text-center min-w-[200px] shadow-xl shrink-0">
          <div className="text-5xl font-black text-white mb-2">{user.averageRating.toFixed(1)}</div>
          <div className="text-amber-400 text-lg mb-2">{'★'.repeat(Math.round(user.averageRating))}</div>
          <p className="text-[10px] font-bold text-indigo-200">میانگین از {user.reviewsCount} نظر</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-7 rounded-[2.2rem] border border-slate-100 shadow-xs space-y-6">
          <h4 className="font-black text-slate-800 text-base">📊 شاخص‌های کیفی</h4>
          <RatingBar label="تعهد به زمان‌بندی" value={user.ratingBreakdown.completion} color="text-indigo-600" />
          <RatingBar label="کیفیت تولید محتوا" value={user.ratingBreakdown.quality} color="text-emerald-600" />
          <RatingBar label="پاسخگویی و تعامل" value={user.ratingBreakdown.feedback} color="text-amber-500" />
        </div>

        <div className="md:col-span-2 bg-white p-7 rounded-[2.2rem] border border-slate-100 shadow-xs">
          <h4 className="font-black text-slate-800 text-base mb-5">💬 نظرات کارفرمایان</h4>
          <div className="space-y-4">
            {(!user.recentReviews || user.recentReviews.length === 0) ? (
              <p className="text-xs text-slate-400 font-bold">هنوز نظری ثبت نشده است.</p>
            ) : (
              user.recentReviews.map((rev) => (
                <div key={rev.id} className="p-5 bg-slate-50 rounded-2xl border border-slate-100">
                  <div className="flex justify-between items-start mb-3">
                    <div className="flex items-center gap-3">
                      <img src={rev.brandAvatar} className="w-10 h-10 rounded-xl object-cover border border-white shadow-xs" alt="" />
                      <div>
                        <p className="font-black text-slate-800 text-xs">{rev.brandName}</p>
                        <p className="text-[10px] text-slate-400">{rev.timestamp}</p>
                      </div>
                    </div>
                    <div className="text-amber-400 text-xs">{'★'.repeat(Math.round(rev.rating))}</div>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed italic">«{rev.comment}»</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProfileSection;
