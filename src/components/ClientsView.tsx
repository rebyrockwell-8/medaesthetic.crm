import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { useCRM } from '../context/CRMContext';
import { TODAY_ISO } from '../data/mockData';
import { Client } from '../types/crm';

export const ClientsView: React.FC = () => {
  const { clients, locations, appointments, setSelectedClientId, isLoadingLive } = useCRM();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | Client['status']>('all');

  const filteredClients = useMemo(() => {
    return clients.filter((cl) => {
      if (statusFilter !== 'all' && cl.status !== statusFilter) return false;
      if (
        searchQuery.trim() &&
        !cl.name.toLowerCase().includes(searchQuery.toLowerCase()) &&
        !cl.email.toLowerCase().includes(searchQuery.toLowerCase()) &&
        !cl.preferredTreatments.some((t) =>
          t.toLowerCase().includes(searchQuery.toLowerCase())
        )
      ) {
        return false;
      }
      return true;
    });
  }, [clients, statusFilter, searchQuery]);

  return (
    <div className="space-y-5">
      <div className="bg-white border border-[#EDE2E5] rounded-xl p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#2A1F24]">
            Client CRM Directory
          </h2>
          <p className="text-xs text-[#6E5A62] mt-0.5">
            Derived live from Supabase appointments and conversations ({clients.length} total clients)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#8C757E] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, email, treatment..."
              className="pl-9 pr-3 py-2 text-xs bg-[#FDF8F9] border border-[#EDE2E5] rounded-lg focus:outline-none focus:border-[#6D1D3A] w-56"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | Client['status'])}
            aria-label="Filter clients by status"
            className="px-3 py-2 text-xs bg-[#FDF8F9] border border-[#EDE2E5] rounded-lg focus:outline-none focus:border-[#6D1D3A]"
          >
            <option value="all">All Client Tiers</option>
            <option value="VIP Member">VIP Member</option>
            <option value="Returning">Returning</option>
            <option value="New Lead">New Lead</option>
          </select>
        </div>
      </div>

      <div className="bg-white border border-[#EDE2E5] rounded-xl overflow-hidden">
        {isLoadingLive ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-11 bg-[#FDF8F9] rounded animate-pulse" />
            ))}
          </div>
        ) : filteredClients.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <p className="text-sm font-medium text-[#2A1F24]">
              No client profiles found yet.
            </p>
            <p className="text-xs text-[#6E5A62]">
              Clients appear automatically as appointments and conversations are saved in Supabase.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#EDE2E5] text-[11px] font-semibold text-[#8C757E] bg-[#FDF8F9]">
                  <th className="py-3 pl-6 pr-3">Client</th>
                  <th className="py-3 px-3">Contact Information</th>
                  <th className="py-3 px-3">Preferred Clinic</th>
                  <th className="py-3 px-3">Preferred Treatments</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3 text-right">Visits</th>
                  <th className="py-3 px-3 text-right">Upcoming</th>
                  <th className="py-3 pl-3 pr-6 text-right">Profile</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDE2E5] text-sm">
                {filteredClients.map((client) => {
                  const loc = locations.find((l) => l.id === client.preferredLocationId);
                  const upcomingCount = appointments.filter(
                    (a) =>
                      a.clientId === client.id &&
                      a.date >= TODAY_ISO &&
                      a.status !== 'Cancelled' &&
                      a.status !== 'Completed'
                  ).length;

                  return (
                    <tr
                      key={client.id}
                      onClick={() => setSelectedClientId(client.id)}
                      className="hover:bg-[#FDF8F9] transition-colors cursor-pointer"
                    >
                      <td className="py-3.5 pl-6 pr-3 whitespace-nowrap">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-[#FCEEEF] border border-[#E8B4BC] flex items-center justify-center text-xs font-semibold text-[#6D1D3A] shrink-0">
                            {client.initials}
                          </div>
                          <div>
                            <div className="font-semibold text-[#2A1F24]">{client.name}</div>
                            <div className="text-[11px] font-mono text-[#8C757E] tabular-nums">
                              {client.zenotiGuestId}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-3 text-xs text-[#55474D]">
                        <div>{client.email}</div>
                        <div className="font-mono text-[#6E5A62] tabular-nums">{client.phone}</div>
                      </td>
                      <td className="py-3.5 px-3 text-xs text-[#55474D] whitespace-nowrap">
                        {loc?.name || '—'}
                      </td>
                      <td className="py-3.5 px-3 text-xs text-[#55474D] max-w-xs truncate">
                        {client.preferredTreatments.join(' · ')}
                      </td>
                      <td className="py-3.5 px-3 text-xs font-semibold text-[#6D1D3A] whitespace-nowrap">
                        {client.status}
                      </td>
                      <td className="py-3.5 px-3 text-xs font-mono tabular-nums text-right text-[#2A1F24]">
                        {client.totalVisits}
                      </td>
                      <td className="py-3.5 px-3 text-xs font-mono tabular-nums text-right text-[#2A1F24]">
                        {upcomingCount}
                      </td>
                      <td className="py-3.5 pl-3 pr-6 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedClientId(client.id);
                          }}
                          className="text-xs font-semibold text-[#6D1D3A] hover:underline"
                        >
                          Open Profile
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
