import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ProtectedApp, SectionHeading } from "@/components/autocare/app-shell";
import { routeHead } from "@/lib/route-head";
import {
  findFeedbackLink, listJobs, markComplete, waitForLink, type DemoJob,
} from "@/services/demoService";

export const Route = createFileRoute("/demo")({
  head: () => routeHead("Service jobs", "Mark service jobs complete to start the feedback workflow."),
  component: DemoRoute,
});

function DemoRoute() {
  return (
    <ProtectedApp>
      <DemoPage />
    </ProtectedApp>
  );
}

function DemoPage() {
  const [jobs, setJobs] = useState<DemoJob[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [links, setLinks] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<string | null>(null);

  async function load() {
    try {
      setError(null);
      setJobs(await listJobs());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load jobs.");
    }
  }
  useEffect(() => { void load(); }, []);

  async function complete(job: DemoJob) {
    setBusy(job.id);
    setNotice(null);
    try {
      const res = await markComplete(job.id);
      if (res.already) setNotice(`${job.reference} was already ${res.already}.`);
      else if (res.workflow_triggered === false) setNotice(`${job.reference} completed, but the workflow could not be started.`);
      else setNotice(`${job.reference} completed. Waiting for the feedback link...`);
      const link = await waitForLink(job.id);
      if (link) setLinks((l) => ({ ...l, [job.id]: link }));
      else setNotice(`${job.reference}: no feedback link yet. Check the workflow executions.`);
      await load();
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(null);
    }
  }

  async function showLink(job: DemoJob) {
    const link = await findFeedbackLink(job.id);
    if (link) setLinks((l) => ({ ...l, [job.id]: link }));
    else setNotice(`${job.reference}: no feedback request exists for this job.`);
  }

  return (
    <div>
      <SectionHeading title="Service Jobs" description="Mark a job complete to start the feedback workflow." />
      {notice && <div role="status" className="mb-4 rounded-md border bg-muted/50 px-4 py-3 text-sm">{notice}</div>}
      {error && (
        <div role="alert" className="mb-4 rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm">
          {error} <Button size="sm" variant="outline" className="ml-2" onClick={() => void load()}>Retry</Button>
        </div>
      )}
      {!jobs && !error && <div className="h-40 animate-pulse rounded-md bg-muted" aria-label="Loading jobs" />}
      {jobs && jobs.length === 0 && <Card className="p-6 text-sm text-muted-foreground">No service jobs found.</Card>}
      {jobs && jobs.length > 0 && (
        <Card className="overflow-x-auto rounded-md shadow-none">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b bg-muted/45 text-[11px] uppercase text-muted-foreground">
                <th className="px-5 py-3">Job</th><th className="px-3 py-3">Vehicle</th>
                <th className="px-3 py-3">Branch</th><th className="px-3 py-3">Status</th>
                <th className="px-3 py-3">Action</th>
              </tr>
            </thead>
            <tbody>
              {jobs.map((j) => (
                <tr key={j.id} className="border-b last:border-0 align-top">
                  <td className="px-5 py-3"><div className="font-medium">{j.reference}</div><div className="text-xs text-muted-foreground">{j.service}</div></td>
                  <td className="px-3 py-3">{j.vehicle}</td>
                  <td className="px-3 py-3">{j.branch}</td>
                  <td className="px-3 py-3 capitalize">{j.status.replace("_", " ")}</td>
                  <td className="px-3 py-3">
                    {j.status === "completed" ? (
                      <Button size="sm" variant="outline" onClick={() => void showLink(j)}>Show link</Button>
                    ) : (
                      <Button size="sm" disabled={busy !== null} onClick={() => void complete(j)}>
                        {busy === j.id ? "Working..." : "Mark complete"}
                      </Button>
                    )}
                    {links[j.id] && (
                      <div className="mt-2 max-w-xs break-all rounded border bg-muted/40 p-2 text-[11px]">
                        <a href={links[j.id]} target="_blank" rel="noreferrer" className="text-primary underline">Open customer form</a>
                        <button type="button" className="ml-3 underline" onClick={() => void navigator.clipboard.writeText(links[j.id])}>Copy link</button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}
