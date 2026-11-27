import { useEffect, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/autocare/app-shell";

export const fieldClass = "h-9 w-full rounded-md border bg-background px-3 text-sm";
export const selectClass = "h-9 rounded-md border bg-background px-2 text-xs";

export function Panel({ children }: { children: ReactNode }) {
  return <Card className="overflow-hidden rounded-md border-border/80 shadow-none">{children}</Card>;
}

export function EmptyData({ label }: { label: string }) {
  return <EmptyState title={`No ${label.toLowerCase()} yet`} description={`When ${label.toLowerCase()} are available, they will appear here.`} />;
}

const TONES: Record<string, string> = {
  positive: "bg-positive/10 text-positive",
  mild: "bg-mild/10 text-mild",
  moderate: "bg-moderate/10 text-moderate",
  serious: "bg-serious/10 text-serious",
  severe: "bg-severe/10 text-severe",
  uncertain: "bg-uncertain/10 text-uncertain",
  muted: "bg-muted text-muted-foreground",
};

export function Pill({ children, tone = "muted" }: { children: ReactNode; tone?: string }) {
  return <span className={`inline-flex whitespace-nowrap rounded px-2 py-1 text-[10px] font-medium capitalize ${TONES[tone] ?? TONES.muted}`}>{children}</span>;
}

export const bandTone = (b: string) =>
  ["severe", "serious", "moderate", "mild"].includes(b) ? b : b === "none" ? "positive" : "uncertain";

export const fmtDate = (s: string) =>
  new Date(s).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" });

export function useBranchId() {
  const [branchId, setBranchId] = useState("all");
  useEffect(() => {
    const saved = window.sessionStorage.getItem("autocare-insight-branch");
    if (saved) setBranchId(saved);
    const change = (e: Event) => setBranchId((e as CustomEvent<string>).detail || "all");
    window.addEventListener("autocare:branch", change);
    return () => window.removeEventListener("autocare:branch", change);
  }, []);
  return branchId;
}

export type Notice = { kind: "ok" | "error"; text: string };
const REFRESH_KEYS = ["queue", "feedback", "dashboard", "nav-counts", "manager-alerts", "human-reviews", "customers", "branches", "analytics", "settings"];

export function useAction() {
  const qc = useQueryClient();
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  async function run(key: string, fn: () => Promise<unknown>, ok: string): Promise<boolean> {
    setBusy(key);
    setNotice(null);
    try {
      await fn();
      setNotice({ kind: "ok", text: ok });
      await Promise.all(REFRESH_KEYS.map((k) => qc.invalidateQueries({ queryKey: [k] })));
      return true;
    } catch (e) {
      setNotice({ kind: "error", text: e instanceof Error ? e.message : "Something went wrong." });
      return false;
    } finally {
      setBusy(null);
    }
  }
  return { busy, notice, setNotice, run };
}
export type Run = ReturnType<typeof useAction>["run"];

export function NoticeBar({ notice }: { notice: Notice | null }) {
  if (!notice) return null;
  return (
    <div role={notice.kind === "error" ? "alert" : "status"}
      className={`mb-4 rounded-md border px-4 py-3 text-sm ${notice.kind === "error" ? "border-destructive/30 bg-destructive/10 text-destructive" : "bg-muted/50"}`}>
      {notice.text}
    </div>
  );
}

export function ListSkeleton({ rows = 3 }: { rows?: number }) {
  return <div className="space-y-3" aria-label="Loading">{Array.from({ length: rows }, (_, i) => <div key={i} className="h-28 animate-pulse rounded bg-muted" />)}</div>;
}

export function LoadError({ label, onRetry }: { label: string; onRetry: () => void }) {
  return (
    <div role="alert" className="flex min-h-48 flex-col items-center justify-center text-center">
      <p className="text-sm font-semibold">{label} could not load</p>
      <p className="mt-1 text-sm text-muted-foreground">Check your connection or sign in again, then retry.</p>
      <Button className="mt-4" variant="outline" onClick={onRetry}><RefreshCw className="size-4" /> Try again</Button>
    </div>
  );
}

export function SharedPageError({ message }: { message: string }) {
  return <div role="alert" className="flex min-h-64 flex-col items-center justify-center text-center"><RefreshCw className="size-7 text-muted-foreground" /><h2 className="mt-3 text-sm font-semibold">This page couldn’t load</h2><p className="mt-1 text-sm text-muted-foreground">{message}</p><Button className="mt-4" variant="outline" onClick={() => window.location.reload()}>Try again</Button></div>;
}

export function FeedbackLoading() {
  return <div className="space-y-4"><div className="h-14 w-1/3 animate-pulse rounded bg-muted" /><div className="h-72 animate-pulse rounded bg-muted" /></div>;
}
