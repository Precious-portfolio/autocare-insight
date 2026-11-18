import { createFileRoute } from "@tanstack/react-router";
import { ProtectedApp } from "@/components/autocare/app-shell";
import { FeedbackPage } from "@/components/autocare/sections";
import { routeHead } from "@/lib/route-head";
export const Route = createFileRoute("/negative-queue")({ head: () => routeHead("Negative queue", "Customer feedback that needs attention from your service team."), component: () => <ProtectedApp><FeedbackPage status="escalated" title="Negative queue" description="Feedback that may need a timely response." /></ProtectedApp> });