export type ProfileRole = "admin" | "manager" | "branch_manager" | "staff";
export type Sentiment = "positive" | "neutral" | "negative";
export type Severity = "mild" | "moderate" | "serious" | "severe" | "uncertain";
export type FeedbackStatus = "ready_to_post" | "private" | "escalated" | "human_review";

export interface Organisation {
  id: string;
  name: string;
}

export interface Branch {
  id: string;
  name: string;
  city: string;
  feedbackCount: number;
  averageScore: number;
  positiveRate: number;
}

export interface Profile {
  id: string;
  email: string;
  fullName: string;
  role: ProfileRole;
  organisationId: string;
}

export interface Customer {
  id: string;
  name: string;
  email: string;
  vehicle: string;
  branchId: string;
}

export interface ServiceJob {
  id: string;
  reference: string;
  customerId: string;
  branchId: string;
  service: string;
  completedAt: string;
}

export interface FeedbackRequest {
  id: string;
  customerId: string;
  serviceJobId: string;
  sentAt: string;
  status: "sent" | "responded" | "pending";
}

export interface Feedback {
  id: string;
  customerId: string;
  branchId: string;
  serviceJobId: string;
  rating: number;
  text: string;
  sentiment: Sentiment;
  sentimentScore: number;
  severity: Severity;
  status: FeedbackStatus;
  source: string;
  createdAt: string;
}

export interface SentimentAnalysis {
  feedbackId: string;
  sentiment: Sentiment;
  score: number;
  severity: Severity;
  themes: string[];
}

export interface ResponseDraft {
  id: string;
  feedbackId: string;
  text: string;
  status: "ready" | "pending";
}

export interface ManagerAlert {
  id: string;
  branchId: string;
  customerName: string;
  title: string;
  description: string;
  severity: Severity;
  createdAt: string;
}

export interface HumanReview {
  id: string;
  feedbackId: string;
  reason: string;
  assignedTo: string;
  status: "pending" | "in_review";
}

export interface ScoringConfig {
  positiveThreshold: number;
  negativeThreshold: number;
  severeThreshold: number;
}

export interface DashboardData {
  totalFeedback: number;
  positive: number;
  negative: number;
  averageSentiment: number;
  averageSeverity: number;
  openAlerts: number;
  pendingReviews: number;
  readyToPost: number;
  trend: Array<{ day: string; feedback: number; score: number }>;
  sentimentDistribution: Array<{ name: string; value: number }>;
  branches: Branch[];
  statusOverview: Array<{ name: string; value: number; status: FeedbackStatus }>;
}