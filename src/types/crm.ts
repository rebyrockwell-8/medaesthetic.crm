export type NavViewId =
  | 'dashboard'
  | 'conversations'
  | 'appointments'
  | 'calendar'
  | 'doctors'
  | 'clients'
  | 'treatments'
  | 'ai-agent'
  | 'book-online'
  | 'integrations';

export type ChannelType = 'Website Chat' | 'Instagram' | 'Facebook' | 'WhatsApp';

export type AppointmentStatus = 'Pending' | 'Confirmed' | 'Completed' | 'Cancelled';

export type ConversationStatus = 'Open' | 'Human Handoff' | 'Resolved';

export type DataSourceMode = 'supabase_live' | 'simulated' | 'zenoti_synced';

export type ConversationBookingStatus =
  | 'Inquiry'
  | 'Collecting Preferences'
  | 'Slots Offered'
  | 'Pending Confirmation'
  | 'Confirmed'
  | 'Completed'
  | 'Open'
  | 'Human Handoff'
  | 'Resolved';

export interface ClinicLocation {
  id: string;
  zenotiCenterId: string;
  name: string;
  city: string;
  address: string;
  phone: string;
  timezone: string;
  hours: string;
  roomsCount: number;
  dataSource: DataSourceMode;
}

export interface Doctor {
  id: string;
  zenotiEmployeeId: string;
  name: string;
  credentials: string;
  specialty: string;
  photoUrl?: string;
  initials: string;
  locationIds: string[];
  workingDays: string[];
  workingHours: string;
  assignedTreatmentIds: string[];
  availabilityStatus: 'Available' | 'In Treatment' | 'Off Duty';
  bio: string;
  dataSource: DataSourceMode;
}

export interface Treatment {
  id: string;
  zenotiServiceId: string;
  name: string;
  category:
    | 'Botox'
    | 'Dermal Fillers'
    | 'Laser Treatments'
    | 'Skin Rejuvenation'
    | 'Medical-Grade Facials'
    | 'Skin Consultations';
  durationMinutes: number;
  price: number;
  description: string;
  popular: boolean;
  dataSource: DataSourceMode;
}

export interface Client {
  id: string;
  zenotiGuestId: string;
  name: string;
  email: string;
  phone: string;
  avatarUrl?: string;
  initials: string;
  preferredLocationId: string;
  preferredTreatments: string[];
  status: 'VIP Member' | 'Returning' | 'New Lead';
  joinedDate: string;
  totalVisits: number;
  lifetimeSpend: number;
  notes: string;
  dataSource: DataSourceMode;
}

export interface Appointment {
  id: string;
  createdAt?: string;
  zenotiAppointmentId?: string;
  clientId: string;
  clientName: string;
  clientEmail?: string;
  clientPhone?: string;
  treatmentId: string;
  treatmentName: string;
  doctorId: string;
  doctorName: string;
  locationId: string;
  locationName: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm 24h
  durationMinutes: number;
  price: number;
  status: AppointmentStatus;
  source: ChannelType | 'Front Desk' | 'Online Booking' | 'Public Website' | string;
  notes?: string;
  dataSource: DataSourceMode;
}

export interface ProposedSlot {
  id: string;
  date: string;
  time: string;
  doctorId: string;
  doctorName: string;
  locationId: string;
  locationName: string;
  treatmentId: string;
  treatmentName: string;
  durationMinutes: number;
  price: number;
  booked?: boolean;
}

export interface ChatMessage {
  id: string;
  sender: 'customer' | 'ai-agent' | 'staff';
  senderName: string;
  text: string;
  timestamp: string;
  proposedSlots?: ProposedSlot[];
}

export interface Conversation {
  id: string;
  createdAt?: string;
  clientId: string;
  clientName: string;
  clientAvatar?: string;
  clientInitials: string;
  channel: ChannelType | string;
  status?: ConversationStatus;
  lastMessage?: string;
  unreadCount: number;
  lastMessageAt: string;
  bookingStatus: ConversationBookingStatus;
  aiSummary: string;
  requestedTreatmentId?: string;
  requestedLocationId?: string;
  linkedAppointmentId?: string;
  messages: ChatMessage[];
  dataSource: DataSourceMode;
}

export interface AIActivityEvent {
  id: string;
  type:
    | 'inquiry_handled'
    | 'conversation_summarized'
    | 'appointment_requested'
    | 'booking_confirmed'
    | 'pending_response';
  title: string;
  description: string;
  channel: ChannelType | string;
  clientName: string;
  conversationId: string;
  appointmentId?: string;
  timestamp: string;
}

export interface N8nWebhookEndpoint {
  id:
    | 'incoming_conversation'
    | 'ai_agent_response'
    | 'booking_request'
    | 'confirmation_notification'
    | 'zenoti_sync_event';
  label: string;
  method: 'POST';
  url: string;
  enabled: boolean;
  description: string;
  lastTriggeredAt?: string;
}

export interface WebhookEventLog {
  id: string;
  endpointId: N8nWebhookEndpoint['id'];
  endpointLabel: string;
  url: string;
  status: 'Simulated Dispatch' | 'Queued for n8n';
  timestamp: string;
  payload: Record<string, unknown>;
}

export interface ZenotiEndpointConfig {
  id: string;
  capability: string;
  n8nRoute: string;
  zenotiTarget: string;
  description: string;
  mode: DataSourceMode;
}

// Raw Supabase row interfaces matching exact database schema
export interface SupabaseAppointmentRow {
  id: string | number;
  created_at?: string;
  client_name: string;
  client_email?: string | null;
  client_phone?: string | null;
  clinic_location?: string | null;
  treatment?: string | null;
  preferred_date?: string | null;
  status?: AppointmentStatus | string | null;
  source?: string | null;
}

export interface SupabaseMessageItem {
  sender: string;
  text: string;
  timestamp: string;
  proposedSlots?: ProposedSlot[];
}

export interface SupabaseConversationRow {
  id: string | number;
  created_at?: string;
  client_name: string;
  channel?: string | null;
  last_message?: string | null;
  messages?: SupabaseMessageItem[] | string | null;
  status?: ConversationStatus | string | null;
}
