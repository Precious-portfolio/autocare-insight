import { useEffect, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import {
  Activity, AlertTriangle, ArrowDownRight, ArrowRight, ArrowUpRight, Bell, CheckCircle2,
  ClipboardCheck, MessageSquareText, Minus, RefreshCw, ShieldCheck, Sparkles,
  type LucideIcon,
} from "lucide-react";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SectionHeading } from "@/components/autocare/app-shell";
import { getDashboardData, listRecentFeedback } from "@/services/feedbackService";
import { listAlerts } from "@/services/alertService";

export const dashboardQuery = { queryKey: ["dashboard"], queryFn: getDashboardData };
export const recentFeedbackQuery = { queryKey: ["recent-feedback"], queryFn: () => listRecentFeedback(5) };
export const alertsQuery = { queryKey: ["manager-alerts"], queryFn: listAlerts };

const metricIcons: LucideIcon[] = [MessageSquareText, CheckCircle2, AlertTriangle, Activity, ShieldCheck, Bell, ClipboardCheck, Sparkles];
const metricColors = ["text-primary", "text-positive", "text-serious", "text-uncertain", "text-mild", "text-moderate", "text-uncertain", "text-positive"] as const;

const sentimentColors = ["var(--positive)", "var(--mild)", "var(--serious)"];

function MetricCard({ title, value, change, trend, icon: Icon, color }: {
  title: string; value: string; change: string; trend: "up" | "down" | "flat"; icon: LucideIcon; color: string;
}) {
  const TrendIcon = trend === "up" ? ArrowUpRight : trend === "down" ? ArrowDownRight : Minus;
  return (
    <Card className="min-w-0 rounded-md border-border/80 p-4 shadow-none sm:p-5">
      <div className="flex items-start justify-between gap-2"><p className="text-xs font-medium leading-5 text-muted-foreground">{title}</p><Icon className={`size-[17px] shrink-0 ${color}`} strokeWidth={1.8} /></div>
      <div className="mt-3 flex items-end justify-between gap-2"><span className="text-[26px] font-semibold leading-none tabular-nums tracking-tight">{value}</span><span className={`inline-flex items-center gap-0.5 text-[11px] font-medium ${trend === "down" ? "text-serious" : trend === "flat" ? "text-muted-foreground" : "text-positive"}`}><TrendIcon className="size-3.5" />{change}</span></div>
      <p className="mt-2 text-[11px] text-muted-foreground">vs. previous 30 days</p>
    </Card>
  );
}

function ChartTitle({ title, subtitle, action }: { title: string; subtitle: string; action?: ReactNode }) {
  return <div className="flex items-start justify-between gap-2 px-5 pb-2 pt-5"><div><h2 className="text-sm font-semibold">{title}</h2><p className="mt-1 text-xs text-muted-foreground">{subtitle}</p></div>{action}</div>;
}

function FeedbackRating({ rating }: { rating: number }) {
  return <span className="inline-flex items-center gap-1 text-xs font-semibold"><span className="text-mild">★</span>{rating}.0</span>;
}

function statusClass(status: string) {
  if (status === "ready_to_post") return "bg-positive/10 text-positive";
  if (status === "escalated") return "bg-serious/10 text-serious";
  if (status === "human_review") return "bg-uncertain/10 text-uncertain";
  return "bg-muted text-muted-foreground";
}

