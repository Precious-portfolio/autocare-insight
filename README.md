# AutoCare Insight

**AI-assisted customer feedback and reputation management for a multi-branch car service business.**

![Lovable](https://img.shields.io/badge/Frontend-Lovable-blue) ![Supabase](https://img.shields.io/badge/Backend-Supabase-green) ![n8n](https://img.shields.io/badge/Automation-n8n-orange) ![TypeScript](https://img.shields.io/badge/Language-TypeScript-blue) ![Status](https://img.shields.io/badge/Tests-15%2F15%20passed-brightgreen)

An independent portfolio project by **Amaka Precious Emelike**. It is a fictional business with fictional data. It has not been used commercially.

[Watch the 3-minute demo](https://drive.google.com/file/d/1Shh_SR_9TuNO6Zwx6x9flioNvS3IK2XE/view?usp=sharing) | [Live app](https://apex-autocare-insight.lovable.app)

## Problem

A multi-branch car service business gets inconsistent feedback. Negative comments go unnoticed, mild and serious complaints are treated the same, repeat dissatisfied customers are not escalated, and managers check several channels to see what is happening.

## Solution

When a job is completed, the system sends the customer a secure feedback link. The reply is scored for sentiment, severity and confidence, checked against the customer's history, and routed to the right place. Managers see everything in one dashboard, split by branch.

**Humans stay in control:** no reply is sent and no review is published automatically.

## Architecture

![Architecture](screenshots/02-architecture.png)

Full diagrams: [docs/architecture.md](docs/architecture.md)

## Routing

| Feedback | Result |
|---|---|
| Positive | Ready-to-post queue. A human reviews and posts it. |
| Mild negative (first time) | Private queue and an AI draft reply |
| Severe negative | Private queue, draft reply and manager alert |
| Repeat negative customer | Escalated to a manager regardless of severity, with a draft reply |
| Uncertain or invalid AI output | Human review. Nothing is guessed. |

## Main features

- Job completion triggers a feedback request with a hashed, expiring token
- Public feedback form with server-side token validation
- Mock AI scoring: sentiment, severity, confidence, themes (validated JSON)
- Repeat-customer detection by customer ID
- Draft replies that quote the customer's complaint
- Manager alerts with acknowledge and resolve, plus optional WhatsApp notification
- Human review queue for uncertain feedback
- Role-based access (admin, manager, branch manager, staff) with Row Level Security
- Failure handling: error logging, safe retries, idempotency checks

## How it works

1. Staff mark a job complete. Supabase calls **n8n WF1**, which creates the request and link.
2. The customer submits feedback. An Edge Function saves it first, then calls **WF2**.
3. **WF2** scores it. **WF3** routes it. **WF4** notifies managers. **WF5** catches failures and retries.
4. The Lovable dashboard reads the results under Row Level Security.

## Dashboard preview

![Dashboard](screenshots/01-dashboard.png)

## Testing

15 test cases run manually against the deployed system. All 15 passed. Four issues were found and fixed during testing. Details and evidence: [docs/testing.md](docs/testing.md).

## Documentation

- [Architecture](docs/architecture.md)
- [Testing](docs/testing.md)
- [Limitations](docs/limitations.md)
- [Case study](docs/case-study.md)

## Setup

Requires free accounts for Supabase, n8n Cloud and Lovable. Run the SQL in `supabase/migrations/` in the Supabase SQL Editor, deploy the Edge Functions in `supabase/functions/`, import the workflows from `n8n/workflows/`, and set the secrets listed in `.env.example`. Never commit keys.

## Scope and limitations

- AI runs in **mock mode** (rule-based). A real provider would replace the scoring and draft nodes.
- Feedback links are **simulated**, not emailed.
- WhatsApp alerts are optional and use a temporary Meta test token.
- Draft replies are templates that quote the customer's words.
- No automated unit tests or CI test runs.
- n8n Cloud trial workflows were exported as JSON.

## License

MIT
