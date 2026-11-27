import { supabase } from "@/lib/supabaseClient";
import type { Branch } from "@/types";

export async function listBranches(): Promise<Branch[]> {
  const [b, f] = await Promise.all([
    supabase.from("branches").select("id, name, city").order("name"),
    supabase
      .from("feedback")
      .select("branch_id, sentiment_analyses ( polarity, sentiment_score, is_valid, created_at )")
      .limit(2000),
  ]);
  if (b.error) throw new Error(b.error.message);
  if (f.error) throw new Error(f.error.message);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const rows = (f.data ?? []).map((r: any) => {
    const valid = (r.sentiment_analyses ?? []).filter((a: any) => a.is_valid);
    valid.sort((x: any, y: any) => +new Date(y.created_at) - +new Date(x.created_at));
    return { branchId: r.branch_id as string, a: valid[0] };
  });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (b.data ?? []).map((br: any) => {
    const mine = rows.filter((r) => r.branchId === br.id);
    const scored = mine.filter((r) => r.a);
    const pos = scored.filter((r) => r.a.polarity === "positive").length;
    const avg = scored.length
      ? scored.reduce((s, r) => s + r.a.sentiment_score, 0) / scored.length
      : 0;
    return {
      id: br.id,
      name: br.name,
      city: br.city ?? "",
      feedbackCount: mine.length,
      averageScore: Number((avg / 20).toFixed(1)),
      positiveRate: mine.length ? Math.round((pos / mine.length) * 100) : 0,
    };
  });
}
