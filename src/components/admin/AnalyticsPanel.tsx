"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  Clock,
  Download,
  ExternalLink,
  Eye,
  Monitor,
  MousePointerClick,
  RefreshCw,
  Search,
  Smartphone,
  Tablet,
  Users,
  X,
} from "lucide-react";
import { formatDuration } from "@/lib/ua-parser";
import type { AnalyticsEvent, AnalyticsSummary, BreakdownItem, VisitorSession } from "@/types";

const RANGE_OPTIONS: { key: "24h" | "7d" | "30d" | "all"; label: string }[] = [
  { key: "24h", label: "24H" },
  { key: "7d", label: "7D" },
  { key: "30d", label: "30D" },
  { key: "all", label: "All" },
];

export function AnalyticsPanel() {
  const [range, setRange] = useState<"24h" | "7d" | "30d" | "all">("7d");
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sessionFilter, setSessionFilter] = useState("");
  const [deviceFilter, setDeviceFilter] = useState<"all" | "desktop" | "mobile" | "tablet">("all");
  const [selectedSession, setSelectedSession] = useState<VisitorSession | null>(null);
  const [timelineEvents, setTimelineEvents] = useState<AnalyticsEvent[]>([]);
  const [timelineLoading, setTimelineLoading] = useState(false);

  const loadAnalytics = useCallback(async (targetRange: "24h" | "7d" | "30d" | "all") => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/analytics?range=${targetRange}`, { cache: "no-store" });
      if (!res.ok) throw new Error("Gagal memuat data analytics.");
      const data = (await res.json()) as AnalyticsSummary;
      setSummary(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error loading analytics.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAnalytics(range);
  }, [range, loadAnalytics]);

  const openSessionDetail = async (session: VisitorSession) => {
    setSelectedSession(session);
    setTimelineEvents([]);
    setTimelineLoading(true);
    try {
      const res = await fetch(`/api/admin/analytics/session/${encodeURIComponent(session.session_token)}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const data = (await res.json()) as { events: AnalyticsEvent[] };
        setTimelineEvents(data.events || []);
      }
    } finally {
      setTimelineLoading(false);
    }
  };

  const filteredSessions = useMemo(() => {
    if (!summary) return [];
    const q = sessionFilter.trim().toLowerCase();
    return summary.recentSessions.filter((s) => {
      const matchDevice = deviceFilter === "all" || s.device_type === deviceFilter;
      const matchQ =
        !q ||
        s.session_token.toLowerCase().includes(q) ||
        s.visitor_id.toLowerCase().includes(q) ||
        s.referrer.toLowerCase().includes(q) ||
        s.city.toLowerCase().includes(q) ||
        s.country.toLowerCase().includes(q) ||
        s.browser.toLowerCase().includes(q) ||
        s.last_path.toLowerCase().includes(q);
      return matchDevice && matchQ;
    });
  }, [summary, sessionFilter, deviceFilter]);

  const exportCsv = () => {
    if (!filteredSessions.length) return;
    const header = [
      "started_at",
      "last_seen_at",
      "duration_seconds",
      "page_views",
      "returning",
      "device",
      "browser",
      "os",
      "country",
      "city",
      "language",
      "referrer",
      "entry_path",
      "last_path",
    ];
    const rows = filteredSessions.map((s) =>
      [
        s.started_at,
        s.last_seen_at,
        s.duration_seconds,
        s.page_views,
        s.is_returning ? "returning" : "new",
        s.device_type,
        s.browser,
        s.os,
        s.country,
        s.city,
        s.language,
        s.referrer,
        s.entry_path,
        s.last_path,
      ]
        .map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`)
        .join(",")
    );
    const csv = [header.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `learnersfam-sessions-${range}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading && !summary) {
    return (
      <div className="py-20 text-center text-xs uppercase tracking-[0.18em] text-muted">
        Loading visitor analytics...
      </div>
    );
  }

  if (error && !summary) {
    return (
      <div className="p-6 bg-rose-50 border border-rose-200 text-rose-700 text-sm">
        {error}
      </div>
    );
  }

  if (!summary) return null;

  const { kpis, dailySeries, topWorks, breakdowns } = summary;
  const maxVal = Math.max(
    1,
    ...dailySeries.map((d) => Math.max(d.sessions, d.interactions))
  );

  return (
    <div className="space-y-8">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl sm:text-3xl text-obsidian">
            Visitor Sessions &amp; Insights
          </h2>
          <p className="text-xs text-muted mt-0.5">
            Track live visitors, session duration, top works, referrers, and event journeys.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center bg-white rule-all p-0.5">
            {RANGE_OPTIONS.map((opt) => (
              <button
                key={opt.key}
                onClick={() => setRange(opt.key)}
                className={`px-3 py-1.5 text-[11px] uppercase tracking-[0.14em] transition cursor-pointer ${
                  range === opt.key ? "bg-obsidian text-ivory font-semibold" : "text-muted hover:text-obsidian"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <button
            onClick={() => loadAnalytics(range)}
            className="px-3 py-2 bg-white rule-all hover:border-obsidian/35 text-xs flex items-center gap-1.5 transition cursor-pointer"
            title="Refresh"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
          <button
            onClick={exportCsv}
            className="px-3 py-2 bg-obsidian text-ivory text-xs flex items-center gap-1.5 hover:bg-charcoal transition cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Export CSV</span>
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        <KpiCard
          label="Live Now (5m)"
          value={String(kpis.liveNow)}
          sub={`${kpis.totalPageViews} page views`}
          icon={<Activity className="w-4 h-4 text-emerald-600" />}
          accent="bg-emerald-50 border-emerald-200/70"
        />
        <KpiCard
          label="Total Sessions"
          value={String(kpis.totalSessions)}
          sub={`${kpis.newSessions} new · ${kpis.returningSessions} ret (${kpis.returningPct}%)`}
          icon={<Users className="w-4 h-4 text-indigoWing" />}
        />
        <KpiCard
          label="Unique Visitors"
          value={String(kpis.uniqueVisitors)}
          sub="By browser ID"
          icon={<Eye className="w-4 h-4 text-plum" />}
        />
        <KpiCard
          label="Avg Duration"
          value={formatDuration(kpis.avgDurationSeconds)}
          sub="Active session time"
          icon={<Clock className="w-4 h-4 text-amber-600" />}
        />
        <KpiCard
          label="Opens / Downloads"
          value={`${kpis.totalWorkOpens} / ${kpis.totalDownloads}`}
          sub="CTA clicks tracked"
          icon={<MousePointerClick className="w-4 h-4 text-crimsonWing" />}
        />
      </div>

      {/* Daily Chart + Top Works */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-paper rule-all p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="font-serif text-xl text-obsidian">Daily Activity</h3>
              <p className="text-[11px] text-muted">Sessions vs Work Interactions</p>
            </div>
            <div className="flex items-center gap-4 text-[11px] text-muted">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 bg-obsidian inline-block" /> Sessions
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 bg-emeraldWing inline-block" /> Interactions
              </span>
            </div>
          </div>

          <div className="overflow-x-auto no-scrollbar">
            <div className="min-w-[360px] h-48 flex items-end justify-between gap-2 pt-4 pb-2 px-1 border-b border-obsidian/10">
              {dailySeries.map((pt) => {
                const sessH = Math.max(pt.sessions > 0 ? 6 : 2, Math.round((pt.sessions / maxVal) * 140));
                const intH = Math.max(pt.interactions > 0 ? 6 : 2, Math.round((pt.interactions / maxVal) * 140));
                return (
                  <div
                    key={pt.date}
                    className="flex-1 flex flex-col items-center gap-1.5 group"
                    title={`${pt.label}: ${pt.sessions} sessions, ${pt.interactions} interactions`}
                  >
                    <div className="w-full flex items-end justify-center gap-1 h-[145px]">
                      <div
                        className="w-2.5 sm:w-3 bg-obsidian/85 group-hover:bg-obsidian transition-all"
                        style={{ height: `${sessH}px` }}
                      />
                      <div
                        className="w-2.5 sm:w-3 bg-emeraldWing/75 group-hover:bg-emeraldWing transition-all"
                        style={{ height: `${intH}px` }}
                      />
                    </div>
                    <span className="text-[10px] font-mono text-muted truncate max-w-full">
                      {pt.label.split(" ")[0]}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Top Works Table */}
        <div className="lg:col-span-5 bg-paper rule-all p-5 sm:p-6 space-y-4">
          <div>
            <h3 className="font-serif text-xl text-obsidian">Top Works</h3>
            <p className="text-[11px] text-muted">Sorted by views, opens &amp; downloads</p>
          </div>
          {topWorks.length === 0 ? (
            <p className="text-xs text-muted py-8 text-center">Belum ada interaksi karya pada periode ini.</p>
          ) : (
            <div className="divide-y divide-obsidian/10 text-xs">
              {topWorks.slice(0, 6).map((w) => (
                <div key={w.slug} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-medium text-obsidian truncate">{w.title}</div>
                    <div className="text-[11px] text-muted uppercase tracking-[0.1em]">
                      {w.category}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 font-mono text-[11px] shrink-0 tabular-nums">
                    <span title="Views" className="text-muted">
                      {w.views}v
                    </span>
                    <span title="Opens / Downloads" className="text-obsidian font-semibold">
                      {w.opens + w.downloads}c
                    </span>
                    <span className="px-1.5 py-0.5 bg-obsidian/5 text-obsidian">
                      {w.conversionPct}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Breakdown Grids */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        <BreakdownCard title="Devices" items={breakdowns.devices} />
        <BreakdownCard title="Languages" items={breakdowns.languages} />
        <BreakdownCard title="Referrers" items={breakdowns.referrers} />
        <BreakdownCard title="Locations" items={breakdowns.countries} />
        <BreakdownCard title="Browsers" items={breakdowns.browsers} />
        <BreakdownCard title="Top Search Terms" items={breakdowns.searches} />
      </div>

      {/* Recent Visitor Sessions Table */}
      <div className="bg-paper rule-all overflow-hidden">
        <div className="p-5 sm:p-6 rule-b flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-serif text-xl text-obsidian">Recent Visitor Sessions</h3>
            <p className="text-[11px] text-muted">
              Klik baris mana pun untuk melihat kronologi perjalanan pengunjung (session journey).
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={sessionFilter}
                onChange={(e) => setSessionFilter(e.target.value)}
                placeholder="Filter city, referrer, path..."
                className="pl-8 pr-3 py-1.5 text-xs bg-white rule-all focus:outline-none focus:border-obsidian w-52"
              />
            </div>
            <select
              value={deviceFilter}
              onChange={(e) => setDeviceFilter(e.target.value as typeof deviceFilter)}
              className="px-2.5 py-1.5 text-xs bg-white rule-all focus:outline-none"
            >
              <option value="all">All devices</option>
              <option value="desktop">Desktop</option>
              <option value="mobile">Mobile</option>
              <option value="tablet">Tablet</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[760px]">
            <thead className="bg-ivory/80 text-[10px] uppercase tracking-[0.16em] text-muted rule-b">
              <tr>
                <th className="py-3 px-4">Last Seen</th>
                <th className="py-3 px-4">Visitor</th>
                <th className="py-3 px-4">Device / OS</th>
                <th className="py-3 px-4">Location</th>
                <th className="py-3 px-4">Lang</th>
                <th className="py-3 px-4">Referrer</th>
                <th className="py-3 px-4">Duration</th>
                <th className="py-3 px-4">Last Path</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-obsidian/10">
              {filteredSessions.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-muted">
                    No matching sessions found.
                  </td>
                </tr>
              ) : (
                filteredSessions.map((s) => (
                  <tr
                    key={s.session_token}
                    onClick={() => openSessionDetail(s)}
                    className="hover:bg-ivory/75 cursor-pointer transition-colors"
                  >
                    <td className="py-3 px-4 font-mono text-[11px] whitespace-nowrap">
                      {new Date(s.last_seen_at).toLocaleString("en-GB", {
                        day: "2-digit",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`px-2 py-0.5 text-[10px] uppercase tracking-[0.1em] ${
                          s.is_returning
                            ? "bg-indigo-50 text-indigo-700 border border-indigo-200"
                            : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                        }`}
                      >
                        {s.is_returning ? "Returning" : "New"}
                      </span>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5 text-obsidian">
                        {s.device_type === "mobile" ? (
                          <Smartphone className="w-3.5 h-3.5 text-muted" />
                        ) : s.device_type === "tablet" ? (
                          <Tablet className="w-3.5 h-3.5 text-muted" />
                        ) : (
                          <Monitor className="w-3.5 h-3.5 text-muted" />
                        )}
                        {s.browser} · {s.os}
                      </span>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap text-charcoal">
                      {s.city && s.city !== "Unknown" ? `${s.city}, ${s.country}` : s.country}
                    </td>
                    <td className="py-3 px-4 uppercase font-mono text-[11px]">{s.language}</td>
                    <td className="py-3 px-4 text-charcoal truncate max-w-[140px]">{s.referrer}</td>
                    <td className="py-3 px-4 font-mono text-[11px] tabular-nums whitespace-nowrap">
                      {formatDuration(s.duration_seconds)}
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px] text-muted truncate max-w-[180px]">
                      {s.last_path}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Session Journey Drawer */}
      {selectedSession && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-obsidian/45 backdrop-blur-xs"
          onClick={() => setSelectedSession(null)}
        >
          <div
            className="w-full max-w-md bg-ivory h-full shadow-2xl border-l border-obsidian/15 flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 rule-b flex items-center justify-between bg-paper">
              <div>
                <div className="text-[10px] uppercase tracking-[0.18em] text-muted">
                  Session Journey
                </div>
                <h4 className="font-serif text-xl text-obsidian mt-0.5">
                  {selectedSession.city !== "Unknown"
                    ? `${selectedSession.city}, ${selectedSession.country}`
                    : selectedSession.country}
                </h4>
              </div>
              <button
                onClick={() => setSelectedSession(null)}
                className="p-2 hover:bg-obsidian/5 cursor-pointer"
                aria-label="Close session drawer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-6 flex-1">
              <dl className="grid grid-cols-2 gap-3 text-xs bg-paper p-4 rule-all">
                <div>
                  <dt className="text-[10px] uppercase tracking-[0.14em] text-muted">Session ID</dt>
                  <dd className="font-mono text-[11px] truncate mt-0.5">{selectedSession.session_token}</dd>
                </div>
                <div>
                  <dt className="text-[10px] uppercase tracking-[0.14em] text-muted">Duration</dt>
                  <dd className="font-mono text-[11px] mt-0.5">
                    {formatDuration(selectedSession.duration_seconds)} · {selectedSession.page_views} views
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] uppercase tracking-[0.14em] text-muted">Device</dt>
                  <dd className="mt-0.5">
                    {selectedSession.device_type} · {selectedSession.browser} ({selectedSession.os})
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] uppercase tracking-[0.14em] text-muted">Referrer</dt>
                  <dd className="mt-0.5 truncate">{selectedSession.referrer}</dd>
                </div>
                <div>
                  <dt className="text-[10px] uppercase tracking-[0.14em] text-muted">Language</dt>
                  <dd className="mt-0.5 uppercase font-mono">{selectedSession.language}</dd>
                </div>
                <div>
                  <dt className="text-[10px] uppercase tracking-[0.14em] text-muted">Screen</dt>
                  <dd className="mt-0.5 font-mono">{selectedSession.screen_size || "—"}</dd>
                </div>
              </dl>

              <div className="space-y-3">
                <div className="text-[11px] uppercase tracking-[0.18em] text-muted">
                  Chronological Events
                </div>
                {timelineLoading ? (
                  <p className="text-xs text-muted py-4">Loading timeline...</p>
                ) : timelineEvents.length === 0 ? (
                  <p className="text-xs text-muted py-4">Belum ada event tercatat di session ini.</p>
                ) : (
                  <ol className="relative border-l border-obsidian/15 ml-2 space-y-4 pl-5">
                    {timelineEvents.map((ev) => (
                      <li key={ev.id} className="relative text-xs">
                        <span className="absolute -left-[25px] top-1 w-2.5 h-2.5 rounded-full bg-obsidian border-2 border-ivory" />
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold uppercase tracking-[0.1em] text-[10px] text-obsidian">
                            {ev.event_type.replace(/_/g, " ")}
                          </span>
                          <span className="font-mono text-[10px] text-muted">
                            {new Date(ev.created_at).toLocaleTimeString("en-GB", {
                              hour: "2-digit",
                              minute: "2-digit",
                              second: "2-digit",
                            })}
                          </span>
                        </div>
                        {ev.work_title && (
                          <div className="text-charcoal mt-0.5 inline-flex items-center gap-1">
                            <ExternalLink className="w-3 h-3 text-muted" />
                            <span>{ev.work_title}</span>
                          </div>
                        )}
                        <div className="font-mono text-[10px] text-muted mt-0.5 break-all">
                          {ev.path}
                          {ev.metadata && Object.keys(ev.metadata).length > 0
                            ? ` · ${JSON.stringify(ev.metadata)}`
                            : ""}
                        </div>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function KpiCard({
  label,
  value,
  sub,
  icon,
  accent = "bg-paper border-obsidian/10",
}: {
  label: string;
  value: string;
  sub: string;
  icon: React.ReactNode;
  accent?: string;
}) {
  return (
    <div className={`p-4 border space-y-2 ${accent}`}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] uppercase tracking-[0.16em] text-muted">{label}</span>
        {icon}
      </div>
      <div className="font-serif text-2xl sm:text-3xl text-obsidian tabular-nums leading-none">
        {value}
      </div>
      <div className="text-[11px] text-muted truncate">{sub}</div>
    </div>
  );
}

function BreakdownCard({ title, items }: { title: string; items: BreakdownItem[] }) {
  return (
    <div className="bg-paper rule-all p-5 space-y-3">
      <h4 className="text-[11px] uppercase tracking-[0.18em] text-muted">{title}</h4>
      {items.length === 0 ? (
        <p className="text-xs text-muted py-3">No data yet.</p>
      ) : (
        <div className="space-y-2.5 text-xs">
          {items.map((item) => (
            <div key={item.label} className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-obsidian truncate">{item.label}</span>
                <span className="font-mono text-[11px] text-muted tabular-nums shrink-0">
                  {item.count} ({item.pct}%)
                </span>
              </div>
              <div className="h-1.5 w-full bg-obsidian/8 overflow-hidden">
                <div className="h-full bg-obsidian/75" style={{ width: `${item.pct}%` }} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
