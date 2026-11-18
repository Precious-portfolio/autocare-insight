import { createFileRoute } from "@tanstack/react-router";
import { ProtectedApp } from "@/components/autocare/app-shell";
import { FeedbackPage } from "@/components/autocare/sections";
import { routeHead } from "@/lib/route-head";
export const Route = createFileRoute("/feedback")({ head: () => routeHead("Feedback", "Review customer feedback across Apex AutoCare Group branches."), component: () => <ProtectedApp><FeedbackPage title="Feedback" description="Customer feedback from across your service branches." /></ProtectedApp> });