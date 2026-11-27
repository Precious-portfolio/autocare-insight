import { supabase } from "@/lib/supabaseClient";

export async function currentUserId(): Promise<string> {
  const { data } = await supabase.auth.getUser();
  if (!data.user) throw new Error("You are signed out. Please sign in again.");
  return data.user.id;
}

// RLS silently updates 0 rows when not allowed, so we check the result.
async function mustUpdate(table: string, id: string, values: Record<string, unknown>): Promise<void> {
  const { data, error } = await supabase.from(table).update(values).eq("id", id).select("id");
  if (error) throw new Error(error.message);
  if (!data || data.length === 0) {
    throw new Error("You do not have permission to do this, or the item no longer exists.");
  }
}

const nowIso = () => new Date().toISOString();

export async function markReviewed(feedbackId: string) {
  const uid = await currentUserId();
  await mustUpdate("feedback", feedbackId, { publish_status: "reviewed", reviewed_by: uid, reviewed_at: nowIso() });
}

export async function markPublishedManually(feedbackId: string, note?: string) {
  const uid = await currentUserId();
  await mustUpdate("feedback", feedbackId, {
    publish_status: "published_manually", publish_note: note ?? null, reviewed_by: uid, reviewed_at: nowIso(),
  });
}

export async function resolveComplaint(feedbackId: string) {
  const uid = await currentUserId();
  await mustUpdate("feedback", feedbackId, {
    resolution_status: "resolved", resolved_at: nowIso(), reviewed_by: uid, reviewed_at: nowIso(),
  });
}

export async function saveDraft(id: string, text: string) {
  const uid = await currentUserId();
  await mustUpdate("response_drafts", id, { draft_text: text, status: "edited", edited_by: uid });
}

export async function approveDraft(id: string) {
  const uid = await currentUserId();
  await mustUpdate("response_drafts", id, { status: "approved", approved_by: uid });
}

export async function markDraftSent(id: string) {
  await mustUpdate("response_drafts", id, { status: "sent_manually", sent_manually_at: nowIso() });
}

export async function acknowledgeAlert(id: string) {
  const uid = await currentUserId();
  await mustUpdate("manager_alerts", id, { status: "acknowledged", acknowledged_by: uid, acknowledged_at: nowIso() });
}

export async function resolveAlert(id: string, note: string) {
  const uid = await currentUserId();
  await mustUpdate("manager_alerts", id, {
    status: "resolved", resolved_by: uid, resolved_at: nowIso(), resolution_note: note,
  });
}
