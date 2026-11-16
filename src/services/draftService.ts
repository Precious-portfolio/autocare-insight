import { feedback, responseDrafts } from "./mock/data";
import { customers } from "./mock/data";

export async function listDrafts() {
  return responseDrafts.map((draft) => {
    const item = feedback.find((entry) => entry.id === draft.feedbackId);
    const customer = item ? customers.find((entry) => entry.id === item.customerId) : undefined;
    return { ...draft, feedback: item, customer };
  });
}