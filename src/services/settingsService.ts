import { supabase } from "@/lib/supabaseClient";
import { currentUserId } from "@/services/actionService";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Row = any;
const one = (x: Row) => (Array.isArray(x) ? x[0] : x) ?? null;

export interface MyProfile {
  id: string; fullName: string; role: string; whatsappPhone: string; notifyWhatsapp: boolean;
}

export async function getMyProfile(): Promise<MyProfile> {
  const uid = await currentUserId();
  const { data, error } = await supabase.from("profiles")
    .select("id, full_name, role, whatsapp_phone, notify_whatsapp").eq("id", uid).maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error("No profile found for this account.");
  return {
    id: data.id, fullName: data.full_name, role: data.role,
    whatsappPhone: data.whatsapp_phone ?? "", notifyWhatsapp: !!data.notify_whatsapp,
  };
}

export async function updateMyProfile(v: { fullName: string; whatsappPhone: string; notifyWhatsapp: boolean }) {
  const uid = await currentUserId();
  const { data, error } = await supabase.from("profiles").update({
    full_name: v.fullName, whatsapp_phone: v.whatsappPhone || null, notify_whatsapp: v.notifyWhatsapp,
  }).eq("id", uid).select("id");
  if (error) throw new Error(error.message);
  if (!data || data.length === 0) throw new Error("Could not save your profile.");
}

export interface TeamMember { id: string; fullName: string; role: string; branchName: string }

export async function listTeam(): Promise<TeamMember[]> {
  const { data, error } = await supabase.from("profiles")
    .select("id, full_name, role, branches ( name )").order("full_name");
  if (error) throw new Error(error.message);
  return ((data ?? []) as Row[]).map((p) => ({
    id: p.id, fullName: p.full_name, role: p.role, branchName: one(p.branches)?.name ?? "All branches",
  }));
}

export interface Config {
  id: string; minConfidence: number; positiveMinSentiment: number;
  mildMax: number; moderateMax: number; seriousMax: number; alertMinSeverity: number;
}

export async function getScoringConfig(): Promise<Config | null> {
  const { data, error } = await supabase.from("scoring_config")
    .select("id, min_confidence, positive_min_sentiment, mild_max, moderate_max, serious_max, alert_min_severity")
    .limit(1).maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  return {
    id: data.id, minConfidence: Number(data.min_confidence), positiveMinSentiment: data.positive_min_sentiment,
    mildMax: data.mild_max, moderateMax: data.moderate_max, seriousMax: data.serious_max,
    alertMinSeverity: data.alert_min_severity,
  };
}

export async function updateScoringConfig(id: string, c: Omit<Config, "id">) {
  const { data, error } = await supabase.from("scoring_config").update({
    min_confidence: c.minConfidence, positive_min_sentiment: c.positiveMinSentiment,
    mild_max: c.mildMax, moderate_max: c.moderateMax, serious_max: c.seriousMax,
    alert_min_severity: c.alertMinSeverity, updated_at: new Date().toISOString(),
  }).eq("id", id).select("id");
  if (error) throw new Error(error.message);
  if (!data || data.length === 0) throw new Error("Only administrators can change scoring thresholds.");
}