function prettyStatus(status: string) {
  return status.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function DashboardPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [branchId, setBranchId] = useState("all");
  useEffect(() => {
    const updateBranch = (event: Event) => {
      const customEvent = event as CustomEvent<string>;
      setBranchId(customEvent.detail || "all");
    };
    window.addEventListener("autocare:branch", updateBranch);
    return () => window.removeEventListener("autocare:branch", updateBranch);
  }, []);
  const statsQuery = useQuery({ queryKey: ["dashboard", branchId], queryFn: () => getDashboardData(branchId) });
  const recentQuery = useQuery({ queryKey: ["recent-feedback", branchId], queryFn: () => listRecentFeedback(5, branchId) });
  const alertsQueryState = useQuery({ queryKey: ["manager-alerts", branchId], queryFn: () => listAlerts(branchId) });
  const stats = statsQuery.data;
  const recent = recentQuery.data;
  const alerts = alertsQueryState.data;
  if (!stats || !recent || !alerts) {
    if (statsQuery.error || recentQuery.error || alertsQueryState.error) {
      const error = statsQuery.error ?? recentQuery.error ?? alertsQueryState.error;
      return <DashboardError error={error instanceof Error ? error : new Error("Please try again.")} reset={() => { void queryClient.invalidateQueries(); }} />;
    }
    return <div className="space-y-4" aria-label="Loading dashboard"><div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{Array.from({ length: 8 }, (_, index) => <div key={index} className="h-28 animate-pulse rounded-md bg-muted" />)}</div><div className="grid gap-4 xl:grid-cols-2"><div className="h-72 animate-pulse rounded-md bg-muted" /><div className="h-72 animate-pulse rounded-md bg-muted" /></div></div>;
  }
  const averageSeverity = stats.averageSeverity.toFixed(1);
  const metrics = [
    { title: "Total feedback", value: stats.totalFeedback.toLocaleString(), change: "+12.8%", trend: "up" as const },
    { title: "Positive", value: stats.positive.toLocaleString(), change: "+8.4%", trend: "up" as const },
    { title: "Negative", value: stats.negative.toLocaleString(), change: "−3.2%", trend: "down" as const },
    { title: "Avg. sentiment score", value: `${stats.averageSentiment}%`, change: "+2.1%", trend: "up" as const },
    { title: "Avg. severity", value: averageSeverity, change: "−0.3", trend: "down" as const },
    { title: "Open alerts", value: String(stats.openAlerts), change: "2 new", trend: "flat" as const },
    { title: "Pending reviews", value: String(stats.pendingReviews), change: "2 due today", trend: "flat" as const },
    { title: "Ready to post", value: String(stats.readyToPost), change: "+6 today", trend: "up" as const },
  ];

  return (
    <div>
      <SectionHeading title="Dashboard" description="Your customer experience, at a glance." aside={<div className="hidden items-center gap-2 text-xs text-muted-foreground sm:flex"><span className="size-2 rounded-full bg-positive" />Updated just now</div>} />
      <section aria-label="Key metrics" className="grid grid-cols-2 gap-3 lg:grid-cols-4 xl:gap-4">
        {metrics.map((metric, index) => {
          const Icon = metricIcons[index] ?? Activity;
          return <MetricCard key={metric.title} {...metric} icon={Icon} color={metricColors[index] ?? "text-primary"} />;
        })}
      </section>

      <section className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-12">
        <Card className="min-w-0 rounded-md border-border/80 shadow-none xl:col-span-7">
          <ChartTitle title="Feedback trends" subtitle="Review volume and average sentiment over time" action={<span className="rounded border px-2 py-1 text-[10px] text-muted-foreground">Last 30 days</span>} />
          <div className="grid grid-cols-2 gap-4 px-5 pb-2 pt-3">
            <div><span className="text-[11px] text-muted-foreground">Reviews received</span><div className="mt-1 flex items-baseline gap-2"><span className="text-xl font-semibold tabular-nums">{stats.totalFeedback}</span><span className="text-[11px] font-medium text-positive">+12.8%</span></div></div>
            <div><span className="text-[11px] text-muted-foreground">Sentiment score</span><div className="mt-1 flex items-baseline gap-2"><span className="text-xl font-semibold tabular-nums">{stats.averageSentiment}<span className="text-sm text-muted-foreground">/100</span></span><span className="text-[11px] font-medium text-positive">+2.1%</span></div></div>
          </div>
          <div className="h-[220px] w-full px-3 pb-3">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats.trend} margin={{ top: 12, right: 8, bottom: 0, left: -18 }}>
                <defs><linearGradient id="volumeFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--color-primary)" stopOpacity={0.16} /><stop offset="100%" stopColor="var(--color-primary)" stopOpacity={0} /></linearGradient></defs>
                <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="day" tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: "var(--muted-foreground)" }} interval={2} />
                <YAxis yAxisId="volume" tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: "var(--muted-foreground)" }} />
                <YAxis yAxisId="score" orientation="right" domain={[50, 100]} hide />
                <Tooltip contentStyle={{ borderRadius: 6, borderColor: "var(--border)", fontSize: 12 }} />
                <Area yAxisId="volume" type="monotone" dataKey="feedback" name="Reviews" stroke="var(--primary)" strokeWidth={2} fill="url(#volumeFill)" />
                <Area yAxisId="score" type="monotone" dataKey="score" name="Sentiment" stroke="var(--positive)" strokeWidth={2} fill="none" strokeDasharray="5 4" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="flex gap-5 border-t px-5 py-3 text-[10px] text-muted-foreground"><span className="flex items-center gap-1.5"><span className="h-0.5 w-3 bg-primary" />Reviews</span><span className="flex items-center gap-1.5"><span className="h-0.5 w-3 bg-positive" />Sentiment score</span></div>
        </Card>

        <Card className="min-w-0 rounded-md border-border/80 shadow-none xl:col-span-5">
          <ChartTitle title="Sentiment distribution" subtitle="Feedback by customer sentiment" />
          <div className="grid grid-cols-[minmax(0,1fr)_130px] items-center gap-2 px-4 pb-5 pt-1 sm:grid-cols-[minmax(0,1fr)_150px]">
            <div className="h-[210px] min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart><Pie data={stats.sentimentDistribution} dataKey="value" nameKey="name" innerRadius={60} outerRadius={83} paddingAngle={3} stroke="none">{stats.sentimentDistribution.map((entry, index) => <Cell key={entry.name} fill={sentimentColors[index] ?? "var(--muted)"} />)}</Pie><Tooltip contentStyle={{ borderRadius: 6, borderColor: "var(--border)", fontSize: 12 }} /></PieChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-5">
              <div><div className="text-[22px] font-semibold tabular-nums">{stats.totalFeedback}</div><div className="text-[11px] text-muted-foreground">Total reviews</div></div>
              {stats.sentimentDistribution.map((entry, index) => <div key={entry.name} className="flex items-center justify-between gap-2"><span className="flex items-center gap-2 text-xs text-muted-foreground"><span className="size-2 rounded-full" style={{ backgroundColor: sentimentColors[index] }} />{entry.name}</span><span className="text-xs font-semibold tabular-nums">{Math.round((entry.value / stats.totalFeedback) * 100)}%</span></div>)}
            </div>
          </div>
        </Card>
      </section>

      <section className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-12">
        <Card className="min-w-0 rounded-md border-border/80 shadow-none xl:col-span-7">
          <ChartTitle title="Branch comparison" subtitle="Review score and positive feedback rate" action={<Button variant="ghost" size="sm" className="h-7 px-2 text-xs">View analytics <ArrowRight className="size-3.5" /></Button>} />
          <div className="h-[218px] px-3 pb-3">
  <ResponsiveContainer width="100%" height="100%">
    <BarChart data={stats.branches} margin={{ top: 12, right: 8, bottom: 0, left: -18 }}>
      <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
      <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} />
      <YAxis domain={[0, 100]} tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: "var(--muted-foreground)" }} />
      <Tooltip contentStyle={{ borderRadius: 6, borderColor: "var(--border)", fontSize: 12 }} />
      <Bar dataKey="positiveRate" name="Positive feedback %" fill="var(--primary)" radius={[3, 3, 0, 0]} maxBarSize={28} />
      <Bar dataKey={(entry: { averageScore: number }) => entry.averageScore * 20} name="Review score %" fill="var(--chart-2)" radius={[3, 3, 0, 0]} maxBarSize={28} />
    </BarChart>
  </ResponsiveContainer>
