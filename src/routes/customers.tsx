import { createFileRoute } from "@tanstack/react-router";
import { ProtectedApp } from "@/components/autocare/app-shell";
import { CustomersPage } from "@/components/autocare/sections";
import { routeHead } from "@/lib/route-head";
export const Route = createFileRoute("/customers")({ head: () => routeHead("Customers", "Customer directory for Apex AutoCare Group."), component: () => <ProtectedApp><CustomersPage /></ProtectedApp> });