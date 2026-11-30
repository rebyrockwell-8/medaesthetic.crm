import {
  Appointment,
  ClinicLocation,
  Doctor,
  ProposedSlot,
  Treatment,
} from '../types/crm';

/**
 * Zenoti Integration-Ready Service Layer
 * -------------------------------------
 * All methods are structured around Zenoti's domain contract while operating
 * purely on in-memory simulated data for this prototype. In production, each
 * method routes to an n8n webhook or authenticated backend proxy so Zenoti
 * API keys are NEVER exposed in frontend code.
 */

export const BASE_CLINIC_TIMES = [
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '13:00',
  '13:30',
  '14:00',
  '14:30',
  '15:00',
  '15:30',
  '16:00',
  '16:30',
  '17:00',
];

export const zenotiService = {
  getLocations(locations: ClinicLocation[]): ClinicLocation[] {
    return locations;
  },

  getDoctors(doctors: Doctor[], locationId?: string): Doctor[] {
    if (!locationId || locationId === 'all') return doctors;
    return doctors.filter((doc) => doc.locationIds.includes(locationId));
  },

  getTreatments(treatments: Treatment[]): Treatment[] {
    return treatments;
  },

  getAppointments(
    appointments: Appointment[],
    filters?: {
      locationId?: string;
      doctorId?: string;
      treatmentId?: string;
      status?: string;
      date?: string;
    }
  ): Appointment[] {
    return appointments.filter((apt) => {
      if (filters?.locationId && filters.locationId !== 'all' && apt.locationId !== filters.locationId) {
        return false;
      }
      if (filters?.doctorId && filters.doctorId !== 'all' && apt.doctorId !== filters.doctorId) {
        return false;
      }
      if (filters?.treatmentId && filters.treatmentId !== 'all' && apt.treatmentId !== filters.treatmentId) {
        return false;
      }
      if (filters?.status && filters.status !== 'all' && apt.status !== filters.status) {
        return false;
      }
      if (filters?.date && apt.date !== filters.date) {
        return false;
      }
      return true;
    });
  },

  getAvailableSlots(params: {
    date: string;
    locationId?: string;
    doctorId?: string;
    treatmentId?: string;
    appointments: Appointment[];
    doctors: Doctor[];
    locations: ClinicLocation[];
    treatments: Treatment[];
  }): ProposedSlot[] {
    const {
      date,
      locationId,
      doctorId,
      treatmentId,
      appointments,
      doctors,
      locations,
      treatments,
    } = params;

    const candidateDoctors = doctors.filter((doc) => {
      if (doc.availabilityStatus === 'Off Duty') return false;
      if (doctorId && doctorId !== 'all' && doc.id !== doctorId) return false;
      if (locationId && locationId !== 'all' && !doc.locationIds.includes(locationId)) return false;
      if (treatmentId && treatmentId !== 'all' && !doc.assignedTreatmentIds.includes(treatmentId)) {
        return false;
      }
      return true;
    });

    const targetTreatment =
      treatments.find((t) => t.id === treatmentId) || treatments[0];

    const slots: ProposedSlot[] = [];

    for (const doc of candidateDoctors) {
      const targetLocationId =
        locationId && locationId !== 'all' ? locationId : doc.locationIds[0];
      const loc = locations.find((l) => l.id === targetLocationId) || locations[0];

      const bookedTimesForDoc = new Set(
        appointments
          .filter(
            (a) =>
              a.date === date &&
              a.doctorId === doc.id &&
              a.status !== 'Cancelled'
          )
          .map((a) => a.time)
      );

      for (const time of BASE_CLINIC_TIMES) {
        if (!bookedTimesForDoc.has(time)) {
          slots.push({
            id: `slot-${date}-${doc.id}-${time}`,
            date,
            time,
            doctorId: doc.id,
            doctorName: doc.name,
            locationId: loc.id,
            locationName: loc.name,
            treatmentId: targetTreatment.id,
            treatmentName: targetTreatment.name,
            durationMinutes: targetTreatment.durationMinutes,
            price: targetTreatment.price,
            booked: false,
          });
        }
      }
    }

    return slots.sort((a, b) => a.time.localeCompare(b.time));
  },

  buildSimulatedZenotiAppointmentId(): string {
    const num = Math.floor(10000 + Math.random() * 89999);
    return `ZN-APT-${num}`;
  },
};
