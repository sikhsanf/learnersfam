"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Lock } from "lucide-react";

export function AdminLoginForm({ isLocalDemoAuth }: { isLocalDemoAuth: boolean }) {
  const router = useRouter();
  const [email, setEmail] = useState(isLocalDemoAuth ? "san@learnersfam.my.id" : "");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error || "Login gagal.");
        setLoading(false);
        return;
      }
      router.push("/admin");
      router.refresh();
    } catch {
      setError("Koneksi gagal. Coba lagi.");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen relative flex items-center justify-center p-5">
      <div className="ambient-wash" aria-hidden="true">
        <div className="wash-orb orb-violet" />
        <div className="wash-orb orb-rose" />
        <div className="wash-orb orb-gold" />
      </div>
      <div className="paper-grain" aria-hidden="true" />

      <div className="relative z-10 w-full max-w-md bg-paper/92 backdrop-blur-xl rule-all shadow-2xl p-8 sm:p-10 space-y-6">
        <div className="space-y-2">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.16em] text-muted hover:text-obsidian transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Gallery</span>
          </Link>
          <div className="pt-2 flex items-center gap-2 text-muted text-[11px] uppercase tracking-[0.2em]">
            <Lock className="w-3.5 h-3.5" />
            <span>LearnersFam Studio CMS</span>
          </div>
          <h1 className="font-serif text-3xl text-obsidian tracking-[-0.02em]">
            Curator Sign In
          </h1>
          <p className="text-xs text-muted leading-relaxed">
            Kelola katalog karya bilingual, upload cover/file, dan pantau visitor session dari satu tempat.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="admin-email" className="block text-[11px] uppercase tracking-[0.16em] text-muted">
              Email
            </label>
            <input
              id="admin-email"
              type="email"
              required
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-white rule-all text-sm text-obsidian focus:outline-none focus:border-obsidian"
              placeholder="san@learnersfam.my.id"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="admin-password" className="block text-[11px] uppercase tracking-[0.16em] text-muted">
              Password
            </label>
            <input
              id="admin-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-white rule-all text-sm text-obsidian focus:outline-none focus:border-obsidian"
              placeholder="••••••••••••"
            />
          </div>

          {error && (
            <div className="px-3.5 py-2.5 bg-rose-50 border border-rose-200 text-rose-700 text-xs">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-obsidian hover:bg-charcoal disabled:opacity-60 text-ivory text-[11px] uppercase tracking-[0.2em] font-medium transition cursor-pointer"
          >
            {loading ? "Signing in..." : "Enter Studio CMS"}
          </button>
        </form>

        {isLocalDemoAuth && (
          <div className="p-3.5 bg-amber-50/80 border border-amber-200 text-[11px] text-amber-900 space-y-1">
            <div className="font-semibold uppercase tracking-[0.12em]">Local Preview Mode</div>
            <p className="leading-relaxed">
              <code>ADMIN_PASSWORD</code> belum diset. Gunakan{" "}
              <code className="font-mono">san@learnersfam.my.id</code> /{" "}
              <code className="font-mono">learnersfam2026</code> untuk preview lokal.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
