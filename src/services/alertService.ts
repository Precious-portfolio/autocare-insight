import { supabase } from "@/lib/supabaseClient";
import type { ManagerAlert, Severity } from "@/types";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Row = any;
const one = (x: Row) => (Array.isArray(x) ? x[0] : x) ?? null;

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

// Used by the dashboard card: open and acknowledged alerts.
export async function listAlerts(branchId = "all"): Promise<ManagerAlert[]> {
  let q = supabase
    .from("manager_alerts")
    .select("id, branch_id, alert_type, severity_score, reason, status, created_at, customers ( full_name )")
    .in("status", ["open", "acknowledged"])
    .order("created_at", { ascending: false })
    .limit(200);
  if (branchId !== "all" && UUID.test(branchId)) q = q.eq("branch_id", branchId);
  const { data, error } = await q;
  if (error) throw new Error(error.message);
  return (data ?? []).map((r: Row) => ({
    id: r.id,
    branchId: r.branch_id,
    customerName: one(r.customers)?.full_name ?? "Restricted",
    title: TITLES[r.alert_type] ?? "Alert",
    description: r.reason,
    severity: toSeverity(r.alert_type, r.severity_score),
    createdAt: r.created_at,
  }));
}

export interface AlertRow {
  id: string;
  feedbackId: string;
  branchName: string;
  customerName: string;
  type: string;
  severityScore: number | null;
  reason: string;
  status: string;
  createdAt: string;
  acknowledgedAt: string | null;
  resolvedAt: string | null;
  resolutionNote: string | null;
  deliveryStatus: string;
  feedbackText: string;
}

export async function listAlertsFull(branchId = "all"): Promise<AlertRow[]> {
  let q = supabase
    .from("manager_alerts")
    .select(`id, feedback_id, branch_id, alert_type, severity_score, reason, status, created_at,
      acknowledged_at, resolved_at, resolution_note, delivery_status,
      customers ( full_name ), branches ( name ), feedback ( comment )`)
    .order("created_at", { ascending: false })
    .limit(300);
  if (branchId !== "all" && UUID.test(branchId)) q = q.eq("branch_id", branchId);
  const { data, error } = await q;
  if (error) throw new Error(error.message);
  return (data ?? []).map((r: Row) => ({
    id: r.id,
    feedbackId: r.feedback_id,
    branchName: one(r.branches)?.name ?? "Unknown",
    customerName: one(r.customers)?.full_name ?? "Restricted",
    type: r.alert_type,
    severityScore: r.severity_score ?? null,
    reason: r.reason,
    status: r.status,
    createdAt: r.created_at,
    acknowledgedAt: r.acknowledged_at ?? null,
    resolvedAt: r.resolved_at ?? null,
    resolutionNote: r.resolution_note ?? null,
    deliveryStatus: r.delivery_status,
    feedbackText: one(r.feedback)?.comment ?? "",
  }));
}
