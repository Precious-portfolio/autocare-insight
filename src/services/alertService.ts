import { managerAlerts } from "./mock/data";

export async function listAlerts(branchId = "all") {
  return managerAlerts.filter((alert) => branchId === "all" || alert.branchId === branchId);
}