</div>
        </Card>
        <Card className="min-w-0 rounded-md border-border/80 shadow-none xl:col-span-5">
          <ChartTitle title="Feedback status" subtitle="Where feedback stands across your queues" />
          <div className="space-y-4 px-5 pb-5 pt-4">
            {stats.statusOverview.map((item) => {
              const width = `${Math.round((item.value / stats.statusOverview.reduce((total, current) => total + current.value, 0)) * 100)}%`;
              return <div key={item.status}><div className="mb-1.5 flex items-center justify-between text-xs"><span className="text-muted-foreground">{item.name}</span><span className="font-semibold tabular-nums">{item.value}</span></div><div className="h-1.5 rounded-full bg-muted"><div className={`h-full min-w-2 rounded-full ${item.status === "ready_to_post" ? "bg-positive" : item.status === "escalated" ? "bg-serious" : item.status === "human_review" ? "bg-uncertain" : "bg-mild"}`} style={{ width }} /></div></div>;
            })}
            <Button variant="outline" size="sm" className="mt-1 w-full text-xs" onClick={() => void router.navigate({ to: "/feedback" })}>View all feedback <ArrowRight className="size-3.5" /></Button>
          </div>
        </Card>
      </section>

      <section className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-12">
        <Card className="min-w-0 overflow-hidden rounded-md border-border/80 shadow-none xl:col-span-7">
          <ChartTitle title="Recent feedback" subtitle="Latest customer reviews across all branches" action={<Button variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={() => void router.navigate({ to: "/feedback" })}>See all <ArrowRight className="size-3.5" /></Button>} />
          <div className="overflow-x-auto">
            <table className="w-full min-w-[570px] text-left text-xs">
              <thead><tr className="border-y bg-muted/45 text-[10px] font-medium uppercase text-muted-foreground"><th className="px-5 py-2.5">Customer</th><th className="px-3 py-2.5">Review</th><th className="px-3 py-2.5">Branch</th><th className="px-3 py-2.5">Status</th></tr></thead>
              <tbody>{recent.map((item) => <tr key={item.id} className="border-b last:border-0"><td className="px-5 py-3"><div className="font-medium">{item.customer?.name}</div><div className="mt-1 text-[10px] text-muted-foreground">{new Date(item.createdAt).toLocaleDateString("en-NG", { day: "numeric", month: "short" })}</div></td><td className="max-w-[200px] px-3 py-3"><div className="mb-1"><FeedbackRating rating={item.rating} /></div><p className="truncate text-[11px] text-muted-foreground">{item.text}</p></td><td className="px-3 py-3 text-muted-foreground">{item.branch?.name}</td><td className="px-3 py-3"><span className={`inline-flex whitespace-nowrap rounded px-2 py-1 text-[10px] font-medium ${statusClass(item.status)}`}>{prettyStatus(item.status)}</span></td></tr>)}</tbody>
            </table>
          </div>
        </Card>

        <Card className="min-w-0 rounded-md border-border/80 shadow-none xl:col-span-5">
          <ChartTitle title="Manager alerts" subtitle="Items needing your team's attention" action={<span className="rounded-full bg-serious/10 px-2 py-1 text-[10px] font-semibold text-serious">{alerts.length} open</span>} />
          <div className="divide-y px-5">
            {alerts.slice(0, 3).map((alert) => <div key={alert.id} className="flex gap-3 py-4"><span className={`mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full ${alert.severity === "severe" ? "bg-severe/10 text-severe" : alert.severity === "serious" ? "bg-serious/10 text-serious" : "bg-moderate/10 text-moderate"}`}><AlertTriangle className="size-4" /></span><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><span className="text-xs font-semibold">{alert.title}</span><span className={`rounded px-1.5 py-0.5 text-[9px] font-semibold uppercase ${alert.severity === "severe" ? "bg-severe/10 text-severe" : alert.severity === "serious" ? "bg-serious/10 text-serious" : "bg-moderate/10 text-moderate"}`}>{alert.severity}</span></div><p className="mt-1 line-clamp-2 text-[11px] leading-5 text-muted-foreground">{alert.description}</p><div className="mt-1.5 text-[10px] text-muted-foreground">{alert.customerName} · {new Date(alert.createdAt).toLocaleDateString("en-NG", { day: "numeric", month: "short" })}</div></div></div>)}
          </div>
          <div className="border-t px-5 py-3"><Button variant="ghost" size="sm" className="h-7 px-0 text-xs" onClick={() => void router.navigate({ to: "/manager-alerts" })}>View all alerts <ArrowRight className="size-3.5" /></Button></div>
        </Card>
      </section>
      <Button className="sr-only" aria-label="Refresh dashboard" onClick={() => { void queryClient.invalidateQueries({ queryKey: ["dashboard"] }); }}>Refresh</Button>
    </div>
  );
}

export function DashboardError({ error, reset }: { error: Error; reset: () => void }) {
  const queryClient = useQueryClient();
  return <div role="alert" className="mx-auto flex min-h-72 max-w-md flex-col items-center justify-center text-center"><span className="flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive"><AlertTriangle /></span><h2 className="mt-4 text-base font-semibold">Dashboard couldn’t load</h2><p className="mt-2 text-sm text-muted-foreground">{error.message || "Something went wrong while loading your dashboard."}</p><Button className="mt-4" onClick={() => { void queryClient.invalidateQueries(); reset(); }}><RefreshCw className="size-4" /> Try again</Button></div>;
}
