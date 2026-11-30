import React, { useState } from 'react';
import { Calendar, Clock, Plus } from 'lucide-react';
import { useCRM } from '../context/CRMContext';
import { TODAY_ISO } from '../data/mockData';
import { AppointmentStatusLabel } from './StatusText';

export const DoctorsView: React.FC = () => {
  const {
    doctors,
    locations,
    treatments,
    appointments,
    toggleDoctorAvailability,
    openBookingWithPreset,
  } = useCRM();

  const [locationFilter, setLocationFilter] = useState('all');

  const filteredDoctors =
    locationFilter === 'all'
      ? doctors
      : doctors.filter((d) => d.locationIds.includes(locationFilter));

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#EDE2E5] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#2A1F24]">
            Doctors &amp; Aesthetic Specialists
          </h2>
          <p className="text-xs text-[#6E5A62] mt-0.5">
            Live specialist rosters and schedules across all {locations.length} clinic centers
          </p>
        </div>

        <select
          value={locationFilter}
          onChange={(e) => setLocationFilter(e.target.value)}
          aria-label="Filter specialists by clinic"
          className="px-3.5 py-2 text-xs bg-[#FDF8F9] border border-[#EDE2E5] rounded-lg focus:outline-none focus:border-[#6D1D3A]"
        >
          <option value="all">All 7 Clinic Locations</option>
          {locations.map((l) => (
            <option key={l.id} value={l.id}>
              {l.name}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {filteredDoctors.map((doc) => {
          const docLocations = locations
            .filter((l) => doc.locationIds.includes(l.id))
            .map((l) => l.name);
          const docTreatments = treatments
            .filter((t) => doc.assignedTreatmentIds.includes(t.id))
            .map((t) => t.category);
          const docAppointments = appointments
            .filter(
              (a) =>
                a.doctorId === doc.id &&
                a.date >= TODAY_ISO &&
                a.status !== 'Cancelled'
            )
            .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));

          const statusColor =
            doc.availabilityStatus === 'Available'
              ? 'text-[#1F6B4E] border-[#B8DEC9] bg-[#F2FAF5]'
              : doc.availabilityStatus === 'In Treatment'
                ? 'text-[#9A5B13] border-[#F0D5A8] bg-[#FFF8EC]'
                : 'text-[#6E5A62] border-[#EDE2E5] bg-[#FDF8F9]';

          return (
            <article
              key={doc.id}
              className="bg-white border border-[#EDE2E5] rounded-xl p-6 flex flex-col justify-between gap-5"
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-4 min-w-0">
                    {doc.photoUrl ? (
                      <img
                        src={doc.photoUrl}
                        alt={doc.name}
                        referrerPolicy="no-referrer"
                        className="w-16 h-16 rounded-full object-cover border border-[#EDE2E5] shrink-0"
                      />
                    ) : (
                      <div className="w-16 h-16 rounded-full bg-[#FCEEEF] border border-[#E8B4BC] flex items-center justify-center text-base font-semibold text-[#6D1D3A] shrink-0">
                        {doc.initials}
                      </div>
                    )}
                    <div className="min-w-0">
                      <h3 className="font-display text-2xl font-semibold text-[#2A1F24] truncate">
                        {doc.name}
                      </h3>
                      <p className="text-xs font-medium text-[#6D1D3A]">
                        {doc.credentials} · {doc.specialty}
                      </p>
                      <p className="text-xs text-[#6E5A62] mt-1">{docLocations.join(' · ')}</p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleDoctorAvailability(doc.id)}
                    title="Click to cycle specialist availability status"
                    className={`px-2.5 py-1 text-xs font-semibold border rounded-md transition-colors whitespace-nowrap shrink-0 ${statusColor}`}
                  >
                    {doc.availabilityStatus}
                  </button>
                </div>

                <p className="text-xs text-[#55474D] leading-relaxed">{doc.bio}</p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-[#EDE2E5] text-xs">
                  <div>
                    <p className="text-[#8C757E] font-medium">Working Days &amp; Hours</p>
                    <p className="text-[#2A1F24] font-medium mt-0.5">
                      {doc.workingDays.join(', ')}
                    </p>
                    <p className="font-mono text-[#6E5A62] tabular-nums mt-0.5 inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      <span>{doc.workingHours}</span>
                    </p>
                  </div>
                  <div>
                    <p className="text-[#8C757E] font-medium">Assigned Treatments</p>
                    <p className="text-[#2A1F24] mt-0.5 leading-relaxed">
                      {docTreatments.join(' · ')}
                    </p>
                  </div>
                </div>

                {/* Live Schedule from Shared State */}
                <div className="pt-3 border-t border-[#EDE2E5] space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-[#8C757E] inline-flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>Upcoming Schedule ({docAppointments.length})</span>
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        openBookingWithPreset({
                          doctorId: doc.id,
                          locationId: doc.locationIds[0],
                        })
                      }
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#6D1D3A] hover:underline"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Book with Specialist</span>
                    </button>
                  </div>

                  {docAppointments.length === 0 ? (
                    <p className="text-xs text-[#6E5A62]">No upcoming appointments scheduled.</p>
                  ) : (
                    <div className="divide-y divide-[#EDE2E5] border border-[#EDE2E5] rounded-lg">
                      {docAppointments.slice(0, 3).map((apt) => (
                        <div
                          key={apt.id}
                          className="px-3 py-2 flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="min-w-0">
                            <span className="font-mono font-semibold text-[#2A1F24] tabular-nums">
                              {apt.date} {apt.time}
                            </span>
                            <span className="text-[#8C757E] mx-1.5">·</span>
                            <span className="font-medium text-[#2A1F24]">{apt.clientName}</span>
                            <span className="text-[#6E5A62] hidden sm:inline">
                              {' '}
                              ({apt.treatmentName})
                            </span>
                          </div>
                          <AppointmentStatusLabel status={apt.status} />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
