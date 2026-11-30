import React from 'react';
import { AlertTriangle, CheckCircle2, MessageSquareText } from 'lucide-react';
import { useCRM } from '../context/CRMContext';
import { ChannelBadge } from './StatusText';

export const HumanHandoffBanner: React.FC = () => {
  const {
    conversations,
    activeView,
    setActiveView,
    setSelectedConversationId,
    markConversationRead,
    toggleConversationStatus,
    isSaving,
  } = useCRM();

  const escalatedConversations = conversations.filter(
    (c) => c.status === 'Human Handoff'
  );

  if (escalatedConversations.length === 0) return null;

  return (
    <section
      role="alert"
      aria-live="polite"
      className="bg-gradient-to-r from-[#FDF2F4] to-[#FFF8EC] border border-[#E5A9B2] rounded-xl p-4 sm:p-5 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#9E2A3B] text-white shrink-0">
            <AlertTriangle className="w-4 h-4" />
          </span>
          <div>
            <h2 className="text-sm font-bold text-[#7A1B2A]">
              Human Handoff Required ({escalatedConversations.length})
            </h2>
            <p className="text-xs text-[#6E3B44]">
              Real-time escalation from Supabase requiring immediate concierge takeover
            </p>
          </div>
        </div>
      </div>

      <div className="divide-y divide-[#ECC5CA] bg-white/85 border border-[#ECC5CA] rounded-lg">
        {escalatedConversations.map((conv) => (
          <div
            key={conv.id}
            className="p-3.5 sm:px-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3"
          >
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold text-[#2A1F24]">
                  {conv.clientName}
                </span>
                <span className="text-[#CBB8BE]" aria-hidden="true">
                  ·
                </span>
                <ChannelBadge channel={conv.channel} />
                <span className="text-[#CBB8BE]" aria-hidden="true">
                  ·
                </span>
                <span className="text-xs font-mono text-[#8C757E] tabular-nums">
                  {conv.lastMessageAt}
                </span>
              </div>
              <p className="text-xs text-[#55474D] line-clamp-2">
                {conv.lastMessage || conv.aiSummary}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {activeView !== 'conversations' && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedConversationId(conv.id);
                    markConversationRead(conv.id);
                    setActiveView('conversations');
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#7A1B2A] bg-white border border-[#E5A9B2] hover:bg-[#FDF2F4] rounded-lg transition-colors whitespace-nowrap"
                >
                  <MessageSquareText className="w-3.5 h-3.5" />
                  <span>Open Thread</span>
                </button>
              )}
              <button
                type="button"
                disabled={isSaving}
                onClick={() => void toggleConversationStatus(conv.id, 'Resolved')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#9E2A3B] hover:bg-[#7A1B2A] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Take Over / Mark Resolved</span>
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};
