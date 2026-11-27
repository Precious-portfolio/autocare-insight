import { supabase } from "@/lib/supabaseClient";

export async function listDrafts() {
  const { data, error } = await supabase
    .from("response_drafts")
    .select("id, feedback_id, draft_text, status")
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) throw new Error(error.message);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (data ?? []).map((d: any) => ({
    id: d.id as string,
    feedbackId: d.feedback_id as string,
    text: d.draft_text as string,
    status: d.status as string,
  }));
}
