/**
 * Options for the Supabase session cookies (server, browser and proxy clients use the same).
 * Secure on an https site so the session never travels over plain http; SameSite=Lax against cross-site request forgery.
 * Not HttpOnly: the Supabase browser client reads the session (account menu), as Supabase's own setup requires —
 * the cookie holds a short-lived token that Supabase verifies; database rules (RLS) decide what it can read.
 */
export const SECURE_COOKIES = (process.env.NEXT_PUBLIC_SITE_URL ?? "").startsWith("https://");
export const cookieOptions = { path: "/", sameSite: "lax" as const, secure: SECURE_COOKIES };
