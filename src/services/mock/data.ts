// TEMPORARY MOCK - replaced by Supabase later
import type {
  Branch,
  Customer,
  Feedback,
  FeedbackRequest,
  HumanReview,
  ManagerAlert,
  Organisation,
  Profile,
  ResponseDraft,
  ScoringConfig,
  ServiceJob,
} from "@/types";

export const organisation: Organisation = {
  id: "org-apex",
  name: "Apex AutoCare Group",
};

export const branches: Branch[] = [
  { id: "northside", name: "Northside", city: "Lagos Mainland", feedbackCount: 112, averageScore: 4.7, positiveRate: 84 },
  { id: "riverside", name: "Riverside", city: "Lekki", feedbackCount: 96, averageScore: 4.4, positiveRate: 76 },
  { id: "harbour", name: "Harbour", city: "Victoria Island", feedbackCount: 76, averageScore: 4.2, positiveRate: 71 },
];

export const customers: Customer[] = [
  { id: "c1", name: "Amara Okafor", email: "amara.okafor@example.com", vehicle: "Toyota Corolla", branchId: "northside" },
  { id: "c2", name: "Tunde Balogun", email: "tunde.balogun@example.com", vehicle: "Honda CR-V", branchId: "riverside" },
  { id: "c3", name: "Zainab Bello", email: "zainab.bello@example.com", vehicle: "Lexus RX 350", branchId: "harbour" },
  { id: "c4", name: "Chidi Nwosu", email: "chidi.nwosu@example.com", vehicle: "Hyundai Tucson", branchId: "northside" },
  { id: "c5", name: "Kemi Adebayo", email: "kemi.adebayo@example.com", vehicle: "Mercedes-Benz C-Class", branchId: "riverside" },
  { id: "c6", name: "Bola Adeyemi", email: "bola.adeyemi@example.com", vehicle: "Kia Sportage", branchId: "harbour" },
];

export const serviceJobs: ServiceJob[] = [
  { id: "j1", reference: "AC-20841", customerId: "c1", branchId: "northside", service: "Full service", completedAt: "2026-11-15" },
  { id: "j2", reference: "AC-20832", customerId: "c2", branchId: "riverside", service: "Brake inspection", completedAt: "2026-11-15" },
  { id: "j3", reference: "AC-20819", customerId: "c3", branchId: "harbour", service: "Oil change", completedAt: "2026-11-14" },
  { id: "j4", reference: "AC-20798", customerId: "c4", branchId: "northside", service: "Engine diagnostics", completedAt: "2026-11-14" },
  { id: "j5", reference: "AC-20771", customerId: "c5", branchId: "riverside", service: "Tyre replacement", completedAt: "2026-11-13" },
  { id: "j6", reference: "AC-20755", customerId: "c6", branchId: "harbour", service: "Battery replacement", completedAt: "2026-11-12" },
];

export const feedbackRequests: FeedbackRequest[] = [
  { id: "fr1", customerId: "c1", serviceJobId: "j1", sentAt: "2026-11-15", status: "responded" },
  { id: "fr2", customerId: "c2", serviceJobId: "j2", sentAt: "2026-11-15", status: "responded" },
  { id: "fr3", customerId: "c3", serviceJobId: "j3", sentAt: "2026-11-14", status: "responded" },
  { id: "fr4", customerId: "c4", serviceJobId: "j4", sentAt: "2026-11-14", status: "pending" },
];

export const feedback: Feedback[] = [
  { id: "f1", customerId: "c1", branchId: "northside", serviceJobId: "j1", rating: 5, text: "Really impressed with how quickly the team found and fixed the issue. The car feels like new.", sentiment: "positive", sentimentScore: 0.96, severity: "mild", status: "ready_to_post", source: "Google", createdAt: "2026-11-16T09:42:00Z" },
  { id: "f2", customerId: "c2", branchId: "riverside", serviceJobId: "j2", rating: 2, text: "Waited almost two hours past my appointment and no one let me know what was happening.", sentiment: "negative", sentimentScore: 0.18, severity: "serious", status: "escalated", source: "Google", createdAt: "2026-11-16T08:25:00Z" },
  { id: "f3", customerId: "c3", branchId: "harbour", serviceJobId: "j3", rating: 5, text: "Friendly service and a clear explanation of every charge. Will definitely be back.", sentiment: "positive", sentimentScore: 0.93, severity: "mild", status: "ready_to_post", source: "Facebook", createdAt: "2026-11-15T15:10:00Z" },
  { id: "f4", customerId: "c4", branchId: "northside", serviceJobId: "j4", rating: 3, text: "The repair seems fine, though the final bill was higher than the estimate.", sentiment: "neutral", sentimentScore: 0.52, severity: "moderate", status: "human_review", source: "Google", createdAt: "2026-11-15T12:36:00Z" },
  { id: "f5", customerId: "c5", branchId: "riverside", serviceJobId: "j5", rating: 4, text: "Quick tyre change and a tidy waiting area. Helpful staff.", sentiment: "positive", sentimentScore: 0.82, severity: "mild", status: "ready_to_post", source: "Trustpilot", createdAt: "2026-11-14T16:20:00Z" },
  { id: "f6", customerId: "c6", branchId: "harbour", serviceJobId: "j6", rating: 1, text: "The replacement battery failed again the next day. I need someone to call me today.", sentiment: "negative", sentimentScore: 0.08, severity: "severe", status: "escalated", source: "Google", createdAt: "2026-11-14T10:05:00Z" },
];

export const responseDrafts: ResponseDraft[] = [
  { id: "rd1", feedbackId: "f1", text: "Thank you for sharing this, Amara. We are glad the team got you back on the road quickly.", status: "ready" },
  { id: "rd2", feedbackId: "f3", text: "Thank you, Zainab. It is great to hear the team made everything clear and welcoming.", status: "ready" },
  { id: "rd3", feedbackId: "f5", text: "Thanks for the kind words, Kemi. We appreciate you choosing Apex AutoCare.", status: "ready" },
];

export const managerAlerts: ManagerAlert[] = [
  { id: "a1", branchId: "riverside", customerName: "Tunde Balogun", title: "Long wait without an update", description: "Appointment delay exceeded two hours; customer left without an update.", severity: "serious", createdAt: "2026-11-16T08:25:00Z" },
  { id: "a2", branchId: "harbour", customerName: "Bola Adeyemi", title: "Repeat repair issue", description: "Replacement battery failed the day after service; callback requested today.", severity: "severe", createdAt: "2026-11-14T10:05:00Z" },
  { id: "a3", branchId: "northside", customerName: "Chidi Nwosu", title: "Invoice above estimate", description: "Customer queried the difference between the initial estimate and final bill.", severity: "moderate", createdAt: "2026-11-15T12:36:00Z" },
];

export const humanReviews: HumanReview[] = [
  { id: "hr1", feedbackId: "f4", reason: "Billing concern needs context before response", assignedTo: "Maya Johnson", status: "pending" },
  { id: "hr2", feedbackId: "f6", reason: "Review escalation response before posting", assignedTo: "Jordan Lee", status: "in_review" },
];

export const scoringConfig: ScoringConfig = {
  positiveThreshold: 0.7,
  negativeThreshold: 0.3,
  severeThreshold: 0.15,
};

export const mockProfile: Profile = {
  id: "profile-maya",
  email: "maya.johnson@apexautocare.example",
  fullName: "Maya Johnson",
  role: "admin",
  organisationId: organisation.id,
};