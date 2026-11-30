import { N8nWebhookEndpoint, WebhookEventLog } from '../types/crm';

/**
 * n8n Webhook Dispatch Simulator
 * ------------------------------
 * Builds structured event payloads matching future n8n automation workflows.
 * In prototype mode, dispatches are recorded locally in state without making
 * external network calls.
 */

export function createWebhookEventLog(
  endpoint: N8nWebhookEndpoint,
  payload: Record<string, unknown>
): WebhookEventLog {
  const now = new Date();
  const timestamp = now.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

  return {
    id: `wh-log-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    endpointId: endpoint.id,
    endpointLabel: endpoint.label,
    url: endpoint.url,
    status: endpoint.enabled ? 'Simulated Dispatch' : 'Queued for n8n',
    timestamp,
    payload: {
      source: 'MedAesthetic-CRM-Prototype',
      mode: 'simulated',
      timestamp: now.toISOString(),
      ...payload,
    },
  };
}
