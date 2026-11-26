import { supabase } from "@/lib/supabaseClient";

export interface DemoJob {
  id: string;
  reference: string;
  service: string;
  vehicle: string;
  status: string;
  branch: string;
}

export async function listJobs(): Promise<DemoJob[]> {
  const { data, error } = await supabase
    .from("service_jobs")
    .select("id, job_reference, service_type, vehicle, status, branches ( name )")
    .order("job_reference");
  if (error) throw new Error(error.message);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (data ?? []).map((j: any) => ({
    id: j.id,
    reference: j.job_reference,
    service: j.service_type ?? "",
    vehicle: j.vehicle ?? "",
    status: j.status,
    branch: j.branches?.name ?? "",
  }));
}

export async function markComplete(jobId: string) {
  const { data, error } = await supabase.functions.invoke("mark-job-complete", {
    body: { job_id: jobId },
  });
  if (error) throw new Error(error.message);
  return data as { ok: boolean; already?: string; workflow_triggered?: boolean };
}

export async function findFeedbackLink(jobId: string): Promise<string | null> {
  const { data: req } = await supabase
    .from("feedback_requests").select("id").eq("job_id", jobId).maybeSingle();
  if (!req) return null;
  const { data: ev } = await supabase
    .from("workflow_events").select("payload")
    .eq("entity_id", req.id).eq("event_type", "feedback_request_created")
    .order("created_at", { ascending: false }).limit(1).maybeSingle();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const msg: string = (ev?.payload as any)?.simulated_message ?? "";
  const m = /\/(?:feedback|submit)\/([0-9a-f]{64})/.exec(msg);
  return m ? `${window.location.origin}/submit/${m[1]}` : null;
}

export async function waitForLink(jobId: string, tries = 10): Promise<string | null> {
  for (let i = 0; i < tries; i++) {
    const link = await findFeedbackLink(jobId);
    if (link) return link;
    await new Promise((r) => setTimeout(r, 1500));
  }
  return null;
}
