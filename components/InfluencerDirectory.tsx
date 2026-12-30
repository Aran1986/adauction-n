import React, { useState, useMemo } from 'react';
import { Campaign, DealStatus, InfluencerProfile, Platform } from '../types';
import { CATEGORIES, getPlatformIcon } from '../constants';

interface InfluencerDirectoryProps {
  influencers: InfluencerProfile[];
  campaigns: Campaign[];
  onInvite: (influencer: InfluencerProfile, campaignId: string, note: string) => void;
}

const InfluencerDirectory: React.FC<InfluencerDirectoryProps> = ({
  influencers,
  campaigns,
  onInvite
}) => {
  const [search, setSearch] = useState('');
  const [selectedPlatform, setSelectedPlatform] = useState<Platform | 'ALL'>('ALL');
  const [selectedNiche, setSelectedNiche] = useState<string>('ALL');
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'rating' | 'followers' | 'rate_asc'>('rating');
  const [compareIds, setCompareIds] = useState<string[]>([]);

  const [invitingInfluencer, setInvitingInfluencer] = useState<InfluencerProfile | null>(null);
  const openCampaigns = campaigns.filter((c) => c.status === DealStatus.OPEN);
  const [selectedCampaignId, setSelectedCampaignId] = useState<string>(openCampaigns[0]?.id ?? '');
  const [inviteNote, setInviteNote] = useState('');

  const getTotalFollowers = (inf: InfluencerProfile) =>
    inf.platformStats.reduce((sum, s) => sum + s.followers, 0);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return influencers
      .filter((inf) => {
        const matchesSearch =
          !q ||
          inf.name.toLowerCase().includes(q) ||
          inf.bio.toLowerCase().includes(q) ||
          inf.niche.some((n) => n.toLowerCase().includes(q));
        const matchesPlatform =
          selectedPlatform === 'ALL' || inf.platformStats.some((s) => s.platform === selectedPlatform);
        const matchesNiche = selectedNiche === 'ALL' || inf.niche.includes(selectedNiche);
        const matchesVerified = !verifiedOnly || inf.isVerified;
        return matchesSearch && matchesPlatform && matchesNiche && matchesVerified;
      })
      .sort((a, b) => {
        if (sortBy === 'followers') return getTotalFollowers(b) - getTotalFollowers(a);
        if (sortBy === 'rate_asc') return a.baseRate - b.baseRate;
        return b.averageRating - a.averageRating;
      });
  }, [influencers, search, selectedPlatform, selectedNiche, verifiedOnly, sortBy]);

  const comparedInfluencers = influencers.filter((inf) => compareIds.includes(inf.id));

  const toggleCompare = (id: string) => {
    setCompareIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : prev.length < 3 ? [...prev, id] : prev
    );
  };

  const handleConfirmInvite = () => {
    if (!invitingInfluencer) return;
    const targetCampaignId = selectedCampaignId || openCampaigns[0]?.id;
    if (!targetCampaignId) return;
    onInvite(invitingInfluencer, targetCampaignId, inviteNote.trim());
    setInvitingInfluencer(null);
    setInviteNote('');
  };

  return (
    <div className="space-y-6 pb-16">
      {/* Filter Header */}
      <div className="bg-white p-5 sm:p-6 rounded-[2rem] border border-slate-100 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-black text-slate-800">دایرکتوری اینفلوئنسرها</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              جستجو، مقایسه حداکثر ۳ اینفلوئنسر و ارسال دعوت مستقیم به کمپین
            </p>
          </div>
          <label className="flex items-center gap-2 text-xs font-bold text-slate-600 cursor-pointer bg-slate-50 px-3.5 py-2 rounded-xl border border-slate-200">
            <input
              type="checkbox"
              checked={verifiedOnly}
              onChange={(e) => setVerifiedOnly(e.target.checked)}
              className="accent-indigo-600"
            />
            فقط حساب‌های تاییدشده (تیک آبی)
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <input
            type="text"
            placeholder="جستجو بر اساس نام یا تخصص..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs outline-none focus:ring-2 focus:ring-indigo-200"
          />
          <select
            value={selectedPlatform}
            onChange={(e) => setSelectedPlatform(e.target.value as Platform | 'ALL')}
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-bold text-slate-600 outline-none"
          >
            <option value="ALL">همه پلتفرم‌ها</option>
            {Object.values(Platform).map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
          <select
            value={selectedNiche}
            onChange={(e) => setSelectedNiche(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-bold text-slate-600 outline-none"
          >
            <option value="ALL">همه حوزه‌ها</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-bold text-slate-600 outline-none"
          >
            <option value="rating">مرتب‌سازی: بالاترین امتیاز</option>
            <option value="followers">مرتب‌سازی: بیشترین مخاطب</option>
            <option value="rate_asc">مرتب‌سازی: کمترین تعرفه پایه</option>
          </select>
        </div>
      </div>

      {/* Comparison Bar */}
      {comparedInfluencers.length > 0 && (
        <div className="bg-indigo-900 text-white p-5 rounded-3xl shadow-xl space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-black">مقایسه سریع ({comparedInfluencers.length} از ۳)</h4>
            <button
              onClick={() => setCompareIds([])}
              className="text-xs font-bold text-indigo-200 hover:text-white"
            >
              پاک کردن مقایسه
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-right">
              <thead className="text-indigo-200 border-b border-white/10">
                <tr>
                  <th className="py-2 pl-3">شاخص</th>
                  {comparedInfluencers.map((inf) => (
                    <th key={inf.id} className="py-2 px-3 font-black text-white">{inf.name}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                <tr>
                  <td className="py-2 pl-3 text-indigo-200">مجموع مخاطب</td>
                  {comparedInfluencers.map((inf) => (
                    <td key={inf.id} className="py-2 px-3 font-black">{getTotalFollowers(inf).toLocaleString()}</td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2 pl-3 text-indigo-200">نرخ تعامل (ER)</td>
                  {comparedInfluencers.map((inf) => (
                    <td key={inf.id} className="py-2 px-3 font-black text-emerald-300">{inf.engagementRate}%</td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2 pl-3 text-indigo-200">تعرفه پایه</td>
                  {comparedInfluencers.map((inf) => (
                    <td key={inf.id} className="py-2 px-3 font-black">{inf.baseRate.toLocaleString()} تومان</td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2 pl-3 text-indigo-200">امتیاز / همکاری موفق</td>
                  {comparedInfluencers.map((inf) => (
                    <td key={inf.id} className="py-2 px-3 font-black">
                      ⭐ {inf.averageRating.toFixed(1)} ({inf.completedCampaigns})
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {filtered.map((inf) => {
          const isCompared = compareIds.includes(inf.id);
          return (
            <div
              key={inf.id}
              className={`bg-white p-6 rounded-[2rem] border shadow-xs flex flex-col gap-4 transition-all hover:shadow-lg ${
                isCompared ? 'border-indigo-500 ring-2 ring-indigo-100' : 'border-slate-100'
              }`}
            >
              <div className="flex items-start gap-3.5">
                <img
                  src={inf.avatar}
                  alt={inf.name}
                  className="w-16 h-16 rounded-2xl object-cover border-2 border-slate-50 shadow-sm shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h4 className="font-black text-slate-800 text-sm truncate">{inf.name}</h4>
                    {inf.isVerified && (
                      <span
                        title="حساب تاییدشده"
                        className="text-[10px] font-black bg-sky-100 text-sky-700 px-1.5 py-0.5 rounded-full shrink-0"
                      >
                        ✓
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-1">
                    <span className="font-black text-amber-500">★ {inf.averageRating.toFixed(1)}</span>
                    <span>•</span>
                    <span>{inf.completedCampaigns} کمپین</span>
                  </div>
                  <p className="text-[10px] text-emerald-600 font-bold mt-1">
                    پاسخگویی: {inf.responseTime}
                  </p>
                </div>
              </div>

              <p className="text-xs text-slate-500 leading-relaxed line-clamp-2 flex-1">{inf.bio}</p>

              <div className="flex flex-wrap gap-1.5">
                {inf.niche.map((n) => (
                  <span key={n} className="text-[10px] font-bold bg-indigo-50 text-indigo-700 px-2.5 py-1 rounded-lg">
                    #{n}
                  </span>
                ))}
              </div>

              <div className="flex flex-wrap gap-2">
                {inf.platformStats.map((s) => (
                  <span
                    key={s.platform}
                    className="text-[10px] font-bold bg-slate-50 border border-slate-100 px-2.5 py-1 rounded-xl flex items-center gap-1"
                  >
                    <span>{getPlatformIcon(s.platform)}</span>
                    <span>{s.followers.toLocaleString()}</span>
                  </span>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-2.5 p-3 bg-slate-50 rounded-2xl border border-slate-100">
                <div>
                  <p className="text-[9px] text-slate-400 font-bold">تعرفه پایه</p>
                  <p className="text-xs font-black text-slate-800">{inf.baseRate.toLocaleString()} <span className="font-normal text-[9px]">تومان</span></p>
                </div>
                <div>
                  <p className="text-[9px] text-slate-400 font-bold">نرخ تعامل (ER)</p>
                  <p className="text-xs font-black text-emerald-600">{inf.engagementRate}%</p>
                </div>
              </div>

              <div className="flex gap-2 pt-1">
                <button
                  onClick={() => toggleCompare(inf.id)}
                  className={`px-3.5 py-2.5 rounded-xl text-xs font-bold border transition-colors ${
                    isCompared
                      ? 'bg-indigo-50 border-indigo-300 text-indigo-700'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {isCompared ? 'در مقایسه ✓' : 'مقایسه'}
                </button>
                <button
                  disabled={openCampaigns.length === 0}
                  onClick={() => {
                    setInvitingInfluencer(inf);
                    setSelectedCampaignId(openCampaigns[0]?.id ?? '');
                  }}
                  className="flex-1 bg-indigo-600 text-white py-2.5 rounded-xl text-xs font-black hover:bg-indigo-700 disabled:opacity-40"
                >
                  دعوت به همکاری
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="p-14 text-center bg-white rounded-[2.5rem] border-2 border-dashed border-slate-200 text-xs font-bold text-slate-400">
          اینفلوئنسری مطابق فیلترهای انتخابی پیدا نشد.
        </div>
      )}

      {/* Direct Invite Modal */}
      {invitingInfluencer && (
        <div className="fixed inset-0 z-[80] bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-[2rem] p-6 shadow-2xl space-y-4">
            <div className="flex justify-between items-center">
              <h4 className="text-base font-black text-slate-800">
                دعوت مستقیم از {invitingInfluencer.name}
              </h4>
              <button
                onClick={() => setInvitingInfluencer(null)}
                className="w-8 h-8 rounded-full hover:bg-slate-100 text-slate-400"
              >
                ✕
              </button>
            </div>
            <div>
              <label className="text-xs font-bold text-slate-700 mb-1.5 block">انتخاب کمپین باز</label>
              <select
                value={selectedCampaignId}
                onChange={(e) => setSelectedCampaignId(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-bold outline-none"
              >
                {openCampaigns.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title} ({c.budget.toLocaleString()} تومان)
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-bold text-slate-700 mb-1.5 block">پیام دعوت</label>
              <textarea
                rows={3}
                placeholder="سلام، علاقه‌مند به همکاری با شما در این کمپین هستیم..."
                value={inviteNote}
                onChange={(e) => setInviteNote(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs outline-none focus:border-indigo-400"
              />
            </div>
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => setInvitingInfluencer(null)}
                className="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-600 text-xs font-bold"
              >
                انصراف
              </button>
              <button
                onClick={handleConfirmInvite}
                className="px-6 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-black hover:bg-indigo-700"
              >
                ارسال دعوت‌نامه
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default InfluencerDirectory;
