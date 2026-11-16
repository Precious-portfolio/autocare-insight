import { branches, customers, feedback, serviceJobs } from "./mock/data";
import type { DashboardData, Feedback, FeedbackStatus } from "@/types";

export async function getDashboardData(): Promise<DashboardData> {
  return {
    totalFeedback: 284,
    positive: 218,
    negative: 42,
    averageSentiment: 78,
    averageSeverity: 1.4,
    openAlerts: 8,
    pendingReviews: 6,
    readyToPost: 34,
    trend: [
      { day: "Oct 21", feedback: 32, score: 70 }, { day: "Oct 23", feedback: 38, score: 73 },
      { day: "Oct 25", feedback: 35, score: 71 }, { day: "Oct 27", feedback: 46, score: 78 },
      { day: "Oct 29", feedback: 41, score: 76 }, { day: "Oct 31", feedback: 52, score: 83 },
      { day: "Nov 02", feedback: 48, score: 80 }, { day: "Nov 04", feedback: 61, score: 86 },
      { day: "Nov 06", feedback: 54, score: 82 }, { day: "Nov 08", feedback: 68, score: 89 },
      { day: "Nov 10", feedback: 64, score: 87 }, { day: "Nov 12", feedback: 74, score: 92 },
    ],
    sentimentDistribution: [
      { name: "Positive", value: 218 }, { name: "Neutral", value: 24 }, { name: "Negative", value: 42 },
    ],
    branches,
    statusOverview: [
      { name: "Ready to post", value: 34, status: "ready_to_post" },
      { name: "Private", value: 18, status: "private" },
      { name: "Escalated", value: 8, status: "escalated" },
      { name: "Human review", value: 6, status: "human_review" },
    ],
  };
}

export async function listFeedback(status?: FeedbackStatus): Promise<Feedback[]> {
  return status ? feedback.filter((item) => item.status === status) : feedback;
}

export async function listRecentFeedback(limit = 5) {
  return feedback.slice(0, limit).map((item) => ({
    ...item,
    customer: customers.find((customer) => customer.id === item.customerId),
    branch: branches.find((branch) => branch.id === item.branchId),
    job: serviceJobs.find((job) => job.id === item.serviceJobId),
  }));
}