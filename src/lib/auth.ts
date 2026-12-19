import crypto from "crypto";
import { cookies } from "next/headers";

export const ADMIN_COOKIE_NAME = "lf_admin_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

const FALLBACK_DEV_EMAIL = "san@learnersfam.my.id";
const FALLBACK_DEV_PASS = "learnersfam2026";
const FALLBACK_RUNTIME_SECRET = crypto
  .createHash("sha256")
  .update(`lf-local-${process.cwd()}`)
  .digest("hex");

function getSigningSecret(): string {
  return process.env.ADMIN_SESSION_SECRET?.trim() || FALLBACK_RUNTIME_SECRET;
}

export function isLocalDemoAuthActive(): boolean {
  return process.env.NODE_ENV !== "production" && !process.env.ADMIN_PASSWORD?.trim();
}

export function verifyAdminCredentials(email: string, password: string): {
  ok: boolean;
  error?: string;
} {
  const configuredEmail = (process.env.ADMIN_EMAIL || FALLBACK_DEV_EMAIL).trim().toLowerCase();
  const configuredPass = process.env.ADMIN_PASSWORD?.trim();

  if (!configuredPass && process.env.NODE_ENV === "production") {
    return {
      ok: false,
      error: "ADMIN_PASSWORD belum diset di environment production Vercel.",
    };
  }

  const targetPass = configuredPass || FALLBACK_DEV_PASS;
  const normalizedEmail = email.trim().toLowerCase();

  const emailBuf = Buffer.from(normalizedEmail);
  const targetEmailBuf = Buffer.from(configuredEmail);
  const passBuf = Buffer.from(password);
  const targetPassBuf = Buffer.from(targetPass);

  const emailMatch =
    emailBuf.length === targetEmailBuf.length &&
    crypto.timingSafeEqual(emailBuf, targetEmailBuf);
  const passMatch =
    passBuf.length === targetPassBuf.length &&
    crypto.timingSafeEqual(passBuf, targetPassBuf);

  if (!emailMatch || !passMatch) {
    return { ok: false, error: "Email atau password tidak sesuai." };
  }

  return { ok: true };
}

function signToken(payloadBase64: string): string {
  return crypto
    .createHmac("sha256", getSigningSecret())
    .update(payloadBase64)
    .digest("base64url");
}

export function createSessionToken(email: string): string {
  const payload = {
    email: email.trim().toLowerCase(),
    exp: Date.now() + SESSION_TTL_MS,
  };
  const payloadBase64 = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = signToken(payloadBase64);
  return `${payloadBase64}.${sig}`;
}

export function verifySessionToken(token: string | undefined): { email: string } | null {
  if (!token || !token.includes(".")) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payloadBase64, providedSig] = parts;
  if (!payloadBase64 || !providedSig) return null;

  const expectedSig = signToken(payloadBase64);
  const a = Buffer.from(providedSig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(payloadBase64, "base64url").toString("utf8")) as {
      email?: string;
      exp?: number;
    };
    if (!parsed.email || !parsed.exp || parsed.exp < Date.now()) return null;
    return { email: parsed.email };
  } catch {
    return null;
  }
}

export async function getAdminSession(): Promise<{ email: string } | null> {
  const store = await cookies();
  const token = store.get(ADMIN_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

export async function createAdminCookie(email: string): Promise<void> {
  const store = await cookies();
  const token = createSessionToken(email);
  store.set(ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
  });
}

export async function clearAdminCookie(): Promise<void> {
  const store = await cookies();
  store.set(ADMIN_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}
