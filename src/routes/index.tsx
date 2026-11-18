import { createFileRoute } from "@tanstack/react-router";
import { ProtectedApp } from "@/components/autocare/app-shell";
import { DashboardPage } from "@/components/autocare/dashboard";
import { getDashboardData, listRecentFeedback } from "@/services/feedbackService";
import { listAlerts } from "@/services/alertService";
import { routeHead } from "@/lib/route-head";

export const Route = createFileRoute("/")({
  head: () => routeHead("Dashboard", "Customer feedback, sentiment and reputation overview for Apex AutoCare Group."),
  loader: ({ context }) => Promise.all([
    context.queryClient.ensureQueryData({ queryKey: ["dashboard", "all"], queryFn: () => getDashboardData("all") }),
    context.queryClient.ensureQueryData({ queryKey: ["recent-feedback", "all"], queryFn: () => listRecentFeedback(5, "all") }),
    context.queryClient.ensureQueryData({ queryKey: ["manager-alerts", "all"], queryFn: () => listAlerts("all") }),
  ]),
  component: () => <ProtectedApp><DashboardPage /></ProtectedApp>,
  errorComponent: ({ error }) => <div role="alert" className="p-8">Dashboard couldn’t load: {error instanceof Error ? error.message : String(error)}</div>,
  notFoundComponent: () => <div className="p-8">Dashboard not found.</div>,
});
