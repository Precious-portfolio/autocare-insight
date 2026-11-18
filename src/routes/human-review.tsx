import { createFileRoute } from "@tanstack/react-router";
import { ProtectedApp } from "@/components/autocare/app-shell";
import { HumanReviewPage } from "@/components/autocare/sections";
import { routeHead } from "@/lib/route-head";
export const Route = createFileRoute("/human-review")({ head: () => routeHead("Human review", "Customer feedback awaiting a team member's review."), component: () => <ProtectedApp><HumanReviewPage /></ProtectedApp> });