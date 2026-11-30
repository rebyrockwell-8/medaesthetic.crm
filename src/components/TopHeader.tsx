import React from 'react';
import { Menu, Plus } from 'lucide-react';
import { useCRM } from '../context/CRMContext';
import { NavViewId } from '../types/crm';

interface TopHeaderProps {
  onOpenMobileNav: () => void;
}

const VIEW_TITLES: Record<NavViewId, string> = {
  dashboard: 'Clinic Overview',
  conversations: 'Omnichannel Conversations',
  appointments: 'Appointment Management',
  calendar: 'Calendar & Specialist Availability',
  doctors: 'Doctors & Specialists',
  clients: 'Client CRM Database',
  treatments: 'Treatments & Services',
  'ai-agent': 'AI Agent Activity',
  'book-online': 'Book Online Portal',
  integrations: 'Zenoti & n8n Integration Architecture',
};

export const TopHeader: React.FC<TopHeaderProps> = ({ onOpenMobileNav }) => {
  const { activeView, openBookingWithPreset } = useCRM();

  return (
    <header className="h-16 bg-white border-b border-[#EDE2E5] px-4 sm:px-8 flex items-center justify-between gap-4 shrink-0">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileNav}
          className="lg:hidden p-2 -ml-2 text-[#55474D] hover:text-[#2A1F24] rounded-md"
          aria-label="Open navigation menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2 text-sm min-w-0">
          <span className="text-[#8C757E] hidden sm:inline whitespace-nowrap">MedAesthetic</span>
          <span className="text-[#CBB8BE] hidden sm:inline" aria-hidden="true">
            /
          </span>
          <h1 className="font-semibold text-[#2A1F24] truncate">
            {VIEW_TITLES[activeView]}
          </h1>
        </div>
      </div>

      <div className="flex items-center shrink-0">
        <button
          type="button"
          onClick={() => openBookingWithPreset({})}
          className="inline-flex items-center gap-2 px-4 py-2 bg-[#6D1D3A] hover:bg-[#55142C] text-white text-xs font-semibold rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6D1D3A] focus-visible:ring-offset-2"
        >
          <Plus className="w-4 h-4 shrink-0" />
          <span>New Appointment</span>
        </button>
      </div>
    </header>
  );
};
