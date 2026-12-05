import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });

async function sha256(s: string) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);

  let body: { token?: string };
  try { body = await req.json(); } catch { return json({ error: "invalid_request" }, 400); }
  const token = body.token;
  if (typeof token !== "string" || token.length < 10 || token.length > 200)
    return json({ error: "invalid_link" }, 404);

  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data: r, error } = await db
    .from("feedback_requests")
    .select("id,status,expires_at,service_jobs(job_reference,service_type),branches(name)")
    .eq("token_hash", await sha256(token))
    .maybeSingle();

  if (error) return json({ error: "server_error" }, 500);
  if (!r) return json({ error: "invalid_link" }, 404);
  if (r.status === "submitted") return json({ error: "already_submitted" }, 409);
  if (r.status === "expired" || new Date(r.expires_at) < new Date())
    return json({ error: "link_expired" }, 410);

  // deno-lint-ignore no-explicit-any
  const job = r.service_jobs as any, branch = r.branches as any;
  return json({
    job_reference: job?.job_reference,
    service_type: job?.service_type,
    branch_name: branch?.name,
  });
});
