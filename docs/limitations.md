# Limitations

AutoCare Insight is an independent portfolio project with fictional data. It has not been used commercially. This page lists what it does not do, and what was found during testing.

## AI

- **Mock mode only.** Scoring is a rule-based keyword scorer. It returns the same JSON a real AI model would, so a real provider could replace it, but these results do not measure real AI accuracy.
- **Draft replies are templates.** They quote the customer's own words and adapt tone to the route, but they read less naturally than a real AI draft.
- **English keywords only.** The mock scorer does not understand other languages, sarcasm or unusual phrasing.

## Notifications

- **Feedback links are simulated.** They are logged and shown on the Service Jobs page. No email or SMS is sent, so delivery failure for customer messages was not tested.
- **WhatsApp is optional.** It uses a temporary Meta test token that expires. Only verified test recipients can be messaged, only the first opted-in manager is notified, and the message uses the `hello_world` template, not the alert text.
- **The token expired during testing.** The failure was recorded, and the token was later renewed.

## Workflows

- **n8n Cloud trial.** The workflows were built on a time-limited trial. They are exported as JSON in `n8n/workflows/`, but they only run while an n8n account hosts them.
- **Retries cover only new feedback.** The retry sweep re-sends feedback stuck at `received`. Feedback stuck at `processing` needs a manual check.
- **Retry sweep timing.** It runs every 15 minutes. During testing it was started by hand once, because the schedule had been set to daily.
- **One token lifetime.** Link expiry is fixed at 168 hours in WF1. The scoring configuration table does not control it.

## Frontend

- **Some figures are placeholders.** The percentage changes on dashboard cards (for example "+12.8%") and the notification dot are not calculated from data.
- **No live updates.** The dashboard refreshes after actions and on reload. Supabase Realtime is not wired in.
- **Browser actions are not all audited.** Only the human review function writes to `audit_logs`. Save, acknowledge and resolve do not.
- **Negative "reviewed" reuses a field.** It uses `publish_status`, which was designed for positive reviews.
- **Human review of a negative item** routes it to the private queue but does not create a draft or manager alert.
- **Service Jobs page is a demo tool.** It stands in for a real workshop system that would complete jobs.
- **Lovable preview.** Inside Lovable's preview panel the login session can be lost. The published site and a separate tab work correctly.

## Security

- **Anon key in the frontend.** This is public by design. Data is protected by Row Level Security, tested for branch and public access.
- **Simulated message stores the raw link.** The log payload for the feedback message contains the token so it can be shown in the demo. A production system would not store it.
- **No rate limiting** on the public form beyond one submission per link.

## Testing

- All 15 tests were run manually. There are no automated unit tests and no CI test runs.
- TC13 and TC14 were first run in an earlier build phase. TC15 was re-run with a screenshot.

## Issues found during testing and fixed

1. Repeat detection counted other customers' complaints. Fixed by filtering history by customer in `Decide Route`.
2. The retry schedule was set to daily. Corrected to 15 minutes.
3. The `Log Retry` node merged two fields. Fixed.
4. The WhatsApp token expired. Renewed.

## Future improvements

- Connect a real AI provider behind the same JSON contract
- Send real email or SMS feedback requests
- Add Realtime updates and calculated trend figures
- Add automated tests and CI
- Self-host the workflows so they do not depend on a trial
