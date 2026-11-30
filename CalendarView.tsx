import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { useCRM } from '../context/CRMContext';
import { TODAY_ISO } from '../data/mockData';
import { zenotiService } from '../services/zenotiService';
import { Appointment, AppointmentStatus } from '../types/crm';
import { AppointmentStatusLabel } from './StatusText';

type CalendarMode = 'Day' | 'Week' | 'Month';

const STATUS_STYLE: Record<AppointmentStatus, string> = {
  Confirmed: 'bg-[#F2FAF5] border-[#B8DEC9] text-[#1F6B4E]',
  Pending: 'bg-[#FFF8EC] border-[#F0D5A8] text-[#9A5B13]',
  Completed: 'bg-[#FCEEEF] border-[#E8B4BC] text-[#6D1D3A]',
  Cancelled: 'bg-[#FDF2F4] border-[#ECC5CA] text-[#9E2A3B] opacity-70',
};

function addDays(isoDate: string, delta: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + delta));
  return dt.toISOString().slice(0, 10);
}

function getMondayOfWeek(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const day = dt.getUTCDay(); // 0=Sun, 1=Mon
  const diff = day === 0 ? -6 : 1 - day;
  dt.setUTCDate(dt.getUTCDate() + diff);
  return dt.toISOString().slice(0, 10);
}

