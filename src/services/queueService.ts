import { supabase } from "@/lib/supabaseClient";

export interface QueueItem {
  id: string;
  customerId: string;
  customerName: string;
  branchName: string;
  jobReference: string;
  text: string;
  rating: number;
  submittedAt: string;
  queue: string;
  priority: string;
  escalationReason: string | null;
  publishStatus: string;
  publishNote: string | null;
  resolutionStatus: string;
  polarity: string;
  sentimentScore: number | null;
  severityBand: string;
  severityScore: number | null;
  confidence: number | null;
  themes: string[];
  mainPoint: string | null;
  draft: { id: string; text: string; status: string } | null;
  history: { feedbackId: string; date: string; severityBand: string; resolved: boolean }[];
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Row = any;
const one = (x: Row) => (Array.isArray(x) ? x[0] : x) ?? null;

const SELECT = `
  id, customer_id, branch_id, rating, comment, queue, priority, escalation_reason,
  publish_status, publish_note, resolution_status, submitted_at,
  sentiment_analyses ( polarity, sentiment_score, severity_score, severity_band, confidence, themes, main_point, is_valid, created_at ),
  response_drafts ( id, draft_text, status, created_at ),
  customers ( full_name ),
  branches ( name ),
  service_jobs ( job_reference )
`;

function latestValid(r: Row): Row | undefined {
  const list = (r.sentiment_analyses ?? []).filter((a: Row) => a.is_valid);
  list.sort((a: Row, b: Row) => +new Date(b.created_at) - +new Date(a.created_at));
  return list[0];
}

export async function listQueue(kind: "positive" | "negative", branchId = "all"): Promise<QueueItem[]> {
  let q = supabase.from("feedback").select(SELECT)
    .in("queue", kind === "positive" ? ["ready_to_post"] : ["private", "escalated"])
    .order("submitted_at", { ascending: false })
    .limit(200);
  if (branchId !== "all" && UUID.test(branchId)) q = q.eq("branch_id", branchId);
  const { data, error } = await q;
  if (error) throw new Error(error.message);
  const rows: Row[] = data ?? [];

  let hist: Row[] = [];
  if (kind === "negative" && rows.length > 0) {
    const ids = [...new Set(rows.map((r) => r.customer_id))];
    const h = await supabase.from("customer_negative_history")
      .select("feedback_id, customer_id, submitted_at, severity_band, resolution_status")
      .in("customer_id", ids);
    if (h.error) throw new Error(h.error.message);
    hist = h.data ?? [];
  }

  const items: QueueItem[] = rows.map((r) => {
    const a = latestValid(r);
    const drafts: Row[] = Array.isArray(r.response_drafts) ? [...r.response_drafts] : r.response_drafts ? [r.response_drafts] : [];
    drafts.sort((x, y) => +new Date(y.created_at) - +new Date(x.created_at));
    const d = drafts[0];
    return {
      id: r.id,
      customerId: r.customer_id,
      customerName: one(r.customers)?.full_name ?? "Restricted",
      branchName: one(r.branches)?.name ?? "Unknown",
      jobReference: one(r.service_jobs)?.job_reference ?? "",
      text: r.comment,
      rating: r.rating ?? 0,
      submittedAt: r.submitted_at,
      queue: r.queue,
      priority: r.priority,
      escalationReason: r.escalation_reason ?? null,
      publishStatus: r.publish_status,
      publishNote: r.publish_note ?? null,
      resolutionStatus: r.resolution_status,
      polarity: a?.polarity ?? "unknown",
      sentimentScore: a?.sentiment_score ?? null,
      severityBand: a?.severity_band ?? (a ? "none" : "uncertain"),
      severityScore: a?.severity_score ?? null,
      confidence: a?.confidence ?? null,
      themes: Array.isArray(a?.themes) ? a.themes : [],
      mainPoint: a?.main_point ?? null,
      draft: d ? { id: d.id, text: d.draft_text, status: d.status } : null,
      history: hist
        .filter((h) => h.customer_id === r.customer_id && h.feedback_id !== r.id)
        .map((h) => ({
          feedbackId: h.feedback_id, date: h.submitted_at,
          severityBand: h.severity_band ?? "mild", resolved: h.resolution_status === "resolved",
        }))
        .sort((x, y) => +new Date(y.date) - +new Date(x.date)),
    };
  });

  if (kind === "negative") {
    const rank: Record<string, number> = { urgent: 0, high: 1, normal: 2 };
    items.sort((x, y) =>
      (rank[x.priority] ?? 3) - (rank[y.priority] ?? 3) || +new Date(y.submittedAt) - +new Date(x.submittedAt));
  }
  return items;
}
