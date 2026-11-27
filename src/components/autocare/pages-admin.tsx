import { Fragment, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { Button } from "@/components/ui/button";
import { EmptyState, SectionHeading } from "@/components/autocare/app-shell";
import {
  EmptyData, ListSkeleton, LoadError, NoticeBar, Panel, Pill, bandTone, fieldClass, fmtDate,
  useAction, type Run,
} from "@/components/autocare/shared";
import { listCustomers } from "@/services/customerService";
import { getAnalytics } from "@/services/analyticsService";
import { listBranches } from "@/services/branchService";
import {
  getMyProfile, getScoringConfig, listTeam, updateMyProfile, updateScoringConfig,
  type Config, type MyProfile,
} from "@/services/settingsService";

/* ---------- Customers ---------- */
export function CustomersPage() {
  const query = useQuery({ queryKey: ["customers"], queryFn: listCustomers });
  const [open, setOpen] = useState<string | null>(null);
  const items = query.data ?? [];
  return (
    <>
      <SectionHeading title="Customers" description="Feedback history, complaints and resolution status per customer." aside={<span className="rounded border bg-card px-3 py-2 text-xs text-muted-foreground">{items.length} customers</span>} />
      <Panel>
        {query.isPending ? <div className="space-y-3 p-5">{[0, 1, 2].map((n) => <div key={n} className="h-12 animate-pulse rounded bg-muted" />)}</div>
          : query.error ? <LoadError label="Customers" onRetry={() => void query.refetch()} />
          : items.length === 0 ? <EmptyState title="No customers to show" description="Customer details are visible to managers and branch managers only, and appear once feedback is received." />
          : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-xs">
                <thead><tr className="border-y bg-muted/45 text-[10px] font-medium uppercase text-muted-foreground">
                  <th className="px-5 py-3">Customer</th><th className="px-3 py-3">Vehicle</th><th className="px-3 py-3">Branch</th><th className="px-3 py-3">Feedback</th><th className="px-3 py-3">Complaints</th><th className="px-3 py-3">Unresolved</th><th className="px-3 py-3">Last feedback</th>
                </tr></thead>
                <tbody>
                  {items.map((c) => (
                    <Fragment key={c.id}>
                      <tr className="cursor-pointer border-b hover:bg-muted/30" onClick={() => setOpen(open === c.id ? null : c.id)}>
                        <td className="px-5 py-4 font-medium"><span className="flex items-center gap-2"><span className="flex size-8 items-center justify-center rounded-full bg-primary/10 text-[10px] font-semibold text-primary">{c.name.split(" ").map((p) => p[0]).join("").slice(0, 2)}</span><span>{c.name}<span className="block text-[10px] font-normal text-muted-foreground">{c.email}</span></span></span></td>
                        <td className="px-3 py-4 text-muted-foreground">{c.vehicle}</td>
                        <td className="px-3 py-4 text-muted-foreground">{c.branchName}</td>
                        <td className="px-3 py-4">{c.feedbackCount}</td>
                        <td className="px-3 py-4">{c.negativeCount} {c.negativeCount >= 2 && <Pill tone="serious">Repeat</Pill>}</td>
                        <td className="px-3 py-4">{c.unresolved}</td>
                        <td className="px-3 py-4 text-muted-foreground">{c.lastFeedback ? fmtDate(c.lastFeedback) : "None"}</td>
                      </tr>
                      {open === c.id && (
                        <tr className="border-b bg-muted/20"><td colSpan={7} className="px-5 py-4">
                          <div className="mb-2 text-[11px] text-muted-foreground">Related jobs: {c.jobs.join(", ") || "None"}</div>
                          {c.history.length === 0 ? <p className="text-xs text-muted-foreground">No feedback yet.</p> : (
                            <ul className="space-y-2">
                              {c.history.map((h) => (
                                <li key={h.id} className="rounded border bg-background p-3">
                                  <div className="flex flex-wrap items-center gap-2"><span className="text-[11px] text-muted-foreground">{fmtDate(h.date)} · {h.jobReference}</span><Pill tone={h.polarity === "positive" ? "positive" : h.polarity === "negative" ? bandTone(h.severityBand) : "muted"}>{h.polarity}{h.polarity === "negative" ? ` · ${h.severityBand}` : ""}</Pill><Pill tone={h.resolution === "resolved" ? "positive" : "muted"}>{h.resolution}</Pill></div>
                                  <p className="mt-1 text-xs">{h.text}</p>
                                </li>
                              ))}
                            </ul>
                          )}
                        </td></tr>
                      )}
                    </Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          )}
      </Panel>
    </>
  );
}

/* ---------- Branch analytics ---------- */
const AXIS = { fontSize: 11, fill: "var(--muted-foreground)" };

export function BranchAnalyticsPage() {
  const query = useQuery({ queryKey: ["analytics"], queryFn: getAnalytics });
  const data = query.data;
  const hasFeedback = !!data && data.branches.some((b) => b.total > 0);
  return (
    <>
      <SectionHeading title="Branch analytics" description="Compare feedback, sentiment and repeat complaints across your locations." />
      {query.isPending ? <ListSkeleton /> : query.error ? <LoadError label="Analytics" onRetry={() => void query.refetch()} />
        : !data || data.branches.length === 0 ? <EmptyData label="Branches" />
        : (
          <div className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
              {data.branches.map((b) => (
                <Panel key={b.id}>
                  <div className="p-5">
                    <h2 className="text-base font-semibold">{b.name}</h2><p className="mt-1 text-xs text-muted-foreground">{b.city}</p>
                    <div className="mt-5 grid grid-cols-3 gap-3">
                      <div><div className="text-xl font-semibold">{b.total}</div><div className="mt-1 text-[10px] text-muted-foreground">Feedback</div></div>
                      <div><div className="text-xl font-semibold">{b.total ? Math.round((b.positive / b.total) * 100) : 0}%</div><div className="mt-1 text-[10px] text-muted-foreground">Positive</div></div>
                      <div><div className="text-xl font-semibold">{b.negative}</div><div className="mt-1 text-[10px] text-muted-foreground">Negative</div></div>
                    </div>
                  </div>
                </Panel>
              ))}
            </div>
            {!hasFeedback ? <Panel><EmptyData label="Feedback" /></Panel> : (
              <>
                <div className="grid gap-4 xl:grid-cols-2">
                  <Panel>
                    <div className="p-5 pb-2"><h2 className="text-sm font-semibold">Feedback by branch</h2></div>
                    <div className="h-[240px] px-3 pb-3">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={data.branches} margin={{ top: 8, right: 8, bottom: 0, left: -18 }}>
                          <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
                          <XAxis dataKey="name" tickLine={false} axisLine={false} tick={AXIS} />
                          <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={AXIS} />
                          <Tooltip /><Legend />
                          <Bar dataKey="positive" name="Positive" fill="var(--positive)" radius={[3, 3, 0, 0]} maxBarSize={28} />
                          <Bar dataKey="neutral" name="Neutral / pending" fill="var(--mild)" radius={[3, 3, 0, 0]} maxBarSize={28} />
                          <Bar dataKey="negative" name="Negative" fill="var(--serious)" radius={[3, 3, 0, 0]} maxBarSize={28} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </Panel>
                  <Panel>
                    <div className="p-5 pb-2"><h2 className="text-sm font-semibold">Negative severity distribution</h2></div>
                    <div className="h-[240px] px-3 pb-3">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={data.severity} margin={{ top: 8, right: 8, bottom: 0, left: -18 }}>
                          <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
                          <XAxis dataKey="name" tickLine={false} axisLine={false} tick={AXIS} />
                          <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={AXIS} />
                          <Tooltip />
                          <Bar dataKey="value" name="Complaints" fill="var(--primary)" radius={[3, 3, 0, 0]} maxBarSize={36} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </Panel>
                </div>
                <Panel>
                  <div className="p-5 pb-2"><h2 className="text-sm font-semibold">Positive and negative trend</h2></div>
                  <div className="h-[240px] px-3 pb-3">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={data.trend} margin={{ top: 8, right: 8, bottom: 0, left: -18 }}>
                        <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="day" tickLine={false} axisLine={false} tick={AXIS} />
                        <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={AXIS} />
                        <Tooltip /><Legend />
                        <Line type="monotone" dataKey="positive" name="Positive" stroke="var(--positive)" strokeWidth={2} />
                        <Line type="monotone" dataKey="negative" name="Negative" stroke="var(--serious)" strokeWidth={2} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </Panel>
                <Panel>
                  <div className="p-5 pb-2"><h2 className="text-sm font-semibold">Repeat complaint frequency</h2><p className="mt-1 text-xs text-muted-foreground">Customers with 2 or more negative feedback.</p></div>
                  <table className="w-full text-left text-xs">
                    <thead><tr className="border-y bg-muted/45 text-[10px] font-medium uppercase text-muted-foreground"><th className="px-5 py-3">Branch</th><th className="px-3 py-3">Repeat customers</th><th className="px-3 py-3">Complaints from repeat customers</th><th className="px-3 py-3">Share of negatives</th></tr></thead>
                    <tbody>{data.branches.map((b) => (
                      <tr key={b.id} className="border-b last:border-0"><td className="px-5 py-3 font-medium">{b.name}</td><td className="px-3 py-3">{b.repeatCustomers}</td><td className="px-3 py-3">{b.repeatComplaints}</td><td className="px-3 py-3">{b.negative ? Math.round((b.repeatComplaints / b.negative) * 100) : 0}%</td></tr>
                    ))}</tbody>
                  </table>
                </Panel>
              </>
            )}
          </div>
        )}
    </>
  );
}

/* ---------- Settings ---------- */
function ProfileForm({ p, busy, run }: { p: MyProfile; busy: string | null; run: Run }) {
  const [name, setName] = useState(p.fullName);
  const [phone, setPhone] = useState(p.whatsappPhone);
  const [notify, setNotify] = useState(p.notifyWhatsapp);
  const [err, setErr] = useState<string | null>(null);
  function save() {
    if (name.trim().length < 2) return setErr("Enter your full name.");
    if (phone && !/^\+\d{8,15}$/.test(phone)) return setErr("Use international format, for example +2348012345678.");
    if (notify && !phone) return setErr("Add a WhatsApp number to turn on notifications.");
    setErr(null);
    void run("profile", () => updateMyProfile({ fullName: name.trim(), whatsappPhone: phone, notifyWhatsapp: notify }), "Profile saved.");
  }
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <label className="text-xs font-medium">Full name<input className={`${fieldClass} mt-1`} value={name} onChange={(e) => setName(e.target.value)} /></label>
      <label className="text-xs font-medium">Role<input className={`${fieldClass} mt-1 capitalize`} value={p.role.replaceAll("_", " ")} disabled /></label>
      <label className="text-xs font-medium">WhatsApp number (alerts)<input className={`${fieldClass} mt-1`} value={phone} placeholder="+2348012345678" onChange={(e) => setPhone(e.target.value.trim())} /></label>
      <label className="flex items-center gap-2 pt-5 text-xs font-medium"><input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} /> Send me manager alerts on WhatsApp</label>
      {err && <p role="alert" className="text-xs text-destructive sm:col-span-2">{err}</p>}
      <div className="sm:col-span-2"><Button size="sm" disabled={busy !== null} onClick={save}>Save profile</Button></div>
    </div>
  );
}

type FieldKey = "minConfidence" | "positiveMinSentiment" | "mildMax" | "moderateMax" | "seriousMax" | "alertMinSeverity";
const FIELDS: { key: FieldKey; label: string; help: string; step: number }[] = [
  { key: "minConfidence", label: "Minimum AI confidence (0-1)", help: "Below this, feedback goes to human review.", step: 0.01 },
  { key: "positiveMinSentiment", label: "Positive sentiment minimum", help: "Sentiment score needed to join the ready-to-post queue.", step: 1 },
  { key: "mildMax", label: "Mild severity up to", help: "Severity 1 to this value is mild.", step: 1 },
  { key: "moderateMax", label: "Moderate severity up to", help: "Above mild, up to this value.", step: 1 },
  { key: "seriousMax", label: "Serious severity up to", help: "Above this is severe.", step: 1 },
  { key: "alertMinSeverity", label: "Manager alert from severity", help: "First-time complaints at or above this alert a manager.", step: 1 },
];

function ConfigForm({ c, editable, busy, run }: { c: Config; editable: boolean; busy: string | null; run: Run }) {
  const [v, setV] = useState<Record<FieldKey, string>>({
    minConfidence: String(c.minConfidence), positiveMinSentiment: String(c.positiveMinSentiment),
    mildMax: String(c.mildMax), moderateMax: String(c.moderateMax), seriousMax: String(c.seriousMax),
    alertMinSeverity: String(c.alertMinSeverity),
  });
  const [err, setErr] = useState<string | null>(null);
  function save() {
    const n = {
      minConfidence: Number(v.minConfidence), positiveMinSentiment: Number(v.positiveMinSentiment),
      mildMax: Number(v.mildMax), moderateMax: Number(v.moderateMax), seriousMax: Number(v.seriousMax),
      alertMinSeverity: Number(v.alertMinSeverity),
    };
    if (!(n.minConfidence >= 0 && n.minConfidence <= 1)) return setErr("Confidence must be between 0 and 1.");
    const ints = [n.positiveMinSentiment, n.mildMax, n.moderateMax, n.seriousMax, n.alertMinSeverity];
    if (ints.some((x) => !Number.isInteger(x) || x < 1 || x > 100)) return setErr("Scores must be whole numbers from 1 to 100.");
    if (!(n.mildMax < n.moderateMax && n.moderateMax < n.seriousMax && n.seriousMax < 100)) return setErr("Bands must increase: mild < moderate < serious < 100.");
    setErr(null);
    void run("config", () => updateScoringConfig(c.id, n), "Thresholds saved. New feedback uses them straight away.");
  }
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {FIELDS.map((f) => (
        <label key={f.key} className="text-xs font-medium">{f.label}
          <input className={`${fieldClass} mt-1`} type="number" step={f.step} value={v[f.key]} disabled={!editable} onChange={(e) => setV({ ...v, [f.key]: e.target.value })} />
          <span className="mt-1 block text-[10px] font-normal text-muted-foreground">{f.help}</span>
        </label>
      ))}
      {err && <p role="alert" className="text-xs text-destructive sm:col-span-3">{err}</p>}
      <div className="sm:col-span-3">{editable ? <Button size="sm" disabled={busy !== null} onClick={save}>Save thresholds</Button> : <p className="text-xs text-muted-foreground">Only administrators can change scoring thresholds.</p>}</div>
    </div>
  );
}