function formatReadableDate(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

export const CalendarView: React.FC = () => {
  const {
    appointments,
    doctors,
    locations,
    treatments,
    openBookingWithPreset,
    setEditingAppointment,
    setIsNewAppointmentModalOpen,
  } = useCRM();

  const [viewMode, setViewMode] = useState<CalendarMode>('Week');
  const [selectedDate, setSelectedDate] = useState<string>(TODAY_ISO);
  const [locationFilter, setLocationFilter] = useState<string>('all');
  const [doctorFilter, setDoctorFilter] = useState<string>('all');
  const [treatmentFilter, setTreatmentFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const filteredAppointments = useMemo(() => {
    return zenotiService.getAppointments(appointments, {
      locationId: locationFilter,
      doctorId: doctorFilter,
      treatmentId: treatmentFilter,
      status: statusFilter,
    });
  }, [appointments, locationFilter, doctorFilter, treatmentFilter, statusFilter]);

  const availableSlotsForSelectedDate = useMemo(() => {
    return zenotiService.getAvailableSlots({
      date: selectedDate,
      locationId: locationFilter,
      doctorId: doctorFilter,
      treatmentId: treatmentFilter,
      appointments,
      doctors,
      locations,
      treatments,
    });
  }, [selectedDate, locationFilter, doctorFilter, treatmentFilter, appointments, doctors, locations, treatments]);

  const weekDays = useMemo(() => {
    const monday = getMondayOfWeek(selectedDate);
    return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  }, [selectedDate]);

  const monthCells = useMemo(() => {
    const [year, month] = selectedDate.split('-').map(Number);
    const firstOfMonth = new Date(Date.UTC(year, month - 1, 1));
    const startOffset = (firstOfMonth.getUTCDay() + 6) % 7; // Monday-first
    const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
    const cells: Array<{ iso: string | null; dayNum: number | null }> = [];
    for (let i = 0; i < startOffset; i++) cells.push({ iso: null, dayNum: null });
    for (let d = 1; d <= daysInMonth; d++) {
      const mm = String(month).padStart(2, '0');
      const dd = String(d).padStart(2, '0');
      cells.push({ iso: `${year}-${mm}-${dd}`, dayNum: d });
    }
    return {
      monthLabel: firstOfMonth.toLocaleDateString('en-US', {
        month: 'long',
        year: 'numeric',
        timeZone: 'UTC',
      }),
      cells,
    };
  }, [selectedDate]);

  const shiftDate = (dir: -1 | 1) => {
    if (viewMode === 'Day') setSelectedDate((d) => addDays(d, dir));
    else if (viewMode === 'Week') setSelectedDate((d) => addDays(d, dir * 7));
    else {
      const [y, m] = selectedDate.split('-').map(Number);
      const next = new Date(Date.UTC(y, m - 1 + dir, 1));
      setSelectedDate(next.toISOString().slice(0, 10));
    }
  };

  const dayAppointments = filteredAppointments
    .filter((a) => a.date === selectedDate)
    .sort((a, b) => a.time.localeCompare(b.time));

  const openEdit = (apt: Appointment) => {
    setEditingAppointment(apt);
    setIsNewAppointmentModalOpen(true);
  };

  return (
    <div className="space-y-5">
      {/* Controls & Multi-Dimensional Filters */}
      <div className="bg-white border border-[#EDE2E5] rounded-xl p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="inline-flex items-center rounded-lg border border-[#EDE2E5] bg-[#FDF8F9] p-1">
              {(['Day', 'Week', 'Month'] as CalendarMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setViewMode(mode)}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                    viewMode === mode
                      ? 'bg-[#6D1D3A] text-white'
                      : 'text-[#55474D] hover:text-[#2A1F24]'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => shiftDate(-1)}
                className="p-2 border border-[#EDE2E5] rounded-lg hover:bg-[#FDF8F9] text-[#55474D]"
                aria-label="Previous period"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setSelectedDate(TODAY_ISO)}
                className="px-3 py-1.5 text-xs font-medium border border-[#EDE2E5] rounded-lg hover:bg-[#FDF8F9] text-[#2A1F24] whitespace-nowrap"
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => shiftDate(1)}
                className="p-2 border border-[#EDE2E5] rounded-lg hover:bg-[#FDF8F9] text-[#55474D]"
                aria-label="Next period"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#2A1F24] hidden sm:block">
              {viewMode === 'Month'
                ? monthCells.monthLabel
                : viewMode === 'Week'
                  ? `${formatReadableDate(weekDays[0])} – ${formatReadableDate(weekDays[6])}`
                  : formatReadableDate(selectedDate)}
            </h2>
          </div>

          <div className="text-xs text-[#6E5A62]">
            Zenoti-ready availability · {availableSlotsForSelectedDate.length} open slots on{' '}
            <span className="font-mono tabular-nums font-medium text-[#2A1F24]">{selectedDate}</span>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <select
            value={locationFilter}
            onChange={(e) => setLocationFilter(e.target.value)}
            aria-label="Calendar clinic filter"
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
            aria-label="Calendar doctor filter"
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
            aria-label="Calendar treatment filter"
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
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Calendar status filter"
            className="px-3 py-2 text-xs bg-[#FDF8F9] border border-[#EDE2E5] rounded-lg focus:outline-none focus:border-[#6D1D3A]"
          >
            <option value="all">All Booking Statuses</option>
            <option value="Confirmed">Confirmed</option>
            <option value="Pending">Pending</option>
            <option value="Completed">Completed</option>
            <option value="Cancelled">Cancelled</option>
          </select>
        </div>
      </div>

      {/* Main Calendar Canvas + Selected Date Availability Panel */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 bg-white border border-[#EDE2E5] rounded-xl overflow-hidden">
          {viewMode === 'Day' && (
            <div className="p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-[#EDE2E5] pb-3">
                <h3 className="font-display text-xl font-semibold text-[#2A1F24]">
                  {formatReadableDate(selectedDate)}
                </h3>
                <button
                  type="button"
                  onClick={() => openBookingWithPreset({ date: selectedDate })}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#6D1D3A] hover:underline"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Book on this Day</span>
                </button>
              </div>

              {dayAppointments.length === 0 ? (
                <p className="text-xs text-[#6E5A62] py-6">
                  No booked appointments match your filters for {selectedDate}. Click any available time slot on the right to schedule.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {dayAppointments.map((apt) => (
                    <button
                      key={apt.id}
                      type="button"
                      onClick={() => openEdit(apt)}
                      className={`w-full text-left p-4 border rounded-lg flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 transition-colors ${STATUS_STYLE[apt.status]}`}
                    >
                      <div>
                        <div className="flex items-center gap-2 text-xs font-mono tabular-nums font-semibold">
                          <span>{apt.time}</span>
                          <span>·</span>
                          <span>{apt.durationMinutes} min</span>
                        </div>
                        <p className="text-sm font-semibold text-[#2A1F24] mt-1">
                          {apt.clientName} — {apt.treatmentName}
                        </p>
                        <p className="text-xs text-[#55474D] mt-0.5">
                          {apt.doctorName} · {apt.locationName}
                        </p>
                      </div>
                      <AppointmentStatusLabel status={apt.status} />
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {viewMode === 'Week' && (
            <div className="overflow-x-auto">
              <div className="min-w-[720px] grid grid-cols-7 divide-x divide-[#EDE2E5]">
                {weekDays.map((iso) => {
                  const dayApts = filteredAppointments
                    .filter((a) => a.date === iso)
                    .sort((a, b) => a.time.localeCompare(b.time));
                  const isSelected = iso === selectedDate;
                  const isToday = iso === TODAY_ISO;

                  return (
                    <div
                      key={iso}
                      className={`min-h-[420px] flex flex-col ${
                        isSelected ? 'bg-[#FDF8F9]' : 'bg-white'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedDate(iso)}
                        className={`p-3 border-b border-[#EDE2E5] text-left transition-colors ${
                          isSelected ? 'bg-[#FCEEEF]' : 'hover:bg-[#FDF8F9]'
                        }`}
                      >
                        <p className="text-[11px] font-medium text-[#6E5A62]">
                          {formatReadableDate(iso).split(',')[0]}
                        </p>
                        <p className="text-sm font-semibold text-[#2A1F24] tabular-nums mt-0.5">
                          {iso.slice(8)} {isToday ? '· Today' : ''}
                        </p>
                      </button>

                      <div className="p-2 space-y-2 flex-1">
                        {dayApts.map((apt) => (
                          <button
                            key={apt.id}
                            type="button"
                            onClick={() => openEdit(apt)}
                            className={`w-full text-left p-2 rounded-md border text-[11px] leading-snug transition-opacity hover:opacity-90 ${STATUS_STYLE[apt.status]}`}
                          >
                            <p className="font-mono font-semibold tabular-nums">{apt.time}</p>
                            <p className="font-semibold text-[#2A1F24] truncate mt-0.5">
                              {apt.clientName}
                            </p>
                            <p className="truncate opacity-90">{apt.treatmentName}</p>
                            <p className="truncate text-[10px] mt-0.5">{apt.doctorName}</p>
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {viewMode === 'Month' && (
            <div className="p-4">
              <div className="grid grid-cols-7 text-center text-[11px] font-semibold text-[#8C757E] pb-2">
                {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
                  <div key={d} className="py-1">
                    {d}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7 border-t border-l border-[#EDE2E5]">
                {monthCells.cells.map((cell, idx) => {
                  if (!cell.iso) {
                    return (
                      <div
                        key={`empty-${idx}`}
                        className="h-24 border-r border-b border-[#EDE2E5] bg-[#FDF8F9]/40"
                      />
                    );
                  }
                  const iso = cell.iso;
                  const cellApts = filteredAppointments.filter((a) => a.date === iso);
                  const isSelected = iso === selectedDate;
                  return (
                    <button
                      key={iso}
                      type="button"
                      onClick={() => setSelectedDate(iso)}
                      className={`h-24 p-2 border-r border-b border-[#EDE2E5] text-left flex flex-col justify-between transition-colors ${
                        isSelected ? 'bg-[#FCEEEF]/70' : 'bg-white hover:bg-[#FDF8F9]'
                      }`}
                    >
                      <span
                        className={`text-xs font-mono tabular-nums font-semibold ${
                          iso === TODAY_ISO ? 'text-[#6D1D3A]' : 'text-[#2A1F24]'
                        }`}
                      >
                        {cell.dayNum}
                      </span>
                      <div className="space-y-1 overflow-hidden w-full">
                        {cellApts.slice(0, 2).map((a) => (
                          <div
                            key={a.id}
                            className={`px-1.5 py-0.5 text-[10px] rounded border truncate ${STATUS_STYLE[a.status]}`}
                          >
                            {a.time} {a.clientName.split(' ')[0]}
                          </div>
                        ))}
                        {cellApts.length > 2 && (
                          <div className="text-[10px] font-medium text-[#6D1D3A] tabular-nums">
                            +{cellApts.length - 2} more
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Selected Date Open Slots & Assigned Specialists */}
        <aside className="xl:col-span-4 bg-white border border-[#EDE2E5] rounded-xl p-5 space-y-4">
          <div className="border-b border-[#EDE2E5] pb-3">
            <p className="text-xs font-semibold text-[#8C757E]">Selected Date Availability</p>
            <h3 className="font-display text-xl font-semibold text-[#2A1F24] mt-0.5">
              {formatReadableDate(selectedDate)}
            </h3>
            <p className="text-xs text-[#6E5A62] mt-0.5 tabular-nums">
              {dayAppointments.length} booked · {availableSlotsForSelectedDate.length} open slots
            </p>
          </div>

          <div className="space-y-2 max-h-[440px] overflow-y-auto pr-1">
            {availableSlotsForSelectedDate.length === 0 ? (
              <p className="text-xs text-[#6E5A62] py-4">
                No available slots match these filters on {selectedDate}.
              </p>
            ) : (
              availableSlotsForSelectedDate.slice(0, 14).map((slot) => (
                <div
                  key={slot.id}
                  className="p-3 border border-[#EDE2E5] rounded-lg flex items-center justify-between gap-3 hover:border-[#E8B4BC] transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-mono font-semibold text-[#2A1F24] tabular-nums">
                      {slot.time} · {slot.durationMinutes} min
                    </p>
                    <p className="text-xs font-medium text-[#2A1F24] truncate mt-0.5">
                      {slot.doctorName}
                    </p>
                    <p className="text-[11px] text-[#6E5A62] truncate">{slot.locationName}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      openBookingWithPreset({
                        date: slot.date,
                        time: slot.time,
                        doctorId: slot.doctorId,
                        locationId: slot.locationId,
                        treatmentId:
                          treatmentFilter !== 'all' ? treatmentFilter : slot.treatmentId,
                      })
                    }
                    className="px-2.5 py-1.5 text-xs font-semibold text-[#6D1D3A] border border-[#E8B4BC] bg-[#FDF8F9] hover:bg-[#FCEEEF] rounded-md transition-colors whitespace-nowrap shrink-0"
                  >
                    Book Slot
                  </button>
                </div>
              ))
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};
