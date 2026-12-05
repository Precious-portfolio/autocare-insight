import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });

const POLARITIES = ["positive", "neutral", "negative"];
const BANDS = ["none", "mild", "moderate", "serious", "severe"];

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);

  const auth = req.headers.get("Authorization") ?? "";
  if (!auth) return json({ error: "not_signed_in" }, 401);

  let b: { feedback_id?: string; polarity?: string; severity_band?: string; severity_score?: number; note?: string };
  try { b = await req.json(); } catch { return json({ error: "invalid_request" }, 400); }

  const note = (b.note ?? "").trim();
  const score = b.severity_score;
  if (typeof b.feedback_id !== "string") return json({ error: "feedback_id_required" }, 400);
  if (!POLARITIES.includes(b.polarity ?? "")) return json({ error: "invalid_polarity" }, 400);
  if (!BANDS.includes(b.severity_band ?? "")) return json({ error: "invalid_severity_band" }, 400);
  if (typeof score !== "number" || !Number.isInteger(score) || score < 0 || score > 100)
    return json({ error: "invalid_severity_score" }, 400);
  if (note.length > 1000) return json({ error: "note_too_long" }, 400);
  if (b.polarity === "negative" && b.severity_band === "none") return json({ error: "negative_needs_severity" }, 400);
  if (b.polarity !== "negative" && b.severity_band !== "none") return json({ error: "only_negative_has_severity" }, 400);

  const url = Deno.env.get("SUPABASE_URL")!;
  const userDb = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: auth } },
  });
  const { data: u } = await userDb.auth.getUser();
  if (!u.user) return json({ error: "not_signed_in" }, 401);

  // RLS decides whether this user may see the review at all
  const { data: review } = await userDb
    .from("human_reviews").select("id, status, organisation_id")
    .eq("feedback_id", b.feedback_id).maybeSingle();
  if (!review) return json({ error: "not_found_or_forbidden" }, 404);
  if (review.status === "completed") return json({ error: "already_decided" }, 409);

  const db = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const now = new Date().toISOString();

  const { data: claimed, error: e1 } = await db.from("human_reviews").update({
    status: "completed", reviewer_id: u.user.id, final_polarity: b.polarity,
    final_severity_band: b.severity_band, final_severity_score: score,
    note: note || null, decided_at: now,
  }).eq("id", review.id).eq("status", "pending").select("id");
  if (e1) return json({ error: "server_error" }, 500);
  if (!claimed || claimed.length === 0) return json({ error: "already_decided" }, 409);

  const queue = b.polarity === "positive" ? "ready_to_post" : "private";
  const priority = b.severity_band === "severe" ? "urgent" : b.severity_band === "serious" ? "high" : "normal";

  const { error: e2 } = await db.from("feedback")
    .update({ queue, processing_status: "routed", priority }).eq("id", b.feedback_id);
  if (e2) {
    // undo the claim so a human can try again
    await db.from("human_reviews").update({
      status: "pending", reviewer_id: null, final_polarity: null, final_severity_band: null,
      final_severity_score: null, note: null, decided_at: null,
    }).eq("id", review.id);
    await db.from("workflow_events").insert({
      organisation_id: review.organisation_id, workflow_name: "submit-human-review",
      event_type: "human_review_failed", status: "failed", entity_type: "feedback",
      entity_id: b.feedback_id, error_message: e2.message,
    });
    return json({ error: "server_error" }, 500);
  }

  await db.from("audit_logs").insert({
    organisation_id: review.organisation_id, user_id: u.user.id, action: "human_review_submitted",
    entity_type: "feedback", entity_id: b.feedback_id,
    after_data: { polarity: b.polarity, severity_band: b.severity_band, severity_score: score, queue, note: note || null },
  });
  await db.from("workflow_events").insert({
    organisation_id: review.organisation_id, workflow_name: "submit-human-review",
    event_type: "human_review_completed", status: "succeeded", entity_type: "feedback",
    entity_id: b.feedback_id, idempotency_key: `human-review-${review.id}`,
  });

  return json({ ok: true, queue });
});
