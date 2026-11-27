import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Check, Copy, Eye, Save, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { SectionHeading } from "@/components/autocare/app-shell";
import {
  EmptyData, ListSkeleton, LoadError, NoticeBar, Panel, Pill, bandTone, fieldClass, fmtDate,
  selectClass, useAction, useBranchId, type Run,
} from "@/components/autocare/shared";
import { listFeedbackDetails } from "@/services/feedbackService";
import { listQueue, type QueueItem } from "@/services/queueService";
import {
  approveDraft, markDraftSent, markPublishedManually, markReviewed, resolveComplaint, saveDraft,
} from "@/services/actionService";
import type { FeedbackStatus } from "@/types";

export function FeedbackPage({ status, title, description }: { status?: FeedbackStatus; title: string; description: string }) {
  if (status === "ready_to_post") return <PositiveQueue title={title} description={description} />;
  if (status === "escalated" || status === "private") return <NegativeQueue title={title} description={description} />;
  return <FeedbackList title={title} description={description} />;
}

function DetailSheet({ open, title, text, rows, onClose }: {
  open: boolean; title: string; text: string; rows: [string, string][]; onClose: () => void;
}) {
  return (
    <Sheet open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-md">
        <SheetTitle>{title}</SheetTitle>
        <p className="mt-4 whitespace-pre-wrap text-sm leading-6">{text}</p>
        <dl className="mt-6 space-y-3 text-sm">
          {rows.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 border-b pb-2">
              <dt className="text-muted-foreground">{k}</dt><dd className="text-right font-medium">{v}</dd>
            </div>
          ))}
        </dl>
      </SheetContent>
    </Sheet>
  );
}

/* ---------- All feedback ---------- */
type Detail = Awaited<ReturnType<typeof listFeedbackDetails>>[number];
const PAGE = 10;