export function SettingsPage() {
  const profile = useQuery({ queryKey: ["settings", "profile"], queryFn: getMyProfile });
  const team = useQuery({ queryKey: ["settings", "team"], queryFn: listTeam });
  const config = useQuery({ queryKey: ["settings", "config"], queryFn: getScoringConfig });
  const branches = useQuery({ queryKey: ["branches"], queryFn: listBranches });
  const { busy, notice, run } = useAction();
  return (
    <>
      <SectionHeading title="Settings" description="Your profile, branches, team roles and scoring thresholds." />
      <NoticeBar notice={notice} />
      <div className="space-y-4">
        <Panel><div className="p-5">
          <h2 className="mb-3 text-sm font-semibold">Profile and notifications</h2>
          {profile.isPending ? <ListSkeleton rows={1} /> : profile.error || !profile.data ? <LoadError label="Profile" onRetry={() => void profile.refetch()} />
            : <ProfileForm key={profile.data.id + profile.data.fullName + profile.data.whatsappPhone + String(profile.data.notifyWhatsapp)} p={profile.data} busy={busy} run={run} />}
        </div></Panel>
        <Panel><div className="p-5">
          <h2 className="mb-3 text-sm font-semibold">Branches</h2>
          {branches.isPending ? <ListSkeleton rows={1} /> : branches.error ? <LoadError label="Branches" onRetry={() => void branches.refetch()} />
            : <ul className="divide-y text-sm">{(branches.data ?? []).map((b) => <li key={b.id} className="flex justify-between py-2"><span className="font-medium">{b.name}</span><span className="text-muted-foreground">{b.city}</span></li>)}</ul>}
        </div></Panel>
        <Panel><div className="p-5">
          <h2 className="mb-3 text-sm font-semibold">Team and roles</h2>
          {team.isPending ? <ListSkeleton rows={1} /> : team.error ? <LoadError label="Team" onRetry={() => void team.refetch()} />
            : <ul className="divide-y text-sm">{(team.data ?? []).map((m) => <li key={m.id} className="flex flex-wrap items-center justify-between gap-2 py-2"><span className="font-medium">{m.fullName}</span><span className="flex items-center gap-2 text-muted-foreground">{m.branchName}<Pill>{m.role.replaceAll("_", " ")}</Pill></span></li>)}</ul>}
          <p className="mt-2 text-[11px] text-muted-foreground">Only administrators and managers can see the whole team.</p>
        </div></Panel>
        <Panel><div className="p-5">
          <h2 className="mb-1 text-sm font-semibold">Scoring thresholds</h2>
          <p className="mb-3 text-xs text-muted-foreground">Used by the analysis and routing workflows.</p>
          {config.isPending ? <ListSkeleton rows={1} /> : config.error ? <LoadError label="Thresholds" onRetry={() => void config.refetch()} />
            : !config.data ? <p className="text-xs text-muted-foreground">No scoring configuration found.</p>
            : <ConfigForm key={config.data.id + JSON.stringify(config.data)} c={config.data} editable={profile.data?.role === "admin"} busy={busy} run={run} />}
        </div></Panel>
      </div>
    </>
  );
}
