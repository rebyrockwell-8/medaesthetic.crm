import React, { useMemo, useState } from 'react';
import { CheckCircle2, ExternalLink, Globe } from 'lucide-react';
import { useCRM } from '../context/CRMContext';
import { TODAY_ISO } from '../data/mockData';
import { zenotiService } from '../services/zenotiService';

export const BookOnlineView: React.FC = () => {
  const {
    locations,
    treatments,
    doctors,
    appointments,
    zenotiBookingUrl,
    setZenotiBookingUrl,
    saveAppointment,
    setActiveView,
    isSaving,
  } = useCRM();

  const [portalMode, setPortalMode] = useState<'guided' | 'embed'>('guided');
  const [selectedLocId, setSelectedLocId] = useState(locations[0].id);
  const [selectedTreatmentId, setSelectedTreatmentId] = useState(treatments[0].id);
  const [selectedDate, setSelectedDate] = useState(TODAY_ISO);
  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [bookedConfirmation, setBookedConfirmation] = useState<string | null>(null);

  const openSlots = useMemo(() => {
    return zenotiService.getAvailableSlots({
      date: selectedDate,
      locationId: selectedLocId,
      treatmentId: selectedTreatmentId,
      appointments,
      doctors,
      locations,
      treatments,
    });
  }, [selectedDate, selectedLocId, selectedTreatmentId, appointments, doctors, locations, treatments]);

  const handleBookOnlineSlot = async (slot: (typeof openSlots)[number]) => {
    const guest = clientName.trim() || 'Online Guest';
    const created = await saveAppointment({
      clientName: guest,
      clientEmail: clientEmail.trim() || undefined,
      treatmentId: slot.treatmentId,
      doctorId: slot.doctorId,
      locationId: slot.locationId,
      date: slot.date,
      time: slot.time,
      status: 'Confirmed',
      source: 'Online Booking',
      notes: 'Booked via MedAesthetic Online Booking Portal.',
    });
    setBookedConfirmation(
      `${created.treatmentName} with ${created.doctorName} on ${created.date} at ${created.time} (${created.locationName}) is Confirmed and saved to Supabase.`
    );
    setClientName('');
    setClientEmail('');
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#EDE2E5] rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-3">
            <p className="text-xs font-semibold text-[#6D1D3A]">
              Direct Patient Self-Scheduling · 7 Clinic Locations
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#2A1F24] leading-tight">
              Reserve your aesthetic consultation or treatment online
            </h2>
            <p className="text-sm text-[#55474D] leading-relaxed max-w-xl">
              Supports an embedded official Zenoti Webstore view alongside an interactive guided booking flow that writes confirmed visits directly to Supabase.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex rounded-lg border border-[#EDE2E5] bg-[#FDF8F9] p-1">
              <button
                type="button"
                onClick={() => setPortalMode('guided')}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                  portalMode === 'guided'
                    ? 'bg-[#6D1D3A] text-white'
                    : 'text-[#55474D] hover:text-[#2A1F24]'
                }`}
              >
                Guided Booking Preview
              </button>
              <button
                type="button"
                onClick={() => setPortalMode('embed')}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                  portalMode === 'embed'
                    ? 'bg-[#6D1D3A] text-white'
                    : 'text-[#55474D] hover:text-[#2A1F24]'
                }`}
              >
                Zenoti Webstore Embed
              </button>
            </div>

            <a
              href={zenotiBookingUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#6D1D3A] border border-[#E8B4BC] rounded-lg hover:bg-[#FCEEEF] transition-colors"
            >
              <span>Open Official Zenoti Portal</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        <div className="lg:col-span-5 min-h-[220px] bg-[#FCEEEF]">
          <img
            src="/src/assets/images/medspa_clinic_suite_1796058360991.jpg"
            alt="MedAesthetic treatment suite interior"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
      </div>

      {bookedConfirmation && (
        <div className="bg-[#F2FAF5] border border-[#B8DEC9] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-2.5 text-sm font-medium text-[#1F6B4E]">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <span>{bookedConfirmation}</span>
          </div>
          <button
            type="button"
            onClick={() => setActiveView('calendar')}
            className="text-xs font-semibold text-[#1F6B4E] underline whitespace-nowrap"
          >
            View on Calendar
          </button>
        </div>
      )}

      {portalMode === 'guided' ? (
        <div className="bg-white border border-[#EDE2E5] rounded-xl p-6 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#55474D] mb-1.5">
                1. Clinic Location
              </label>
              <select
                value={selectedLocId}
                onChange={(e) => setSelectedLocId(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#FDF8F9] border border-[#DFCACE] rounded-lg focus:outline-none focus:border-[#6D1D3A]"
              >
                {locations.map((loc) => (
                  <option key={loc.id} value={loc.id}>
                    {loc.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#55474D] mb-1.5">
                2. Treatment
              </label>
              <select
                value={selectedTreatmentId}
                onChange={(e) => setSelectedTreatmentId(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#FDF8F9] border border-[#DFCACE] rounded-lg focus:outline-none focus:border-[#6D1D3A]"
              >
                {treatments.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} (${t.price})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#55474D] mb-1.5">
                3. Preferred Date
              </label>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#FDF8F9] border border-[#DFCACE] rounded-lg tabular-nums focus:outline-none focus:border-[#6D1D3A]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#55474D] mb-1.5">
                4. Guest Full Name
              </label>
              <input
                type="text"
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                placeholder="Enter your name"
                className="w-full px-3 py-2 text-sm bg-[#FDF8F9] border border-[#DFCACE] rounded-lg focus:outline-none focus:border-[#6D1D3A]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#55474D] mb-1.5">
                5. Guest Email
              </label>
              <input
                type="email"
                value={clientEmail}
                onChange={(e) => setClientEmail(e.target.value)}
                placeholder="guest@example.com"
                className="w-full px-3 py-2 text-sm bg-[#FDF8F9] border border-[#DFCACE] rounded-lg focus:outline-none focus:border-[#6D1D3A]"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-[#EDE2E5]">
            <h3 className="text-xs font-semibold text-[#8C757E] mb-3">
              Available Times on <span className="font-mono tabular-nums">{selectedDate}</span>
            </h3>
            {openSlots.length === 0 ? (
              <p className="text-xs text-[#6E5A62]">
                No specialist openings remain for this combination on {selectedDate}. Try another clinic location or date.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {openSlots.slice(0, 12).map((slot) => (
                  <button
                    key={slot.id}
                    type="button"
                    disabled={isSaving}
                    onClick={() => void handleBookOnlineSlot(slot)}
                    className="p-3.5 text-left border border-[#EDE2E5] hover:border-[#6D1D3A] hover:bg-[#FDF8F9] disabled:opacity-60 rounded-lg transition-colors"
                  >
                    <p className="font-mono text-sm font-semibold text-[#6D1D3A] tabular-nums">
                      {slot.time}
                    </p>
                    <p className="text-xs font-medium text-[#2A1F24] mt-1">{slot.doctorName}</p>
                    <p className="text-[11px] text-[#6E5A62] tabular-nums mt-0.5">
                      {slot.durationMinutes} min · ${slot.price}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="bg-white border border-[#EDE2E5] rounded-xl p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end gap-3">
            <div className="flex-1">
              <label className="block text-xs font-semibold text-[#55474D] mb-1.5">
                Configurable Official Zenoti Webstore URL
              </label>
              <input
                type="url"
                value={zenotiBookingUrl}
                onChange={(e) => setZenotiBookingUrl(e.target.value)}
                className="w-full px-3.5 py-2 text-xs font-mono bg-[#FDF8F9] border border-[#DFCACE] rounded-lg focus:outline-none focus:border-[#6D1D3A]"
              />
            </div>
            <a
              href={zenotiBookingUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#6D1D3A] hover:bg-[#55142C] rounded-lg whitespace-nowrap"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>Launch Fallback Window</span>
            </a>
          </div>

          <div className="border border-[#EDE2E5] rounded-lg p-8 bg-[#FDF8F9] text-center space-y-3">
            <p className="font-display text-2xl font-semibold text-[#2A1F24]">
              Zenoti Webstore Embed Container Ready
            </p>
            <p className="text-xs text-[#6E5A62] max-w-lg mx-auto leading-relaxed">
              In production, when your Zenoti organization permits iframe embedding (Content-Security-Policy frame-ancestors), the live portal renders inside this frame at{' '}
              <span className="font-mono text-[#2A1F24]">{zenotiBookingUrl}</span>. If X-Frame-Options blocks embedding, visitors use the external booking fallback above.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
