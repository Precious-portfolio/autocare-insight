import { createFileRoute } from "@tanstack/react-router";
import { ProtectedApp } from "@/components/autocare/app-shell";
import { AlertsPage } from "@/components/autocare/sections";
import { routeHead } from "@/lib/route-head";
export const Route = createFileRoute("/manager-alerts")({ head: () => routeHead("Manager alerts", "Issues requiring manager attention across Apex AutoCare Group."), component: () => <ProtectedApp><AlertsPage /></ProtectedApp> });