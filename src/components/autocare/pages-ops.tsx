import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Bell, ClipboardCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SectionHeading } from "@/components/autocare/app-shell";
import {
  EmptyData, ListSkeleton, LoadError, NoticeBar, Panel, Pill, fieldClass, fmtDate, selectClass,
  useAction, useBranchId, type Run,
} from "@/components/autocare/shared";
import { listAlertsFull, type AlertRow } from "@/services/alertService";
import { acknowledgeAlert, resolveAlert } from "@/services/actionService";
import { listHumanReviews, submitReview, type ReviewItem } from "@/services/reviewService";

const TYPE_LABEL: Record<string, string> = {
  severe_complaint: "Severe complaint", repeat_negative: "Repeat negative customer", unresolved_complaint: "Unresolved complaint",
};
const alertTone = (a: AlertRow) =>
  a.type === "repeat_negative" ? "serious" : (a.severityScore ?? 0) >= 80 ? "severe" : (a.severityScore ?? 0) >= 60 ? "serious" : "moderate";

export function AlertsPage() {
  const branchId = useBranchId();
  const query = useQuery({ queryKey: ["manager-alerts", "full", branchId], queryFn: () => listAlertsFull(branchId) });
  const { busy, notice, run } = useAction();
  const [tab, setTab] = useState<"open" | "acknowledged" | "resolved">("open");
  const [type, setType] = useState("all");
  const [resolving, setResolving] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [showText, setShowText] = useState<string | null>(null);

  const all = query.data ?? [];
  const count = (s: string) => all.filter((a) => a.status === s).length;
  const items = all.filter((a) => a.status === tab && (type === "all" || a.type === type));

  return (
    <>
      <SectionHeading title="Manager alerts" description="Prioritise customer issues that need a timely response." aside={<span className="rounded bg-serious/10 px-2.5 py-1.5 text-xs font-medium text-serious">{count("open")} open</span>} />
      <NoticeBar notice={notice} />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {(["open", "acknowledged", "resolved"] as const).map((t) => (
          <Button key={t} size="sm" variant={tab === t ? "default" : "outline"} onClick={() => setTab(t)} className="capitalize">{t} ({count(t)})</Button>
        ))}
        <select className={selectClass} value={type} onChange={(e) => setType(e.target.value)} aria-label="Alert type">
          <option value="all">All types</option>
          <option value="severe_complaint">Severe complaints</option>
          <option value="repeat_negative">Repeat customers</option>
          <option value="unresolved_complaint">Unresolved</option>
        </select>
      </div>
      {query.isPending ? <ListSkeleton /> : query.error ? <LoadError label="Alerts" onRetry={() => void query.refetch()} />
        : items.length === 0 ? <EmptyData label={`${tab} alerts`} />
        : (
          <div className="space-y-3">
            {items.map((a) => (
              <Panel key={a.id}>
                <div className="space-y-3 p-5">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex gap-3">
                      <span className={`flex size-9 shrink-0 items-center justify-center rounded-full ${alertTone(a) === "severe" ? "bg-severe/10 text-severe" : alertTone(a) === "serious" ? "bg-serious/10 text-serious" : "bg-moderate/10 text-moderate"}`}><Bell className="size-4" /></span>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-sm font-semibold">{TYPE_LABEL[a.type] ?? "Alert"}</h2>
                          <Pill tone={alertTone(a)}>{a.severityScore !== null ? `Severity ${a.severityScore}` : "Escalated"}</Pill>
                          <Pill>{`Notification ${a.deliveryStatus.replace("_", " ")}`}</Pill>
                        </div>
                        <p className="mt-1.5 text-sm text-muted-foreground">{a.reason}</p>
                        <p className="mt-2 text-xs text-muted-foreground">{a.customerName} · {a.branchName} · {fmtDate(a.createdAt)}</p>
                        {a.status === "resolved" && a.resolutionNote && <p className="mt-2 text-xs"><span className="font-semibold">Resolution: </span>{a.resolutionNote}</p>}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button size="sm" variant="outline" onClick={() => setShowText(showText === a.id ? null : a.id)}>{showText === a.id ? "Hide feedback" : "View feedback"}</Button>
                      <Button size="sm" variant="outline" asChild><Link to="/customers">Customer history</Link></Button>
                      {a.status === "open" && <Button size="sm" variant="outline" disabled={busy !== null} onClick={() => void run(`ack-${a.id}`, () => acknowledgeAlert(a.id), "Alert acknowledged.")}>Acknowledge</Button>}
                      {a.status !== "resolved" && <Button size="sm" disabled={busy !== null} onClick={() => { setResolving(a.id); setNote(""); }}>Resolve</Button>}
                    </div>
                  </div>
                  {showText === a.id && <p className="rounded border bg-muted/30 p-3 text-sm leading-6">{a.feedbackText || "Feedback text not available."}</p>}
                  {resolving === a.id && (
                    <div className="rounded border bg-muted/30 p-3">
                      <label htmlFor={`note-${a.id}`} className="mb-1 block text-xs font-medium">Resolution note (required)</label>
                      <textarea id={`note-${a.id}`} className="min-h-20 w-full rounded-md border bg-background px-3 py-2 text-sm" value={note} onChange={(e) => setNote(e.target.value)} placeholder="What was done to resolve this?" />
                      <div className="mt-2 flex gap-2">
                        <Button size="sm" disabled={busy !== null || note.trim().length < 3}
                          onClick={async () => { const ok = await run(`resolve-${a.id}`, () => resolveAlert(a.id, note.trim()), "Alert resolved."); if (ok) { setResolving(null); setNote(""); } }}>Confirm resolve</Button>
                        <Button size="sm" variant="outline" onClick={() => setResolving(null)}>Cancel</Button>
                      </div>
                    </div>
                  )}
                </div>
              </Panel>
            ))}
          </div>
        )}
    </>
  );
}

