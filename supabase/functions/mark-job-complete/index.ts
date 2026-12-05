import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);

  let body: { job_id?: string };
  try { body = await req.json(); } catch { return json({ error: "invalid_request" }, 400); }
  if (typeof body.job_id !== "string") return json({ error: "job_id_required" }, 400);

  const url = Deno.env.get("SUPABASE_URL")!;
  // User-scoped client: RLS decides whether this user can see the job
  const userDb = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
  });
  const { data: job } = await userDb
    .from("service_jobs").select("id,organisation_id,status").eq("id", body.job_id).maybeSingle();
  if (!job) return json({ error: "not_found_or_forbidden" }, 404);

  const db = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const idem = `job-complete-${job.id}`;

  if (job.status === "completed" || job.status === "cancelled") {
    await db.from("workflow_events").insert({
      organisation_id: job.organisation_id, workflow_name: "mark-job-complete",
      event_type: "job_completion", status: "skipped_duplicate",
      entity_type: "service_job", entity_id: job.id, idempotency_key: idem,
    });
    return json({ ok: true, already: job.status });
  }

  const { error: upErr } = await db.from("service_jobs")
    .update({ status: "completed", completed_at: new Date().toISOString() }).eq("id", job.id);
  if (upErr) return json({ error: "server_error" }, 500);

  await db.from("workflow_events").insert({
    organisation_id: job.organisation_id, workflow_name: "mark-job-complete",
    event_type: "job_completed", status: "succeeded",
    entity_type: "service_job", entity_id: job.id, idempotency_key: idem,
  });

  const hook = Deno.env.get("N8N_JOB_WEBHOOK_URL");
  let err: string | null = null;
  if (!hook) err = "N8N_JOB_WEBHOOK_URL not configured";
  else {
    try {
      const res = await fetch(hook, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-webhook-secret": Deno.env.get("N8N_WEBHOOK_SECRET") ?? "" },
        body: JSON.stringify({ job_id: job.id, idempotency_key: idem }),
        signal: AbortSignal.timeout(10000),
      });
      if (!res.ok) err = `n8n responded ${res.status}`;
    } catch (e) { err = (e as Error).message; }
  }
  if (err) {
    await db.from("workflow_events").insert({
      organisation_id: job.organisation_id, workflow_name: "mark-job-complete",
      event_type: "n8n_trigger_failed", status: "failed",
      entity_type: "service_job", entity_id: job.id, idempotency_key: idem, error_message: err,
    });
  }
  return json({ ok: true, workflow_triggered: !err });
});
