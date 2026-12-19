"use client";

import { useCallback, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BarChart3, Database, ExternalLink, Layers, LogOut, Settings } from "lucide-react";
import { AnalyticsPanel } from "@/components/admin/AnalyticsPanel";
import { StudioSettingsForm } from "@/components/admin/StudioSettingsForm";
import { WorksManager } from "@/components/admin/WorksManager";

type Tab = "analytics" | "works" | "studio";

export function AdminShell({
  adminEmail,
  dataSource,
}: {
  adminEmail: string;
  dataSource: "supabase" | "local";
}) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("analytics");
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToastMsg(null), 2400);
  }, []);

  const handleLogout = async () => {
    await fetch("/api/admin/auth", { method: "DELETE" });
    router.push("/admin/login");
    router.refresh();
  };

  return (
    <div className="min-h-screen bg-ivory text-obsidian">
      <div className="h-[3px] w-full silk-bar" />

      <header className="sticky top-0 z-30 bg-ivory/92 backdrop-blur-md rule-b">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="font-serif text-xl sm:text-2xl text-obsidian whitespace-nowrap">
              LearnersFam
            </span>
            <span className="text-[10px] uppercase tracking-[0.18em] text-muted hidden sm:inline">
              Studio CMS
            </span>
            <span
              className={`hidden md:inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[10px] uppercase tracking-[0.12em] border ${
                dataSource === "supabase"
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                  : "bg-amber-50 text-amber-800 border-amber-200"
              }`}
            >
              <Database className="w-3 h-3" />
              {dataSource === "supabase" ? "Supabase Connected" : "Local Preview DB"}
            </span>
          </div>

          <div className="flex items-center gap-3 sm:gap-4 shrink-0 text-[11px] uppercase tracking-[0.14em]">
            <span className="hidden lg:inline text-muted lowercase tracking-normal">{adminEmail}</span>
            <Link
              href="/"
              className="inline-flex items-center gap-1 text-obsidian hover:opacity-65 whitespace-nowrap"
            >
              <span>Gallery</span>
              <ExternalLink className="w-3 h-3" />
            </Link>
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1 text-muted hover:text-rose-600 transition cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>

        {/* Sub-nav Tabs */}
        <div className="max-w-7xl mx-auto px-5 sm:px-8 flex items-center gap-6 overflow-x-auto no-scrollbar rule-t">
          {(
            [
              { key: "analytics", label: "Analytics & Sessions", icon: BarChart3 },
              { key: "works", label: "Works Catalog", icon: Layers },
              { key: "studio", label: "Studio Settings", icon: Settings },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.key;
            return (
              <button
                key={item.key}
                onClick={() => setTab(item.key)}
                className={`py-3 text-[11px] uppercase tracking-[0.16em] border-b-2 inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition cursor-pointer ${
                  active
                    ? "border-obsidian text-obsidian font-semibold"
                    : "border-transparent text-muted hover:text-obsidian"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-5 sm:px-8 py-8">
        {tab === "analytics" && <AnalyticsPanel />}
        {tab === "works" && <WorksManager onToast={showToast} />}
        {tab === "studio" && <StudioSettingsForm onToast={showToast} />}
      </main>

      {toastMsg && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[70] px-5 py-2.5 bg-obsidian text-ivory text-[11px] uppercase tracking-[0.16em] shadow-xl whitespace-nowrap">
          {toastMsg}
        </div>
      )}
    </div>
  );
}
