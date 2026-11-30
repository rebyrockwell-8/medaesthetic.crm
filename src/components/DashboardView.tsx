import React from 'react';
import { ArrowRight, Bot, Calendar, Check, MessageSquarePlus, Plus } from 'lucide-react';
import { useCRM } from '../context/CRMContext';
import { TODAY_ISO } from '../data/mockData';
import { HumanHandoffBanner } from './HumanHandoffBanner';
import { AppointmentStatusLabel, ChannelBadge } from './StatusText';

export const DashboardView: React.FC = () => {
  const {
    appointments,
    doctors,
    clients,
    conversations,
    aiActivities,
    locations,
    isLoadingLive,
    lastSyncedAt,
    setActiveView,
    setSelectedConversationId,
    markConversationRead,
    updateAppointmentStatus,
    simulateIncomingLead,
    openBookingWithPreset,
  } = useCRM();

  const totalAppointments = appointments.length;
  const confirmedCount = appointments.filter((a) => a.status === 'Confirmed').length;
  const pendingCount = appointments.filter((a) => a.status === 'Pending').length;
  const completedCount = appointments.filter((a) => a.status === 'Completed').length;
  const availableDoctorsCount = doctors.filter((d) => d.availabilityStatus === 'Available').length;
  const newClientsCount = clients.filter((c) => c.status === 'New Lead').length;

  const todaysAppointments = appointments
    .filter((a) => a.date === TODAY_ISO)
    .sort((a, b) => a.time.localeCompare(b.time));

  // If no appointments fall strictly on TODAY_ISO, surface the most recent live Supabase rows
  const dashboardSchedule =
    todaysAppointments.length > 0
      ? todaysAppointments
      : [...appointments]
          .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`))
          .slice(0, 6);

  const recentConversations = conversations.slice(0, 4);

  const channelBreakdown = (
    ['Website Chat', 'Instagram', 'WhatsApp', 'Facebook'] as const
  ).map((channel) => {
    const count = appointments.filter(
      (a) => a.source.toLowerCase() === channel.toLowerCase()
    ).length;
    const pct = totalAppointments > 0 ? Math.round((count / totalAppointments) * 100) : 0;
    return { channel, count, pct };
  });

  const totalRevenueProjected = appointments
    .filter((a) => a.status !== 'Cancelled')
    .reduce((sum, a) => sum + a.price, 0);

  return (
    <div className="space-y-6">
      <HumanHandoffBanner />

      {/* Intro & Live Demo Workflow Bar */}
      <div className="bg-white border border-[#EDE2E5] rounded-xl p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#8C757E]">
            Live Supabase Database · {locations.length} Clinic Centers
            {lastSyncedAt ? ` · Last synced ${lastSyncedAt}` : ' · Auto-refresh 5s'}
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#2A1F24] mt-1">
            Good morning, Clinic Concierge
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-[#6E5A62] mr-1">Create test lead in Supabase:</span>
          <button
            type="button"
            onClick={() => void simulateIncomingLead('Website Chat')}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-[#FDF8F9] hover:bg-[#FCEEEF] text-[#6D1D3A] border border-[#E8B4BC] rounded-lg transition-colors whitespace-nowrap"
          >
            <MessageSquarePlus className="w-3.5 h-3.5" />
            <span>Website Chat</span>
          </button>
          <button
            type="button"
            onClick={() => void simulateIncomingLead('Instagram')}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-[#FDF8F9] hover:bg-[#FCEEEF] text-[#6D1D3A] border border-[#E8B4BC] rounded-lg transition-colors whitespace-nowrap"
          >
            <MessageSquarePlus className="w-3.5 h-3.5" />
            <span>Instagram</span>
          </button>
          <button
            type="button"
            onClick={() => void simulateIncomingLead('WhatsApp')}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-[#FDF8F9] hover:bg-[#FCEEEF] text-[#6D1D3A] border border-[#E8B4BC] rounded-lg transition-colors whitespace-nowrap"
          >
            <MessageSquarePlus className="w-3.5 h-3.5" />
            <span>WhatsApp</span>
          </button>
        </div>
      </div>

      {/* 5-Column KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        <div className="bg-white border border-[#EDE2E5] rounded-xl p-5">
          <p className="text-xs font-medium text-[#6E5A62]">Total Appointments</p>
          <p className="text-3xl font-semibold text-[#2A1F24] tabular-nums mt-2">
            {isLoadingLive ? '—' : totalAppointments}
          </p>
          <p className="text-xs text-[#8C757E] mt-1 tabular-nums">
            ${totalRevenueProjected.toLocaleString()} scheduled value
          </p>
        </div>

        <div className="bg-white border border-[#EDE2E5] rounded-xl p-5">
          <p className="text-xs font-medium text-[#6E5A62]">Confirmed Bookings</p>
          <p className="text-3xl font-semibold text-[#1F6B4E] tabular-nums mt-2">
            {isLoadingLive ? '—' : confirmedCount}
          </p>
          <p className="text-xs text-[#8C757E] mt-1 tabular-nums">
            {completedCount} completed
          </p>
        </div>

        <div className="bg-white border border-[#EDE2E5] rounded-xl p-5">
          <p className="text-xs font-medium text-[#6E5A62]">Pending Bookings</p>
          <p className="text-3xl font-semibold text-[#9A5B13] tabular-nums mt-2">
            {isLoadingLive ? '—' : pendingCount}
          </p>
          <p className="text-xs text-[#8C757E] mt-1">Awaiting confirmation</p>
        </div>

        <div className="bg-white border border-[#EDE2E5] rounded-xl p-5">
          <p className="text-xs font-medium text-[#6E5A62]">Available Doctors</p>
          <p className="text-3xl font-semibold text-[#2A1F24] tabular-nums mt-2">
            {availableDoctorsCount}
            <span className="text-base font-normal text-[#8C757E]">/{doctors.length}</span>
          </p>
          <p className="text-xs text-[#8C757E] mt-1">Across 7 clinic locations</p>
        </div>

        <div className="bg-white border border-[#EDE2E5] rounded-xl p-5 col-span-2 sm:col-span-1">
          <p className="text-xs font-medium text-[#6E5A62]">New Clients</p>
          <p className="text-3xl font-semibold text-[#6D1D3A] tabular-nums mt-2">
            {isLoadingLive ? '—' : newClientsCount}
          </p>
          <p className="text-xs text-[#8C757E] mt-1 tabular-nums">
            {clients.length} live CRM profiles
          </p>
        </div>
      </div>

      {/* Main Split Grid: Schedule + Recent Conversations */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Appointment Schedule */}
        <section className="xl:col-span-7 bg-white border border-[#EDE2E5] rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[#EDE2E5] flex items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-xl font-semibold text-[#2A1F24]">
                {todaysAppointments.length > 0
                  ? 'Today’s Appointment Schedule'
                  : 'Live Appointment Schedule'}
              </h3>
              <p className="text-xs text-[#6E5A62] mt-0.5 tabular-nums">
                {todaysAppointments.length > 0
                  ? `${todaysAppointments.length} visits on ${TODAY_ISO}`
                  : `${dashboardSchedule.length} live Supabase bookings`}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveView('calendar')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6D1D3A] hover:underline whitespace-nowrap"
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Open Calendar</span>
            </button>
          </div>

          {isLoadingLive ? (
            <div className="p-6 space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-10 bg-[#FDF8F9] rounded animate-pulse" />
              ))}
            </div>
          ) : dashboardSchedule.length === 0 ? (
            <div className="p-8 text-center space-y-3">
              <p className="text-sm font-medium text-[#2A1F24]">
                No appointments found in Supabase yet.
              </p>
              <p className="text-xs text-[#6E5A62]">
                Bookings submitted from your public website or created here will appear automatically.
              </p>
              <button
                type="button"
                onClick={() => openBookingWithPreset({})}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#6D1D3A] hover:bg-[#55142C] rounded-lg"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add First Appointment</span>
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#EDE2E5] text-[11px] font-semibold text-[#8C757E] bg-[#FDF8F9]">
                    <th className="py-3 pl-6 pr-3">Date &amp; Time</th>
                    <th className="py-3 px-3">Client</th>
                    <th className="py-3 px-3">Treatment</th>
                    <th className="py-3 px-3">Clinic</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 pl-3 pr-6 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDE2E5] text-sm">
                  {dashboardSchedule.map((apt) => (
                    <tr key={apt.id} className="hover:bg-[#FDF8F9]/80 transition-colors">
                      <td className="py-3.5 pl-6 pr-3 font-mono text-xs font-medium text-[#2A1F24] tabular-nums whitespace-nowrap">
                        <div>{apt.date}</div>
                        <div className="text-[#8C757E]">{apt.time}</div>
                      </td>
                      <td className="py-3.5 px-3 font-medium text-[#2A1F24] whitespace-nowrap">
                        <div>{apt.clientName}</div>
                        <div className="text-[11px] text-[#8C757E]">{apt.source}</div>
                      </td>
                      <td className="py-3.5 px-3 text-xs text-[#55474D]">
                        <div className="font-medium text-[#2A1F24]">{apt.treatmentName}</div>
                        <div className="text-[#8C757E] tabular-nums">
                          {apt.durationMinutes} min · ${apt.price}
                        </div>
                      </td>
                      <td className="py-3.5 px-3 text-xs text-[#55474D]">
                        <div className="font-medium text-[#2A1F24]">{apt.locationName}</div>
                        <div className="text-[#8C757E]">{apt.doctorName}</div>
                      </td>
                      <td className="py-3.5 px-3">
                        <AppointmentStatusLabel status={apt.status} />
                      </td>
                      <td className="py-3.5 pl-3 pr-6 text-right whitespace-nowrap">
                        {apt.status === 'Pending' ? (
                          <button
                            type="button"
                            onClick={() => void updateAppointmentStatus(apt.id, 'Confirmed')}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-white bg-[#6D1D3A] hover:bg-[#55142C] rounded-md transition-colors"
                          >
                            <Check className="w-3 h-3" />
                            <span>Confirm</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setActiveView('appointments')}
                            className="text-xs font-medium text-[#6E5A62] hover:text-[#6D1D3A]"
                          >
                            Manage
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Recent Customer Conversations */}
        <section className="xl:col-span-5 bg-white border border-[#EDE2E5] rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[#EDE2E5] flex items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-xl font-semibold text-[#2A1F24]">
                Recent Customer Conversations
              </h3>
              <p className="text-xs text-[#6E5A62] mt-0.5">
                Live omnichannel threads from Supabase
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveView('conversations')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#6D1D3A] hover:underline whitespace-nowrap"
            >
              <span>Inbox</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {isLoadingLive ? (
            <div className="p-6 space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-12 bg-[#FDF8F9] rounded animate-pulse" />
              ))}
            </div>
          ) : recentConversations.length === 0 ? (
            <div className="p-8 text-center space-y-3">
              <p className="text-sm font-medium text-[#2A1F24]">
                No live conversations recorded yet.
              </p>
              <button
                type="button"
                onClick={() => void simulateIncomingLead('Website Chat')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#6D1D3A] border border-[#E8B4BC] bg-[#FDF8F9] hover:bg-[#FCEEEF] rounded-lg"
              >
                <MessageSquarePlus className="w-3.5 h-3.5" />
                <span>Create Sample Conversation</span>
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[#EDE2E5]">
              {recentConversations.map((conv) => {
                const lastMsg = conv.messages[conv.messages.length - 1];
                return (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() => {
                      setSelectedConversationId(conv.id);
                      markConversationRead(conv.id);
                      setActiveView('conversations');
                    }}
                    className="w-full text-left px-6 py-4 hover:bg-[#FDF8F9] transition-colors flex items-start gap-3.5"
                  >
                    <div className="w-10 h-10 rounded-full bg-[#FCEEEF] border border-[#E8B4BC] flex items-center justify-center text-xs font-semibold text-[#6D1D3A] shrink-0">
                      {conv.clientInitials}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-[#2A1F24] truncate">
                          {conv.clientName}
                        </span>
                        <span className="text-xs font-mono text-[#8C757E] tabular-nums shrink-0">
                          {conv.lastMessageAt}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 mt-0.5 text-xs text-[#6E5A62]">
                        <ChannelBadge channel={conv.channel} />
                        <span aria-hidden="true">·</span>
                        <span className="font-medium text-[#6D1D3A]">{conv.status}</span>
                        {conv.unreadCount > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-semibold text-[#6D1D3A] tabular-nums">
                              {conv.unreadCount} unread
                            </span>
                          </>
                        )}
                      </div>

                      <p className="text-xs text-[#55474D] truncate mt-1.5">
                        {lastMsg?.text || conv.lastMessage}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Appointment Statistics + AI Agent Activity Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-6 bg-white border border-[#EDE2E5] rounded-xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-display text-xl font-semibold text-[#2A1F24]">
                Appointment Statistics by Channel
              </h3>
              <p className="text-xs text-[#6E5A62] mt-0.5">
                Calculated dynamically from live Supabase appointments
              </p>
            </div>
            <span className="text-xs font-mono tabular-nums text-[#6E5A62]">
              {totalAppointments} total
            </span>
          </div>

          <div className="space-y-3.5">
            {channelBreakdown.map((item) => (
              <div key={item.channel} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <ChannelBadge channel={item.channel} />
                  <span className="font-mono tabular-nums text-[#2A1F24] font-medium">
                    {item.count} bookings ({item.pct}%)
                  </span>
                </div>
                <div className="h-2 w-full bg-[#FCEEEF] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#6D1D3A] rounded-full transition-all duration-300"
                    style={{ width: `${Math.max(item.pct, item.count > 0 ? 8 : 0)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="pt-4 border-t border-[#EDE2E5] grid grid-cols-3 gap-4 text-xs">
            <div>
              <p className="text-[#6E5A62]">Confirmation Rate</p>
              <p className="text-base font-semibold text-[#2A1F24] tabular-nums mt-0.5">
                {totalAppointments > 0
                  ? Math.round(((confirmedCount + completedCount) / totalAppointments) * 100)
                  : 0}
                %
              </p>
            </div>
            <div>
              <p className="text-[#6E5A62]">Active Locations</p>
              <p className="text-base font-semibold text-[#2A1F24] tabular-nums mt-0.5">
                {locations.length} Centers
              </p>
            </div>
            <div>
              <p className="text-[#6E5A62]">Avg. Ticket</p>
              <p className="text-base font-semibold text-[#2A1F24] tabular-nums mt-0.5">
                $
                {totalAppointments > 0
                  ? Math.round(totalRevenueProjected / totalAppointments)
                  : 0}
              </p>
            </div>
          </div>
        </section>

        <section className="lg:col-span-6 bg-white border border-[#EDE2E5] rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Bot className="w-5 h-5 text-[#6D1D3A]" />
              <div>
                <h3 className="font-display text-xl font-semibold text-[#2A1F24]">
                  AI Agent Activity
                </h3>
                <p className="text-xs text-[#6E5A62]">
                  Live activity derived from Supabase conversations &amp; bookings
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActiveView('ai-agent')}
              className="text-xs font-semibold text-[#6D1D3A] hover:underline whitespace-nowrap"
            >
              View All
            </button>
          </div>

          {aiActivities.length === 0 ? (
            <p className="text-xs text-[#6E5A62] py-4">
              AI Agent activity will appear as conversations and appointments arrive in Supabase.
            </p>
          ) : (
            <div className="divide-y divide-[#EDE2E5]">
              {aiActivities.slice(0, 3).map((act) => (
                <div
                  key={act.id}
                  className="py-3 first:pt-1 last:pb-0 flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#2A1F24]">{act.title}</p>
                    <p className="text-xs text-[#6E5A62] mt-0.5 line-clamp-2">
                      {act.description}
                    </p>
                    <div className="flex items-center gap-2 mt-1.5 text-xs text-[#8C757E]">
                      <ChannelBadge channel={act.channel} />
                      <span aria-hidden="true">·</span>
                      <span>{act.clientName}</span>
                    </div>
                  </div>
                  <span className="text-xs font-mono tabular-nums text-[#8C757E] shrink-0">
                    {act.timestamp}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
