"use client";

import { useEffect } from "react";
import type { AnalyticsEventType, Language } from "@/types";

const VISITOR_KEY = "lf_visitor_id";
const RETURNING_KEY = "lf_visited_before";
const SESSION_KEY = "lf_session_token";
const SESSION_START_KEY = "lf_session_started_at";
const SESSION_LAST_KEY = "lf_session_last_at";
const SESSION_IDLE_MS = 30 * 60 * 1000; // 30 minutes

function genId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}_${crypto.randomUUID().slice(0, 12)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function getOrCreateSession() {
  if (typeof window === "undefined") return null;

  let visitorId = window.localStorage.getItem(VISITOR_KEY);
  let isReturning = Boolean(window.localStorage.getItem(RETURNING_KEY));
  if (!visitorId) {
    visitorId = genId("v");
    window.localStorage.setItem(VISITOR_KEY, visitorId);
    window.localStorage.setItem(RETURNING_KEY, "1");
    isReturning = false;
  }

  const now = Date.now();
  let sessionToken = window.sessionStorage.getItem(SESSION_KEY);
  let startedAt = Number(window.sessionStorage.getItem(SESSION_START_KEY) || "0");
  const lastAt = Number(window.sessionStorage.getItem(SESSION_LAST_KEY) || "0");

  if (!sessionToken || !startedAt || now - lastAt > SESSION_IDLE_MS) {
    sessionToken = genId("s");
    startedAt = now;
    window.sessionStorage.setItem(SESSION_KEY, sessionToken);
    window.sessionStorage.setItem(SESSION_START_KEY, String(startedAt));
  }
  window.sessionStorage.setItem(SESSION_LAST_KEY, String(now));

  const urlParams = new URLSearchParams(window.location.search);

  return {
    visitor_id: visitorId,
    session_token: sessionToken,
    is_returning: isReturning,
    duration_seconds: Math.max(0, Math.round((now - startedAt) / 1000)),
    path: `${window.location.pathname}${window.location.search}`,
    referrer: document.referrer || "",
    utm_source: urlParams.get("utm_source"),
    utm_medium: urlParams.get("utm_medium"),
    utm_campaign: urlParams.get("utm_campaign"),
    screen_size: `${window.screen.width}x${window.screen.height}`,
  };
}

export function trackClientEvent(
  eventType: AnalyticsEventType,
  extra?: {
    work_id?: string | null;
    work_slug?: string | null;
    work_title?: string | null;
    language?: Language;
    metadata?: Record<string, unknown>;
    useBeacon?: boolean;
  }
): void {
  if (typeof window === "undefined") return;
  if (window.location.pathname.startsWith("/admin")) return;

  const session = getOrCreateSession();
  if (!session) return;

  const savedLang = window.localStorage.getItem("lf_lang");
  const language: Language = extra?.language || (savedLang === "en" ? "en" : "id");

  const payload = JSON.stringify({
    ...session,
    event_type: eventType,
    work_id: extra?.work_id || null,
    work_slug: extra?.work_slug || null,
    work_title: extra?.work_title || null,
    language,
    metadata: extra?.metadata || {},
  });

  if (extra?.useBeacon && typeof navigator.sendBeacon === "function") {
    const blob = new Blob([payload], { type: "application/json" });
    navigator.sendBeacon("/api/analytics/track", blob);
    return;
  }

  fetch("/api/analytics/track", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: payload,
    keepalive: true,
  }).catch(() => {
    // Non-blocking analytics
  });
}

export function AnalyticsTracker({ language }: { language: Language }) {
  useEffect(() => {
    trackClientEvent("page_view", { language });

    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        trackClientEvent("heartbeat", { language });
      }
    }, 30_000);

    const handleVisibility = () => {
      if (document.visibilityState === "hidden") {
        trackClientEvent("heartbeat", { language, useBeacon: true });
      }
    };

    const handlePageHide = () => {
      trackClientEvent("heartbeat", { language, useBeacon: true });
    };

    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("pagehide", handlePageHide);

    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("pagehide", handlePageHide);
    };
  }, [language]);

  return null;
}
