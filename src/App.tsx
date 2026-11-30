import React, { useState } from 'react';
import { AIAgentView } from './components/AIAgentView';
import { AppointmentModal } from './components/AppointmentModal';
import { AppointmentsView } from './components/AppointmentsView';
import { BookOnlineView } from './components/BookOnlineView';
import { CalendarView } from './components/CalendarView';
import { ClientProfileModal } from './components/ClientProfileModal';
import { ClientsView } from './components/ClientsView';
import { ConversationsView } from './components/ConversationsView';
import { DashboardView } from './components/DashboardView';
import { DoctorsView } from './components/DoctorsView';
import { IntegrationsView } from './components/IntegrationsView';
import { Sidebar } from './components/Sidebar';
import { SupabaseStatusNotice } from './components/SupabaseStatusNotice';
import { TopHeader } from './components/TopHeader';
import { TreatmentsView } from './components/TreatmentsView';
import { CRMProvider, useCRM } from './context/CRMContext';

const CRMWorkspace: React.FC = () => {
  const { activeView } = useCRM();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const renderActiveView = () => {
    switch (activeView) {
      case 'dashboard':
        return <DashboardView />;
      case 'conversations':
        return <ConversationsView />;
      case 'appointments':
        return <AppointmentsView />;
      case 'calendar':
        return <CalendarView />;
      case 'doctors':
        return <DoctorsView />;
      case 'clients':
        return <ClientsView />;
      case 'treatments':
        return <TreatmentsView />;
      case 'ai-agent':
        return <AIAgentView />;
      case 'book-online':
        return <BookOnlineView />;
      case 'integrations':
        return <IntegrationsView />;
      default:
        return <DashboardView />;
    }
  };

  return (
    <div className="min-h-screen flex bg-[#FDF8F9] text-[#2A1F24]">
      <Sidebar mobileOpen={mobileNavOpen} onCloseMobile={() => setMobileNavOpen(false)} />

      <div className="flex-1 flex flex-col min-w-0">
        <TopHeader onOpenMobileNav={() => setMobileNavOpen(true)} />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          <SupabaseStatusNotice />
          {renderActiveView()}
        </main>
      </div>

      <AppointmentModal />
      <ClientProfileModal />
    </div>
  );
};

export default function App() {
  return (
    <CRMProvider>
      <CRMWorkspace />
    </CRMProvider>
  );
}
