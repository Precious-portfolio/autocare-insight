import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { routeHead } from "@/lib/route-head";
import { FormError, getFormInfo, submitFeedback, type FormInfo } from "@/services/publicFeedbackService";

export const Route = createFileRoute("/submit/$token")({
  head: () => routeHead("Share your feedback", "Tell us how your visit went."),
  component: SubmitPage,
});

function SubmitPage() {
  const { token } = Route.useParams();
  const [info, setInfo] = useState<FormInfo | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [comment, setComment] = useState("");
  const [rating, setRating] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    let active = true;
    getFormInfo(token)
      .then((i) => { if (active) setInfo(i); })
      .catch((e) => { if (active) setLoadError(e instanceof Error ? e.message : "Something went wrong."); });
    return () => { active = false; };
  }, [token]);

  async function onSubmit() {
    const text = comment.trim();
    if (text.length < 1 || text.length > 2000) {
      setFormError("Please write between 1 and 2000 characters.");
      return;
    }
    setSubmitting(true);
    setFormError(null);
    try {
      await submitFeedback(token, text, rating);
      setDone(true);
    } catch (e) {
      setFormError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-lg rounded-lg border bg-card p-6 shadow-sm sm:p-8">
        <div className="mb-6">
          <div className="text-xs font-semibold uppercase tracking-widest text-primary">Apex AutoCare Group</div>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight">How was your visit?</h1>
        </div>

        {loadError && <p role="alert" className="text-sm text-muted-foreground">{loadError}</p>}
        {!info && !loadError && <div className="h-32 animate-pulse rounded-md bg-muted" aria-label="Loading" />}

        {info && done && (
          <div role="status" className="py-6 text-center">
            <h2 className="text-lg font-semibold">Thank you!</h2>
            <p className="mt-2 text-sm text-muted-foreground">Your feedback has been sent to the {info.branch_name} team.</p>
          </div>
        )}

        {info && !done && (
          <div className="space-y-5">
            <p className="text-sm text-muted-foreground">
              Job {info.job_reference}{info.service_type ? ` · ${info.service_type}` : ""} · {info.branch_name}
            </p>
            <div>
              <div className="mb-2 text-sm font-medium">Rating (optional)</div>
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    aria-label={`${n} star${n > 1 ? "s" : ""}`}
                    aria-pressed={rating === n}
                    onClick={() => setRating(rating === n ? null : n)}
                    className={`size-10 rounded-md border text-sm font-semibold ${rating !== null && n <= rating ? "border-primary bg-primary text-primary-foreground" : "bg-background"}`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label htmlFor="comment" className="mb-2 block text-sm font-medium">Your feedback</label>
              <textarea
                id="comment"
                value={comment}
                maxLength={2000}
                onChange={(e) => setComment(e.target.value)}
                rows={5}
                className="w-full rounded-md border bg-background px-3 py-2 text-sm"
                placeholder="Tell us what went well or what we could improve."
              />
              <div className="mt-1 text-right text-[11px] text-muted-foreground">{comment.length}/2000</div>
            </div>
            {formError && <p role="alert" className="text-sm text-destructive">{formError}</p>}
            <Button className="w-full" disabled={submitting} onClick={() => void onSubmit()}>
              {submitting ? "Sending..." : "Send feedback"}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
