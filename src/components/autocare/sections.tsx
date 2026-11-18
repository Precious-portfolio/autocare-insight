import { useEffect, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight, Bell, CheckCheck, ClipboardCheck, RefreshCw, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState, SectionHeading } from "@/components/autocare/app-shell";
import { listFeedbackDetails } from "@/services/feedbackService";
import { listAlerts } from "@/services/alertService";
import { listDrafts } from "@/services/draftService";
import { listHumanReviews } from "@/services/reviewService";
import { listCustomers } from "@/services/customerService";
import { listBranches } from "@/services/branchService";
import type { FeedbackStatus } from "@/types";

const feedbackKeys = { all: ["feedback"], alerts: ["manager-alerts"], drafts: ["response-drafts"], reviews: ["human-reviews"], customers: ["customers"], branches: ["branches"] } as const;

function EmptyData({ label }: { label: string }) {
  return <EmptyState title={`No ${label.toLowerCase()} yet`} description={`When ${label.toLowerCase()} are available, they’ll appear here.`} />;
}

function Panel({ children }: { children: ReactNode }) {
  return <Card className="overflow-hidden rounded-md border-border/80 shadow-none">{children}</Card>;
}

function FeedbackTable({ items }: { items: Awaited<ReturnType<typeof listFeedbackDetails>> }) {
  return (
    <div className="overflow-x-auto"><table className="w-full min-w-[720px] text-left text-xs"><thead><tr className="border-y bg-muted/45 text-[10px] font-medium uppercase text-muted-foreground"><th className="px-5 py-3">Customer</th><th className="px-3 py-3">Feedback</th><th className="px-3 py-3">Sentiment</th><th className="px-3 py-3">Severity</th><th className="px-3 py-3">Status</th><th className="px-3 py-3">Source</th></tr></thead><tbody>{items.map((item) => <tr className="border-b last:border-0" key={item.id}><td className="px-5 py-4 font-medium">{item.customer?.name ?? "Customer"}<div className="mt-1 text-[10px] font-normal text-muted-foreground">{new Date(item.createdAt).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" })}</div></td><td className="max-w-[320px] px-3 py-4"><p className="line-clamp-2 text-muted-foreground">{item.text}</p><div className="mt-1 text-[10px] text-mild">{"★".repeat(item.rating)}<span className="text-border">{"★".repeat(5 - item.rating)}</span></div></td><td className="px-3 py-4 capitalize">{item.sentiment}</td><td className="px-3 py-4 capitalize">{item.severity}</td><td className="px-3 py-4"><span className={`whitespace-nowrap rounded px-2 py-1 text-[10px] font-medium ${item.status === "ready_to_post" ? "bg-positive/10 text-positive" : item.status === "escalated" ? "bg-serious/10 text-serious" : item.status === "human_review" ? "bg-uncertain/10 text-uncertain" : "bg-muted text-muted-foreground"}`}>{item.status.replaceAll("_", " ")}</span></td><td className="px-3 py-4 text-muted-foreground">{item.source}</td></tr>)}</tbody></table></div>
  );
}

export function FeedbackPage({ status, title, description }: { status?: FeedbackStatus; title: string; description: string }) {
  const [branchId, setBranchId] = useState("all");
  useEffect(() => {
    const change = (event: Event) => setBranchId((event as CustomEvent<string>).detail || "all");
    window.addEventListener("autocare:branch", change);
    return () => window.removeEventListener("autocare:branch", change);
  }, []);
  const branches = useQuery({ queryKey: feedbackKeys.branches, queryFn: listBranches });
  const query = useQuery({ queryKey: [...feedbackKeys.all, status ?? "all", branchId], queryFn: () => listFeedbackDetails(status, branchId) });
  return <><SectionHeading title={title} description={description} aside={<div className="rounded border bg-card px-3 py-2 text-xs text-muted-foreground">{query.data?.length ?? 0} reviews</div>} /><Panel>{query.isPending || branches.isPending ? <div className="space-y-3 p-5">{[0, 1, 2, 3].map((line) => <div key={line} className="h-12 animate-pulse rounded bg-muted" />)}</div> : query.error || branches.error ? <div className="flex min-h-64 flex-col items-center justify-center text-center"><p className="text-sm font-semibold">Feedback couldn’t load</p><p className="mt-1 text-sm text-muted-foreground">Try again to refresh this page.</p><Button className="mt-4" variant="outline" onClick={() => { void query.refetch(); void branches.refetch(); }}><RefreshCw className="size-4" /> Try again</Button></div> : !query.data?.length ? <EmptyData label="Feedback" /> : <FeedbackTable items={query.data} />}</Panel></>;
}

export function AlertsPage() {
  const query = useQuery({ queryKey: feedbackKeys.alerts, queryFn: () => listAlerts() });
  return <><SectionHeading title="Manager alerts" description="Prioritise customer issues that need a timely response." aside={<span className="rounded bg-serious/10 px-2.5 py-1.5 text-xs font-medium text-serious">{query.data?.length ?? 0} open</span>} />
    {query.isPending ? <div className="space-y-3">{[0, 1, 2].map((line) => <div key={line} className="h-28 animate-pulse rounded bg-muted" />)}</div> : query.error ? <EmptyState title="Alerts couldn’t load" description="Try again to refresh manager alerts." /> : !query.data?.length ? <EmptyData label="Alerts" /> : <div className="space-y-3">{query.data.map((alert) => <Panel key={alert.id}><div className="flex flex-wrap items-start justify-between gap-4 p-5"><div className="flex gap-3"><span className={`flex size-9 shrink-0 items-center justify-center rounded-full ${alert.severity === "severe" ? "bg-severe/10 text-severe" : alert.severity === "serious" ? "bg-serious/10 text-serious" : "bg-moderate/10 text-moderate"}`}><Bell className="size-4" /></span><div><div className="flex flex-wrap items-center gap-2"><h2 className="text-sm font-semibold">{alert.title}</h2><span className="rounded bg-muted px-2 py-1 text-[10px] capitalize text-muted-foreground">{alert.severity}</span></div><p className="mt-1.5 text-sm text-muted-foreground">{alert.description}</p><p className="mt-2 text-xs text-muted-foreground">{alert.customerName} · {alert.branchId} · {new Date(alert.createdAt).toLocaleDateString("en-NG", { day: "numeric", month: "short" })}</p></div></div><Button variant="outline" size="sm" disabled>Review alert</Button></div></Panel>)}</div>}
  </>;
}

export function HumanReviewPage() {
  const query = useQuery({ queryKey: feedbackKeys.reviews, queryFn: listHumanReviews });
  return <><SectionHeading title="Human review" description="Feedback awaiting a closer look from your team." aside={<span className="rounded bg-uncertain/10 px-2.5 py-1.5 text-xs font-medium text-uncertain">{query.data?.length ?? 0} pending</span>} />
    {query.isPending ? <div className="space-y-3">{[0, 1].map((line) => <div key={line} className="h-28 animate-pulse rounded bg-muted" />)}</div> : query.error ? <EmptyState title="Reviews couldn’t load" description="Try again to refresh the human review queue." /> : !query.data?.length ? <EmptyData label="Human reviews" /> : <div className="space-y-3">{query.data.map((item) => <Panel key={item.id}><div className="flex flex-wrap items-start justify-between gap-4 p-5"><div className="flex gap-3"><span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-uncertain/10 text-uncertain"><ClipboardCheck className="size-4" /></span><div><div className="flex flex-wrap items-center gap-2"><h2 className="text-sm font-semibold">{item.customer?.name ?? "Customer review"}</h2><span className="rounded bg-uncertain/10 px-2 py-1 text-[10px] capitalize text-uncertain">{item.status.replaceAll("_", " ")}</span></div><p className="mt-1.5 text-sm text-muted-foreground">{item.reason}</p><p className="mt-2 max-w-3xl text-xs leading-5 text-muted-foreground">{item.feedback?.text}</p><p className="mt-2 text-xs text-muted-foreground">Assigned to {item.assignedTo}</p></div></div><Button variant="outline" size="sm" disabled>Open review</Button></div></Panel>)}</div>}
  </>;
}

export function CustomersPage() {
  const query = useQuery({ queryKey: feedbackKeys.customers, queryFn: listCustomers });
  return <><SectionHeading title="Customers" description="Customers who have shared feedback with your branches." aside={<span className="rounded border bg-card px-3 py-2 text-xs text-muted-foreground">{query.data?.length ?? 0} customers</span>} />
    <Panel>{query.isPending ? <div className="space-y-3 p-5">{[0, 1, 2, 3].map((line) => <div key={line} className="h-12 animate-pulse rounded bg-muted" />)}</div> : query.error ? <EmptyState title="Customers couldn’t load" description="Try again to refresh the customer list." /> : !query.data?.length ? <EmptyData label="Customers" /> : <div className="overflow-x-auto"><table className="w-full min-w-[560px] text-left text-xs"><thead><tr className="border-y bg-muted/45 text-[10px] font-medium uppercase text-muted-foreground"><th className="px-5 py-3">Customer</th><th className="px-3 py-3">Vehicle</th><th className="px-3 py-3">Branch</th><th className="px-3 py-3">Email</th></tr></thead><tbody>{query.data.map((customer) => <tr key={customer.id} className="border-b last:border-0"><td className="px-5 py-4 font-medium"><span className="flex items-center gap-2"><span className="flex size-8 items-center justify-center rounded-full bg-primary/10 text-[10px] font-semibold text-primary">{customer.name.split(" ").map((part) => part[0]).join("")}</span>{customer.name}</span></td><td className="px-3 py-4 text-muted-foreground">{customer.vehicle}</td><td className="px-3 py-4 capitalize text-muted-foreground">{customer.branchId}</td><td className="px-3 py-4 text-muted-foreground">{customer.email}</td></tr>)}</tbody></table></div>}</Panel>
  </>;
}

export function BranchAnalyticsPage() {
  const query = useQuery({ queryKey: feedbackKeys.branches, queryFn: listBranches });
  return <><SectionHeading title="Branch analytics" description="Compare feedback and customer sentiment across your locations." />
    {query.isPending ? <div className="grid gap-4 md:grid-cols-3">{[0, 1, 2].map((line) => <div key={line} className="h-44 animate-pulse rounded bg-muted" />)}</div> : query.error ? <EmptyState title="Branch data couldn’t load" description="Try again to refresh branch analytics." /> : !query.data?.length ? <EmptyData label="Branches" /> : <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">{query.data.map((branch) => <Panel key={branch.id}><div className="p-5"><div className="flex items-center justify-between"><div><h2 className="text-base font-semibold">{branch.name}</h2><p className="mt-1 text-xs text-muted-foreground">{branch.city}</p></div><span className="flex size-9 items-center justify-center rounded bg-primary/10 text-primary"><ArrowUpRight className="size-4" /></span></div><div className="mt-6 grid grid-cols-3 gap-3"><div><div className="text-xl font-semibold">{branch.feedbackCount}</div><div className="mt-1 text-[10px] text-muted-foreground">Reviews</div></div><div><div className="text-xl font-semibold">{branch.averageScore.toFixed(1)}<span className="text-xs text-muted-foreground">/5</span></div><div className="mt-1 text-[10px] text-muted-foreground">Avg. rating</div></div><div><div className="text-xl font-semibold">{branch.positiveRate}%</div><div className="mt-1 text-[10px] text-muted-foreground">Positive</div></div></div><div className="mt-5 h-1.5 rounded-full bg-muted"><div className="h-full rounded-full bg-positive" style={{ width: `${branch.positiveRate}%` }} /></div></div></Panel>)}</div>}
  </>;
}

export function SettingsPage() {
  return <><SectionHeading title="Settings" description="Organisation preferences and feedback handling." /><Panel><div className="border-b p-5"><h2 className="text-sm font-semibold">Organisation</h2><p className="mt-1 text-xs text-muted-foreground">Apex AutoCare Group</p></div><div className="border-b p-5"><h2 className="text-sm font-semibold">Feedback scoring</h2><p className="mt-1 text-xs text-muted-foreground">Sentiment thresholds and review severity settings</p><div className="mt-4 grid gap-3 sm:grid-cols-3">{[["Positive threshold", "70%"], ["Negative threshold", "30%"], ["Severe threshold", "15%"]].map(([label, value]) => <div key={label} className="rounded border bg-muted/30 p-3"><div className="text-xs text-muted-foreground">{label}</div><div className="mt-1 text-lg font-semibold">{value}</div></div>)}</div></div><div className="flex flex-wrap items-center justify-between gap-3 p-5"><div className="flex items-center gap-2"><CheckCheck className="size-4 text-positive" /><div><div className="text-xs font-medium">Mock workspace</div><div className="mt-0.5 text-[11px] text-muted-foreground">Changes are limited to this preview session.</div></div></div><Button variant="outline" size="sm" disabled><Users className="size-3.5" /> Manage team</Button></div></Panel></>;
}

export function SharedPageError({ message }: { message: string }) {
  return <div role="alert" className="flex min-h-64 flex-col items-center justify-center text-center"><RefreshCw className="size-7 text-muted-foreground" /><h2 className="mt-3 text-sm font-semibold">This page couldn’t load</h2><p className="mt-1 text-sm text-muted-foreground">{message}</p><Button className="mt-4" variant="outline" onClick={() => window.location.reload()}>Try again</Button></div>;
}

export function FeedbackLoading() {
  return <div className="space-y-4"><div className="h-14 w-1/3 animate-pulse rounded bg-muted" /><div className="h-72 animate-pulse rounded bg-muted" /></div>;
}
