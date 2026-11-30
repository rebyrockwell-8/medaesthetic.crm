import React from 'react';
import {
  Bot,
  Calendar,
  CalendarCheck,
  Globe,
  LayoutDashboard,
  MessageSquareText,
  RefreshCw,
  Sparkles,
  Stethoscope,
  Users,
  Webhook,
  X,
} from 'lucide-react';
import { useCRM } from '../context/CRMContext';
import { NavViewId } from '../types/crm';

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_GROUPS: Array<{
  label: string;
  items: Array<{ id: NavViewId; label: string; icon: React.ComponentType<{ className?: string }> }>;
}> = [
  {
    label: 'Clinic Operations',
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { id: 'conversations', label: 'Conversations', icon: MessageSquareText },
      { id: 'appointments', label: 'Appointments', icon: CalendarCheck },
      { id: 'calendar', label: 'Calendar & Slots', icon: Calendar },
    ],
  },
  {
    label: 'Clinical Directory',
    items: [
      { id: 'doctors', label: 'Doctors & Specialists', icon: Stethoscope },
      { id: 'clients', label: 'Client CRM', icon: Users },
      { id: 'treatments', label: 'Treatments & Services', icon: Sparkles },
    ],
  },
  {
    label: 'Automation & Booking',
    items: [
      { id: 'ai-agent', label: 'AI Agent Activity', icon: Bot },
      { id: 'book-online', label: 'Book Online', icon: Globe },
      { id: 'integrations', label: 'Zenoti & n8n', icon: Webhook },
    ],
  },
];

export const Sidebar: React.FC<SidebarProps> = ({ mobileOpen, onCloseMobile }) => {
  const { activeView, setActiveView, unreadTotal, lastSyncedAt, refreshLiveData } = useCRM();

  const handleSelect = (id: NavViewId) => {
    setActiveView(id);
    onCloseMobile();
  };

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#2A1F24]/30 backdrop-blur-[1px] lg:hidden"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 w-[260px] bg-white border-r border-[#EDE2E5] flex flex-col transition-transform duration-200 ease-out lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-6 flex items-center justify-between border-b border-[#EDE2E5] shrink-0">
          <button
            type="button"
            onClick={() => handleSelect('dashboard')}
            className="font-display text-2xl font-semibold tracking-tight text-[#6D1D3A] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6D1D3A] rounded"
          >
            MedAesthetic
          </button>
          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden p-2 text-[#6E5A62] hover:text-[#2A1F24] rounded-md"
            aria-label="Close navigation menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-4 py-5 space-y-6" aria-label="Main CRM navigation">
          {NAV_GROUPS.map((group) => (
            <div key={group.label}>
              <p className="px-3 mb-2 text-[11px] font-semibold tracking-wider text-[#8C757E]">
                {group.label}
              </p>
              <ul className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeView === item.id;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => handleSelect(item.id)}
                        className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-lg text-[13px] font-medium transition-colors duration-150 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6D1D3A] ${
                          isActive
                            ? 'bg-[#FCEEEF] text-[#6D1D3A] font-semibold'
                            : 'text-[#55474D] hover:bg-[#FDF8F9] hover:text-[#2A1F24]'
                        }`}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <Icon
                            className={`w-4 h-4 shrink-0 ${
                              isActive ? 'text-[#6D1D3A]' : 'text-[#8C757E]'
                            }`}
                          />
                          <span className="truncate">{item.label}</span>
                        </span>
                        {item.id === 'conversations' && unreadTotal > 0 && (
                          <span className="text-xs font-mono tabular-nums font-semibold text-[#6D1D3A]">
                            {unreadTotal}
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        <div className="px-6 py-4 border-t border-[#EDE2E5] text-xs text-[#6E5A62] flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="font-medium text-[#2A1F24]">Supabase Live Sync</p>
            <p className="mt-0.5 font-mono text-[11px] tabular-nums truncate">
              {lastSyncedAt ? `Synced ${lastSyncedAt}` : '5s auto-refresh'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void refreshLiveData()}
            className="p-1.5 text-[#6D1D3A] hover:bg-[#FCEEEF] rounded-md transition-colors shrink-0"
            aria-label="Refresh Supabase data"
            title="Sync now"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </aside>
    </>
  );
};
