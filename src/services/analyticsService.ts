import { supabase } from "@/lib/supabaseClient";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Row = any;

export interface BranchStats {
  id: string; name: string; city: string;
  total: number; positive: number; negative: number; neutral: number;
  repeatCustomers: number; repeatComplaints: number;
}
export interface Analytics {
  branches: BranchStats[];
  trend: { day: string; positive: number; negative: number }[];
  severity: { name: string; value: number }[];
}

export async function getAnalytics(): Promise<Analytics> {
  const [f, b] = await Promise.all([
    supabase.from("feedback")
      .select("id, customer_id, branch_id, submitted_at, sentiment_analyses ( polarity, severity_band, is_valid, created_at )")
      .limit(2000),
    supabase.from("branches").select("id, name, city").order("name"),
  ]);
  if (f.error) throw new Error(f.error.message);
  if (b.error) throw new Error(b.error.message);

  const rows = ((f.data ?? []) as Row[]).map((r) => {
    const list: Row[] = (r.sentiment_analyses ?? []).filter((a: Row) => a.is_valid);
    list.sort((x, y) => +new Date(y.created_at) - +new Date(x.created_at));
    const a = list[0];
    return {
      customerId: r.customer_id as string, branchId: r.branch_id as string, at: r.submitted_at as string,
      polarity: (a?.polarity ?? null) as string | null, band: (a?.severity_band ?? null) as string | null,
    };
  });

  const negByCustomer = new Map<string, number>();
  for (const r of rows) {
    if (r.polarity === "negative") negByCustomer.set(r.customerId, (negByCustomer.get(r.customerId) ?? 0) + 1);
  }
  const isRepeat = (id: string) => (negByCustomer.get(id) ?? 0) >= 2;

  const branches: BranchStats[] = ((b.data ?? []) as Row[]).map((br) => {
    const mine = rows.filter((r) => r.branchId === br.id);
    const positive = mine.filter((r) => r.polarity === "positive").length;
    const neg = mine.filter((r) => r.polarity === "negative");
    const rep = neg.filter((r) => isRepeat(r.customerId));
    return {
      id: br.id, name: br.name, city: br.city ?? "",
      total: mine.length, positive, negative: neg.length, neutral: mine.length - positive - neg.length,
      repeatCustomers: new Set(rep.map((r) => r.customerId)).size, repeatComplaints: rep.length,
    };
  });

  const byDay = new Map<string, { positive: number; negative: number }>();
  for (const r of rows) {
    const key = r.at.slice(0, 10);
    const cur = byDay.get(key) ?? { positive: 0, negative: 0 };
    if (r.polarity === "positive") cur.positive += 1;
    if (r.polarity === "negative") cur.negative += 1;
    byDay.set(key, cur);
  }
  const trend = [...byDay.entries()].sort(([x], [y]) => x.localeCompare(y)).slice(-30).map(([k, v]) => ({
    day: new Date(k).toLocaleDateString("en-GB", { day: "2-digit", month: "short" }), ...v,
  }));

  const severity = ["mild", "moderate", "serious", "severe"].map((name) => ({
    name, value: rows.filter((r) => r.polarity === "negative" && r.band === name).length,
  }));

  return { branches, trend, severity };
}