/* ---------- Human review ---------- */
const POLARITIES = ["positive", "neutral", "negative"] as const;
const BANDS = ["mild", "moderate", "serious", "severe"] as const;

function ReviewCard({ item, busy, run }: { item: ReviewItem; busy: string | null; run: Run }) {
  const a = item.analysis;
  const initPol = a?.valid && a.polarity && (POLARITIES as readonly string[]).includes(a.polarity) ? (a.polarity as (typeof POLARITIES)[number]) : "neutral";
  const initBand = a?.valid && a.band && (BANDS as readonly string[]).includes(a.band) ? (a.band as (typeof BANDS)[number]) : "mild";
  const [polarity, setPolarity] = useState<(typeof POLARITIES)[number]>(initPol);
  const [band, setBand] = useState<(typeof BANDS)[number]>(initBand);
  const [score, setScore] = useState(String(a?.valid && a.severity ? a.severity : 30));
  const [note, setNote] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const negative = polarity === "negative";

  function submit() {
    const n = Number(score);
    if (negative && (!Number.isInteger(n) || n < 1 || n > 100)) return setErr("Severity score must be a whole number from 1 to 100.");
    setErr(null);
    void run(`review-${item.id}`, () => submitReview({
      feedbackId: item.feedbackId, polarity, severityBand: negative ? band : "none",
      severityScore: negative ? n : 0, note: note.trim(),
    }), "Decision submitted. The feedback has been routed.");
  }

  return (
    <Panel>
      <div className="space-y-4 p-5">
        <div className="flex items-start gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-uncertain/10 text-uncertain"><ClipboardCheck className="size-4" /></span>
          <div>
            <div className="flex flex-wrap items-center gap-2"><h2 className="text-sm font-semibold">{item.customerName}</h2><Pill tone="uncertain">Needs human review</Pill></div>
            <p className="mt-1 text-xs text-muted-foreground">{item.branchName} · {fmtDate(item.submittedAt)} · {item.reason}</p>
          </div>
        </div>
        <p className="rounded border bg-muted/30 p-3 text-sm leading-6">{item.text}</p>
        <div className="rounded border p-3 text-xs">
          <div className="mb-1 font-semibold">AI analysis (not trusted)</div>
          {!a ? <span className="text-muted-foreground">No AI analysis was stored.</span>
            : !a.valid ? <span className="text-muted-foreground">AI output was invalid: {a.error ?? "unknown error"}</span>
            : <span className="text-muted-foreground">Polarity {a.polarity} · Sentiment {a.sentiment}/100 · Severity {a.severity}/100 ({a.band}) · Confidence {a.confidence}{a.themes.length ? ` · Themes: ${a.themes.join(", ")}` : ""}</span>}
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="text-xs font-medium">Final classification
            <select className={`${fieldClass} mt-1`} value={polarity} onChange={(e) => setPolarity(e.target.value as (typeof POLARITIES)[number])}>
              {POLARITIES.map((p) => <option key={p} value={p} className="capitalize">{p}</option>)}
            </select>
          </label>
          <label className="text-xs font-medium">Severity band
            <select className={`${fieldClass} mt-1`} value={negative ? band : "none"} disabled={!negative} onChange={(e) => setBand(e.target.value as (typeof BANDS)[number])}>
              {negative ? BANDS.map((x) => <option key={x} value={x}>{x}</option>) : <option value="none">none</option>}
            </select>
          </label>
          <label className="text-xs font-medium">Severity score (1-100)
            <input className={`${fieldClass} mt-1`} type="number" min={1} max={100} value={negative ? score : "0"} disabled={!negative} onChange={(e) => setScore(e.target.value)} />
          </label>
        </div>
        <label className="block text-xs font-medium">Review note
          <textarea className="mt-1 min-h-20 w-full rounded-md border bg-background px-3 py-2 text-sm" value={note} maxLength={1000} onChange={(e) => setNote(e.target.value)} placeholder="Why did you decide this?" />
        </label>
        {err && <p role="alert" className="text-xs text-destructive">{err}</p>}
        <Button size="sm" disabled={busy !== null} onClick={submit}>{busy === `review-${item.id}` ? "Submitting..." : "Submit final decision"}</Button>
      </div>
    </Panel>
  );
}

export function HumanReviewPage() {
  const query = useQuery({ queryKey: ["human-reviews"], queryFn: listHumanReviews });
  const { busy, notice, run } = useAction();
  const items = query.data ?? [];
  return (
    <>
      <SectionHeading title="Human review" description="Feedback the AI could not classify with confidence. Nothing here is guessed." aside={<span className="rounded bg-uncertain/10 px-2.5 py-1.5 text-xs font-medium text-uncertain">{items.length} pending</span>} />
      <NoticeBar notice={notice} />
      {query.isPending ? <ListSkeleton rows={2} /> : query.error ? <LoadError label="Human review" onRetry={() => void query.refetch()} />
        : items.length === 0 ? <EmptyData label="Human reviews" />
        : <div className="space-y-3">{items.map((i) => <ReviewCard key={i.id} item={i} busy={busy} run={run} />)}</div>}
    </>
  );
}
