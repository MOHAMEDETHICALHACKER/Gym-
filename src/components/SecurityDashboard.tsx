import { useEffect, useState } from 'react';
import { RefreshCw, ShieldAlert, ShieldCheck } from 'lucide-react';
import { SECURITY_LAYERS } from '../lib/domain';
import { AuditLogRecord } from '../lib/gymStore';

interface TelemetryResponse {
  stats: {
    totalRequests: number;
    rateLimitedCount: number;
    errorCount: number;
    aiRequests: number;
    paymentChecks: number;
    whatsappRequests: number;
    uptimeSeconds: number;
    nodeVersion: string;
    memoryMb: number;
    razorpayConfigured: boolean;
    whatsappConfigured: boolean;
    geminiConfigured: boolean;
    corsAllowlistSize: number;
    rateLimitPerMinute: number;
  };
  events: Array<{
    id: string;
    timestamp: string;
    method: string;
    route: string;
    status: number;
    latencyMs: number;
    category: string;
    note: string;
  }>;
}

interface SecurityDashboardProps {
  auditLogs: AuditLogRecord[];
}

export function SecurityDashboard({ auditLogs }: SecurityDashboardProps) {
  const [telemetry, setTelemetry] = useState<TelemetryResponse | null>(null);
  const [loading, setLoading] = useState(false);

  const refreshTelemetry = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/security/telemetry');
      if (res.ok) {
        const data = (await res.json()) as TelemetryResponse;
        setTelemetry(data);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void refreshTelemetry();
  }, []);

  const activeCount = SECURITY_LAYERS.filter((l) => l.status === 'ACTIVE').length;
  const configuredCount = SECURITY_LAYERS.filter((l) => l.status === 'CONFIGURED').length;
  const externalCount = SECURITY_LAYERS.filter((l) => l.status === 'EXTERNAL_REQUIRED').length;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl font-bold">13-Layer Security & Protection Console</h2>
          <p className="text-xs text-[#A3A3A3] mt-1">
            Live runtime telemetry and honest protection posture. No system is 100% secure—review remaining risks below before broad production launch.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void refreshTelemetry()}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg border border-[#262626] bg-[#111111] px-3.5 py-2 text-xs font-medium text-white hover:border-[#FFD400]"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh Telemetry
        </button>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-[#262626] bg-[#111111] p-5">
          <p className="text-xs text-[#A3A3A3]">Active Code Layers</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-white tabular-nums">
            {activeCount} / 13
          </p>
          <p className="mt-1 text-xs text-[#FFD400]">
            {configuredCount} configured · {externalCount} external setup
          </p>
        </div>
        <div className="rounded-xl border border-[#262626] bg-[#111111] p-5">
          <p className="text-xs text-[#A3A3A3]">API Requests Seen</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-white tabular-nums">
            {telemetry?.stats.totalRequests ?? 0}
          </p>
          <p className="mt-1 text-xs text-[#A3A3A3]">
            Limit: {telemetry?.stats.rateLimitPerMinute ?? 120}/min
          </p>
        </div>
        <div className="rounded-xl border border-[#262626] bg-[#111111] p-5">
          <p className="text-xs text-[#A3A3A3]">Rate-Limited / 5xx</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-white tabular-nums">
            {telemetry?.stats.rateLimitedCount ?? 0} / {telemetry?.stats.errorCount ?? 0}
          </p>
          <p className="mt-1 text-xs text-[#A3A3A3]">
            CORS origins: {telemetry?.stats.corsAllowlistSize ?? 0}
          </p>
        </div>
        <div className="rounded-xl border border-[#262626] bg-[#111111] p-5">
          <p className="text-xs text-[#A3A3A3]">Server Runtime</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-white tabular-nums">
            {telemetry ? `${telemetry.stats.memoryMb} MB` : '—'}
          </p>
          <p className="mt-1 text-xs text-[#A3A3A3]">
            Uptime {telemetry ? `${telemetry.stats.uptimeSeconds}s` : '—'} · {telemetry?.stats.nodeVersion ?? 'Node'}
          </p>
        </div>
      </div>

      {/* External Credential Status */}
      <div className="rounded-xl border border-[#262626] bg-[#111111] p-6">
        <h3 className="font-display text-2xl font-bold mb-4">Integration Credential Posture</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
          {[
            { label: 'Gemini Server Key', ok: telemetry?.stats.geminiConfigured ?? false },
            { label: 'Razorpay Verification', ok: telemetry?.stats.razorpayConfigured ?? false },
            { label: 'WhatsApp Business API', ok: telemetry?.stats.whatsappConfigured ?? false },
          ].map((item) => (
            <div key={item.label} className="rounded-lg border border-[#262626] bg-[#181818] p-4 flex items-center justify-between">
              <span className="text-[#D4D4D4]">{item.label}</span>
              <span className={`font-mono text-xs font-semibold ${item.ok ? 'text-emerald-400' : 'text-amber-400'}`}>
                {item.ok ? 'Configured' : 'Missing Secret'}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* 13 Layers Matrix */}
      <div className="rounded-xl border border-[#262626] bg-[#111111] overflow-hidden">
        <div className="px-6 py-4 border-b border-[#262626]">
          <h3 className="font-display text-2xl font-bold">Protection Layers & Remaining Risks</h3>
        </div>
        <div className="divide-y divide-[#262626]">
          {SECURITY_LAYERS.map((layer) => (
            <div key={layer.id} className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              <div className="lg:col-span-4">
                <div className="flex items-center gap-2">
                  {layer.status === 'ACTIVE' ? (
                    <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
                  ) : (
                    <ShieldAlert className="h-4 w-4 text-[#FFD400] shrink-0" />
                  )}
                  <p className="text-sm font-semibold text-white">
                    {String(layer.id).padStart(2, '0')}. {layer.name}
                  </p>
                </div>
                <p className="mt-1 text-xs text-[#A3A3A3] pl-6">
                  {layer.category} · {layer.status.replace('_', ' ')} · {layer.files.join(', ')}
                </p>
              </div>
              <div className="lg:col-span-4 text-xs text-[#D4D4D4] leading-relaxed">
                {layer.controls.join(' · ')}
              </div>
              <div className="lg:col-span-4 text-xs text-amber-300/90 leading-relaxed">
                Risk / Action: {layer.remainingRisk}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* API Telemetry + Audit Trail */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-[#262626] bg-[#111111] overflow-hidden">
          <div className="px-5 py-4 border-b border-[#262626]">
            <h3 className="font-display text-xl font-bold">Recent Sanitized API Events</h3>
          </div>
          {!telemetry?.events.length ? (
            <p className="p-5 text-xs text-[#A3A3A3]">No recent non-health API events logged in this server session yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="border-b border-[#262626] text-[#A3A3A3]">
                  <tr>
                    <th className="py-2.5 px-4">Method</th>
                    <th className="py-2.5 px-4">Route</th>
                    <th className="py-2.5 px-4 text-right">Status</th>
                    <th className="py-2.5 px-4 text-right">ms</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#262626]">
                  {telemetry.events.slice(0, 15).map((ev) => (
                    <tr key={ev.id} className="hover:bg-[#181818]">
                      <td className="py-2 px-4 font-mono text-[#FFD400]">{ev.method}</td>
                      <td className="py-2 px-4 font-mono text-[#D4D4D4]">{ev.route}</td>
                      <td className="py-2 px-4 text-right font-mono tabular-nums">{ev.status}</td>
                      <td className="py-2 px-4 text-right font-mono tabular-nums text-[#A3A3A3]">{ev.latencyMs}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-[#262626] bg-[#111111] overflow-hidden">
          <div className="px-5 py-4 border-b border-[#262626]">
            <h3 className="font-display text-xl font-bold">Firestore Admin Audit Trail</h3>
          </div>
          {auditLogs.length === 0 ? (
            <p className="p-5 text-xs text-[#A3A3A3]">No audit log entries recorded yet.</p>
          ) : (
            <div className="divide-y divide-[#262626] max-h-96 overflow-y-auto">
              {auditLogs.slice(0, 20).map((log) => (
                <div key={log.id} className="px-5 py-3">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono font-semibold text-[#FFD400]">{log.action}</span>
                    <span className="text-[#A3A3A3]">{log.severity}</span>
                  </div>
                  <p className="text-xs text-[#D4D4D4] mt-1">{log.summary}</p>
                  <p className="text-[11px] text-[#A3A3A3] mt-0.5">{log.actorEmail || log.actorUid}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
