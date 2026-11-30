import React, { useState } from 'react';
import { Play, ShieldCheck, Webhook } from 'lucide-react';
import { useCRM } from '../context/CRMContext';
import { ZENOTI_ENDPOINTS_MAP } from '../data/mockData';

export const IntegrationsView: React.FC = () => {
  const {
    webhooks,
    webhookLogs,
    updateWebhookEndpoint,
    testWebhookEndpoint,
    locations,
  } = useCRM();

  const [selectedLogId, setSelectedLogId] = useState<string | null>(
    webhookLogs[0]?.id || null
  );

  const activeLog =
    webhookLogs.find((l) => l.id === selectedLogId) || webhookLogs[0];

  return (
    <div className="space-y-6">
      {/* Architecture & Security Boundary Notice */}
      <div className="bg-white border border-[#EDE2E5] rounded-xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#6D1D3A]">
            <ShieldCheck className="w-4 h-4" />
            <span>Prototype Mode · Simulated Data vs. Live Zenoti Synchronization</span>
          </div>
          <h2 className="font-display text-2xl font-semibold text-[#2A1F24]">
            Zenoti &amp; n8n Integration Architecture
          </h2>
          <p className="text-xs text-[#55474D] max-w-3xl leading-relaxed">
            All data currently displayed across MedAesthetic is clearly marked as{' '}
            <span className="font-semibold text-[#2A1F24]">Simulated Prototype Data</span>. No Zenoti API credentials or secrets are stored in the browser; production Zenoti synchronization routes strictly through n8n workflows or a secure backend proxy.
          </p>
        </div>

        <div className="text-xs text-[#6E5A62] border border-[#EDE2E5] bg-[#FDF8F9] rounded-lg px-4 py-3 shrink-0">
          <p className="font-semibold text-[#2A1F24]">Active Centers Mapped</p>
          <p className="font-mono tabular-nums mt-0.5">{locations.length} Zenoti Centers Ready</p>
        </div>
      </div>

      {/* Zenoti Integration Layer Table */}
      <section className="bg-white border border-[#EDE2E5] rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#EDE2E5]">
          <h3 className="font-display text-xl font-semibold text-[#2A1F24]">
            Zenoti Integration Layer (via n8n / Backend Proxy)
          </h3>
          <p className="text-xs text-[#6E5A62] mt-0.5">
            Service contracts prepared for locations, specialists, treatments, slot availability, bookings, and updates
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#EDE2E5] text-[11px] font-semibold text-[#8C757E] bg-[#FDF8F9]">
                <th className="py-3 pl-6 pr-3">Capability</th>
                <th className="py-3 px-3">Frontend Proxy Route</th>
                <th className="py-3 px-3">Upstream Zenoti Endpoint</th>
                <th className="py-3 px-3">Description</th>
                <th className="py-3 pl-3 pr-6 text-right">Current Mode</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDE2E5] text-xs">
              {ZENOTI_ENDPOINTS_MAP.map((ep) => (
                <tr key={ep.id} className="hover:bg-[#FDF8F9]/60">
                  <td className="py-3.5 pl-6 pr-3 font-semibold text-[#2A1F24] whitespace-nowrap">
                    {ep.capability}
                  </td>
                  <td className="py-3.5 px-3 font-mono text-[#6D1D3A] whitespace-nowrap">
                    {ep.n8nRoute}
                  </td>
                  <td className="py-3.5 px-3 font-mono text-[#55474D] whitespace-nowrap">
                    {ep.zenotiTarget}
                  </td>
                  <td className="py-3.5 px-3 text-[#6E5A62]">{ep.description}</td>
                  <td className="py-3.5 pl-3 pr-6 text-right font-medium text-[#9A5B13] whitespace-nowrap">
                    Simulated
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* n8n Configurable Webhooks + Live Simulated Payload Log */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <section className="xl:col-span-7 bg-white border border-[#EDE2E5] rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[#EDE2E5] flex items-center gap-2">
            <Webhook className="w-4 h-4 text-[#6D1D3A]" />
            <div>
              <h3 className="font-display text-xl font-semibold text-[#2A1F24]">
                Configurable n8n Webhook Endpoints
              </h3>
              <p className="text-xs text-[#6E5A62]">
                Edit webhook destination URLs and test simulated payload dispatches
              </p>
            </div>
          </div>

          <div className="divide-y divide-[#EDE2E5]">
            {webhooks.map((wh) => (
              <div key={wh.id} className="p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-[#2A1F24]">{wh.label}</p>
                    <p className="text-xs text-[#6E5A62] mt-0.5">{wh.description}</p>
                  </div>

                  <div className="flex items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 text-xs text-[#55474D] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={wh.enabled}
                        onChange={(e) =>
                          updateWebhookEndpoint(wh.id, { enabled: e.target.checked })
                        }
                        className="accent-[#6D1D3A]"
                      />
                      <span>Enabled</span>
                    </label>

                    <button
                      type="button"
                      onClick={() => testWebhookEndpoint(wh.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-[#6D1D3A] border border-[#E8B4BC] bg-[#FDF8F9] hover:bg-[#FCEEEF] rounded-md transition-colors"
                    >
                      <Play className="w-3 h-3" />
                      <span>Test Dispatch</span>
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-mono font-semibold text-[#6D1D3A] px-2 py-1.5 bg-[#FCEEEF] rounded">
                    {wh.method}
                  </span>
                  <input
                    type="url"
                    value={wh.url}
                    onChange={(e) => updateWebhookEndpoint(wh.id, { url: e.target.value })}
                    aria-label={`${wh.label} webhook URL`}
                    className="flex-1 px-3 py-1.5 text-xs font-mono bg-[#FDF8F9] border border-[#EDE2E5] rounded-lg focus:outline-none focus:border-[#6D1D3A]"
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Simulated Webhook Dispatch Inspector */}
        <section className="xl:col-span-5 bg-white border border-[#EDE2E5] rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#EDE2E5]">
            <h3 className="font-display text-xl font-semibold text-[#2A1F24]">
              Simulated Event Payloads
            </h3>
            <p className="text-xs text-[#6E5A62] mt-0.5 tabular-nums">
              {webhookLogs.length} recent dispatches captured locally
            </p>
          </div>

          <div className="divide-y divide-[#EDE2E5] max-h-60 overflow-y-auto">
            {webhookLogs.map((log) => (
              <button
                key={log.id}
                type="button"
                onClick={() => setSelectedLogId(log.id)}
                className={`w-full text-left px-5 py-3 text-xs flex items-center justify-between gap-2 transition-colors ${
                  activeLog?.id === log.id ? 'bg-[#FCEEEF]/70' : 'hover:bg-[#FDF8F9]'
                }`}
              >
                <div className="min-w-0">
                  <p className="font-semibold text-[#2A1F24] truncate">{log.endpointLabel}</p>
                  <p className="text-[11px] text-[#6E5A62]">{log.status}</p>
                </div>
                <span className="font-mono text-[11px] text-[#8C757E] tabular-nums shrink-0">
                  {log.timestamp}
                </span>
              </button>
            ))}
          </div>

          {activeLog && (
            <div className="p-5 border-t border-[#EDE2E5] bg-[#FDF8F9]">
              <p className="text-[11px] font-semibold text-[#8C757E] mb-2">
                JSON Payload Preview ({activeLog.endpointId})
              </p>
              <pre className="p-3 bg-white border border-[#EDE2E5] rounded-lg text-[11px] font-mono text-[#2A1F24] overflow-x-auto leading-relaxed">
                {JSON.stringify(activeLog.payload, null, 2)}
              </pre>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
