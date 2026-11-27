import { supabase } from "@/lib/supabaseClient";
import type { Customer } from "@/types";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Row = any;
const one = (x: Row) => (Array.isArray(x) ? x[0] : x) ?? null;

export interface CustomerSummary extends Customer {
  branchName: string;
  jobs: string[];
  feedbackCount: number;
  negativeCount: number;
  unresolved: number;
  lastFeedback: string | null;
  history: { id: string; text: string; polarity: string; severityBand: string; date: string; resolution: string; jobReference: string }[];
}

export async function listCustomers(): Promise<CustomerSummary[]> {
  const [c, f, b] = await Promise.all([
    supabase.from("customers").select("id, full_name, email, service_jobs ( vehicle, branch_id, job_reference, created_at )"),
    supabase.from("feedback")
      .select("id, customer_id, comment, submitted_at, resolution_status, service_jobs ( job_reference ), sentiment_analyses ( polarity, severity_band, is_valid, created_at )")
      .order("submitted_at", { ascending: false }).limit(2000),
    supabase.from("branches").select("id, name"),
  ]);
  for (const r of [c, f, b]) if (r.error) throw new Error(r.error.message);

  const branchName = new Map<string, string>((b.data ?? []).map((x: Row) => [x.id, x.name]));
  const byCustomer = new Map<string, CustomerSummary["history"]>();
  for (const r of (f.data ?? []) as Row[]) {
    const list: Row[] = (r.sentiment_analyses ?? []).filter((a: Row) => a.is_valid);
    list.sort((x, y) => +new Date(y.created_at) - +new Date(x.created_at));
    const a = list[0];
    const entry = {
      id: r.id as string, text: r.comment as string, polarity: (a?.polarity ?? "unknown") as string,
      severityBand: (a?.severity_band ?? "none") as string, date: r.submitted_at as string,
      resolution: r.resolution_status as string, jobReference: (one(r.service_jobs)?.job_reference ?? "") as string,
    };
    byCustomer.set(r.customer_id, [...(byCustomer.get(r.customer_id) ?? []), entry]);
  }

  const out: CustomerSummary[] = ((c.data ?? []) as Row[]).map((cu) => {
    const jobs: Row[] = [...(cu.service_jobs ?? [])];
    jobs.sort((x, y) => +new Date(y.created_at) - +new Date(x.created_at));
    const history = byCustomer.get(cu.id) ?? [];
    const negatives = history.filter((h) => h.polarity === "negative");
    return {
      id: cu.id,
      name: cu.full_name,
      email: cu.email ?? "",
      vehicle: jobs[0]?.vehicle ?? "",
      branchId: jobs[0]?.branch_id ?? "",
      branchName: branchName.get(jobs[0]?.branch_id) ?? "",
      jobs: jobs.map((j) => j.job_reference),
      feedbackCount: history.length,
      negativeCount: negatives.length,
      unresolved: negatives.filter((h) => h.resolution !== "resolved").length,
      lastFeedback: history[0]?.date ?? null,
      history,
    };
  });
  out.sort((x, y) => y.negativeCount - x.negativeCount || x.name.localeCompare(y.name));
  return out;
}
