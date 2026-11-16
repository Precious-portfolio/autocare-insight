import { feedback, humanReviews } from "./mock/data";
import { customers } from "./mock/data";

export async function listHumanReviews() {
  return humanReviews.map((review) => {
    const item = feedback.find((entry) => entry.id === review.feedbackId);
    const customer = item ? customers.find((entry) => entry.id === item.customerId) : undefined;
    return { ...review, feedback: item, customer };
  });
}