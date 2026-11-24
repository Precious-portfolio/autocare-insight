import { supabase } from "@/lib/supabaseClient";
import type {
  Branch, Customer, DashboardData, Feedback, FeedbackStatus,
  Sentiment, ServiceJob, Severity,
} from "@/types";

const SELECT = `
  id, customer_id, branch_id, job_id, rating, comment, queue, submitted_at,
  sentiment_analyses ( polarity, sentiment_score, severity_band, is_valid, created_at ),
  customers ( id, full_name, email ),
  branches ( id, name, city ),
  service_jobs ( id, job_reference, service_type, vehicle, completed_at )
`;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Row = any;

function latestAnalysis(r: Row) {
  const list = (r.sentiment_analyses ?? []).filter((a: Row) => a.is_valid);
  list.sort((a: Row, b: Row) => +new Date(b.created_at) - +new Date(a.created_at));
  return list[0] as Row | undefined;
}

function toFeedback(r: Row): Feedback {
  const a = latestAnalysis(r);
  const sentiment: Sentiment =
    a?.polarity === "positive" ? "positive" : a?.polarity === "negative" ? "negative" : "neutral";
  const band = a?.severity_band;
  const severity: Severity = !a ? "uncertain"
    : band === "none" || !band ? "mild" : (band as Severity);
  return {
    id: r.id,
    customerId: r.customer_id,
    branchId: r.branch_id,
    serviceJobId: r.job_id,
    rating: r.rating ?? 0,
    text: r.comment,
    sentiment,
    sentimentScore: a?.sentiment_score ?? 50,
    severity,
    status: r.queue as FeedbackStatus,
    source: "Feedback form",
    createdAt: r.submitted_at,
  };
}

function toDetails(r: Row) {
  const customer: Customer = {
    id: r.customer_id,
    name: r.customers?.full_name ?? "Restricted",
    email: r.customers?.email ?? "",
    vehicle: r.service_jobs?.vehicle ?? "",
    branchId: r.branch_id,
  };
  const branch: Branch = {
    id: r.branch_id,
    name: r.branches?.name ?? "Unknown",
    city: r.branches?.city ?? "",
    feedbackCount: 0, averageScore: 0, positiveRate: 0,
  };
  const job: ServiceJob = {
    id: r.job_id,
    reference: r.service_jobs?.job_reference ?? "",
    customerId: r.customer_id,
    branchId: r.branch_id,
    service: r.service_jobs?.service_type ?? "",
    completedAt: r.service_jobs?.completed_at ?? "",
  };
  return { ...toFeedback(r), customer, branch, job };
}

async function fetchRows(status?: FeedbackStatus, branchId = "all", limit = 500): Promise<Row[]> {
  let q = supabase.from("feedback").select(SELECT)
    .not("queue", "is", null)
    .order("submitted_at", { ascending: false })
    .limit(limit);
  if (status) q = q.eq("queue", status);
  if (branchId !== "all") q = q.eq("branch_id", branchId);
  const { data, error } = await q;
  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function listFeedback(status?: FeedbackStatus): Promise<Feedback[]> {
  return (await fetchRows(status)).map(toFeedback);
}

export async function listFeedbackDetails(status?: FeedbackStatus, branchId = "all") {
  return (await fetchRows(status, branchId)).map(toDetails);
}

export async function listRecentFeedback(limit = 5, branchId = "all") {
  return (await fetchRows(undefined, branchId, limit)).map(toDetails);
}

const avg = (n: number[]) => (n.length ? n.reduce((s, x) => s + x, 0) / n.length : 0);

export async function getDashboardData(branchId = "all"): Promise<DashboardData> {
  let fq = supabase.from("feedback")
    .select("id, branch_id, queue, submitted_at, sentiment_analyses ( polarity, sentiment_score, severity_score, is_valid, created_at )")
    .limit(1000);
  if (branchId !== "all") fq = fq.eq("branch_id", branchId);

  let aq = supabase.from("manager_alerts").select("id", { count: "exact", head: true }).eq("status", "open");
  if (branchId !== "all") aq = aq.eq("branch_id", branchId);

  let hq = supabase.from("human_reviews").select("id, feedback!inner(branch_id)", { count: "exact", head: true }).eq("status", "pending");
  if (branchId !== "all") hq = hq.eq("feedback.branch_id", branchId);

  const [fRes, aRes, hRes, bRes] = await Promise.all([
    fq, aq, hq, supabase.from("branches").select("id, name, city"),
  ]);
  for (const r of [fRes, aRes, hRes, bRes]) if (r.error) throw new Error(r.error.message);

  const rows: Row[] = fRes.data ?? [];
  const analysed = rows.map((r) => ({ r, a: latestAnalysis(r) }));
  const positive = analysed.filter((x) => x.a?.polarity === "positive").length;
  const negative = analysed.filter((x) => x.a?.polarity === "negative").length;
  const neutral = analysed.length - positive - negative;
  const scores = analysed.filter((x) => x.a).map((x) => x.a.sentiment_score as number);
  const sev = analysed.filter((x) => x.a?.polarity === "negative").map((x) => x.a.severity_score as number);
  const count = (q: string) => rows.filter((r) => r.queue === q).length;

  const byDay = new Map<string, number[]>();
  for (const { r, a } of analysed) {
    const day = new Date(r.submitted_at).toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
    byDay.set(day, [...(byDay.get(day) ?? []), a?.sentiment_score ?? 50]);
  }
  const trend = [...byDay.entries()].slice(-14).reverse().map(([day, s]) => ({
    day, feedback: s.length, score: Math.round(avg(s)),
  }));

  const branches: Branch[] = (bRes.data ?? [])
    .filter((b: Row) => branchId === "all" || b.id === branchId)
    .map((b: Row) => {
      const mine = analysed.filter((x) => x.r.branch_id === b.id);
      const pos = mine.filter((x) => x.a?.polarity === "positive").length;
      return {
        id: b.id, name: b.name, city: b.city ?? "",
        feedbackCount: mine.length,
        averageScore: Number((avg(mine.filter((x) => x.a).map((x) => x.a.sentiment_score)) / 20).toFixed(1)),
        positiveRate: mine.length ? Math.round((pos / mine.length) * 100) : 0,
      };
    });

  return {
    totalFeedback: rows.length,
    positive, negative,
    averageSentiment: Math.round(avg(scores)),
    averageSeverity: Number((avg(sev) / 20).toFixed(1)),
    openAlerts: aRes.count ?? 0,
    pendingReviews: hRes.count ?? 0,
    readyToPost: count("ready_to_post"),
    trend,
    sentimentDistribution: [
      { name: "Positive", value: positive },
      { name: "Neutral", value: neutral },
      { name: "Negative", value: negative },
    ],
    branches,
    statusOverview: [
      { name: "Ready to post", value: count("ready_to_post"), status: "ready_to_post" },
      { name: "Private", value: count("private"), status: "private" },
      { name: "Escalated", value: count("escalated"), status: "escalated" },
      { name: "Human review", value: count("human_review"), status: "human_review" },
    ],
  };
}
