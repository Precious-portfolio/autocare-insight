import { createFileRoute } from "@tanstack/react-router";
import { ProtectedApp } from "@/components/autocare/app-shell";
import { DashboardPage } from "@/components/autocare/dashboard";
import { routeHead } from "@/lib/route-head";

export const Route = createFileRoute("/")({
  head: () => routeHead("Dashboard", "Customer feedback, sentiment and reputation overview for Apex AutoCare Group."),
  component: () => <ProtectedApp><DashboardPage /></ProtectedApp>,
  errorComponent: ({ error }) => <div role="alert" className="p-8">Dashboard couldn’t load: {error instanceof Error ? error.message : String(error)}</div>,
  notFoundComponent: () => <div className="p-8">Dashboard not found.</div>,
});
