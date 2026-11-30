import React, { useMemo, useState } from 'react';
import {
  Bot,
  CalendarCheck,
  CheckCircle2,
  Mail,
  MapPin,
  MessageSquarePlus,
  Phone,
  Search,
  Send,
  User,
} from 'lucide-react';
import { useCRM } from '../context/CRMContext';
import { ChannelType } from '../types/crm';
import { HumanHandoffBanner } from './HumanHandoffBanner';
import { AppointmentStatusLabel, ChannelBadge } from './StatusText';

export const ConversationsView: React.FC = () => {
  const {
    conversations,
    selectedConversationId,
    setSelectedConversationId,
    markConversationRead,
    sendMessage,
    toggleConversationStatus,
    runAIAgentAssistant,
    confirmSlotFromConversation,
    simulateIncomingLead,
    clients,
    locations,
    appointments,
    setSelectedClientId,
    setActiveView,
    isLoadingLive,
    isSaving,
  } = useCRM();

  const [channelFilter, setChannelFilter] = useState<'All' | ChannelType>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [draftMessage, setDraftMessage] = useState('');
  const [composerRole, setComposerRole] = useState<'staff' | 'customer'>('staff');

  const filteredConversations = useMemo(() => {
    return conversations.filter((conv) => {
      if (
        channelFilter !== 'All' &&
        conv.channel.toLowerCase() !== channelFilter.toLowerCase()
      ) {
        return false;
      }
      if (
        searchQuery.trim() &&
        !conv.clientName.toLowerCase().includes(searchQuery.toLowerCase()) &&
        !(conv.lastMessage || '').toLowerCase().includes(searchQuery.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [conversations, channelFilter, searchQuery]);

  const activeConv =
    conversations.find((c) => c.id === selectedConversationId) ||
    filteredConversations[0] ||
    conversations[0];

  const activeClient = activeConv
    ? clients.find(
        (cl) =>
          cl.id === activeConv.clientId ||
          cl.name.toLowerCase() === activeConv.clientName.toLowerCase()
      )
    : undefined;
  const activeLocation = activeClient
    ? locations.find((l) => l.id === activeClient.preferredLocationId)
    : undefined;
  const linkedAppointment = activeConv?.linkedAppointmentId
    ? appointments.find((a) => a.id === activeConv.linkedAppointmentId)
    : undefined;

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConv || !draftMessage.trim()) return;
    const text = draftMessage;
    setDraftMessage('');
    await sendMessage(activeConv.id, text, composerRole);
  };

  return (
    <div className="space-y-4">
      <HumanHandoffBanner />

      {/* Workflow Simulation Toolbar */}
      <div className="bg-white border border-[#EDE2E5] rounded-xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs text-[#55474D]">
          <span className="font-semibold text-[#2A1F24]">Live Supabase Inbox:</span>{' '}
          Replies and <span className="font-semibold text-[#6D1D3A]">Run AI Agent</span> actions persist directly to Supabase `conversations` &amp; `appointments`.
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {(['Website Chat', 'Instagram', 'Facebook', 'WhatsApp'] as ChannelType[]).map((ch) => (
            <button
              key={ch}
              type="button"
              disabled={isSaving}
              onClick={() => void simulateIncomingLead(ch)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium bg-[#FDF8F9] hover:bg-[#FCEEEF] disabled:opacity-60 text-[#6D1D3A] border border-[#E8B4BC] rounded-lg transition-colors whitespace-nowrap"
            >
              <MessageSquarePlus className="w-3.5 h-3.5" />
              <span>+ {ch}</span>
            </button>
          ))}
        </div>
      </div>

      {/* 3-Column Inbox Layout */}
      <div className="bg-white border border-[#EDE2E5] rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[640px] lg:h-[calc(100vh-220px)]">
        {/* LEFT: Conversation List */}
        <div className="lg:col-span-3 border-b lg:border-b-0 lg:border-r border-[#EDE2E5] flex flex-col min-h-0">
          <div className="p-4 border-b border-[#EDE2E5] space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-[#8C757E] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search conversations..."
                className="w-full pl-9 pr-3 py-2 text-xs bg-[#FDF8F9] border border-[#EDE2E5] rounded-lg focus:outline-none focus:border-[#6D1D3A]"
              />
            </div>

            <div className="flex flex-wrap gap-1">
              {(['All', 'Website Chat', 'Instagram', 'Facebook', 'WhatsApp'] as const).map(
                (tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setChannelFilter(tab)}
                    className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap ${
                      channelFilter === tab
                        ? 'bg-[#6D1D3A] text-white'
                        : 'bg-[#FDF8F9] text-[#55474D] hover:bg-[#FCEEEF]'
                    }`}
                  >
                    {tab === 'Website Chat' ? 'Web' : tab}
                  </button>
                )
              )}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-[#EDE2E5]">
            {isLoadingLive ? (
              <div className="p-4 space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-14 bg-[#FDF8F9] rounded animate-pulse" />
                ))}
              </div>
            ) : filteredConversations.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#6E5A62] space-y-2">
                <p>No conversations found.</p>
                <p>Use the channel buttons above to insert a new conversation into Supabase.</p>
              </div>
            ) : (
              filteredConversations.map((conv) => {
                const isSelected = activeConv?.id === conv.id;
                const isHandoff = conv.status === 'Human Handoff';
                const lastMsg = conv.messages[conv.messages.length - 1];
                return (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() => {
                      setSelectedConversationId(conv.id);
                      markConversationRead(conv.id);
                    }}
                    className={`w-full text-left p-4 transition-colors flex items-start gap-3 ${
                      isSelected
                        ? isHandoff
                          ? 'bg-[#FDF2F4]'
                          : 'bg-[#FCEEEF]/70'
                        : isHandoff
                          ? 'bg-[#FDF2F4]/60 hover:bg-[#FDF2F4]'
                          : 'hover:bg-[#FDF8F9]'
                    }`}
                  >
                    <div
                      className={`w-10 h-10 rounded-full border flex items-center justify-center text-xs font-semibold shrink-0 ${
                        isHandoff
                          ? 'bg-[#FDF2F4] border-[#E5A9B2] text-[#9E2A3B]'
                          : 'bg-[#FCEEEF] border-[#E8B4BC] text-[#6D1D3A]'
                      }`}
                    >
                      {conv.clientInitials}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-[#2A1F24] truncate">
                          {conv.clientName}
                        </span>
                        <span className="text-[11px] font-mono text-[#8C757E] tabular-nums shrink-0">
                          {conv.lastMessageAt}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2 mt-0.5">
                        <ChannelBadge channel={conv.channel} />
                        {isHandoff ? (
                          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 text-[10px] font-bold text-[#9E2A3B] bg-[#FDF2F4] border border-[#E5A9B2] rounded-full whitespace-nowrap shrink-0">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#DC2626] animate-pulse" />
                            <span>Needs Human</span>
                          </span>
                        ) : (
                          conv.unreadCount > 0 && (
                            <span className="text-[11px] font-mono font-semibold text-[#6D1D3A] tabular-nums">
                              {conv.unreadCount} new
                            </span>
                          )
                        )}
                      </div>

                      <p className="text-xs text-[#55474D] truncate mt-1">
                        {lastMsg?.text || conv.lastMessage}
                      </p>
                      <p
                        className={`text-[11px] font-medium mt-1 ${
                          isHandoff ? 'text-[#9E2A3B]' : 'text-[#6D1D3A]'
                        }`}
                      >
                        {conv.status} · {conv.bookingStatus}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* MIDDLE: Active Chat Thread */}
        {activeConv ? (
          <div className="lg:col-span-6 border-b lg:border-b-0 lg:border-r border-[#EDE2E5] flex flex-col min-h-[460px]">
            {/* Chat Header */}
            <div className="px-5 py-3.5 border-b border-[#EDE2E5] flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2.5">
                  <h3 className="text-sm font-semibold text-[#2A1F24]">{activeConv.clientName}</h3>
                  <span className="text-[#CBB8BE]" aria-hidden="true">
                    ·
                  </span>
                  <ChannelBadge channel={activeConv.channel} />
                </div>
                <p className="text-xs text-[#6E5A62] mt-0.5">
                  Status: <span className="font-semibold text-[#6D1D3A]">{activeConv.status}</span> ·{' '}
                  {activeConv.bookingStatus}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() =>
                    void toggleConversationStatus(
                      activeConv.id,
                      activeConv.status === 'Resolved' ? 'Open' : 'Resolved'
                    )
                  }
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                    activeConv.status === 'Human Handoff'
                      ? 'bg-[#9E2A3B] hover:bg-[#7A1B2A] text-white'
                      : 'font-medium text-[#55474D] border border-[#DFCACE] hover:bg-[#FDF8F9]'
                  }`}
                >
                  {activeConv.status === 'Human Handoff'
                    ? 'Take Over / Mark Resolved'
                    : activeConv.status === 'Open'
                      ? 'Mark Resolved'
                      : 'Reopen'}
                </button>
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => void runAIAgentAssistant(activeConv.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#6D1D3A] hover:bg-[#55142C] disabled:opacity-60 text-white rounded-lg transition-colors whitespace-nowrap"
                >
                  <Bot className="w-3.5 h-3.5" />
                  <span>Run AI Agent</span>
                </button>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-[#FDF8F9]/60">
              {activeConv.messages.map((msg) => {
                const isCustomer = msg.sender === 'customer';
                const isAI = msg.sender === 'ai-agent';

                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isCustomer ? 'items-start' : 'items-end'}`}
                  >
                    <div className="flex items-center gap-2 text-[11px] text-[#8C757E] mb-1">
                      <span className="font-medium text-[#55474D]">
                        {isAI ? 'MedAesthetic AI Agent' : msg.senderName}
                      </span>
                      <span className="font-mono tabular-nums">{msg.timestamp}</span>
                    </div>

                    <div
                      className={`max-w-[85%] rounded-xl px-4 py-3 text-sm leading-relaxed border ${
                        isCustomer
                          ? 'bg-white border-[#EDE2E5] text-[#2A1F24]'
                          : isAI
                            ? 'bg-[#FCEEEF] border-[#E8B4BC] text-[#2A1F24]'
                            : 'bg-[#6D1D3A] border-[#6D1D3A] text-white'
                      }`}
                    >
                      <p>{msg.text}</p>

                      {msg.proposedSlots && msg.proposedSlots.length > 0 && (
                        <div className="mt-3 pt-3 border-t border-[#E8B4BC] space-y-2">
                          <p className="text-[11px] font-semibold text-[#6D1D3A]">
                            Available Specialist Openings (Saves to Supabase)
                          </p>
                          <div className="space-y-1.5">
                            {msg.proposedSlots.map((slot) => (
                              <div
                                key={slot.id}
                                className="flex items-center justify-between gap-3 bg-white border border-[#EDE2E5] rounded-lg px-3 py-2 text-xs"
                              >
                                <div className="min-w-0">
                                  <p className="font-semibold text-[#2A1F24] tabular-nums">
                                    {slot.date} · {slot.time}
                                  </p>
                                  <p className="text-[#6E5A62] truncate">
                                    {slot.doctorName} · {slot.locationName}
                                  </p>
                                </div>
                                {slot.booked ? (
                                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1F6B4E] whitespace-nowrap">
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    <span>Confirmed</span>
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    disabled={isSaving}
                                    onClick={() =>
                                      void confirmSlotFromConversation(activeConv.id, slot)
                                    }
                                    className="px-2.5 py-1.5 text-xs font-semibold text-white bg-[#6D1D3A] hover:bg-[#55142C] disabled:opacity-60 rounded-md transition-colors whitespace-nowrap shrink-0"
                                  >
                                    Confirm Slot
                                  </button>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Message Input */}
            <form
              onSubmit={(e) => void handleSend(e)}
              className="p-4 border-t border-[#EDE2E5] bg-white space-y-2.5"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#6E5A62]">Save reply to Supabase as:</span>
                <div className="inline-flex rounded-lg border border-[#EDE2E5] p-0.5 bg-[#FDF8F9]">
                  <button
                    type="button"
                    onClick={() => setComposerRole('staff')}
                    className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors ${
                      composerRole === 'staff'
                        ? 'bg-white text-[#6D1D3A] shadow-xs'
                        : 'text-[#6E5A62]'
                    }`}
                  >
                    Concierge Staff
                  </button>
                  <button
                    type="button"
                    onClick={() => setComposerRole('customer')}
                    className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors ${
                      composerRole === 'customer'
                        ? 'bg-white text-[#6D1D3A] shadow-xs'
                        : 'text-[#6E5A62]'
                    }`}
                  >
                    Customer Message
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={draftMessage}
                  onChange={(e) => setDraftMessage(e.target.value)}
                  placeholder={
                    composerRole === 'customer'
                      ? 'Simulate a customer inquiry (e.g., "Any Botox slots in Beverly Hills?")'
                      : 'Write a concierge reply and save to Supabase...'
                  }
                  className="flex-1 px-3.5 py-2 text-sm bg-[#FDF8F9] border border-[#DFCACE] rounded-lg focus:outline-none focus:border-[#6D1D3A]"
                />
                <button
                  type="submit"
                  disabled={isSaving || !draftMessage.trim()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#6D1D3A] hover:bg-[#55142C] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{isSaving ? 'Saving...' : 'Send'}</span>
                </button>
              </div>
            </form>
          </div>
        ) : (
          <div className="lg:col-span-9 flex flex-col items-center justify-center p-10 text-center space-y-3">
            <p className="text-sm font-medium text-[#2A1F24]">
              No active conversation selected.
            </p>
            <p className="text-xs text-[#6E5A62] max-w-sm">
              Select a thread on the left or create a new inbound conversation using the channel buttons above.
            </p>
          </div>
        )}

        {/* RIGHT: Customer Information Panel */}
        {activeConv && (
          <div className="lg:col-span-3 p-5 space-y-5 bg-white overflow-y-auto">
            <div className="flex items-center gap-3 pb-4 border-b border-[#EDE2E5]">
              <div className="w-12 h-12 rounded-full bg-[#FCEEEF] border border-[#E8B4BC] flex items-center justify-center text-sm font-semibold text-[#6D1D3A] shrink-0">
                {activeConv.clientInitials}
              </div>
              <div className="min-w-0">
                <h4 className="font-semibold text-sm text-[#2A1F24] truncate">
                  {activeConv.clientName}
                </h4>
                <p className="text-xs text-[#6E5A62] mt-0.5">
                  {activeClient?.status || 'New Lead'} · Supabase ID #{activeConv.id}
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold text-[#8C757E]">
                Conversation Summary
              </p>
              <p className="text-xs text-[#2A1F24] leading-relaxed bg-[#FDF8F9] border border-[#EDE2E5] rounded-lg p-3">
                {activeConv.aiSummary}
              </p>
            </div>

            {activeClient && (
              <div className="space-y-2 pt-3 border-t border-[#EDE2E5] text-xs">
                <p className="text-[11px] font-semibold text-[#8C757E]">Client Details</p>
                <div className="flex items-center gap-2 text-[#55474D]">
                  <Mail className="w-3.5 h-3.5 text-[#8C757E] shrink-0" />
                  <span className="truncate">{activeClient.email}</span>
                </div>
                <div className="flex items-center gap-2 text-[#55474D] tabular-nums">
                  <Phone className="w-3.5 h-3.5 text-[#8C757E] shrink-0" />
                  <span>{activeClient.phone}</span>
                </div>
                {activeLocation && (
                  <div className="flex items-center gap-2 text-[#55474D]">
                    <MapPin className="w-3.5 h-3.5 text-[#8C757E] shrink-0" />
                    <span>{activeLocation.name}</span>
                  </div>
                )}
              </div>
            )}

            <div className="space-y-2.5 pt-3 border-t border-[#EDE2E5]">
              <p className="text-[11px] font-semibold text-[#8C757E]">Linked Appointment</p>
              {linkedAppointment ? (
                <div className="p-3 border border-[#EDE2E5] rounded-lg space-y-1.5 text-xs">
                  <div className="font-semibold text-[#2A1F24]">
                    {linkedAppointment.treatmentName}
                  </div>
                  <p className="text-[#6E5A62] tabular-nums">
                    {linkedAppointment.date} · {linkedAppointment.time}
                  </p>
                  <p className="text-[#6E5A62]">
                    {linkedAppointment.doctorName} · {linkedAppointment.locationName}
                  </p>
                  <div className="pt-1 flex items-center justify-between">
                    <AppointmentStatusLabel status={linkedAppointment.status} />
                    <button
                      type="button"
                      onClick={() => setActiveView('calendar')}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#6D1D3A] hover:underline"
                    >
                      <CalendarCheck className="w-3 h-3" />
                      <span>Calendar</span>
                    </button>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-[#6E5A62]">
                  No appointment linked yet. Run AI Agent or select a proposed slot to book directly into Supabase.
                </p>
              )}
            </div>

            {activeClient && (
              <div className="pt-3 border-t border-[#EDE2E5]">
                <button
                  type="button"
                  onClick={() => setSelectedClientId(activeClient.id)}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#6D1D3A] border border-[#E8B4BC] bg-[#FDF8F9] hover:bg-[#FCEEEF] rounded-lg transition-colors"
                >
                  <User className="w-3.5 h-3.5" />
                  <span>Open Client CRM Profile</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
