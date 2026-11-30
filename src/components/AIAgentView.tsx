import React, { useState } from 'react';
import { ArrowRight, Bot, CheckCircle2, Clock, FileText, MessageSquare } from 'lucide-react';
import { useCRM } from '../context/CRMContext';
import { AIActivityEvent } from '../types/crm';
import { ChannelBadge } from './StatusText';

export const AIAgentView: React.FC = () => {
  const {
    aiActivities,
    conversations,
    appointments,
    setSelectedConversationId,
    setActiveView,
  } = useCRM();

  const [filterType, setFilterType] = useState<'all' | AIActivityEvent['type']>('all');

  const inquiriesHandled =
    conversations.length +
    appointments.filter((a) => a.status === 'Pending').length;
  const summariesGenerated = conversations.filter((c) => c.messages.length > 0).length;
  const appointmentRequests = appointments.filter((a) => a.status === 'Pending').length;
  const bookingConfirmations = appointments.filter((a) => a.status === 'Confirmed').length;
  const pendingResponses = conversations.filter((c) => c.status === 'Open').length;

  const visibleActivities =
    filterType === 'all'
      ? aiActivities
      : aiActivities.filter((a) => a.type === filterType);

  const typeLabel: Record<AIActivityEvent['type'], string> = {
    inquiry_handled: 'Inquiry Handled',
    conversation_summarized: 'Summary Generated',
    appointment_requested: 'Appointment Request',
    booking_confirmed: 'Booking Confirmed',
    pending_response: 'Pending Customer Reply',
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#EDE2E5] rounded-xl p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-lg bg-[#FCEEEF] border border-[#E8B4BC] flex items-center justify-center text-[#6D1D3A] shrink-0">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#2A1F24]">
              AI Concierge Agent Activity
            </h2>
            <p className="text-xs text-[#6E5A62] mt-0.5 max-w-2xl leading-relaxed">
              Derived dynamically from live Supabase conversations and appointments. Run the AI Agent inside any conversation thread to propose open slots and persist responses to Supabase.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setActiveView('conversations')}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#6D1D3A] hover:bg-[#55142C] rounded-lg transition-colors whitespace-nowrap self-start lg:self-auto"
        >
          <span>Open Live Inbox</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* 5 Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        <div className="bg-white border border-[#EDE2E5] rounded-xl p-5">
          <p className="text-xs font-medium text-[#6E5A62]">Inquiries Handled</p>
          <p className="text-3xl font-semibold text-[#2A1F24] tabular-nums mt-2">
            {inquiriesHandled}
          </p>
          <p className="text-xs text-[#8C757E] mt-1">Live omnichannel threads</p>
        </div>
        <div className="bg-white border border-[#EDE2E5] rounded-xl p-5">
          <p className="text-xs font-medium text-[#6E5A62]">Conversations Summarized</p>
          <p className="text-3xl font-semibold text-[#2A1F24] tabular-nums mt-2">
            {summariesGenerated}
          </p>
          <p className="text-xs text-[#8C757E] mt-1">Structured intake notes</p>
        </div>
        <div className="bg-white border border-[#EDE2E5] rounded-xl p-5">
          <p className="text-xs font-medium text-[#6E5A62]">Appointment Requests</p>
          <p className="text-3xl font-semibold text-[#6D1D3A] tabular-nums mt-2">
            {appointmentRequests}
          </p>
          <p className="text-xs text-[#8C757E] mt-1">Pending Supabase bookings</p>
        </div>
        <div className="bg-white border border-[#EDE2E5] rounded-xl p-5">
          <p className="text-xs font-medium text-[#6E5A62]">Booking Confirmations</p>
          <p className="text-3xl font-semibold text-[#1F6B4E] tabular-nums mt-2">
            {bookingConfirmations}
          </p>
          <p className="text-xs text-[#8C757E] mt-1">Confirmed in Supabase</p>
        </div>
        <div className="bg-white border border-[#EDE2E5] rounded-xl p-5 col-span-2 sm:col-span-1">
          <p className="text-xs font-medium text-[#6E5A62]">Open Threads</p>
          <p className="text-3xl font-semibold text-[#9A5B13] tabular-nums mt-2">
            {pendingResponses}
          </p>
          <p className="text-xs text-[#8C757E] mt-1">Awaiting resolution</p>
        </div>
      </div>

      {/* Filter & Chronological Feed */}
      <div className="bg-white border border-[#EDE2E5] rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#EDE2E5] flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-display text-xl font-semibold text-[#2A1F24]">
            Live Activity Log
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['all', 'All Events'],
                ['inquiry_handled', 'Inquiries'],
                ['appointment_requested', 'Requests'],
                ['booking_confirmed', 'Confirmations'],
                ['pending_response', 'Open'],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setFilterType(val)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                  filterType === val
                    ? 'bg-[#6D1D3A] text-white'
                    : 'bg-[#FDF8F9] text-[#55474D] hover:bg-[#FCEEEF]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {visibleActivities.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#6E5A62]">
            No AI Agent activity events match this filter yet.
          </div>
        ) : (
          <div className="divide-y divide-[#EDE2E5]">
            {visibleActivities.map((act) => {
              const Icon =
                act.type === 'booking_confirmed'
                  ? CheckCircle2
                  : act.type === 'pending_response'
                    ? Clock
                    : act.type === 'conversation_summarized'
                      ? FileText
                      : MessageSquare;

              return (
                <div
                  key={act.id}
                  className="px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 hover:bg-[#FDF8F9]/60 transition-colors"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <Icon className="w-4 h-4 text-[#6D1D3A] mt-0.5 shrink-0" />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#6E5A62]">
                        <span className="font-semibold text-[#6D1D3A]">
                          {typeLabel[act.type]}
                        </span>
                        <span aria-hidden="true">·</span>
                        <ChannelBadge channel={act.channel} />
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{act.timestamp}</span>
                      </div>
                      <p className="text-sm font-semibold text-[#2A1F24] mt-1">{act.title}</p>
                      <p className="text-xs text-[#55474D] mt-0.5">{act.description}</p>
                    </div>
                  </div>

                  {act.conversationId ? (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedConversationId(act.conversationId);
                        setActiveView('conversations');
                      }}
                      className="px-3 py-1.5 text-xs font-semibold text-[#6D1D3A] border border-[#E8B4BC] bg-[#FDF8F9] hover:bg-[#FCEEEF] rounded-lg transition-colors whitespace-nowrap self-start sm:self-center shrink-0"
                    >
                      View Thread
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setActiveView('appointments')}
                      className="px-3 py-1.5 text-xs font-semibold text-[#6D1D3A] border border-[#E8B4BC] bg-[#FDF8F9] hover:bg-[#FCEEEF] rounded-lg transition-colors whitespace-nowrap self-start sm:self-center shrink-0"
                    >
                      View Booking
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
