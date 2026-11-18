import { useState, type FormEvent } from "react";
import { useNavigate } from "@tanstack/react-router";
import { CarFront, Eye, EyeOff, LockKeyhole, Mail, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { login } from "@/services/authService";

export function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login(email, password);
      await navigate({ to: "/" });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to sign in. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="grid min-h-screen bg-background lg:grid-cols-[minmax(0,1fr)_minmax(420px,0.88fr)]">
      <section className="relative hidden min-h-screen flex-col justify-between overflow-hidden bg-sidebar p-10 text-sidebar-foreground lg:flex xl:p-14">
        <div className="absolute inset-y-0 right-0 w-20 border-l border-sidebar-border/70" />
        <div className="absolute inset-y-0 right-10 w-px bg-sidebar-border/50" />
        <div className="relative z-10 flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-md bg-sidebar-primary text-sidebar-primary-foreground"><CarFront className="size-5" /></span>
          <span><span className="block text-sm font-semibold">AutoCare Insight</span><span className="mt-0.5 block text-[10px] tracking-[0.12em] text-sidebar-muted">APEX AUTOCARE GROUP</span></span>
        </div>
        <div className="relative z-10 max-w-xl py-10">
          <div className="mb-5 flex items-center gap-2 text-xs font-medium text-sidebar-primary"><ShieldCheck className="size-4" /> CUSTOMER EXPERIENCE, CLEARLY</div>
          <h1 className="max-w-lg text-4xl font-semibold leading-[1.14] tracking-tight xl:text-[48px]">Every customer voice, in one place.</h1>
          <p className="mt-5 max-w-md text-[15px] leading-7 text-sidebar-muted">See what drivers are saying, support every branch, and turn feedback into a better service experience.</p>
          <div className="mt-12 grid max-w-lg grid-cols-3 divide-x divide-sidebar-border border-y border-sidebar-border py-5">
            <div className="pr-4"><div className="text-2xl font-semibold">3</div><div className="mt-1 text-[11px] text-sidebar-muted">Service branches</div></div>
            <div className="px-4"><div className="text-2xl font-semibold">86<span className="text-sm text-sidebar-muted">/100</span></div><div className="mt-1 text-[11px] text-sidebar-muted">Reputation health</div></div>
            <div className="pl-4"><div className="text-2xl font-semibold">78%</div><div className="mt-1 text-[11px] text-sidebar-muted">Sentiment score</div></div>
          </div>
        </div>
        <div className="relative z-10 flex items-center justify-between text-[11px] text-sidebar-muted"><span>© 2026 Apex AutoCare Group</span><span>Customer feedback workspace</span></div>
      </section>

      <section className="flex min-h-screen items-center justify-center px-5 py-10 sm:px-10">
        <div className="w-full max-w-[380px]">
          <div className="mb-10 flex items-center gap-3 lg:hidden"><span className="flex size-10 items-center justify-center rounded-md bg-sidebar text-sidebar-foreground"><CarFront className="size-5" /></span><span className="text-sm font-semibold">AutoCare Insight</span></div>
          <div className="mb-8"><p className="text-xs font-semibold uppercase tracking-[0.12em] text-primary">Apex AutoCare Group</p><h2 className="mt-2 text-[28px] font-semibold tracking-tight">Welcome back</h2><p className="mt-2 text-sm text-muted-foreground">Sign in to continue to your workspace.</p></div>
          <form onSubmit={(event) => void handleSubmit(event)} className="space-y-5">
            <div className="space-y-2"><label htmlFor="email" className="text-xs font-medium">Work email</label><div className="relative"><Mail className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input id="email" type="email" autoComplete="email" placeholder="you@company.com" required value={email} onChange={(event) => setEmail(event.target.value)} className="h-11 pl-10" /></div></div>
            <div className="space-y-2"><div className="flex items-center justify-between"><label htmlFor="password" className="text-xs font-medium">Password</label><span className="text-[11px] text-muted-foreground">Preview workspace</span></div><div className="relative"><LockKeyhole className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input id="password" type={showPassword ? "text" : "password"} autoComplete="current-password" placeholder="Enter your password" required value={password} onChange={(event) => setPassword(event.target.value)} className="h-11 pl-10 pr-10" /><Button type="button" variant="ghost" size="icon" aria-label={showPassword ? "Hide password" : "Show password"} className="absolute right-1 top-1/2 size-8 -translate-y-1/2 text-muted-foreground" onClick={() => setShowPassword((visible) => !visible)}>{showPassword ? <EyeOff /> : <Eye />}</Button></div></div>
            {error && <p role="alert" className="rounded border border-destructive/30 bg-destructive/5 px-3 py-2 text-xs text-destructive">{error}</p>}
            <Button type="submit" disabled={loading} className="h-11 w-full">{loading ? <><span className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" /> Signing in…</> : "Sign in"}</Button>
          </form>
          <div className="mt-6 border-t pt-5 text-center text-[11px] leading-5 text-muted-foreground">Preview access · Enter any email and a non-empty password</div>
        </div>
      </section>
    </main>
  );
}