import React, { useState, useMemo } from 'react';
import { Campaign, Chat, User } from '../types';
import { getPlatformIcon, getStatusBadgeStyle } from '../constants';

interface MessagesCenterProps {
  campaigns: Campaign[];
  chats: Chat[];
  currentUser: User;
  onSendMessage: (campaignId: string, text: string) => void;
  onOpenCampaign: (campaignId: string) => void;
}

const MessagesCenter: React.FC<MessagesCenterProps> = ({
  campaigns,
  chats,
  currentUser,
  onSendMessage,
  onOpenCampaign
}) => {
  const threads = useMemo(() => {
    const campaignMap = new Map(campaigns.map((c) => [c.id, c]));
    return chats
      .filter((ch) => ch.messages.length > 0 && campaignMap.has(ch.campaignId))
      .map((ch) => ({
        chat: ch,
        campaign: campaignMap.get(ch.campaignId)!,
        lastMessage: ch.messages[ch.messages.length - 1]
      }));
  }, [campaigns, chats]);

  const [selectedCampaignId, setSelectedCampaignId] = useState<string | null>(
    threads[0]?.campaign.id ?? null
  );
  const [replyText, setReplyText] = useState('');

  const activeThread = threads.find((t) => t.campaign.id === selectedCampaignId) ?? threads[0] ?? null;

  const handleSend = () => {
    if (!activeThread || !replyText.trim()) return;
    onSendMessage(activeThread.campaign.id, replyText.trim());
    setReplyText('');
  };

  if (threads.length === 0) {
    return (
      <div className="bg-white p-14 rounded-[2.5rem] text-center border-2 border-dashed border-slate-200">
        <div className="text-5xl mb-4">💬</div>
        <h3 className="text-xl font-black text-slate-800">هنوز گفتگویی شروع نشده است</h3>
        <p className="text-slate-500 text-xs mt-2 max-w-md mx-auto leading-relaxed">
          برای شروع مذاکره، از بازارچه وارد یکی از کمپین‌ها شوید و در تب «چت و مذاکره» اولین پیام خود را ارسال کنید.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-xs overflow-hidden grid grid-cols-1 lg:grid-cols-3 min-h-[540px]">
      {/* Thread list */}
      <div className="border-b lg:border-b-0 lg:border-l border-slate-100 bg-slate-50/50 divide-y divide-slate-100 max-h-[300px] lg:max-h-[600px] overflow-y-auto custom-scrollbar">
        <div className="p-4 border-b border-slate-100 bg-white">
          <h3 className="text-sm font-black text-slate-800">گفتگوهای فعال ({threads.length})</h3>
        </div>
        {threads.map(({ campaign, chat, lastMessage }) => {
          const isActive = activeThread?.campaign.id === campaign.id;
          return (
            <button
              key={campaign.id}
              onClick={() => setSelectedCampaignId(campaign.id)}
              className={`w-full text-right p-4 transition-colors flex items-start gap-3 ${
                isActive ? 'bg-indigo-50 border-r-4 border-indigo-600' : 'hover:bg-white'
              }`}
            >
              <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-xl shrink-0">
                {getPlatformIcon(campaign.platform)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-black text-slate-800 truncate">{campaign.title}</p>
                  <span className="text-[10px] font-bold text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded-full shrink-0">
                    {chat.messages.length}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 truncate mt-1">{lastMessage.text}</p>
                <p className="text-[9px] text-slate-400 mt-1">{lastMessage.timestamp}</p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Active chat panel */}
      {activeThread && (
        <div className="lg:col-span-2 flex flex-col max-h-[600px]">
          <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <h4 className="text-sm font-black text-slate-800 truncate">{activeThread.campaign.title}</h4>
              <div className="flex items-center gap-2 mt-1">
                <span className={`text-[10px] font-black px-2 py-0.5 rounded-lg border ${getStatusBadgeStyle(activeThread.campaign.status)}`}>
                  {activeThread.campaign.status}
                </span>
                <span className="text-[10px] font-bold text-slate-400">
                  بودجه: {(activeThread.campaign.finalPrice || activeThread.campaign.budget).toLocaleString()} تومان
                </span>
              </div>
            </div>
            <button
              onClick={() => onOpenCampaign(activeThread.campaign.id)}
              className="text-xs font-black text-indigo-600 bg-indigo-50 hover:bg-indigo-100 px-4 py-2 rounded-xl transition-colors"
            >
              باز کردن قرارداد
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-3 bg-slate-50/40 flex flex-col custom-scrollbar">
            {activeThread.chat.messages.map((msg) => (
              <div
                key={msg.id}
                className={`p-3.5 rounded-2xl text-xs leading-relaxed max-w-[80%] shadow-xs ${
                  msg.senderId === currentUser.id
                    ? 'bg-indigo-600 text-white self-start rounded-tr-none'
                    : 'bg-white text-slate-700 self-end rounded-tl-none border border-slate-200'
                }`}
              >
                <p>{msg.text}</p>
                <p className={`text-[9px] mt-1.5 opacity-70 ${msg.senderId === currentUser.id ? 'text-indigo-100' : 'text-slate-400'}`}>
                  {msg.senderName ? `${msg.senderName} • ` : ''}{msg.timestamp}
                </p>
              </div>
            ))}
          </div>

          <div className="p-4 border-t border-slate-100 bg-white flex gap-2">
            <input
              type="text"
              placeholder="پاسخ خود را بنویسید..."
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              className="flex-1 bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-xs outline-none focus:ring-2 focus:ring-indigo-200"
            />
            <button
              onClick={handleSend}
              className="bg-indigo-600 text-white px-6 rounded-2xl text-xs font-black hover:bg-indigo-700"
            >
              ارسال
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default MessagesCenter;
