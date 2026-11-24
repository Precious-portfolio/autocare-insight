import { supabase } from "@/lib/supabaseClient";

export async function getNavCounts() {
  const [a, h, s] = await Promise.all([
    supabase.from("manager_alerts").select("id", { count: "exact", head: true }).eq("status", "open"),
    supabase.from("human_reviews").select("id", { count: "exact", head: true }).eq("status", "pending"),
    supabase.from("sentiment_analyses").select("sentiment_score").eq("is_valid", true).limit(1000),
  ]);
  const scores = (s.data ?? [])
    .map((r: { sentiment_score: number | null }) => r.sentiment_score)
    .filter((n): n is number => typeof n === "number");
  return {
    alerts: a.count ?? 0,
    reviews: h.count ?? 0,
    health: scores.length ? Math.round(scores.reduce((x, y) => x + y, 0) / scores.length) : null,
  };
}
