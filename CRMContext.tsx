import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  CLINIC_LOCATIONS,
  INITIAL_DOCTORS,
  INITIAL_N8N_WEBHOOKS,
  INITIAL_TREATMENTS,
  TODAY_ISO,
} from '../data/mockData';
import { createWebhookEventLog } from '../services/n8nWebhookService';
import { SupabaseError, supabaseService } from '../services/supabaseService';
import { zenotiService } from '../services/zenotiService';
import {
  AIActivityEvent,
  Appointment,
  AppointmentStatus,
  ChannelType,
  ChatMessage,
  Client,
  ClinicLocation,
  Conversation,
  ConversationStatus,
  Doctor,
  N8nWebhookEndpoint,
  NavViewId,
  ProposedSlot,
  SupabaseAppointmentRow,
  SupabaseConversationRow,
  SupabaseMessageItem,
  Treatment,
  WebhookEventLog,
} from '../types/crm';

export interface NewAppointmentInput {
  id?: string;
  clientId?: string;
  clientName: string;
  clientEmail?: string;
  clientPhone?: string;
  treatmentId: string;
  doctorId: string;
  locationId: string;
  date: string;
  time: string;
  status: AppointmentStatus;
  source: Appointment['source'];
  notes?: string;
}

interface CRMContextValue {
  activeView: NavViewId;
  setActiveView: (view: NavViewId) => void;
  selectedConversationId: string;
  setSelectedConversationId: (id: string) => void;
  selectedClientId: string | null;
  setSelectedClientId: (id: string | null) => void;
  isNewAppointmentModalOpen: boolean;
  setIsNewAppointmentModalOpen: (open: boolean) => void;
  editingAppointment: Appointment | null;
  setEditingAppointment: (apt: Appointment | null) => void;
  preselectedSlot: Partial<NewAppointmentInput> | null;
  setPreselectedSlot: (slot: Partial<NewAppointmentInput> | null) => void;

  locations: ClinicLocation[];
  doctors: Doctor[];
  treatments: Treatment[];
  clients: Client[];
  appointments: Appointment[];
  conversations: Conversation[];
  aiActivities: AIActivityEvent[];
  webhooks: N8nWebhookEndpoint[];
  webhookLogs: WebhookEventLog[];
  zenotiBookingUrl: string;
  setZenotiBookingUrl: (url: string) => void;

  // Live Supabase status & controls
  isLoadingLive: boolean;
  isSaving: boolean;
  lastSyncedAt: string | null;
  supabaseError: string | null;
  isPermissionError: boolean;
  mutationError: string | null;
  clearMutationError: () => void;
  refreshLiveData: () => Promise<void>;

  // Actions
  markConversationRead: (conversationId: string) => void;
  sendMessage: (
    conversationId: string,
    text: string,
    sender?: 'staff' | 'customer' | 'ai-agent'
  ) => Promise<void>;
  toggleConversationStatus: (conversationId: string, status: ConversationStatus) => Promise<void>;
  runAIAgentAssistant: (conversationId: string) => Promise<void>;
  confirmSlotFromConversation: (conversationId: string, slot: ProposedSlot) => Promise<void>;
  simulateIncomingLead: (channel: ChannelType) => Promise<void>;
  saveAppointment: (input: NewAppointmentInput) => Promise<Appointment>;
  updateAppointmentStatus: (appointmentId: string, status: AppointmentStatus) => Promise<void>;
  toggleDoctorAvailability: (doctorId: string) => void;
  updateWebhookEndpoint: (
    id: N8nWebhookEndpoint['id'],
    updates: Partial<Pick<N8nWebhookEndpoint, 'url' | 'enabled'>>
  ) => void;
  testWebhookEndpoint: (id: N8nWebhookEndpoint['id']) => void;
  openBookingWithPreset: (preset: Partial<NewAppointmentInput>) => void;
  unreadTotal: number;
}

const CRMContext = createContext<CRMContextValue | undefined>(undefined);

const SIMULATED_LEADS: Array<{
  clientName: string;
  treatmentId: string;
  locationId: string;
  message: string;
}> = [
  {
    clientName: 'Sofia Delacroix',
    treatmentId: 'trt-botox',
    locationId: 'loc-bh',
    message:
      'Hi there! Do you have any Botox appointments open today or tomorrow in Beverly Hills? Looking for forehead & brow lift.',
  },
  {
    clientName: 'Victoria Kensington',
    treatmentId: 'trt-rejuv-microneedle',
    locationId: 'loc-ues',
    message:
      'Hello! Interested in RF Microneedling at Upper East Side Salon. What is the price and when is Dr. Sophia Chen next available?',
  },
  {
    clientName: 'Lucas Sterling',
    treatmentId: 'trt-facial-hydra',
    locationId: 'loc-miami',
    message:
      'Hey! Can I book a medical-grade hydrating facial in Miami Design District for tomorrow morning?',
  },
  {
    clientName: 'Priya Kapoor',
    treatmentId: 'trt-laser-bbl',
    locationId: 'loc-chicago',
    message:
      'Hi! Looking into BBL Laser Therapy in Chicago Gold Coast. Could you share pricing and open slots this week?',
  },
];

function makeInitials(name: string): string {
  const parts = (name || 'Guest').trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0] || ''}${parts[parts.length - 1][0] || ''}`.toUpperCase();
  }
  return (name || 'GU').slice(0, 2).toUpperCase();
}

function makeClientIdFromKey(name: string, email?: string | null): string {
  const raw = (email || name || 'guest').toLowerCase().trim();
  return `cli-${raw.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;
}

