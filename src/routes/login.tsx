import { createFileRoute } from "@tanstack/react-router";
import { LoginPage } from "@/components/autocare/login-page";
import { routeHead } from "@/lib/route-head";

export const Route = createFileRoute("/login")({
  head: () => routeHead("Sign in", "Sign in to the AutoCare Insight customer feedback workspace."),
  component: LoginPage,
});