import { createFileRoute } from "@tanstack/react-router";

// Same-origin proxy to Supabase: /sb/rest/v1/... → https://<project>.supabase.co/rest/v1/...
// Fans' browsers only ever talk to our own domain, so ISP-level blocks of *.supabase.co
// (as happened across Jio/Airtel/ACT in Feb 2026) don't break the site.
// Only the Supabase APIs the app uses are forwarded; this is not an open proxy.
const ALLOWED = /^(rest|auth|storage)\/v1(\/|$)/;

const DROP_REQUEST = [
  "host",
  "connection",
  "content-length",
  "accept-encoding",
  "cookie",
  "x-forwarded-host",
];
const DROP_RESPONSE = [
  "content-encoding",
  "content-length",
  "transfer-encoding",
  "connection",
  "set-cookie",
];

function upstreamBase(): string | undefined {
  const fromEnv =
    (typeof process !== "undefined"
      ? (process.env["VITE_SUPABASE_URL"] ?? process.env["SUPABASE_URL"])
      : undefined) ?? (import.meta.env["VITE_SUPABASE_URL"] as string | undefined);
  return fromEnv?.trim().replace(/\/+$/, "");
}

async function proxy({ request, params }: { request: Request; params: { _splat?: string } }) {
  const base = upstreamBase();
  const path = params._splat ?? "";
  if (!base) return new Response("Supabase URL not configured", { status: 503 });
  if (!ALLOWED.test(path)) return new Response("Not found", { status: 404 });

  const incoming = new URL(request.url);
  const target = `${base}/${path}${incoming.search}`;

  const headers = new Headers(request.headers);
  for (const h of DROP_REQUEST) headers.delete(h);

  const hasBody = request.method !== "GET" && request.method !== "HEAD";
  let res: Response;
  try {
    res = await fetch(target, {
      method: request.method,
      headers,
      body: hasBody ? await request.arrayBuffer() : null,
      redirect: "manual",
    });
  } catch (err) {
    console.error("Supabase proxy error", err);
    return new Response(
      JSON.stringify({ message: "Could not reach the database. Try again in a moment." }),
      {
        status: 502,
        headers: { "content-type": "application/json" },
      },
    );
  }

  const out = new Headers(res.headers);
  for (const h of DROP_RESPONSE) out.delete(h);
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers: out });
}

export const Route = createFileRoute("/sb/$")({
  server: {
    handlers: {
      GET: proxy,
      HEAD: proxy,
      POST: proxy,
      PUT: proxy,
      PATCH: proxy,
      DELETE: proxy,
      OPTIONS: proxy,
    },
  },
});
