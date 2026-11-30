import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { useCRM } from '../context/CRMContext';
import { TODAY_ISO } from '../data/mockData';
import { Appointment, AppointmentStatus } from '../types/crm';

export const AppointmentModal: React.FC = () => {
  const {
    isNewAppointmentModalOpen,
    setIsNewAppointmentModalOpen,
    editingAppointment,
    setEditingAppointment,
    preselectedSlot,
    setPreselectedSlot,
    locations,
    doctors,
    treatments,
    clients,
    saveAppointment,
    isSaving,
  } = useCRM();

  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [clientId, setClientId] = useState('');
  const [treatmentId, setTreatmentId] = useState(treatments[0]?.id || '');
  const [locationId, setLocationId] = useState(locations[0]?.id || '');
  const [doctorId, setDoctorId] = useState(doctors[0]?.id || '');
  const [date, setDate] = useState(TODAY_ISO);
  const [time, setTime] = useState('10:00');
  const [status, setStatus] = useState<AppointmentStatus>('Confirmed');
  const [source, setSource] = useState<Appointment['source']>('Front Desk');
  const [notes, setNotes] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    setLocalError(null);
    if (editingAppointment) {
      setClientName(editingAppointment.clientName);
      setClientEmail(editingAppointment.clientEmail || '');
      setClientPhone(editingAppointment.clientPhone || '');
      setClientId(editingAppointment.clientId);
      setTreatmentId(editingAppointment.treatmentId);
      setLocationId(editingAppointment.locationId);
      setDoctorId(editingAppointment.doctorId);
      setDate(editingAppointment.date);
      setTime(editingAppointment.time);
      setStatus(editingAppointment.status);
      setSource(editingAppointment.source);
      setNotes(editingAppointment.notes || '');
    } else if (preselectedSlot) {
      setClientName(preselectedSlot.clientName || '');
      setClientEmail(preselectedSlot.clientEmail || '');
      setClientPhone(preselectedSlot.clientPhone || '');
      setClientId(preselectedSlot.clientId || '');
      setTreatmentId(preselectedSlot.treatmentId || treatments[0]?.id || '');
      setLocationId(preselectedSlot.locationId || locations[0]?.id || '');
      setDoctorId(preselectedSlot.doctorId || doctors[0]?.id || '');
      setDate(preselectedSlot.date || TODAY_ISO);
      setTime(preselectedSlot.time || '10:00');
      setStatus(preselectedSlot.status || 'Confirmed');
      setSource(preselectedSlot.source || 'Front Desk');
      setNotes(preselectedSlot.notes || '');
    }
  }, [editingAppointment, preselectedSlot, treatments, locations, doctors]);

  if (!isNewAppointmentModalOpen) return null;

  const close = () => {
    setIsNewAppointmentModalOpen(false);
    setEditingAppointment(null);
    setPreselectedSlot(null);
    setLocalError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientName.trim()) return;
    setLocalError(null);
    try {
      await saveAppointment({
        id: editingAppointment?.id,
        clientId: clientId || undefined,
        clientName,
        clientEmail,
        clientPhone,
        treatmentId,
        doctorId,
        locationId,
        date,
        time,
        status,
        source,
        notes,
      });
      close();
    } catch (err) {
      setLocalError(
        err instanceof Error ? err.message : 'Unable to save appointment to Supabase.'
      );
    }
  };

  const selectedTreatment = treatments.find((t) => t.id === treatmentId);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2A1F24]/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="appointment-modal-title"
    >
      <div className="w-full max-w-xl bg-white border border-[#EDE2E5] rounded-xl shadow-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-[#EDE2E5] flex items-center justify-between">
          <div>
            <h2 id="appointment-modal-title" className="font-display text-2xl font-semibold text-[#2A1F24]">
              {editingAppointment ? 'Edit Appointment' : 'Schedule Appointment'}
            </h2>
            <p className="text-xs text-[#6E5A62] mt-0.5">
              Saves directly to live Supabase and updates CRM schedules immediately.
            </p>
          </div>
          <button
            type="button"
            onClick={close}
            className="p-2 text-[#6E5A62] hover:text-[#2A1F24] rounded-md"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          {localError && (
            <div className="p-3 text-xs text-[#9E2A3B] bg-[#FDF2F4] border border-[#ECC5CA] rounded-lg">
              {localError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#55474D] mb-1.5">
                Client Name
              </label>
              <input
                type="text"
                required
                list="crm-clients-list"
                value={clientName}
                onChange={(e) => {
                  const val = e.target.value;
                  setClientName(val);
                  const matched = clients.find(
                    (c) => c.name.toLowerCase() === val.toLowerCase()
                  );
                  if (matched) {
                    setClientId(matched.id);
                    if (!clientEmail && matched.email !== 'Not provided') setClientEmail(matched.email);
                    if (!clientPhone && matched.phone !== 'Not provided') setClientPhone(matched.phone);
                  } else {
                    setClientId('');
                  }
                }}
                placeholder="Select existing client or type a new name"
                className="w-full px-3.5 py-2 text-sm bg-white border border-[#DFCACE] rounded-lg focus:outline-none focus:border-[#6D1D3A]"
              />
              <datalist id="crm-clients-list">
                {clients.map((c) => (
                  <option key={c.id} value={c.name} />
                ))}
              </datalist>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#55474D] mb-1.5">
                Client Email
              </label>
              <input
                type="email"
                value={clientEmail}
                onChange={(e) => setClientEmail(e.target.value)}
                placeholder="client@example.com"
                className="w-full px-3.5 py-2 text-sm bg-white border border-[#DFCACE] rounded-lg focus:outline-none focus:border-[#6D1D3A]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#55474D] mb-1.5">
                Client Phone
              </label>
              <input
                type="tel"
                value={clientPhone}
                onChange={(e) => setClientPhone(e.target.value)}
                placeholder="(310) 555-0192"
                className="w-full px-3.5 py-2 text-sm bg-white border border-[#DFCACE] rounded-lg focus:outline-none focus:border-[#6D1D3A]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#55474D] mb-1.5">
                Treatment
              </label>
              <select
                value={treatmentId}
                onChange={(e) => setTreatmentId(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#DFCACE] rounded-lg focus:outline-none focus:border-[#6D1D3A]"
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
                Clinic Location
              </label>
              <select
                value={locationId}
                onChange={(e) => setLocationId(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#DFCACE] rounded-lg focus:outline-none focus:border-[#6D1D3A]"
              >
                {locations.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#55474D] mb-1.5">
                Doctor / Specialist
              </label>
              <select
                value={doctorId}
                onChange={(e) => setDoctorId(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#DFCACE] rounded-lg focus:outline-none focus:border-[#6D1D3A]"
              >
                {doctors.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.credentials})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#55474D] mb-1.5">
                Booking Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as AppointmentStatus)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#DFCACE] rounded-lg focus:outline-none focus:border-[#6D1D3A]"
              >
                <option value="Pending">Pending</option>
                <option value="Confirmed">Confirmed</option>
                <option value="Completed">Completed</option>
                <option value="Cancelled">Cancelled</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#55474D] mb-1.5">
                Date
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#DFCACE] rounded-lg tabular-nums focus:outline-none focus:border-[#6D1D3A]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#55474D] mb-1.5">
                Time
              </label>
              <input
                type="time"
                required
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#DFCACE] rounded-lg tabular-nums focus:outline-none focus:border-[#6D1D3A]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#55474D] mb-1.5">
                Booking Source
              </label>
              <select
                value={source}
                onChange={(e) => setSource(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#DFCACE] rounded-lg focus:outline-none focus:border-[#6D1D3A]"
              >
                <option value="Front Desk">Front Desk</option>
                <option value="Public Website">Public Website</option>
                <option value="Website Chat">Website Chat</option>
                <option value="Instagram">Instagram</option>
                <option value="Facebook">Facebook</option>
                <option value="WhatsApp">WhatsApp</option>
                <option value="Online Booking">Online Booking</option>
              </select>
            </div>
          </div>

          {selectedTreatment && (
            <div className="px-4 py-3 bg-[#FDF8F9] border border-[#EDE2E5] rounded-lg flex items-center justify-between text-xs text-[#55474D]">
              <span>
                {selectedTreatment.durationMinutes} min · {selectedTreatment.category}
              </span>
              <span className="font-mono tabular-nums font-semibold text-[#2A1F24]">
                ${selectedTreatment.price}
              </span>
            </div>
          )}

          <div className="pt-2 flex items-center justify-end gap-3 border-t border-[#EDE2E5]">
            <button
              type="button"
              onClick={close}
              className="px-4 py-2 text-xs font-medium text-[#55474D] hover:text-[#2A1F24] border border-[#DFCACE] rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#6D1D3A] hover:bg-[#55142C] disabled:opacity-60 rounded-lg transition-colors"
            >
              {isSaving
                ? 'Saving...'
                : editingAppointment
                  ? 'Save Changes'
                  : 'Save Appointment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