function FeedbackList({ title, description }: { title: string; description: string }) {
  const branchId = useBranchId();
  const query = useQuery({ queryKey: ["feedback", "all", branchId], queryFn: () => listFeedbackDetails(undefined, branchId) });
  const [search, setSearch] = useState("");
  const [sentiment, setSentiment] = useState("all");
  const [severity, setSeverity] = useState("all");
  const [status, setStatus] = useState("all");
  const [range, setRange] = useState("all");
  const [page, setPage] = useState(0);
  const [open, setOpen] = useState<Detail | null>(null);

  const items = useMemo(() => {
    const now = Date.now();
    const days = range === "all" ? null : Number(range);
    const s = search.trim().toLowerCase();
    return (query.data ?? []).filter((i) =>
      (!s || i.text.toLowerCase().includes(s) || (i.customer?.name ?? "").toLowerCase().includes(s) || i.job.reference.toLowerCase().includes(s)) &&
      (sentiment === "all" || i.sentiment === sentiment) &&
      (severity === "all" || i.severity === severity) &&
      (status === "all" || i.status === status) &&
      (days === null || now - +new Date(i.createdAt) <= days * 86400000));
  }, [query.data, search, sentiment, severity, status, range]);

  const pages = Math.max(1, Math.ceil(items.length / PAGE));
  const current = Math.min(page, pages - 1);
  const slice = items.slice(current * PAGE, current * PAGE + PAGE);
  const reset = (fn: (v: string) => void) => (e: { target: { value: string } }) => { fn(e.target.value); setPage(0); };

  return (
    <>
      <SectionHeading title={title} description={description} aside={<div className="rounded border bg-card px-3 py-2 text-xs text-muted-foreground">{items.length} reviews</div>} />
      <div className="mb-4 flex flex-wrap gap-2">
        <input className={`${fieldClass} sm:max-w-xs`} placeholder="Search text, customer or job" value={search} onChange={reset(setSearch)} aria-label="Search feedback" />
        <select className={selectClass} value={sentiment} onChange={reset(setSentiment)} aria-label="Sentiment">
          <option value="all">All sentiment</option><option value="positive">Positive</option><option value="neutral">Neutral</option><option value="negative">Negative</option>
        </select>
        <select className={selectClass} value={severity} onChange={reset(setSeverity)} aria-label="Severity">
          <option value="all">All severity</option><option value="mild">Mild</option><option value="moderate">Moderate</option><option value="serious">Serious</option><option value="severe">Severe</option><option value="uncertain">Uncertain</option>
        </select>
        <select className={selectClass} value={status} onChange={reset(setStatus)} aria-label="Status">
          <option value="all">All status</option><option value="ready_to_post">Ready to post</option><option value="private">Private</option><option value="escalated">Escalated</option><option value="human_review">Human review</option>
        </select>
        <select className={selectClass} value={range} onChange={reset(setRange)} aria-label="Date range">
          <option value="all">All time</option><option value="7">Last 7 days</option><option value="30">Last 30 days</option>
        </select>
      </div>
      <Panel>
        {query.isPending ? <div className="space-y-3 p-5">{[0, 1, 2, 3].map((n) => <div key={n} className="h-12 animate-pulse rounded bg-muted" />)}</div>
          : query.error ? <LoadError label="Feedback" onRetry={() => void query.refetch()} />
          : items.length === 0 ? <EmptyData label="Feedback" />
          : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-xs">
                <thead><tr className="border-y bg-muted/45 text-[10px] font-medium uppercase text-muted-foreground">
                  <th className="px-5 py-3">Customer</th><th className="px-3 py-3">Feedback</th><th className="px-3 py-3">Sentiment</th><th className="px-3 py-3">Severity</th><th className="px-3 py-3">Status</th><th className="px-3 py-3">Branch</th>
                </tr></thead>
                <tbody>
                  {slice.map((i) => (
                    <tr key={i.id} onClick={() => setOpen(i)} className="cursor-pointer border-b last:border-0 hover:bg-muted/30">
                      <td className="px-5 py-4 font-medium">{i.customer?.name}<div className="mt-1 text-[10px] font-normal text-muted-foreground">{fmtDate(i.createdAt)}</div></td>
                      <td className="max-w-[320px] px-3 py-4"><p className="line-clamp-2 text-muted-foreground">{i.text}</p></td>
                      <td className="px-3 py-4 capitalize">{i.sentiment}</td>
                      <td className="px-3 py-4"><Pill tone={bandTone(i.severity)}>{i.severity}</Pill></td>
                      <td className="px-3 py-4"><Pill tone={i.status === "ready_to_post" ? "positive" : i.status === "escalated" ? "serious" : i.status === "human_review" ? "uncertain" : "muted"}>{i.status.replaceAll("_", " ")}</Pill></td>
                      <td className="px-3 py-4 text-muted-foreground">{i.branch?.name}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="flex items-center justify-between border-t px-5 py-3 text-xs text-muted-foreground">
                <span>Page {current + 1} of {pages}</span>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" disabled={current === 0} onClick={() => setPage(current - 1)}>Previous</Button>
                  <Button size="sm" variant="outline" disabled={current >= pages - 1} onClick={() => setPage(current + 1)}>Next</Button>
                </div>
              </div>
            </div>
          )}
      </Panel>
      <DetailSheet
        open={!!open} onClose={() => setOpen(null)} title={open ? `Feedback from ${open.customer?.name}` : ""} text={open?.text ?? ""}
        rows={open ? [
          ["Branch", open.branch?.name ?? ""], ["Job", open.job.reference], ["Service", open.job.service],
          ["Rating", open.rating ? `${open.rating}/5` : "None"], ["Sentiment", `${open.sentiment} (${open.sentimentScore}/100)`],
          ["Severity", open.severity], ["Queue", open.status.replaceAll("_", " ")], ["Date", fmtDate(open.createdAt)],
        ] : []}
      />
    </>
  );
}

/* ---------- Positive queue ---------- */
const PUBLISH_LABEL: Record<string, string> = { not_reviewed: "Not reviewed", reviewed: "Reviewed", published_manually: "Published manually" };

function detailRows(i: QueueItem): [string, string][] {
  return [
    ["Branch", i.branchName], ["Job", i.jobReference], ["Rating", i.rating ? `${i.rating}/5` : "None"],
    ["Sentiment", i.sentimentScore === null ? "Not scored" : `${i.polarity} (${i.sentimentScore}/100)`],
    ["Severity", i.severityScore === null ? i.severityBand : `${i.severityBand} (${i.severityScore}/100)`],
    ["AI confidence", i.confidence === null ? "n/a" : String(i.confidence)],
    ["Themes", i.themes.join(", ") || "None"], ["Queue", i.queue.replaceAll("_", " ")],
    ["Priority", i.priority], ["Date", fmtDate(i.submittedAt)],
  ];
}

function PositiveQueue({ title, description }: { title: string; description: string }) {
  const branchId = useBranchId();
  const query = useQuery({ queryKey: ["queue", "positive", branchId], queryFn: () => listQueue("positive", branchId) });
  const { busy, notice, setNotice, run } = useAction();
  const [view, setView] = useState<QueueItem | null>(null);
  const items = query.data ?? [];

  async function copy(item: QueueItem) {
    try {
      await navigator.clipboard.writeText(item.text);
      setNotice({ kind: "ok", text: "Review copied. Post it yourself, then mark it as published." });
    } catch {
      setNotice({ kind: "error", text: "Could not copy. Select the text and copy it manually." });
    }
  }

  return (
    <>
      <SectionHeading title={title} description={description} aside={<span className="rounded border bg-card px-3 py-2 text-xs text-muted-foreground">{items.length} ready</span>} />
      <p className="mb-4 text-xs text-muted-foreground">Nothing is posted automatically. Review, copy, post it yourself, then mark it as published.</p>
      <NoticeBar notice={notice} />
      {query.isPending ? <ListSkeleton /> : query.error ? <LoadError label="Positive queue" onRetry={() => void query.refetch()} />
        : items.length === 0 ? <EmptyData label="Positive feedback" />
        : (
          <div className="space-y-3">
            {items.map((i) => (
              <Panel key={i.id}>
                <div className="space-y-3 p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-sm font-semibold">{i.customerName}</h2>
                        <Pill tone={i.publishStatus === "not_reviewed" ? "muted" : "positive"}>{PUBLISH_LABEL[i.publishStatus] ?? i.publishStatus}</Pill>
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">{i.branchName} · {fmtDate(i.submittedAt)} · Sentiment {i.sentimentScore ?? "–"}/100{i.rating ? ` · ${i.rating}/5` : ""}</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button size="sm" variant="outline" onClick={() => setView(i)}><Eye className="size-3.5" /> View</Button>
                      <Button size="sm" variant="outline" onClick={() => void copy(i)}><Copy className="size-3.5" /> Copy</Button>
                      <Button size="sm" variant="outline" disabled={busy !== null || i.publishStatus !== "not_reviewed"} onClick={() => void run(`rev-${i.id}`, () => markReviewed(i.id), "Marked as reviewed.")}><Check className="size-3.5" /> Mark reviewed</Button>
                      <Button size="sm" disabled={busy !== null || i.publishStatus === "published_manually"} onClick={() => void run(`pub-${i.id}`, () => markPublishedManually(i.id), "Recorded as published manually.")}>Mark published</Button>
                    </div>
                  </div>
                  <p className="text-sm leading-6">{i.text}</p>
                  {i.themes.length > 0 && <div className="flex flex-wrap gap-1.5">{i.themes.map((t) => <Pill key={t}>{t}</Pill>)}</div>}
                </div>
              </Panel>
            ))}
          </div>
        )}
      <DetailSheet open={!!view} onClose={() => setView(null)} title={view ? `Feedback from ${view.customerName}` : ""} text={view?.text ?? ""} rows={view ? detailRows(view) : []} />
    </>
  );
}

/* ---------- Negative queue ---------- */
const DRAFT_LABEL: Record<string, string> = {
  draft: "Draft ready", edited: "Edited", approved: "Approved", sent_manually: "Sent manually (recorded)", discarded: "Discarded",
};

function historyText(i: QueueItem) {
  if (i.history.length === 0) return "First complaint from this customer.";
  const open = i.history.filter((h) => !h.resolved).length;
  return `Repeat customer: ${i.history.length} previous complaint${i.history.length > 1 ? "s" : ""} (latest ${i.history[0].date.slice(0, 10)}), ${open} unresolved.`;
}

function DraftEditor({ draft, busy, run }: { draft: NonNullable<QueueItem["draft"]>; busy: string | null; run: Run }) {
  const [text, setText] = useState(draft.text);
  const locked = draft.status === "sent_manually";
  const changed = text.trim() !== draft.text.trim();
  const off = busy !== null;
  return (
    <div className="rounded-md border bg-muted/30 p-4">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-xs font-semibold">Response draft</span>
        <Pill tone={draft.status === "approved" ? "positive" : "muted"}>{DRAFT_LABEL[draft.status] ?? draft.status}</Pill>
      </div>
      <textarea className="min-h-32 w-full rounded-md border bg-background px-3 py-2 text-sm" value={text} readOnly={locked} onChange={(e) => setText(e.target.value)} aria-label="Response draft" />
      <p className="mt-1 text-[11px] text-muted-foreground">The system never sends messages. Approve the draft, send it yourself, then record it here.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button size="sm" variant="outline" disabled={off || locked || !changed || !text.trim()} onClick={() => void run(`save-${draft.id}`, () => saveDraft(draft.id, text.trim()), "Draft saved.")}><Save className="size-3.5" /> Save draft</Button>
        <Button size="sm" disabled={off || locked || !text.trim() || (draft.status === "approved" && !changed)}
          onClick={() => void run(`approve-${draft.id}`, async () => { if (changed) await saveDraft(draft.id, text.trim()); await approveDraft(draft.id); }, "Draft approved. Send it yourself, then record it.")}><Check className="size-3.5" /> Approve</Button>
        <Button size="sm" variant="outline" disabled={off || draft.status !== "approved" || changed} onClick={() => void run(`sent-${draft.id}`, () => markDraftSent(draft.id), "Recorded as sent manually.")}><Send className="size-3.5" /> Record as sent</Button>
      </div>
    </div>
  );
}

function NegativeQueue({ title, description }: { title: string; description: string }) {
  const branchId = useBranchId();
  const query = useQuery({ queryKey: ["queue", "negative", branchId], queryFn: () => listQueue("negative", branchId) });
  const { busy, notice, run } = useAction();
  const [view, setView] = useState<QueueItem | null>(null);
  const items = query.data ?? [];

  return (
    <>
      <SectionHeading title={title} description={description} aside={<span className="rounded bg-serious/10 px-2.5 py-1.5 text-xs font-medium text-serious">{items.length} complaints</span>} />
      <NoticeBar notice={notice} />
      {query.isPending ? <ListSkeleton /> : query.error ? <LoadError label="Negative queue" onRetry={() => void query.refetch()} />
        : items.length === 0 ? <EmptyData label="Complaints" />
        : (
          <div className="space-y-3">
            {items.map((i) => (
              <Panel key={i.id}>
                <div className="space-y-4 p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-sm font-semibold">{i.customerName}</h2>
                        <Pill tone={bandTone(i.severityBand)}>{i.severityBand}</Pill>
                        {i.priority !== "normal" && <Pill tone={i.priority === "urgent" ? "severe" : "serious"}>{i.priority}</Pill>}
                        <Pill tone={i.queue === "escalated" ? "serious" : "muted"}>{i.queue === "escalated" ? "Escalated to manager" : "Private queue"}</Pill>
                        {i.publishStatus === "reviewed" && <Pill tone="positive">Reviewed</Pill>}
                        {i.resolutionStatus === "resolved" && <Pill tone="positive">Resolved</Pill>}
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">{i.branchName} · {i.jobReference} · {fmtDate(i.submittedAt)} · Sentiment {i.sentimentScore ?? "–"}/100</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button size="sm" variant="outline" onClick={() => setView(i)}><Eye className="size-3.5" /> Details</Button>
                      <Button size="sm" variant="outline" disabled={busy !== null || i.publishStatus === "reviewed"} onClick={() => void run(`rev-${i.id}`, () => markReviewed(i.id), "Marked as reviewed.")}>Mark reviewed</Button>
                      <Button size="sm" variant="outline" disabled={busy !== null || i.resolutionStatus === "resolved"} onClick={() => void run(`res-${i.id}`, () => resolveComplaint(i.id), "Complaint marked as resolved.")}>Mark resolved</Button>
                    </div>
                  </div>
                  <p className="text-sm leading-6">{i.text}</p>
                  {i.escalationReason && (
                    <div className="rounded border border-serious/30 bg-serious/5 px-3 py-2 text-xs"><span className="font-semibold">Escalation reason: </span>{i.escalationReason}</div>
                  )}
                  <p className="text-xs text-muted-foreground">{historyText(i)}</p>
                  {i.draft ? <DraftEditor key={`${i.draft.id}-${i.draft.status}-${i.draft.text}`} draft={i.draft} busy={busy} run={run} />
                    : <p className="text-xs text-muted-foreground">No response draft was generated for this feedback.</p>}
                </div>
              </Panel>
            ))}
          </div>
        )}
      <DetailSheet open={!!view} onClose={() => setView(null)} title={view ? `Complaint from ${view.customerName}` : ""} text={view?.text ?? ""} rows={view ? detailRows(view) : []} />
    </>
  );
}
