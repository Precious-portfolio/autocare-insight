import { createFileRoute } from "@tanstack/react-router";
import { ProtectedApp } from "@/components/autocare/app-shell";
import { SettingsPage } from "@/components/autocare/sections";
import { routeHead } from "@/lib/route-head";
export const Route = createFileRoute("/settings")({ head: () => routeHead("Settings", "Organisation and feedback scoring settings for AutoCare Insight."), component: () => <ProtectedApp><SettingsPage /></ProtectedApp> });