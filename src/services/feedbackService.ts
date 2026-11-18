import { branches, customers, feedback, serviceJobs } from "./mock/data";
import type { DashboardData, Feedback, FeedbackStatus } from "@/types";

const trendData: DashboardData["trend"] = [
  { day: "Oct 21", feedback: 32, score: 70 }, { day: "Oct 23", feedback: 38, score: 73 },
  { day: "Oct 25", feedback: 35, score: 71 }, { day: "Oct 27", feedback: 46, score: 78 },
  { day: "Oct 29", feedback: 41, score: 76 }, { day: "Oct 31", feedback: 52, score: 83 },
  { day: "Nov 02", feedback: 48, score: 80 }, { day: "Nov 04", feedback: 61, score: 86 },
  { day: "Nov 06", feedback: 54, score: 82 }, { day: "Nov 08", feedback: 68, score: 89 },
  { day: "Nov 10", feedback: 64, score: 87 }, { day: "Nov 12", feedback: 74, score: 92 },
];

export async function getDashboardData(branchId = "all"): Promise<DashboardData> {
  const selectedBranch = branches.find((branch) => branch.id === branchId);
  const factor = selectedBranch ? selectedBranch.feedbackCount / 284 : 1;
  const total = selectedBranch ? selectedBranch.feedbackCount : 284;
  const positive = selectedBranch ? Math.round(total * selectedBranch.positiveRate / 100) : 218;
  const negative = selectedBranch ? Math.round(total * 0.148) : 42;
  return {
    totalFeedback: total,
    positive,
    negative,
    averageSentiment: selectedBranch ? Math.round(selectedBranch.averageScore * 20) : 78,
    averageSeverity: 1.4,
    openAlerts: selectedBranch ? Math.max(1, Math.round(8 * factor)) : 8,
    pendingReviews: selectedBranch ? Math.max(1, Math.round(6 * factor)) : 6,
    readyToPost: selectedBranch ? Math.max(1, Math.round(34 * factor)) : 34,
    trend: selectedBranch ? trendData.map((point) => ({ ...point, feedback: Math.max(1, Math.round(point.feedback * factor)), score: Math.round(selectedBranch.averageScore * 20) })) : trendData,
    sentimentDistribution: [
      { name: "Positive", value: positive }, { name: "Neutral", value: selectedBranch ? Math.max(1, total - positive - negative) : 24 }, { name: "Negative", value: negative },
    ],
    branches: selectedBranch ? [selectedBranch] : branches,
    statusOverview: [
      { name: "Ready to post", value: selectedBranch ? Math.max(1, Math.round(34 * factor)) : 34, status: "ready_to_post" },
      { name: "Private", value: selectedBranch ? Math.max(1, Math.round(18 * factor)) : 18, status: "private" },
      { name: "Escalated", value: selectedBranch ? Math.max(1, Math.round(8 * factor)) : 8, status: "escalated" },
      { name: "Human review", value: selectedBranch ? Math.max(1, Math.round(6 * factor)) : 6, status: "human_review" },
    ],
  };
}

export async function listFeedback(status?: FeedbackStatus): Promise<Feedback[]> {
  return status ? feedback.filter((item) => item.status === status) : feedback;
}

export async function listFeedbackDetails(status?: FeedbackStatus, branchId = "all") {
  return feedback
    .filter((item) => (!status || item.status === status) && (branchId === "all" || item.branchId === branchId))
    .map((item) => ({
      ...item,
      customer: customers.find((customer) => customer.id === item.customerId),
      branch: branches.find((branch) => branch.id === item.branchId),
      job: serviceJobs.find((job) => job.id === item.serviceJobId),
    }));
}

export async function listRecentFeedback(limit = 5, branchId = "all") {
  return feedback.filter((item) => branchId === "all" || item.branchId === branchId).slice(0, limit).map((item) => ({
    ...item,
    customer: customers.find((customer) => customer.id === item.customerId),
    branch: branches.find((branch) => branch.id === item.branchId),
    job: serviceJobs.find((job) => job.id === item.serviceJobId),
  }));
}