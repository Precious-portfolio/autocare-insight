import { supabase } from "@/lib/supabaseClient";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Row = any;
const one = (x: Row) => (Array.isArray(x) ? x[0] : x) ?? null;

export interface ReviewItem {
  id: string;
  feedbackId: string;
  reason: string;
  status: string;
  assignedTo: string;
  branchName: string;
  customerName: string;
  text: string;
  rating: number;
  submittedAt: string;
  analysis: null | {
    valid: boolean;
    error: string | null;
    polarity: string | null;
    sentiment: number | null;
    severity: number | null;
    band: string | null;
    confidence: number | null;
    themes: string[];
    mainPoint: string | null;
  };
  feedback?: { text: string };
  customer?: { name: string };
}

export async function listHumanReviews(): Promise<ReviewItem[]> {
  const { data, error } = await supabase
    .from("human_reviews")
    .select(`id, feedback_id, reason, status, created_at,
      feedback ( id, comment, rating, submitted_at, customers ( full_name ), branches ( name ),
        sentiment_analyses ( polarity, sentiment_score, severity_score, severity_band, confidence, themes, main_point, is_valid, validation_error, created_at ) )`)
    .eq("status", "pending")
    .order("created_at", { ascending: true })
    .limit(100);
  if (error) throw new Error(error.message);

  return (data ?? []).map((r: Row) => {
    const fb = one(r.feedback) ?? {};
    const list: Row[] = [...(fb.sentiment_analyses ?? [])];
    list.sort((x, y) => +new Date(y.created_at) - +new Date(x.created_at));
    const a = list[0];
    const customerName = one(fb.customers)?.full_name ?? "Restricted";
    return {
      id: r.id,
      feedbackId: r.feedback_id,
      reason: r.reason,
      status: r.status,
      assignedTo: "Unassigned",
      branchName: one(fb.branches)?.name ?? "Unknown",
      customerName,
      text: fb.comment ?? "",
      rating: fb.rating ?? 0,
      submittedAt: fb.submitted_at ?? r.created_at,
      analysis: a ? {
        valid: a.is_valid !== false,
        error: a.validation_error ?? null,
        polarity: a.polarity ?? null,
        sentiment: a.sentiment_score ?? null,
        severity: a.severity_score ?? null,
        band: a.severity_band ?? null,
        confidence: a.confidence ?? null,
        themes: Array.isArray(a.themes) ? a.themes : [],
        mainPoint: a.main_point ?? null,
      } : null,
      feedback: { text: fb.comment ?? "" },
      customer: { name: customerName },
    };
  });
}

export interface ReviewDecision {
  feedbackId: string;
  polarity: "positive" | "neutral" | "negative";
  severityBand: "none" | "mild" | "moderate" | "serious" | "severe";
  severityScore: number;
  note: string;
}

export async function submitReview(d: ReviewDecision) {
  const { data, error } = await supabase.functions.invoke("submit-human-review", {
    body: {
      feedback_id: d.feedbackId, polarity: d.polarity, severity_band: d.severityBand,
      severity_score: d.severityScore, note: d.note,
    },
  });
  if (error) {
    let msg = "Could not submit the decision. Please try again.";
    try {
      const body = await (error as { context?: Response }).context?.json();
      if (body?.error === "already_decided") msg = "This review has already been decided.";
      else if (body?.error === "not_found_or_forbidden") msg = "You do not have access to this review.";
      else if (body?.error) msg = `Not accepted: ${String(body.error).replaceAll("_", " ")}.`;
    } catch { /* keep default */ }
    throw new Error(msg);
  }
  return data;
}
