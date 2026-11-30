import React, { useMemo, useState } from 'react';
import { Check, Edit3, Plus, Search, X } from 'lucide-react';
import { useCRM } from '../context/CRMContext';
import { AppointmentStatus } from '../types/crm';
import { AppointmentStatusLabel, ChannelBadge } from './StatusText';

export const AppointmentsView: React.FC = () => {
  const {
    appointments,
    locations,
    doctors,
    treatments,
    updateAppointmentStatus,
    setEditingAppointment,
    setIsNewAppointmentModalOpen,
    openBookingWithPreset,
    isLoadingLive,
    isSaving,
  } = useCRM();

  const [searchQuery, setSearchQuery] = useState('');
  const [locationFilter, setLocationFilter] = useState('all');
  const [doctorFilter, setDoctorFilter] = useState('all');
  const [treatmentFilter, setTreatmentFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | AppointmentStatus>('all');

  const filtered = useMemo(() => {
    return appointments
      .filter((apt) => {
        if (locationFilter !== 'all' && apt.locationId !== locationFilter) return false;
        if (doctorFilter !== 'all' && apt.doctorId !== doctorFilter) return false;
        if (treatmentFilter !== 'all' && apt.treatmentId !== treatmentFilter) return false;
        if (statusFilter !== 'all' && apt.status !== statusFilter) return false;
        if (
          searchQuery.trim() &&
          !apt.clientName.toLowerCase().includes(searchQuery.toLowerCase()) &&
          !apt.treatmentName.toLowerCase().includes(searchQuery.toLowerCase()) &&
          !apt.doctorName.toLowerCase().includes(searchQuery.toLowerCase()) &&
          !apt.locationName.toLowerCase().includes(searchQuery.toLowerCase())
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`));
  }, [appointments, locationFilter, doctorFilter, treatmentFilter, statusFilter, searchQuery]);

  return (
    <div className="space-y-5">
      {/* Header & Filter Bar */}
      <div className="bg-white border border-[#EDE2E5] rounded-xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#2A1F24]">
              Appointment Ledger
            </h2>
            <p className="text-xs text-[#6E5A62] mt-0.5">
              Showing {filtered.length} of {appointments.length} live Supabase bookings · Auto-refreshes every 5s
            </p>
          </div>
          <button
            type="button"
            onClick={() => openBookingWithPreset({})}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#6D1D3A] hover:bg-[#55142C] rounded-lg transition-colors whitespace-nowrap self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            <span>Add Appointment</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#8C757E] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search client or treatment..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-[#FDF8F9] border border-[#EDE2E5] rounded-lg focus:outline-none focus:border-[#6D1D3A]"
            />
          </div>

          <select
            value={locationFilter}
            onChange={(e) => setLocationFilter(e.target.value)}
            aria-label="Filter by clinic location"
            className="px-3 py-2 text-xs bg-[#FDF8F9] border border-[#EDE2E5] rounded-lg focus:outline-none focus:border-[#6D1D3A]"
          >
            <option value="all">All 7 Clinic Locations</option>
            {locations.map((loc) => (
              <option key={loc.id} value={loc.id}>
                {loc.name}
              </option>
            ))}
          </select>

          <select
            value={doctorFilter}
            onChange={(e) => setDoctorFilter(e.target.value)}
            aria-label="Filter by doctor"
            className="px-3 py-2 text-xs bg-[#FDF8F9] border border-[#EDE2E5] rounded-lg focus:outline-none focus:border-[#6D1D3A]"
          >
            <option value="all">All Doctors &amp; Specialists</option>
            {doctors.map((doc) => (
              <option key={doc.id} value={doc.id}>
                {doc.name}
              </option>
            ))}
          </select>

          <select
            value={treatmentFilter}
            onChange={(e) => setTreatmentFilter(e.target.value)}
            aria-label="Filter by treatment"
            className="px-3 py-2 text-xs bg-[#FDF8F9] border border-[#EDE2E5] rounded-lg focus:outline-none focus:border-[#6D1D3A]"
          >
            <option value="all">All Treatments</option>
            {treatments.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | AppointmentStatus)}
            aria-label="Filter by booking status"
            className="px-3 py-2 text-xs bg-[#FDF8F9] border border-[#EDE2E5] rounded-lg focus:outline-none focus:border-[#6D1D3A]"
          >
            <option value="all">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="Confirmed">Confirmed</option>
            <option value="Completed">Completed</option>
            <option value="Cancelled">Cancelled</option>
          </select>
        </div>
      </div>

      {/* Appointments Table */}
      <div className="bg-white border border-[#EDE2E5] rounded-xl overflow-hidden">
        {isLoadingLive ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-11 bg-[#FDF8F9] rounded animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <p className="text-sm font-medium text-[#2A1F24]">
              {appointments.length === 0
                ? 'No appointments in Supabase yet.'
                : 'No appointments match the selected filters.'}
            </p>
            <p className="text-xs text-[#6E5A62]">
              {appointments.length === 0
                ? 'Click "+ New Appointment" to create a record in Supabase.'
                : 'Adjust your clinic, specialist, or status filters.'}
            </p>
            {appointments.length > 0 ? (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setLocationFilter('all');
                  setDoctorFilter('all');
                  setTreatmentFilter('all');
                  setStatusFilter('all');
                }}
                className="px-3.5 py-2 text-xs font-semibold text-[#6D1D3A] border border-[#E8B4BC] rounded-lg hover:bg-[#FCEEEF]"
              >
                Reset Filters
              </button>
            ) : (
              <button
                type="button"
                onClick={() => openBookingWithPreset({})}
                className="px-3.5 py-2 text-xs font-semibold text-white bg-[#6D1D3A] hover:bg-[#55142C] rounded-lg"
              >
                Create First Appointment
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#EDE2E5] text-[11px] font-semibold text-[#8C757E] bg-[#FDF8F9]">
                  <th className="py-3 pl-6 pr-3">Date &amp; Time</th>
                  <th className="py-3 px-3">Customer</th>
                  <th className="py-3 px-3">Treatment</th>
                  <th className="py-3 px-3">Specialist</th>
                  <th className="py-3 px-3">Clinic Location</th>
                  <th className="py-3 px-3">Source</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 pl-3 pr-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDE2E5] text-sm">
                {filtered.map((apt) => (
                  <tr key={apt.id} className="hover:bg-[#FDF8F9]/80 transition-colors">
                    <td className="py-3.5 pl-6 pr-3 whitespace-nowrap">
                      <div className="font-mono text-xs font-semibold text-[#2A1F24] tabular-nums">
                        {apt.date}
                      </div>
                      <div className="font-mono text-xs text-[#6E5A62] tabular-nums">
                        {apt.time} ({apt.durationMinutes}m)
                      </div>
                    </td>
                    <td className="py-3.5 px-3 font-medium text-[#2A1F24] whitespace-nowrap">
                      <div>{apt.clientName}</div>
                      {(apt.clientEmail || apt.clientPhone) && (
                        <div className="text-[11px] text-[#8C757E]">
                          {apt.clientEmail || apt.clientPhone}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-3 text-xs text-[#2A1F24]">
                      <div className="font-medium">{apt.treatmentName}</div>
                      <div className="font-mono text-[#6E5A62] tabular-nums">${apt.price}</div>
                    </td>
                    <td className="py-3.5 px-3 text-xs text-[#55474D] whitespace-nowrap">
                      {apt.doctorName}
                    </td>
                    <td className="py-3.5 px-3 text-xs text-[#55474D] whitespace-nowrap">
                      {apt.locationName}
                    </td>
                    <td className="py-3.5 px-3">
                      <ChannelBadge channel={apt.source} />
                    </td>
                    <td className="py-3.5 px-3">
                      <AppointmentStatusLabel status={apt.status} />
                    </td>
                    <td className="py-3.5 pl-3 pr-6 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {apt.status === 'Pending' && (
                          <button
                            type="button"
                            disabled={isSaving}
                            onClick={() => void updateAppointmentStatus(apt.id, 'Confirmed')}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-white bg-[#6D1D3A] hover:bg-[#55142C] disabled:opacity-60 rounded-md transition-colors"
                            title="Confirm appointment in Supabase"
                          >
                            <Check className="w-3 h-3" />
                            <span>Confirm</span>
                          </button>
                        )}
                        {apt.status === 'Confirmed' && (
                          <button
                            type="button"
                            disabled={isSaving}
                            onClick={() => void updateAppointmentStatus(apt.id, 'Completed')}
                            className="px-2.5 py-1 text-xs font-medium text-[#1F6B4E] border border-[#B8DEC9] hover:bg-[#F2FAF5] rounded-md transition-colors"
                          >
                            Complete
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setEditingAppointment(apt);
                            setIsNewAppointmentModalOpen(true);
                          }}
                          className="p-1.5 text-[#6E5A62] hover:text-[#6D1D3A] rounded-md"
                          aria-label={`Edit ${apt.clientName} appointment`}
                          title="Edit appointment"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        {apt.status !== 'Cancelled' && apt.status !== 'Completed' && (
                          <button
                            type="button"
                            disabled={isSaving}
                            onClick={() => void updateAppointmentStatus(apt.id, 'Cancelled')}
                            className="p-1.5 text-[#6E5A62] hover:text-[#9E2A3B] rounded-md"
                            aria-label={`Cancel ${apt.clientName} appointment`}
                            title="Cancel appointment"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
