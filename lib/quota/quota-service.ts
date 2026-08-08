import { NextRequest } from "next/server";
import { QUOTA_DEFAULTS, type QuotaInfo } from "@/lib/types";

const CLIENT_COOKIE_NAME = "aigc_client_id";
const QUOTA_COOKIE_NAME = "aigc_quota";
const PREMIUM_COOKIE_NAME = "aigc_premium";

interface QuotaState {
  date: string;
  detections: number;
  rewrites: number;
}

interface QuotaCookieUpdate {
  name: string;
  value: string;
  options: {
    httpOnly: boolean;
    secure: boolean;
    sameSite: "lax";
    maxAge: number;
    path: string;
  };
}

function getToday(): string {
  return new Date().toISOString().slice(0, 10);
}

function generateClientId(): string {
  return crypto.randomUUID();
}

function getOrCreateClientId(req: NextRequest): { id: string; cookie?: QuotaCookieUpdate } {
  const existing = req.cookies.get(CLIENT_COOKIE_NAME)?.value;
  if (existing) return { id: existing };

  const newId = generateClientId();
  return {
    id: newId,
    cookie: {
      name: CLIENT_COOKIE_NAME,
      value: newId,
      options: {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 365 * 24 * 60 * 60,
        path: "/",
      },
    },
  };
}

function readQuotaState(req: NextRequest): QuotaState {
  const today = getToday();
  const raw = req.cookies.get(QUOTA_COOKIE_NAME)?.value;
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as QuotaState;
      if (parsed.date === today) return parsed;
    } catch {
      // invalid cookie, reset
    }
  }
  return { date: today, detections: 0, rewrites: 0 };
}

function isPremium(req: NextRequest): boolean {
  return req.cookies.get(PREMIUM_COOKIE_NAME)?.value === "true";
}

function makeQuotaCookie(state: QuotaState): QuotaCookieUpdate {
  return {
    name: QUOTA_COOKIE_NAME,
    value: JSON.stringify(state),
    options: {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 24 * 60 * 60,
      path: "/",
    },
  };
}

export function getQuotaInfo(req: NextRequest): QuotaInfo {
  const state = readQuotaState(req);
  const premium = isPremium(req);
  const maxD = premium ? QUOTA_DEFAULTS.PREMIUM_DAILY_DETECTIONS : QUOTA_DEFAULTS.FREE_DAILY_DETECTIONS;
  const maxR = premium ? QUOTA_DEFAULTS.PREMIUM_DAILY_REWRITES : QUOTA_DEFAULTS.FREE_DAILY_REWRITES;

  return {
    dailyMaxDetections: maxD,
    todayUsedDetections: state.detections,
    dailyMaxRewrites: maxR,
    todayUsedRewrites: state.rewrites,
    remainingDetections: Math.max(0, maxD - state.detections),
    remainingRewrites: Math.max(0, maxR - state.rewrites),
    isPremium: premium,
  };
}

export function consumeDetection(req: NextRequest): { success: boolean; cookies: QuotaCookieUpdate[] } {
  const { id, cookie: clientCookie } = getOrCreateClientId(req);
  const state = readQuotaState(req);
  const premium = isPremium(req);
  const max = premium ? QUOTA_DEFAULTS.PREMIUM_DAILY_DETECTIONS : QUOTA_DEFAULTS.FREE_DAILY_DETECTIONS;

  const cookies: QuotaCookieUpdate[] = [];
  if (clientCookie) cookies.push(clientCookie);

  if (state.detections >= max) return { success: false, cookies };

  state.detections++;
  cookies.push(makeQuotaCookie(state));
  return { success: true, cookies };
}

export function consumeRewrite(req: NextRequest): { success: boolean; cookies: QuotaCookieUpdate[] } {
  const { id, cookie: clientCookie } = getOrCreateClientId(req);
  const state = readQuotaState(req);
  const premium = isPremium(req);
  const max = premium ? QUOTA_DEFAULTS.PREMIUM_DAILY_REWRITES : QUOTA_DEFAULTS.FREE_DAILY_REWRITES;

  const cookies: QuotaCookieUpdate[] = [];
  if (clientCookie) cookies.push(clientCookie);

  if (state.rewrites >= max) return { success: false, cookies };

  state.rewrites++;
  cookies.push(makeQuotaCookie(state));
  return { success: true, cookies };
}

export function releaseDetection(req: NextRequest): QuotaCookieUpdate | null {
  const state = readQuotaState(req);
  if (state.detections > 0) {
    state.detections--;
    return makeQuotaCookie(state);
  }
  return null;
}

export function releaseRewrite(req: NextRequest): QuotaCookieUpdate | null {
  const state = readQuotaState(req);
  if (state.rewrites > 0) {
    state.rewrites--;
    return makeQuotaCookie(state);
  }
  return null;
}

export type { QuotaCookieUpdate };
export { CLIENT_COOKIE_NAME, QUOTA_COOKIE_NAME, PREMIUM_COOKIE_NAME };
