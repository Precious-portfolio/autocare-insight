import { createFileRoute } from "@tanstack/react-router";
import { ProtectedApp } from "@/components/autocare/app-shell";
import { FeedbackPage } from "@/components/autocare/sections";
import { routeHead } from "@/lib/route-head";
export const Route = createFileRoute("/positive-queue")({ head: () => routeHead("Positive queue", "Positive customer feedback ready for a response."), component: () => <ProtectedApp><FeedbackPage status="ready_to_post" title="Positive queue" description="Positive feedback ready for your team's response." /></ProtectedApp> });