import {
  SupabaseAppointmentRow,
  SupabaseConversationRow,
  SupabaseMessageItem,
} from '../types/crm';

export const SUPABASE_URL = (
  import.meta.env.VITE_SUPABASE_URL || 'https://ztdvwvcptjzdjaiiekpc.supabase.co'
).replace(/\/+$/, '');

export const SUPABASE_PUBLISHABLE_KEY =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  'sb_publishable__Id18ohhqj7OzKoMWsDdfg_EmnczeKT';

export class SupabaseError extends Error {
  status: number;
  code?: string;
  hint?: string;

  constructor(message: string, status: number, code?: string, hint?: string) {
    super(message);
    this.name = 'SupabaseError';
    this.status = status;
    this.code = code;
    this.hint = hint;
  }
}

function buildHeaders(extra?: Record<string, string>): HeadersInit {
  return {
    apikey: SUPABASE_PUBLISHABLE_KEY,
    'Content-Type': 'application/json',
    ...extra,
  };
}

async function supabaseFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...init,
    headers: {
      ...buildHeaders(),
      ...(init?.headers || {}),
    },
  });

  if (!response.ok) {
    let errBody: { message?: string; code?: string; hint?: string } = {};
    try {
      errBody = await response.json();
    } catch {
      // Ignore parse errors for non-JSON error responses
    }
    throw new SupabaseError(
      errBody.message || `Supabase request failed (${response.status})`,
      response.status,
      errBody.code,
      errBody.hint
    );
  }

  if (response.status === 204) {
    return [] as unknown as T;
  }

  return (await response.json()) as T;
}

export const supabaseService = {
  async fetchAppointments(): Promise<SupabaseAppointmentRow[]> {
    return supabaseFetch<SupabaseAppointmentRow[]>(
      'appointments?select=*&order=created_at.desc'
    );
  },

  async createAppointment(input: {
    client_name: string;
    client_email?: string | null;
    client_phone?: string | null;
    clinic_location: string;
    treatment: string;
    preferred_date: string;
    status: string;
    source: string;
  }): Promise<SupabaseAppointmentRow> {
    const rows = await supabaseFetch<SupabaseAppointmentRow[]>('appointments', {
      method: 'POST',
      headers: {
        Prefer: 'return=representation',
      },
      body: JSON.stringify(input),
    });
    return rows[0];
  },

  async updateAppointment(
    id: string | number,
    patch: Partial<Omit<SupabaseAppointmentRow, 'id' | 'created_at'>>
  ): Promise<SupabaseAppointmentRow> {
    const encodedId = encodeURIComponent(String(id));
    const rows = await supabaseFetch<SupabaseAppointmentRow[]>(
      `appointments?id=eq.${encodedId}`,
      {
        method: 'PATCH',
        headers: {
          Prefer: 'return=representation',
        },
        body: JSON.stringify(patch),
      }
    );
    return rows[0];
  },

  async fetchConversations(): Promise<SupabaseConversationRow[]> {
    return supabaseFetch<SupabaseConversationRow[]>(
      'conversations?select=*&order=created_at.desc'
    );
  },

  async createConversation(input: {
    client_name: string;
    channel: string;
    last_message: string;
    messages: SupabaseMessageItem[];
    status: 'Open' | 'Human Handoff' | 'Resolved';
  }): Promise<SupabaseConversationRow> {
    const rows = await supabaseFetch<SupabaseConversationRow[]>('conversations', {
      method: 'POST',
      headers: {
        Prefer: 'return=representation',
      },
      body: JSON.stringify(input),
    });
    return rows[0];
  },

  async updateConversation(
    id: string | number,
    patch: Partial<{
      last_message: string;
      messages: SupabaseMessageItem[];
      status: 'Open' | 'Human Handoff' | 'Resolved';
      channel: string;
    }>
  ): Promise<SupabaseConversationRow> {
    const encodedId = encodeURIComponent(String(id));
    const rows = await supabaseFetch<SupabaseConversationRow[]>(
      `conversations?id=eq.${encodedId}`,
      {
        method: 'PATCH',
        headers: {
          Prefer: 'return=representation',
        },
        body: JSON.stringify(patch),
      }
    );
    return rows[0];
  },
};
