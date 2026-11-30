import React from 'react';
import { Calendar, Mail, MapPin, MessageSquareText, Phone, Plus, X } from 'lucide-react';
import { useCRM } from '../context/CRMContext';
import { TODAY_ISO } from '../data/mockData';
import { AppointmentStatusLabel, ChannelBadge } from './StatusText';

export const ClientProfileModal: React.FC = () => {
  const {
    selectedClientId,
    setSelectedClientId,
    clients,
    locations,
    appointments,
    conversations,
    setSelectedConversationId,
    setActiveView,
    openBookingWithPreset,
  } = useCRM();

  if (!selectedClientId) return null;
  const client = clients.find((c) => c.id === selectedClientId);
  if (!client) return null;

  const preferredLoc = locations.find((l) => l.id === client.preferredLocationId);
  const clientApts = appointments
    .filter(
      (a) =>
        a.clientId === client.id ||
        a.clientName.toLowerCase() === client.name.toLowerCase()
    )
    .sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`));
  const upcomingApts = clientApts.filter(
    (a) => a.date >= TODAY_ISO && a.status !== 'Cancelled' && a.status !== 'Completed'
  );
  const pastApts = clientApts.filter(
    (a) => a.date < TODAY_ISO || a.status === 'Completed' || a.status === 'Cancelled'
  );
  const clientConvs = conversations.filter(
    (c) =>
      c.clientId === client.id ||
      c.clientName.toLowerCase() === client.name.toLowerCase()
  );

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#2A1F24]/35"
      role="dialog"
      aria-modal="true"
      aria-labelledby="client-drawer-title"
    >
      <div className="w-full max-w-lg bg-white h-full border-l border-[#EDE2E5] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-5 border-b border-[#EDE2E5] flex items-start justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            {client.avatarUrl ? (
              <img
                src={client.avatarUrl}
                alt={client.name}
                referrerPolicy="no-referrer"
                className="w-14 h-14 rounded-full object-cover border border-[#EDE2E5] shrink-0"
              />
            ) : (
              <div className="w-14 h-14 rounded-full bg-[#FCEEEF] border border-[#E8B4BC] flex items-center justify-center text-base font-semibold text-[#6D1D3A] shrink-0">
                {client.initials}
              </div>
            )}
            <div className="min-w-0">
              <h2
                id="client-drawer-title"
                className="font-display text-2xl font-semibold text-[#2A1F24] truncate"
              >
                {client.name}
              </h2>
              <p className="text-xs text-[#6E5A62] mt-0.5 tabular-nums">
                {client.status} · {client.zenotiGuestId} · Joined {client.joinedDate}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSelectedClientId(null)}
            className="p-2 text-[#6E5A62] hover:text-[#2A1F24] rounded-md"
            aria-label="Close client profile"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Metrics */}
          <div className="grid grid-cols-2 gap-4 pb-5 border-b border-[#EDE2E5]">
            <div>
              <p className="text-xs text-[#6E5A62]">Total Visits</p>
              <p className="text-xl font-semibold text-[#2A1F24] tabular-nums mt-1">
                {client.totalVisits}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#6E5A62]">Lifetime Spend</p>
              <p className="text-xl font-semibold text-[#2A1F24] tabular-nums mt-1">
                ${client.lifetimeSpend.toLocaleString()}
              </p>
            </div>
          </div>

          {/* Contact */}
          <div className="space-y-2.5 text-sm">
            <h3 className="text-xs font-semibold text-[#8C757E]">Contact Information</h3>
            <div className="flex items-center gap-2.5 text-[#2A1F24]">
              <Mail className="w-4 h-4 text-[#8C757E] shrink-0" />
              <span>{client.email}</span>
            </div>
            <div className="flex items-center gap-2.5 text-[#2A1F24] tabular-nums">
              <Phone className="w-4 h-4 text-[#8C757E] shrink-0" />
              <span>{client.phone}</span>
            </div>
            {preferredLoc && (
              <div className="flex items-center gap-2.5 text-[#2A1F24]">
                <MapPin className="w-4 h-4 text-[#8C757E] shrink-0" />
                <span>Preferred Clinic: {preferredLoc.name}</span>
              </div>
            )}
          </div>

          {/* Preferred Treatments & Notes */}
          <div className="space-y-2 pt-4 border-t border-[#EDE2E5]">
            <h3 className="text-xs font-semibold text-[#8C757E]">Preferred Treatments</h3>
            <p className="text-sm text-[#2A1F24]">
              {client.preferredTreatments.join(' · ')}
            </p>
            <p className="text-xs text-[#6E5A62] leading-relaxed pt-1">{client.notes}</p>
          </div>

          {/* Upcoming Appointments */}
          <div className="space-y-3 pt-4 border-t border-[#EDE2E5]">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-[#8C757E]">Upcoming Appointments</h3>
              <button
                type="button"
                onClick={() => {
                  const id = client.id;
                  const name = client.name;
                  const email = client.email !== 'Not provided' && client.email !== 'Pending intake' ? client.email : undefined;
                  const phone = client.phone !== 'Not provided' && client.phone !== 'Pending intake' ? client.phone : undefined;
                  const locId = client.preferredLocationId;
                  setSelectedClientId(null);
                  openBookingWithPreset({
                    clientId: id,
                    clientName: name,
                    clientEmail: email,
                    clientPhone: phone,
                    locationId: locId,
                  });
                }}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#6D1D3A] hover:underline"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Book Visit</span>
              </button>
            </div>

            {upcomingApts.length === 0 ? (
              <p className="text-xs text-[#6E5A62]">No upcoming appointments scheduled.</p>
            ) : (
              <div className="divide-y divide-[#EDE2E5] border border-[#EDE2E5] rounded-lg">
                {upcomingApts.map((apt) => (
                  <div key={apt.id} className="p-3.5 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium text-[#2A1F24]">{apt.treatmentName}</p>
                      <p className="text-xs text-[#6E5A62] mt-0.5 tabular-nums">
                        {apt.date} · {apt.time} · {apt.doctorName} · {apt.locationName}
                      </p>
                    </div>
                    <AppointmentStatusLabel status={apt.status} />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Appointment History */}
          <div className="space-y-3 pt-4 border-t border-[#EDE2E5]">
            <h3 className="text-xs font-semibold text-[#8C757E]">Appointment History</h3>
            {pastApts.length === 0 ? (
              <p className="text-xs text-[#6E5A62]">No completed past treatments recorded yet.</p>
            ) : (
              <div className="divide-y divide-[#EDE2E5] border border-[#EDE2E5] rounded-lg">
                {pastApts.map((apt) => (
                  <div key={apt.id} className="p-3.5 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium text-[#2A1F24]">{apt.treatmentName}</p>
                      <p className="text-xs text-[#6E5A62] mt-0.5 tabular-nums">
                        {apt.date} · {apt.doctorName} · ${apt.price}
                      </p>
                    </div>
                    <AppointmentStatusLabel status={apt.status} />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Previous Conversations */}
          <div className="space-y-3 pt-4 border-t border-[#EDE2E5]">
            <h3 className="text-xs font-semibold text-[#8C757E]">Previous Conversations</h3>
            {clientConvs.length === 0 ? (
              <p className="text-xs text-[#6E5A62]">No omnichannel threads on record.</p>
            ) : (
              <div className="space-y-2">
                {clientConvs.map((conv) => (
                  <div
                    key={conv.id}
                    className="p-3.5 border border-[#EDE2E5] rounded-lg space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <ChannelBadge channel={conv.channel} />
                      <span className="text-xs text-[#6E5A62] tabular-nums">
                        {conv.lastMessageAt} · {conv.bookingStatus}
                      </span>
                    </div>
                    <p className="text-xs text-[#55474D] leading-relaxed">{conv.aiSummary}</p>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedConversationId(conv.id);
                        setSelectedClientId(null);
                        setActiveView('conversations');
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6D1D3A] hover:underline"
                    >
                      <MessageSquareText className="w-3.5 h-3.5" />
                      <span>Open Thread in Inbox</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-[#EDE2E5] bg-[#FDF8F9] flex items-center justify-between">
          <span className="text-xs text-[#6E5A62] inline-flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5" />
            <span>Data source: Live Supabase Profile</span>
          </span>
          <button
            type="button"
            onClick={() => setSelectedClientId(null)}
            className="px-4 py-2 text-xs font-medium text-[#2A1F24] border border-[#DFCACE] bg-white rounded-lg hover:bg-[#FCEEEF] transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
