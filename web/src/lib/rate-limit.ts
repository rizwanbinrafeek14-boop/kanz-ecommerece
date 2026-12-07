import "server-only";
import { headers } from "next/headers";

/**
 * Small in-memory rate limiter (sliding window) for login, sign-up, RFQ and agent endpoints.
 * Why in the app: sign-in runs on this server, so Supabase sees every attempt as coming from the server's own address and
 * its per-address limits cannot tell visitors apart. Counts live in this Node process (one process on Hostinger) and reset on
 * a restart — enough to stop password guessing and form flooding; Supabase's own limits still apply on top.
 */
const hits = new Map<string, number[]>();
let sweep = 0;

/** Visitor address as seen by the server (first entry of X-Forwarded-For behind Hostinger's proxy). */
export async function clientIp(h?: Headers): Promise<string> {
  const hd = h ?? (await headers());
  return (hd.get("x-forwarded-for")?.split(",")[0] ?? hd.get("x-real-ip") ?? "unknown").trim().slice(0, 64) || "unknown";
}

function recent(key: string, windowMs: number, now: number) {
  const list = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (list.length) hits.set(key, list); else hits.delete(key);
  if (++sweep % 500 === 0) for (const [k, v] of hits) if (!v.some((t) => now - t < 3_600_000)) hits.delete(k);   // drop stale keys now and then
  return list;
}

/** True while `key` has reached `limit` events within `windowMs`. Does not record anything. */
export function isLimited(key: string, limit: number, windowMs: number, now = Date.now()) { return recent(key, windowMs, now).length >= limit; }
/** Records one event for `key`. */
export function hit(key: string, now = Date.now()) { const l = hits.get(key) ?? []; l.push(now); hits.set(key, l.slice(-500)); }
/** Forget `key` (e.g. after a successful sign-in). */
export function clear(key: string) { hits.delete(key); }
/** Records an event and says whether it is over the limit (for simple "N per window" counters). */
export function take(key: string, limit: number, windowMs: number, now = Date.now()) { if (isLimited(key, limit, windowMs, now)) return false; hit(key, now); return true; }

const FIFTEEN_MIN = 15 * 60_000;
/** Sign-in guard: at most 5 failed attempts per email per address, 20 per address, in 15 minutes. */
export async function loginGuard(scope: "customer" | "admin", email: string) {
  const ip = await clientIp(); const k1 = `login:${scope}:${ip}:${email.toLowerCase()}`, k2 = `login:${scope}:${ip}`;
  return {
    blocked: isLimited(k1, 5, FIFTEEN_MIN) || isLimited(k2, 20, FIFTEEN_MIN),
    failed: () => { hit(k1); hit(k2); },
    succeeded: () => clear(k1),
  };
}
export const LOGIN_BLOCKED = "Too many sign-in attempts. Please wait 15 minutes and try again, or reset your password.";
