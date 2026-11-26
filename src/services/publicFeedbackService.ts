import { FUNCTIONS_URL } from "@/lib/supabaseClient";

export interface FormInfo {
  job_reference: string;
  service_type: string | null;
  branch_name: string;
}

export class FormError extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.code = code;
  }
}

function friendly(status: number, apiError?: string): string {
  if (status === 404) return "This feedback link is not valid. Please check the link in your message.";
  if (status === 409) return "Feedback has already been sent for this visit. Thank you!";
  if (status === 410) return "This feedback link has expired.";
  if (status === 400) {
    if (apiError?.includes("comment")) return "Please write between 1 and 2000 characters.";
    if (apiError?.includes("rating")) return "Please choose a rating from 1 to 5.";
    return "Something in your answer was not valid. Please check and try again.";
  }
  return "Something went wrong on our side. Please try again later.";
}

async function post(path: string, body: unknown) {
  let res: Response;
  try {
    res = await fetch(`${FUNCTIONS_URL}/${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    throw new FormError("network", "Could not reach the server. Check your connection and try again.");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new FormError(String(res.status), friendly(res.status, data?.error));
  return data;
}

export async function getFormInfo(token: string): Promise<FormInfo> {
  return post("get-feedback-request", { token });
}

export async function submitFeedback(token: string, comment: string, rating: number | null) {
  return post("submit-feedback", { token, comment, rating });
}
