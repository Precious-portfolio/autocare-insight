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

  let body: { token?: string; comment?: string; rating?: number | null };
  try { body = await req.json(); } catch { return json({ error: "invalid_request" }, 400); }

  const { token } = body;
  const comment = typeof body.comment === "string" ? body.comment.trim() : "";
  const rating = body.rating ?? null;

  if (typeof token !== "string" || token.length < 10 || token.length > 200)
    return json({ error: "invalid_link" }, 404);
  if (comment.length < 1 || comment.length > 2000)
    return json({ error: "comment_must_be_1_to_2000_characters" }, 400);
  if (rating !== null && (!Number.isInteger(rating) || rating < 1 || rating > 5))
    return json({ error: "rating_must_be_1_to_5" }, 400);

  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

  const { data: r, error } = await db
    .from("feedback_requests")
    .select("id,status,expires_at,organisation_id,branch_id,customer_id,job_id")
    .eq("token_hash", await sha256(token))
    .maybeSingle();

  if (error) return json({ error: "server_error" }, 500);
  if (!r) return json({ error: "invalid_link" }, 404);
  if (r.status === "submitted") return json({ error: "already_submitted" }, 409);
  if (r.status === "expired" || new Date(r.expires_at) < new Date()) {
    await db.from("workflow_events").insert({
      organisation_id: r.organisation_id, workflow_name: "submit-feedback",
      event_type: "expired_token_rejected", status: "failed",
      entity_type: "feedback_request", entity_id: r.id, error_message: "Token expired",
    });
    return json({ error: "link_expired" }, 410);
  }

  // UNIQUE(request_id) blocks duplicate submissions even under a race
  const { data: fb, error: insErr } = await db.from("feedback").insert({
    organisation_id: r.organisation_id, branch_id: r.branch_id, customer_id: r.customer_id,
    job_id: r.job_id, request_id: r.id, comment, rating,
  }).select("id").single();

  if (insErr) {
    if (insErr.code === "23505") return json({ error: "already_submitted" }, 409);
    await db.from("workflow_events").insert({
      organisation_id: r.organisation_id, workflow_name: "submit-feedback",
      event_type: "feedback_insert_failed", status: "failed",
      entity_type: "feedback_request", entity_id: r.id, error_message: insErr.message,
    });
    return json({ error: "server_error" }, 500);
  }

  await db.from("feedback_requests")
    .update({ status: "submitted", submitted_at: new Date().toISOString() }).eq("id", r.id);

  const idem = `feedback-${fb.id}`;
  await db.from("workflow_events").insert({
    organisation_id: r.organisation_id, workflow_name: "submit-feedback",
    event_type: "feedback_received", status: "succeeded",
    entity_type: "feedback", entity_id: fb.id, idempotency_key: idem,
  });

  // Trigger n8n. Failure must never lose the feedback.
  const url = Deno.env.get("N8N_FEEDBACK_WEBHOOK_URL");
  let err: string | null = null;
  if (!url) err = "N8N_FEEDBACK_WEBHOOK_URL not configured";
  else {
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-webhook-secret": Deno.env.get("N8N_WEBHOOK_SECRET") ?? "" },
        body: JSON.stringify({ feedback_id: fb.id, idempotency_key: idem }),
        signal: AbortSignal.timeout(10000),
      });
      if (!res.ok) err = `n8n responded ${res.status}`;
    } catch (e) { err = (e as Error).message; }
  }
  if (err) {
    await db.from("workflow_events").insert({
      organisation_id: r.organisation_id, workflow_name: "submit-feedback",
      event_type: "n8n_trigger_failed", status: "failed",
      entity_type: "feedback", entity_id: fb.id, idempotency_key: idem, error_message: err,
    });
  }

  return json({ ok: true });
});