function parsePreferredDateTime(
  preferredDate?: string | null,
  createdAt?: string
): { date: string; time: string } {
  const raw = (preferredDate || '').trim();
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(raw)) {
    return {
      date: raw.slice(0, 10),
      time: raw.slice(11, 16),
    };
  }
  if (/^\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}/.test(raw)) {
    return {
      date: raw.slice(0, 10),
      time: raw.slice(11, 16),
    };
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    return { date: raw, time: '10:00' };
  }
  if (raw) {
    const parsed = new Date(raw);
    if (!Number.isNaN(parsed.getTime())) {
      return {
        date: parsed.toISOString().slice(0, 10),
        time: parsed.toISOString().slice(11, 16),
      };
    }
  }
  if (createdAt) {
    const parsed = new Date(createdAt);
    if (!Number.isNaN(parsed.getTime())) {
      return {
        date: parsed.toISOString().slice(0, 10),
        time: parsed.toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        }),
      };
    }
  }
  return { date: TODAY_ISO, time: '10:00' };
}

function formatShortTimestamp(isoOrText?: string): string {
  if (!isoOrText) return '';
  if (/^\d{2}:\d{2}$/.test(isoOrText)) return isoOrText;
  const parsed = new Date(isoOrText);
  if (Number.isNaN(parsed.getTime())) return isoOrText;
  return parsed.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

function normalizeStatus(raw?: string | null): AppointmentStatus {
  const val = (raw || '').toLowerCase();
  if (val === 'confirmed') return 'Confirmed';
  if (val === 'completed') return 'Completed';
  if (val === 'cancelled' || val === 'canceled') return 'Cancelled';
  return 'Pending';
}

function normalizeSender(raw?: string): ChatMessage['sender'] {
  const s = (raw || '').toLowerCase();
  if (s === 'ai-agent' || s === 'ai' || s === 'bot' || s === 'assistant') {
    return 'ai-agent';
  }
  if (s === 'staff' || s === 'concierge' || s === 'clinic' || s === 'admin') {
    return 'staff';
  }
  return 'customer';
}

function mapSupabaseAppointment(
  row: SupabaseAppointmentRow,
  locations: ClinicLocation[],
  treatments: Treatment[],
  doctors: Doctor[]
): Appointment {
  const treatmentRaw = (row.treatment || '').trim();
  const matchedTreatment =
    treatments.find(
      (t) =>
        t.name.toLowerCase() === treatmentRaw.toLowerCase() ||
        t.category.toLowerCase() === treatmentRaw.toLowerCase() ||
        treatmentRaw.toLowerCase().includes(t.category.toLowerCase()) ||
        (treatmentRaw.toLowerCase().includes('botox') && t.id === 'trt-botox') ||
        (treatmentRaw.toLowerCase().includes('filler') && t.id === 'trt-filler-lip') ||
        (treatmentRaw.toLowerCase().includes('laser') && t.id === 'trt-laser-bbl') ||
        (treatmentRaw.toLowerCase().includes('facial') && t.id === 'trt-facial-hydra')
    ) || treatments[0];

  const locationRaw = (row.clinic_location || '').trim();
  const matchedLocation =
    locations.find(
      (l) =>
        l.name.toLowerCase() === locationRaw.toLowerCase() ||
        l.city.toLowerCase().includes(locationRaw.toLowerCase()) ||
        (locationRaw && l.name.toLowerCase().includes(locationRaw.toLowerCase()))
    ) || locations[0];

  const matchedDoctor =
    doctors.find(
      (d) =>
        d.locationIds.includes(matchedLocation.id) &&
        d.assignedTreatmentIds.includes(matchedTreatment.id)
    ) ||
    doctors.find((d) => d.locationIds.includes(matchedLocation.id)) ||
    doctors[0];

  const { date, time } = parsePreferredDateTime(row.preferred_date, row.created_at);

  return {
    id: String(row.id),
    createdAt: row.created_at,
    clientId: makeClientIdFromKey(row.client_name, row.client_email),
    clientName: row.client_name || 'Guest',
    clientEmail: row.client_email || undefined,
    clientPhone: row.client_phone || undefined,
    treatmentId: matchedTreatment.id,
    treatmentName: treatmentRaw || matchedTreatment.name,
    doctorId: matchedDoctor.id,
    doctorName: matchedDoctor.name,
    locationId: matchedLocation.id,
    locationName: locationRaw || matchedLocation.name,
    date,
    time,
    durationMinutes: matchedTreatment.durationMinutes,
    price: matchedTreatment.price,
    status: normalizeStatus(row.status),
    source: row.source || 'Website Chat',
    dataSource: 'supabase_live',
  };
}

function mapSupabaseConversation(
  row: SupabaseConversationRow,
  treatments: Treatment[],
  locations: ClinicLocation[],
  appointments: Appointment[]
): Conversation {
  let rawMessages: SupabaseMessageItem[] = [];
  if (Array.isArray(row.messages)) {
    rawMessages = row.messages;
  } else if (typeof row.messages === 'string') {
    try {
      const parsed = JSON.parse(row.messages);
      if (Array.isArray(parsed)) rawMessages = parsed;
    } catch {
      rawMessages = [];
    }
  }

  const messages: ChatMessage[] =
    rawMessages.length > 0
      ? rawMessages.map((m, idx) => {
          const sender = normalizeSender(m.sender);
          return {
            id: `sb-msg-${row.id}-${idx}`,
            sender,
            senderName:
              sender === 'ai-agent'
                ? 'MedAesthetic AI Agent'
                : sender === 'staff'
                  ? 'Concierge Desk'
                  : row.client_name || 'Guest',
            text: m.text || '',
            timestamp: formatShortTimestamp(m.timestamp) || formatShortTimestamp(row.created_at),
            proposedSlots: Array.isArray(m.proposedSlots) ? m.proposedSlots : undefined,
          };
        })
      : row.last_message
        ? [
            {
              id: `sb-msg-${row.id}-0`,
              sender: 'customer',
              senderName: row.client_name || 'Guest',
              text: row.last_message,
              timestamp: formatShortTimestamp(row.created_at),
            },
          ]
        : [];

  const rawStatus = (row.status || '').trim().toLowerCase();
  const convStatus: ConversationStatus =
    rawStatus === 'human handoff'
      ? 'Human Handoff'
      : rawStatus === 'resolved'
        ? 'Resolved'
        : 'Open';

  const lastMsg = messages[messages.length - 1];
  const fullText = messages.map((m) => m.text).join(' ').toLowerCase();

  const inferredTreatment = treatments.find(
    (t) =>
      fullText.includes(t.category.toLowerCase()) ||
      fullText.includes(t.name.toLowerCase()) ||
      (fullText.includes('botox') && t.id === 'trt-botox') ||
      (fullText.includes('filler') && t.id === 'trt-filler-lip') ||
      (fullText.includes('lip') && t.id === 'trt-filler-lip') ||
      (fullText.includes('laser') && t.id === 'trt-laser-bbl') ||
      (fullText.includes('bbl') && t.id === 'trt-laser-bbl') ||
      (fullText.includes('microneedling') && t.id === 'trt-rejuv-microneedle') ||
      (fullText.includes('facial') && t.id === 'trt-facial-hydra')
  );

  const inferredLocation = locations.find(
    (l) =>
      fullText.includes(l.name.toLowerCase()) ||
      fullText.includes(l.city.split(',')[0].toLowerCase())
  );

  const linkedApt = appointments.find(
    (a) => a.clientName.toLowerCase() === (row.client_name || '').toLowerCase()
  );

  const hasSlotsOffered = messages.some((m) => m.proposedSlots && m.proposedSlots.length > 0);
  const bookingStatus: Conversation['bookingStatus'] =
    convStatus === 'Human Handoff'
      ? 'Human Handoff'
      : convStatus === 'Resolved' || linkedApt?.status === 'Confirmed'
        ? 'Confirmed'
        : linkedApt?.status === 'Pending'
          ? 'Pending Confirmation'
          : hasSlotsOffered
            ? 'Slots Offered'
            : 'Open';

  const channel = row.channel || 'Website Chat';
  const summaryText =
    lastMsg?.text
      ? `${channel} conversation with ${row.client_name}. Latest: "${lastMsg.text.slice(0, 140)}${
          lastMsg.text.length > 140 ? '…' : ''
        }"`
      : `${channel} conversation opened with ${row.client_name}.`;

  return {
    id: String(row.id),
    createdAt: row.created_at,
    clientId: makeClientIdFromKey(row.client_name, linkedApt?.clientEmail),
    clientName: row.client_name || 'Guest',
    clientInitials: makeInitials(row.client_name || 'Guest'),
    channel,
    status: convStatus,
    lastMessage: row.last_message || lastMsg?.text || '',
    unreadCount:
      convStatus === 'Human Handoff' ||
      (convStatus === 'Open' && (!lastMsg || lastMsg.sender === 'customer'))
        ? 1
        : 0,
    lastMessageAt:
      lastMsg?.timestamp || formatShortTimestamp(row.created_at) || 'Now',
    bookingStatus,
    aiSummary: summaryText,
    requestedTreatmentId: inferredTreatment?.id,
    requestedLocationId: inferredLocation?.id,
    linkedAppointmentId: linkedApt?.id,
    messages,
    dataSource: 'supabase_live',
  };
}

export const CRMProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activeView, setActiveView] = useState<NavViewId>('dashboard');
  const [locations] = useState<ClinicLocation[]>(CLINIC_LOCATIONS);
  const [doctors, setDoctors] = useState<Doctor[]>(INITIAL_DOCTORS);
  const [treatments] = useState<Treatment[]>(INITIAL_TREATMENTS);

  const [rawAppointments, setRawAppointments] = useState<SupabaseAppointmentRow[]>([]);
  const [rawConversations, setRawConversations] = useState<SupabaseConversationRow[]>([]);

  const [isLoadingLive, setIsLoadingLive] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [supabaseError, setSupabaseError] = useState<string | null>(null);
  const [isPermissionError, setIsPermissionError] = useState<boolean>(false);
  const [mutationError, setMutationError] = useState<string | null>(null);

  const [readConversationIds, setReadConversationIds] = useState<Set<string>>(() => new Set());
  const [selectedConversationId, setSelectedConversationId] = useState<string>('');
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [isNewAppointmentModalOpen, setIsNewAppointmentModalOpen] = useState(false);
  const [editingAppointment, setEditingAppointment] = useState<Appointment | null>(null);
  const [preselectedSlot, setPreselectedSlot] = useState<Partial<NewAppointmentInput> | null>(null);
  const [zenotiBookingUrl, setZenotiBookingUrl] = useState<string>(
    'https://medaesthetic.zenoti.com/webstoreNew/services'
  );
  const [webhooks, setWebhooks] = useState<N8nWebhookEndpoint[]>(INITIAL_N8N_WEBHOOKS);
  const [webhookLogs, setWebhookLogs] = useState<WebhookEventLog[]>([]);
  const [leadCounter, setLeadCounter] = useState(0);

  const isFetchingRef = useRef(false);

  const emitWebhook = useCallback(
    (endpointId: N8nWebhookEndpoint['id'], payload: Record<string, unknown>) => {
      const endpoint = webhooks.find((w) => w.id === endpointId);
      if (!endpoint) return;
      const log = createWebhookEventLog(endpoint, payload);
      setWebhookLogs((prev) => [log, ...prev].slice(0, 40));
      setWebhooks((prev) =>
        prev.map((w) => (w.id === endpointId ? { ...w, lastTriggeredAt: log.timestamp } : w))
      );
    },
    [webhooks]
  );

  const refreshLiveData = useCallback(async () => {
    if (isFetchingRef.current) return;
    isFetchingRef.current = true;
    try {
      const [aptRows, convRows] = await Promise.all([
        supabaseService.fetchAppointments(),
        supabaseService.fetchConversations(),
      ]);
      setRawAppointments(Array.isArray(aptRows) ? aptRows : []);
      setRawConversations(Array.isArray(convRows) ? convRows : []);
      setSupabaseError(null);
      setIsPermissionError(false);
      setLastSyncedAt(
        new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false,
        })
      );
    } catch (err) {
      if (err instanceof SupabaseError) {
        const permDenied =
          err.status === 401 ||
          err.status === 403 ||
          err.code === '42501' ||
          err.message.toLowerCase().includes('permission denied');
        setIsPermissionError(permDenied);
        setSupabaseError(
          err.hint ? `${err.message} (${err.hint})` : err.message
        );
      } else {
        setSupabaseError(
          err instanceof Error ? err.message : 'Unable to reach Supabase REST API.'
        );
      }
    } finally {
      setIsLoadingLive(false);
      isFetchingRef.current = false;
    }
  }, []);

  // Load live records on mount and auto-refresh every 5 seconds
  useEffect(() => {
    void refreshLiveData();
    const timer = window.setInterval(() => {
      void refreshLiveData();
    }, 5000);
    return () => window.clearInterval(timer);
  }, [refreshLiveData]);

  // Normalized live Appointments
  const appointments = useMemo<Appointment[]>(() => {
    return rawAppointments.map((row) =>
      mapSupabaseAppointment(row, locations, treatments, doctors)
    );
  }, [rawAppointments, locations, treatments, doctors]);

  // Normalized live Conversations (Human Handoff always sorted to top)
  const conversations = useMemo<Conversation[]>(() => {
    const mapped = rawConversations.map((row) => {
      const conv = mapSupabaseConversation(row, treatments, locations, appointments);
      if (readConversationIds.has(conv.id) && conv.status !== 'Human Handoff') {
        return { ...conv, unreadCount: 0 };
      }
      return conv;
    });
    return mapped.sort((a, b) => {
      const aEsc = a.status === 'Human Handoff' ? 0 : 1;
      const bEsc = b.status === 'Human Handoff' ? 0 : 1;
      return aEsc - bEsc;
    });
  }, [rawConversations, treatments, locations, appointments, readConversationIds]);

  // Keep selectedConversationId valid when live rows load
  useEffect(() => {
    if (conversations.length > 0 && !conversations.some((c) => c.id === selectedConversationId)) {
      setSelectedConversationId(conversations[0].id);
    }
  }, [conversations, selectedConversationId]);

  // Derive live Client CRM dynamically from Supabase appointments + conversations
  const clients = useMemo<Client[]>(() => {
    const map = new Map<string, Client>();

    for (const apt of appointments) {
      const key = (apt.clientEmail || apt.clientName).toLowerCase().trim();
      const existing = map.get(key);
      const isActiveVisit = apt.status !== 'Cancelled';
      if (!existing) {
        map.set(key, {
          id: apt.clientId,
          zenotiGuestId: `SB-${apt.id.slice(0, 6).toUpperCase()}`,
          name: apt.clientName,
          email: apt.clientEmail || 'Not provided',
          phone: apt.clientPhone || 'Not provided',
          initials: makeInitials(apt.clientName),
          preferredLocationId: apt.locationId,
          preferredTreatments: [apt.treatmentName],
          status:
            apt.status === 'Confirmed' || apt.status === 'Completed'
              ? 'Returning'
              : 'New Lead',
          joinedDate: (apt.createdAt || apt.date).slice(0, 10),
          totalVisits: isActiveVisit ? 1 : 0,
          lifetimeSpend: isActiveVisit ? apt.price : 0,
          notes: `Booked via ${apt.source}.`,
          dataSource: 'supabase_live',
        });
      } else {
        const visits = existing.totalVisits + (isActiveVisit ? 1 : 0);
        const spend = existing.lifetimeSpend + (isActiveVisit ? apt.price : 0);
        const treatmentsSet = Array.from(
          new Set([...existing.preferredTreatments, apt.treatmentName])
        );
        map.set(key, {
          ...existing,
          email: existing.email === 'Not provided' && apt.clientEmail ? apt.clientEmail : existing.email,
          phone: existing.phone === 'Not provided' && apt.clientPhone ? apt.clientPhone : existing.phone,
          preferredTreatments: treatmentsSet,
          totalVisits: visits,
          lifetimeSpend: spend,
          status: visits >= 3 ? 'VIP Member' : visits >= 1 ? 'Returning' : 'New Lead',
        });
      }
    }

    for (const conv of conversations) {
      const alreadyByName = Array.from(map.values()).find(
        (c) => c.name.toLowerCase() === conv.clientName.toLowerCase()
      );
      if (!alreadyByName) {
        const key = conv.clientName.toLowerCase().trim();
        map.set(key, {
          id: conv.clientId,
          zenotiGuestId: `SB-CONV-${conv.id.slice(0, 4).toUpperCase()}`,
          name: conv.clientName,
          email: 'Pending intake',
          phone: 'Pending intake',
          initials: conv.clientInitials,
          preferredLocationId: conv.requestedLocationId || locations[0].id,
          preferredTreatments: conv.requestedTreatmentId
            ? [
                treatments.find((t) => t.id === conv.requestedTreatmentId)?.name ||
                  'Consultation',
              ]
            : ['Skin Consultation'],
          status: 'New Lead',
          joinedDate: (conv.createdAt || TODAY_ISO).slice(0, 10),
          totalVisits: 0,
          lifetimeSpend: 0,
          notes: `Omnichannel inquiry via ${conv.channel}.`,
          dataSource: 'supabase_live',
        });
      }
    }

    return Array.from(map.values());
  }, [appointments, conversations, locations, treatments]);

  // Derive live AI Agent Activity dynamically from Supabase rows
  const aiActivities = useMemo<AIActivityEvent[]>(() => {
    const events: AIActivityEvent[] = [];

    for (const conv of conversations) {
      const hasAIReply = conv.messages.some((m) => m.sender === 'ai-agent');
      const hasProposedSlots = conv.messages.some(
        (m) => m.proposedSlots && m.proposedSlots.length > 0
      );

      if (conv.status === 'Human Handoff') {
        events.push({
          id: `act-conv-handoff-${conv.id}`,
          type: 'pending_response',
          title: `Human Handoff escalated for ${conv.clientName}`,
          description: conv.lastMessage || conv.aiSummary,
          channel: conv.channel,
          clientName: conv.clientName,
          conversationId: conv.id,
          appointmentId: conv.linkedAppointmentId,
          timestamp: conv.lastMessageAt,
        });
      } else if (conv.status === 'Resolved') {
        events.push({
          id: `act-conv-res-${conv.id}`,
          type: 'booking_confirmed',
          title: `Resolved ${conv.channel} inquiry for ${conv.clientName}`,
          description: conv.aiSummary,
          channel: conv.channel,
          clientName: conv.clientName,
          conversationId: conv.id,
          appointmentId: conv.linkedAppointmentId,
          timestamp: conv.lastMessageAt,
        });
      } else if (hasProposedSlots) {
        events.push({
          id: `act-conv-slots-${conv.id}`,
          type: 'appointment_requested',
          title: `Proposed specialist openings for ${conv.clientName}`,
          description: conv.aiSummary,
          channel: conv.channel,
          clientName: conv.clientName,
          conversationId: conv.id,
          appointmentId: conv.linkedAppointmentId,
          timestamp: conv.lastMessageAt,
        });
      } else if (hasAIReply) {
        events.push({
          id: `act-conv-sum-${conv.id}`,
          type: 'conversation_summarized',
          title: `AI Agent replied & summarized ${conv.clientName} thread`,
          description: conv.aiSummary,
          channel: conv.channel,
          clientName: conv.clientName,
          conversationId: conv.id,
          timestamp: conv.lastMessageAt,
        });
      } else {
        events.push({
          id: `act-conv-open-${conv.id}`,
          type: 'pending_response',
          title: `Open ${conv.channel} message from ${conv.clientName}`,
          description: conv.lastMessage || 'Awaiting AI Agent or concierge response.',
          channel: conv.channel,
          clientName: conv.clientName,
          conversationId: conv.id,
          timestamp: conv.lastMessageAt,
        });
      }
    }

    for (const apt of appointments) {
      if (apt.status === 'Confirmed') {
        events.push({
          id: `act-apt-conf-${apt.id}`,
          type: 'booking_confirmed',
          title: `Confirmed ${apt.treatmentName} for ${apt.clientName}`,
          description: `${apt.date} at ${apt.time} · ${apt.locationName} (${apt.source})`,
          channel: apt.source,
          clientName: apt.clientName,
          conversationId: conversations[0]?.id || '',
          appointmentId: apt.id,
          timestamp: apt.time,
        });
      } else if (apt.status === 'Pending') {
        events.push({
          id: `act-apt-pend-${apt.id}`,
          type: 'inquiry_handled',
          title: `New ${apt.source} booking request from ${apt.clientName}`,
          description: `${apt.treatmentName} requested for ${apt.date} at ${apt.locationName}`,
          channel: apt.source,
          clientName: apt.clientName,
          conversationId: conversations[0]?.id || '',
          appointmentId: apt.id,
          timestamp: apt.time,
        });
      }
    }

    return events;
  }, [conversations, appointments]);

  const nowTimeShort = () =>
    new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });

  const markConversationRead = (conversationId: string) => {
    setReadConversationIds((prev) => {
      const next = new Set(prev);
      next.add(conversationId);
      return next;
    });
  };

  const toSupabaseMessages = (messages: ChatMessage[]): SupabaseMessageItem[] =>
    messages.map((m) => ({
      sender: m.sender,
      text: m.text,
      timestamp: m.timestamp,
      ...(m.proposedSlots ? { proposedSlots: m.proposedSlots } : {}),
    }));

  const sendMessage = async (
    conversationId: string,
    text: string,
    sender: 'staff' | 'customer' | 'ai-agent' = 'staff'
  ) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const conv = conversations.find((c) => c.id === conversationId);
    if (!conv) return;

    const timestamp = new Date().toISOString();
    const newMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      sender,
      senderName:
        sender === 'staff'
          ? 'Concierge Desk'
          : sender === 'ai-agent'
            ? 'MedAesthetic AI Agent'
            : conv.clientName,
      text: trimmed,
      timestamp: formatShortTimestamp(timestamp),
    };

    const updatedMessages = [...conv.messages, newMsg];
    setIsSaving(true);
    setMutationError(null);
    try {
      const updatedRow = await supabaseService.updateConversation(conv.id, {
        last_message: trimmed,
        messages: toSupabaseMessages(updatedMessages),
        status: conv.status,
      });
      if (updatedRow) {
        setRawConversations((prev) =>
          prev.map((r) => (String(r.id) === conv.id ? updatedRow : r))
        );
      }
      if (sender === 'customer') {
        emitWebhook('incoming_conversation', {
          conversationId,
          channel: conv.channel,
          clientName: conv.clientName,
          text: trimmed,
        });
      } else if (sender === 'ai-agent') {
        emitWebhook('ai_agent_response', {
          conversationId,
          channel: conv.channel,
          clientName: conv.clientName,
          text: trimmed,
        });
      }
    } catch (err) {
      setMutationError(
        err instanceof Error ? err.message : 'Failed to save message to Supabase.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const toggleConversationStatus = async (
    conversationId: string,
    status: ConversationStatus
  ) => {
    setIsSaving(true);
    setMutationError(null);
    try {
      const updatedRow = await supabaseService.updateConversation(conversationId, {
        status,
      });
      if (updatedRow) {
        setRawConversations((prev) =>
          prev.map((r) => (String(r.id) === conversationId ? updatedRow : r))
        );
      }
    } catch (err) {
      setMutationError(
        err instanceof Error ? err.message : 'Failed to update conversation status.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const runAIAgentAssistant = async (conversationId: string) => {
    const conv = conversations.find((c) => c.id === conversationId);
    if (!conv) return;

    const lastCustomerMsg =
      [...conv.messages].reverse().find((m) => m.sender === 'customer')?.text.toLowerCase() || '';

    const inferredTreatment =
      treatments.find(
        (t) =>
          lastCustomerMsg.includes(t.category.toLowerCase()) ||
          lastCustomerMsg.includes(t.name.toLowerCase()) ||
          (lastCustomerMsg.includes('botox') && t.id === 'trt-botox') ||
          (lastCustomerMsg.includes('filler') && t.id === 'trt-filler-lip') ||
          (lastCustomerMsg.includes('lip') && t.id === 'trt-filler-lip') ||
          (lastCustomerMsg.includes('laser') && t.id === 'trt-laser-bbl') ||
          (lastCustomerMsg.includes('bbl') && t.id === 'trt-laser-bbl') ||
          (lastCustomerMsg.includes('microneedling') && t.id === 'trt-rejuv-microneedle') ||
          (lastCustomerMsg.includes('facial') && t.id === 'trt-facial-hydra')
      ) ||
      treatments.find((t) => t.id === conv.requestedTreatmentId) ||
      treatments[0];

    const inferredLocation =
      locations.find(
        (l) =>
          lastCustomerMsg.includes(l.name.toLowerCase()) ||
          lastCustomerMsg.includes(l.city.split(',')[0].toLowerCase())
      ) ||
      locations.find((l) => l.id === conv.requestedLocationId) ||
      locations[0];

    const todaySlots = zenotiService.getAvailableSlots({
      date: TODAY_ISO,
      locationId: inferredLocation.id,
      treatmentId: inferredTreatment.id,
      appointments,
      doctors,
      locations,
      treatments,
    });

    const tomorrowSlots = zenotiService.getAvailableSlots({
      date: '2026-12-01',
      locationId: inferredLocation.id,
      treatmentId: inferredTreatment.id,
      appointments,
      doctors,
      locations,
      treatments,
    });

    const candidateSlots = [
      ...todaySlots.filter((s) => s.time >= '11:00').slice(0, 2),
      ...tomorrowSlots.filter((s) => s.time >= '10:00').slice(0, 2),
    ].slice(0, 3);

    const timestamp = nowTimeShort();
    const replyText =
      candidateSlots.length > 0
        ? `Thank you, ${conv.clientName.split(' ')[0]}. Our ${inferredTreatment.name} (${inferredTreatment.durationMinutes} min · $${inferredTreatment.price}) is available at ${inferredLocation.name}. Select any specialist opening below to confirm immediately:`
        : `Thank you, ${conv.clientName.split(' ')[0]}. I noted your interest in ${inferredTreatment.name} ($${inferredTreatment.price}) at ${inferredLocation.name}. Our concierge will open a slot shortly.`;

    const aiMessage: ChatMessage = {
      id: `msg-ai-${Date.now()}`,
      sender: 'ai-agent',
      senderName: 'MedAesthetic AI Agent',
      text: replyText,
      timestamp,
      proposedSlots: candidateSlots,
    };

    const updatedMessages = [...conv.messages, aiMessage];

    setIsSaving(true);
    setMutationError(null);
    try {
      const updatedRow = await supabaseService.updateConversation(conv.id, {
        last_message: replyText,
        messages: toSupabaseMessages(updatedMessages),
      });
      if (updatedRow) {
        setRawConversations((prev) =>
          prev.map((r) => (String(r.id) === conv.id ? updatedRow : r))
        );
      }

      emitWebhook('ai_agent_response', {
        conversationId: conv.id,
        channel: conv.channel,
        clientName: conv.clientName,
        inferredTreatment: inferredTreatment.name,
        inferredLocation: inferredLocation.name,
        proposedSlots: candidateSlots.map((s) => `${s.date} ${s.time} (${s.doctorName})`),
      });
    } catch (err) {
      setMutationError(
        err instanceof Error ? err.message : 'Failed to save AI Agent response to Supabase.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const confirmSlotFromConversation = async (
    conversationId: string,
    slot: ProposedSlot
  ) => {
    const conv = conversations.find((c) => c.id === conversationId);
    if (!conv) return;

    const timestamp = nowTimeShort();
    setIsSaving(true);
    setMutationError(null);

    try {
      // Create or update Appointment in Supabase
      const existingApt = conv.linkedAppointmentId
        ? appointments.find((a) => a.id === conv.linkedAppointmentId)
        : undefined;

      let savedAptRow: SupabaseAppointmentRow;
      if (existingApt && existingApt.status === 'Pending') {
        savedAptRow = await supabaseService.updateAppointment(existingApt.id, {
          clinic_location: slot.locationName,
          treatment: slot.treatmentName,
          preferred_date: `${slot.date}T${slot.time}:00`,
          status: 'Confirmed',
          source: conv.channel,
        });
        setRawAppointments((prev) =>
          prev.map((r) => (String(r.id) === existingApt.id ? savedAptRow : r))
        );
      } else {
        savedAptRow = await supabaseService.createAppointment({
          client_name: conv.clientName,
          clinic_location: slot.locationName,
          treatment: slot.treatmentName,
          preferred_date: `${slot.date}T${slot.time}:00`,
          status: 'Confirmed',
          source: conv.channel,
        });
        setRawAppointments((prev) => [savedAptRow, ...prev]);
      }

      // Update conversation thread and mark Resolved in Supabase
      const confirmMsgText = `Confirmed your ${slot.treatmentName} with ${slot.doctorName} at ${slot.locationName} for ${slot.date} at ${slot.time}. Added to our clinic schedule.`;
      const updatedMessages: ChatMessage[] = [
        ...conv.messages.map((m) =>
          m.proposedSlots
            ? {
                ...m,
                proposedSlots: m.proposedSlots.map((ps) =>
                  ps.id === slot.id ? { ...ps, booked: true } : ps
                ),
              }
            : m
        ),
        {
          id: `msg-cust-conf-${Date.now()}`,
          sender: 'customer',
          senderName: conv.clientName,
          text: `Let’s book ${slot.date} at ${slot.time} with ${slot.doctorName}.`,
          timestamp,
        },
        {
          id: `msg-ai-conf-${Date.now() + 1}`,
          sender: 'ai-agent',
          senderName: 'MedAesthetic AI Agent',
          text: confirmMsgText,
          timestamp,
        },
      ];

      const updatedConvRow = await supabaseService.updateConversation(conv.id, {
        last_message: confirmMsgText,
        messages: toSupabaseMessages(updatedMessages),
        status: 'Resolved',
      });
      if (updatedConvRow) {
        setRawConversations((prev) =>
          prev.map((r) => (String(r.id) === conv.id ? updatedConvRow : r))
        );
      }

      emitWebhook('confirmation_notification', {
        appointmentId: savedAptRow?.id,
        clientName: conv.clientName,
        channel: conv.channel,
        treatment: slot.treatmentName,
        doctor: slot.doctorName,
        location: slot.locationName,
        date: slot.date,
        time: slot.time,
      });
    } catch (err) {
      setMutationError(
        err instanceof Error ? err.message : 'Failed to confirm booking in Supabase.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const simulateIncomingLead = async (channel: ChannelType) => {
    const template = SIMULATED_LEADS[leadCounter % SIMULATED_LEADS.length];
    setLeadCounter((c) => c + 1);
    const timestamp = nowTimeShort();

    setIsSaving(true);
    setMutationError(null);
    try {
      const createdRow = await supabaseService.createConversation({
        client_name: template.clientName,
        channel,
        last_message: template.message,
        messages: [
          {
            sender: 'customer',
            text: template.message,
            timestamp,
          },
        ],
        status: 'Open',
      });

      setRawConversations((prev) => [createdRow, ...prev]);
      setSelectedConversationId(String(createdRow.id));
      setActiveView('conversations');

      emitWebhook('incoming_conversation', {
        conversationId: createdRow.id,
        channel,
        clientName: template.clientName,
        message: template.message,
      });
    } catch (err) {
      setMutationError(
        err instanceof Error ? err.message : 'Failed to insert simulated lead into Supabase.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const saveAppointment = async (input: NewAppointmentInput): Promise<Appointment> => {
    const treatment = treatments.find((t) => t.id === input.treatmentId) || treatments[0];
    const location = locations.find((l) => l.id === input.locationId) || locations[0];
    const preferredDateIso = `${input.date}T${input.time}:00`;

    setIsSaving(true);
    setMutationError(null);
    try {
      let row: SupabaseAppointmentRow;
      if (input.id) {
        row = await supabaseService.updateAppointment(input.id, {
          client_name: input.clientName.trim(),
          client_email: input.clientEmail?.trim() || null,
          client_phone: input.clientPhone?.trim() || null,
          clinic_location: location.name,
          treatment: treatment.name,
          preferred_date: preferredDateIso,
          status: input.status,
          source: input.source,
        });
        setRawAppointments((prev) =>
          prev.map((r) => (String(r.id) === input.id ? row : r))
        );
      } else {
        row = await supabaseService.createAppointment({
          client_name: input.clientName.trim(),
          client_email: input.clientEmail?.trim() || null,
          client_phone: input.clientPhone?.trim() || null,
          clinic_location: location.name,
          treatment: treatment.name,
          preferred_date: preferredDateIso,
          status: input.status,
          source: input.source,
        });
        setRawAppointments((prev) => [row, ...prev]);
      }

      emitWebhook(
        input.status === 'Confirmed' ? 'confirmation_notification' : 'booking_request',
        {
          appointmentId: row.id,
          clientName: row.client_name,
          treatment: row.treatment,
          location: row.clinic_location,
          preferred_date: row.preferred_date,
          status: row.status,
        }
      );

      return mapSupabaseAppointment(row, locations, treatments, doctors);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Failed to save appointment to Supabase.';
      setMutationError(msg);
      throw err;
    } finally {
      setIsSaving(false);
    }
  };

  const updateAppointmentStatus = async (
    appointmentId: string,
    status: AppointmentStatus
  ) => {
    const target = appointments.find((a) => a.id === appointmentId);
    if (!target) return;

    setIsSaving(true);
    setMutationError(null);
    try {
      const updatedRow = await supabaseService.updateAppointment(appointmentId, {
        status,
      });
      if (updatedRow) {
        setRawAppointments((prev) =>
          prev.map((r) => (String(r.id) === appointmentId ? updatedRow : r))
        );
      }

      if (status === 'Confirmed') {
        emitWebhook('confirmation_notification', {
          appointmentId,
          clientName: target.clientName,
          date: target.date,
          time: target.time,
        });
      }
    } catch (err) {
      setMutationError(
        err instanceof Error ? err.message : 'Failed to update appointment status in Supabase.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const toggleDoctorAvailability = (doctorId: string) => {
    setDoctors((prev) =>
      prev.map((doc) => {
        if (doc.id !== doctorId) return doc;
        const nextStatus: Doctor['availabilityStatus'] =
          doc.availabilityStatus === 'Available'
            ? 'In Treatment'
            : doc.availabilityStatus === 'In Treatment'
              ? 'Off Duty'
              : 'Available';
        return { ...doc, availabilityStatus: nextStatus };
      })
    );
  };

  const updateWebhookEndpoint = (
    id: N8nWebhookEndpoint['id'],
    updates: Partial<Pick<N8nWebhookEndpoint, 'url' | 'enabled'>>
  ) => {
    setWebhooks((prev) => prev.map((w) => (w.id === id ? { ...w, ...updates } : w)));
  };

  const testWebhookEndpoint = (id: N8nWebhookEndpoint['id']) => {
    emitWebhook(id, {
      testDispatch: true,
      note: 'Manual simulated webhook verification from Integration Console',
    });
  };

  const openBookingWithPreset = (preset: Partial<NewAppointmentInput>) => {
    setEditingAppointment(null);
    setPreselectedSlot(preset);
    setIsNewAppointmentModalOpen(true);
  };

  const unreadTotal = useMemo(
    () => conversations.reduce((sum, c) => sum + c.unreadCount, 0),
    [conversations]
  );

  return (
    <CRMContext.Provider
      value={{
        activeView,
        setActiveView,
        selectedConversationId,
        setSelectedConversationId,
        selectedClientId,
        setSelectedClientId,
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
        appointments,
        conversations,
        aiActivities,
        webhooks,
        webhookLogs,
        zenotiBookingUrl,
        setZenotiBookingUrl,
        isLoadingLive,
        isSaving,
        lastSyncedAt,
        supabaseError,
        isPermissionError,
        mutationError,
        clearMutationError: () => setMutationError(null),
        refreshLiveData,
        markConversationRead,
        sendMessage,
        toggleConversationStatus,
        runAIAgentAssistant,
        confirmSlotFromConversation,
        simulateIncomingLead,
        saveAppointment,
        updateAppointmentStatus,
        toggleDoctorAvailability,
        updateWebhookEndpoint,
        testWebhookEndpoint,
        openBookingWithPreset,
        unreadTotal,
      }}
    >
      {children}
    </CRMContext.Provider>
  );
};

export function useCRM(): CRMContextValue {
  const ctx = useContext(CRMContext);
  if (!ctx) throw new Error('useCRM must be used within CRMProvider');
  return ctx;
}
