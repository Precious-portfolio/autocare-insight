import { useEffect, useState, type ReactNode } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import {
  Activity, AlertTriangle, Bell, Building2, CarFront, CheckCheck,
  ClipboardCheck, Gauge, LogOut, Menu, MessageSquareText, Settings,
  ShieldCheck, Sparkles, Users, Play,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { Profile } from "@/types";
import { getCurrentProfile, logout } from "@/services/authService";
import { listBranches } from "@/services/branchService";
import { getNavCounts } from "@/services/countService";
import { useQuery } from "@tanstack/react-query";

const navigation = [
  { label: "Dashboard", to: "/", icon: Gauge },
  { label: "Feedback", to: "/feedback", icon: MessageSquareText },
  { label: "Positive Queue", to: "/positive-queue", icon: CheckCheck },
  { label: "Negative Queue", to: "/negative-queue", icon: AlertTriangle },
  { label: "Manager Alerts", to: "/manager-alerts", icon: Bell },
  { label: "Human Review", to: "/human-review", icon: ClipboardCheck },
  { label: "Branch Analytics", to: "/branch-analytics", icon: Activity },
  { label: "Customers", to: "/customers", icon: Users },
  { label: "Settings", to: "/settings", icon: Settings },
    { label: "Service Jobs", to: "/demo", icon: Play },
] as const;

function NavItems({ activePath, onNavigate }: { activePath: string; onNavigate?: (() => void) | undefined }) {
  const counts = useQuery({ queryKey: ["nav-counts"], queryFn: getNavCounts, refetchInterval: 30000 }).data;
  return (
    <nav aria-label="Main navigation" className="space-y-1">
      {navigation.map(({ label, to, icon: Icon }) => {
        const active = activePath === to || (to !== "/" && activePath.startsWith(to));
        const count = to === "/manager-alerts" ? counts?.alerts : to === "/human-review" ? counts?.reviews : undefined;
        return (
          <Link
            key={to}
            to={to}
            onClick={onNavigate}
            className={`group flex h-10 items-center justify-between rounded-md px-3 text-sm transition-colors ${active ? "bg-sidebar-accent text-sidebar-accent-foreground" : "text-sidebar-muted hover:bg-sidebar-accent/70 hover:text-sidebar-foreground"}`}
          >
            <span className="flex min-w-0 items-center gap-3">
              <Icon className="size-[17px] shrink-0" strokeWidth={1.8} />
              <span className="truncate">{label}</span>
            </span>
            {count ? (
              <span className="rounded bg-sidebar px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-sidebar-muted">{count}</span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}

function Brand() {
  return (
    <Link to="/" className="flex items-center gap-3" aria-label="AutoCare Insight home">
      <span className="flex size-9 items-center justify-center rounded-md bg-sidebar-primary text-sidebar-primary-foreground">
        <CarFront className="size-5" strokeWidth={2} />
      </span>
      <span className="leading-tight">
        <span className="block text-[14px] font-semibold tracking-tight text-sidebar-foreground">AutoCare</span>
        <span className="block text-[11px] text-sidebar-muted">INSIGHT</span>
      </span>
    </Link>
  );
}

function SidebarContent({ activePath, onNavigate }: { activePath: string; onNavigate?: (() => void) | undefined }) {
  const health = useQuery({ queryKey: ["nav-counts"], queryFn: getNavCounts, refetchInterval: 30000 }).data?.health ?? null;
  return (
    <div className="flex h-full flex-col px-3 pb-4 pt-5">
      <div className="px-2 pb-8"><Brand /></div>
      <div className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-sidebar-muted">Workspace</div>
      <NavItems activePath={activePath} onNavigate={onNavigate} />
      <div className="mt-auto px-2 pt-6">
        <div className="rounded-md border border-sidebar-border bg-sidebar-accent/50 p-3">
          <div className="flex items-center gap-2 text-xs font-medium text-sidebar-foreground"><ShieldCheck className="size-4 text-sidebar-primary" /> Reputation health</div>
          <div className="mt-3 flex items-end justify-between">
            <span className="text-[26px] font-semibold leading-none text-sidebar-foreground">{health ?? "–"}<span className="text-sm font-normal text-sidebar-muted">/100</span></span>
          </div>
          <div className="mt-3 h-1.5 rounded-full bg-sidebar"><div className="h-full rounded-full bg-sidebar-primary" style={{ width: `${health ?? 0}%` }} /></div>
        </div>
        <div className="mt-4 flex items-center gap-2 border-t border-sidebar-border px-2 pt-4 text-[11px] text-sidebar-muted">
          <Building2 className="size-3.5" /> Apex AutoCare Group
        </div>
      </div>
    </div>
  );
}

export function AppShell({ profile, children }: { profile: Profile; children: ReactNode }) {
  const [branch, setBranch] = useState("all");
  const branchQuery = useQuery({ queryKey: ["branches"], queryFn: listBranches });
  useEffect(() => {
    const savedBranch = window.sessionStorage.getItem("autocare-insight-branch");
    if (savedBranch) setBranch(savedBranch);
  }, []);
  useEffect(() => {
    window.sessionStorage.setItem("autocare-insight-branch", branch);
    window.dispatchEvent(new CustomEvent("autocare:branch", { detail: branch }));
  }, [branch]);
  const activePath = useRouterState({ select: (router) => router.location.pathname });
  const firstName = profile.fullName.split(" ")[0] || "Team member";
  const initials = profile.fullName.split(" ").map((part) => part[0]).slice(0, 2).join("").toUpperCase();

  async function handleLogout() {
    await logout();
    window.location.assign("/login");
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[252px] border-r border-sidebar-border bg-sidebar md:block">
        <SidebarContent activePath={activePath} />
      </aside>
      <div className="min-h-screen md:pl-[252px]">
        <header className="sticky top-0 z-20 flex h-[66px] items-center justify-between gap-3 border-b bg-card/95 px-4 backdrop-blur sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="outline" size="icon" aria-label="Open navigation" className="md:hidden"><Menu /></Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-[280px] bg-sidebar p-0 text-sidebar-foreground">
                <SheetTitle className="sr-only">Main navigation</SheetTitle>
                <SidebarContent activePath={activePath} />
              </SheetContent>
            </Sheet>
            <div className="hidden items-center gap-2 text-sm text-muted-foreground sm:flex"><span>Apex AutoCare Group</span><span className="text-border">/</span><span className="font-medium text-foreground">{navigation.find((item) => item.to === activePath)?.label ?? "Workspace"}</span></div>
            <div className="truncate text-sm font-medium sm:hidden">{navigation.find((item) => item.to === activePath)?.label ?? "Workspace"}</div>
          </div>
          <div className="flex shrink-0 items-center gap-2 sm:gap-4">
            <Select value={branch} onValueChange={setBranch}>
              <SelectTrigger aria-label="Select branch" className="h-9 w-[138px] border-transparent bg-muted/70 text-xs sm:w-[170px] sm:text-sm"><Building2 className="size-4 text-muted-foreground" /><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All branches</SelectItem>
                {branchQuery.data?.map((item) => <SelectItem value={item.id} key={item.id}>{item.name}</SelectItem>)}
              </SelectContent>
            </Select>
            <Button variant="ghost" size="icon" aria-label="Notifications" className="relative hidden sm:inline-flex"><Bell /><span className="absolute right-1.5 top-1.5 size-2 rounded-full bg-destructive ring-2 ring-card" /></Button>
            <div className="hidden h-8 w-px bg-border sm:block" />
            <div className="hidden text-right sm:block"><div className="text-xs font-semibold leading-4">{firstName}</div><div className="text-[10px] capitalize leading-4 text-muted-foreground">{profile.role.replaceAll("_", " ")}</div></div>
            <div aria-label={`${profile.fullName}, ${profile.role.replaceAll("_", " ")}`} className="flex size-9 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">{initials}</div>
            <Button variant="ghost" size="icon" aria-label="Sign out" title="Sign out" onClick={handleLogout} className="hidden sm:inline-flex"><LogOut /></Button>
            <Button variant="ghost" size="icon" aria-label="Sign out" title="Sign out" onClick={handleLogout} className="sm:hidden"><LogOut /></Button>
          </div>
        </header>
        <main className="mx-auto w-full max-w-[1600px] px-4 pb-10 pt-7 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}

export function SectionHeading({ title, description, aside }: { title: string; description: string; aside?: ReactNode }) {
  return <div className="mb-6 flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-[25px] font-semibold tracking-tight">{title}</h1><p className="mt-1 text-sm text-muted-foreground">{description}</p></div>{aside}</div>;
}

export function EmptyState({ title, description }: { title: string; description: string }) {
  return <div className="flex min-h-64 flex-col items-center justify-center px-5 text-center"><span className="mb-4 flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground"><Sparkles className="size-5" /></span><h2 className="text-sm font-semibold">{title}</h2><p className="mt-1 max-w-sm text-sm leading-6 text-muted-foreground">{description}</p></div>;
}

export function ProtectedApp({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [checked, setChecked] = useState(false);
  useEffect(() => {
    let active = true;
    void getCurrentProfile().then((current) => {
      if (!active) return;
      setProfile(current);
      setChecked(true);
      if (!current) window.location.replace("/login");
    });
    return () => { active = false; };
  }, []);
  if (!checked || !profile) return <div className="flex min-h-[55vh] items-center justify-center"><div className="size-8 animate-spin rounded-full border-2 border-primary border-t-transparent" aria-label="Loading account" /></div>;
  return <AppShell profile={profile}>{children}</AppShell>;
}
