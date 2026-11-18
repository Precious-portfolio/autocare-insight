import { createFileRoute } from "@tanstack/react-router";
import { ProtectedApp } from "@/components/autocare/app-shell";
import { BranchAnalyticsPage } from "@/components/autocare/sections";
import { routeHead } from "@/lib/route-head";
export const Route = createFileRoute("/branch-analytics")({ head: () => routeHead("Branch analytics", "Compare customer feedback across Apex AutoCare Group branches."), component: () => <ProtectedApp><BranchAnalyticsPage /></ProtectedApp> });