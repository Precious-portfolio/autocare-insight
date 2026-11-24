import { supabase } from "@/lib/supabaseClient";
import type { ManagerAlert, Severity } from "@/types";

const TITLES: Record<string, string> = {
  severe_complaint: "Severe complaint",
  repeat_negative: "Repeat negative customer",
  unresolved_complaint: "Unresolved complaint",
};

function toSeverity(type: string, score: number | null): Severity {
  if (type === "repeat_negative") return "serious";
  if (score === null) return "uncertain";
  if (score >= 80) return "severe";
  if (score >= 60) return "serious";
  if (score >= 35) return "moderate";
  return "mild";
}

export async function listAlerts(branchId = "all"): Promise<ManagerAlert[]> {
  let q = supabase
    .from("manager_alerts")
    .select("id, branch_id, alert_type, severity_score, reason, status, created_at, customers ( full_name )")
    .in("status", ["open", "acknowledged"])
    .order("created_at", { ascending: false })
    .limit(200);
  if (branchId !== "all") q = q.eq("branch_id", branchId);

  const { data, error } = await q;
  if (error) throw new Error(error.message);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (data ?? []).map((r: any) => ({
    id: r.id,
    branchId: r.branch_id,
    customerName: r.customers?.full_name ?? "Restricted",
    title: TITLES[r.alert_type] ?? "Alert",
    description: r.reason,
    severity: toSeverity(r.alert_type, r.severity_score),
    createdAt: r.created_at,
  }));
}
