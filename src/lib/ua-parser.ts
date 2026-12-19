export interface ParsedUA {
  device_type: "desktop" | "mobile" | "tablet";
  browser: string;
  os: string;
  isBot: boolean;
}

const BOT_REGEX = /bot|crawl|spider|slurp|facebookexternalhit|whatsapp|telegrambot|headlesschrome|lighthouse|pingdom|uptime/i;

export function parseUserAgent(ua: string | null | undefined): ParsedUA {
  const s = ua || "";
  if (BOT_REGEX.test(s)) {
    return { device_type: "desktop", browser: "Bot", os: "Bot", isBot: true };
  }

  let device_type: "desktop" | "mobile" | "tablet" = "desktop";
  if (/ipad|tablet|playbook|silk/i.test(s) || (/android/i.test(s) && !/mobile/i.test(s))) {
    device_type = "tablet";
  } else if (/mobi|iphone|ipod|android|blackberry|iemobile|opera mini/i.test(s)) {
    device_type = "mobile";
  }

  let browser = "Other";
  if (/edg\//i.test(s)) browser = "Edge";
  else if (/opr\//i.test(s) || /opera/i.test(s)) browser = "Opera";
  else if (/samsungbrowser/i.test(s)) browser = "Samsung Internet";
  else if (/crios|chrome\//i.test(s)) browser = "Chrome";
  else if (/fxios|firefox\//i.test(s)) browser = "Firefox";
  else if (/safari\//i.test(s)) browser = "Safari";

  let os = "Other";
  if (/windows nt/i.test(s)) os = "Windows";
  else if (/iphone|ipad|ipod/i.test(s)) os = "iOS";
  else if (/android/i.test(s)) os = "Android";
  else if (/mac os x|macintosh/i.test(s)) os = "macOS";
  else if (/linux/i.test(s)) os = "Linux";

  return { device_type, browser, os, isBot: false };
}

export function cleanReferrerHost(referrer: string | null | undefined, selfHost?: string): string {
  if (!referrer || !referrer.trim()) return "Direct";
  try {
    const parsed = new URL(referrer);
    const host = parsed.hostname.replace(/^www\./, "").toLowerCase();
    if (selfHost && host === selfHost.replace(/^www\./, "").toLowerCase()) return "Internal";
    if (host.includes("localhost") || host === "127.0.0.1") return "Direct";
    return host || "Direct";
  } catch {
    return "Direct";
  }
}

export function formatDuration(totalSeconds: number): string {
  const sec = Math.max(0, Math.round(totalSeconds));
  if (sec < 60) return `${sec}s`;
  const mins = Math.floor(sec / 60);
  const rem = sec % 60;
  if (mins < 60) return rem > 0 ? `${mins}m ${rem}s` : `${mins}m`;
  const hrs = Math.floor(mins / 60);
  return `${hrs}h ${mins % 60}m`;
}
