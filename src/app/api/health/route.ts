/** Liveness check for the host or an uptime monitor: touches no database and no files. */
export function GET() {
  return new Response("ok", { headers: { "Cache-Control": "no-store" } });
}
