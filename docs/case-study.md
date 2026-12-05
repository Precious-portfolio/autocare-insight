# AutoCare Insight: Case Study

An independent portfolio project by Amaka Precious Emelike. The business, branches and customers are fictional. It has not been used commercially.

## 1. Project overview

AutoCare Insight is a customer feedback and reputation management platform for a fictional multi-branch car service business, "Apex AutoCare Group". When a job is completed, the customer receives a secure feedback link. The reply is scored, checked against the customer's history, and routed to the right place. Managers see everything in one dashboard.

**Stack:** Lovable (frontend), Supabase (PostgreSQL, Auth, Row Level Security, Edge Functions), n8n (automation), mock AI scoring, GitHub.

## 2. Business problem

- Feedback is inconsistent across branches.
- Negative feedback goes unnoticed.
- Mild and serious complaints are treated the same.
- Repeat dissatisfied customers are not escalated.
- Managers check several channels to see what is happening.
- Reply drafts are not consistently available.

## 3. Why the existing approach is insufficient

Sorting feedback into "happy" and "unhappy" loses the difference between a slow service and a ruined car. Relying on whoever sees a message first means a pattern with one customer is missed, and a bad review can appear online before anyone internal knows.

## 4. Objectives

1. Create a feedback request automatically when a job completes.
2. Score sentiment, severity and confidence, not just polarity.
3. Escalate repeat dissatisfied customers regardless of the latest message.
4. Draft a personalised reply for every complaint.
5. Keep humans in control of every reply and every public post.
6. Give managers one dashboard, filterable by branch.

## 5. Proposed solution

Five n8n workflows coordinate the process, with Supabase as the single source of truth and a Lovable dashboard on top.

| Workflow | Role |
|---|---|
| WF1 | Creates the feedback request and secure link |
| WF2 | Claims the feedback once, scores it, validates the output |
| WF3 | Routes it and creates drafts, alerts or review records |
| WF4 | Notifies managers (simulated, WhatsApp optional) |
| WF5 | Catches failures and retries stuck feedback |

## 6. System architecture

Customer, then a public form, then Supabase Edge Functions, then the database, then n8n, then scoring, history check and routing. The dashboard reads the results under Row Level Security. Diagrams are in [architecture.md](architecture.md).

**Why these tools**
- **Lovable:** fast to produce a polished, responsive dashboard, and it syncs with GitHub.
- **Supabase:** one platform for database, authentication, security policies and server functions, with a free tier.
- **n8n:** visual workflows are easy to explain and export as JSON, and standard nodes were enough.

**Alternatives considered:** a custom backend with a separate database (more setup, more cost), or doing orchestration in Edge Functions only (less visible and harder to demonstrate). Trade-off: n8n Cloud is a time-limited trial, so the workflows were exported as JSON.

## 7. Database design

Fourteen tables plus a customer history view, with `organisation_id` on every table. Unique constraints prevent duplicates: one request per job, one feedback per request, one alert per type per feedback, one human review per feedback. Only a hash of each feedback token is stored.

## 8. Feedback collection

Staff mark a job complete. Supabase calls WF1, which creates a request with a random token. The customer opens `/submit/<token>`. Edge Functions validate the token on the server: unknown links return 404, used links 409, expired links 410. **Feedback is saved before n8n is called**, so a workflow failure never loses it.

## 9. Sentiment and severity scoring

Both scores run 0 to 100. Severity bands: mild, moderate, serious, severe. Thresholds are stored in a configuration table, not hardcoded. Output is validated, and invalid or low-confidence results (below 0.70) go to human review.

**Decision:** AI runs in mock mode, a rule-based scorer returning the JSON a real model would. **Why:** the demo costs nothing and is repeatable. **Trade-off:** results do not show real AI accuracy.

## 10. Repeat customer detection

WF3 checks the customer's earlier negative feedback by `customer_id`, not by name. A repeat customer is escalated immediately, even if the latest comment is mild.

**Why:** a pattern with one customer matters more than a single message. The escalation reason is recorded, for example "Repeat negative customer: 1 previous negative feedback, 1 unresolved."

## 11. Intelligent routing

| Case | Result |
|---|---|
| Positive | Ready-to-post queue |
| Mild negative | Private queue and draft |
| Severe negative | Private queue, draft and manager alert |
| Repeat negative | Escalated, draft and manager alert |
| Uncertain | Human review |

## 12. AI response drafting

Every complaint gets a draft that quotes the customer's own words and adapts its tone to the route. In mock mode drafts are templates. A real provider would replace one node.

## 13. Human-in-the-loop design

- **Positive reviews are not auto-published:** a public post is the business's voice, so a person must read it first.
- **Negative feedback stays private:** problems should be handled before they become public.
- **Replies are not auto-sent:** a person edits, approves and sends them, then records it.
- **Uncertain AI results go to a person:** guessing would route cases wrongly.
- **Repeat customers escalate whatever the latest score:** the pattern matters.

## 14. Error handling and reliability

- Feedback is saved first, and n8n failures are logged.
- Idempotency: unique constraints and status checks block duplicates.
- WF5 logs failed executions and retries stuck feedback up to three times.
- Webhooks require a shared secret header (403 otherwise).

## 15. Security decisions

Row Level Security limits data by organisation, role and branch. Browsers cannot insert or delete, and can update only specific columns. Privileged writes use Edge Functions or n8n. The public form reaches data only through Edge Functions.

## 16. Testing and validation

15 test cases were run manually. All passed ([testing.md](testing.md)). Testing found four issues:

1. Repeat detection counted other customers' complaints. Fixed by filtering by customer.
2. The retry schedule was daily instead of every 15 minutes. Corrected.
3. A retry log field error. Fixed.
4. The WhatsApp test token expired. Failure recorded, token renewed.

## 17. Engineering decisions and trade-offs

| Decision | Why | Trade-off |
|---|---|---|
| Mock AI | Free and repeatable | Not real accuracy |
| Simulated links | No email service needed | Delivery untested |
| Save feedback first | Nothing is lost | Extra retry logic |
| Routing rules in code, thresholds in the database | Auditable and adjustable | Rules need a code edit |
| Manual testing | Fast on a small system | No regression safety net |

## 18. Limitations

See [limitations.md](limitations.md). Main points: mock AI, simulated links, optional WhatsApp, no automated tests, trial-hosted workflows.

## 19. Future improvements

A real AI provider behind the same JSON contract, real email or SMS, Realtime updates, automated tests with CI, and self-hosted workflows.

## 20. Conclusion

The project shows a complete loop: a completed job produces a feedback request, a reply is scored and routed using both its content and the customer's history, and managers see the result. It treats AI output as untrusted, keeps people in control of replies and public posts, and records failures instead of hiding them. It is a portfolio demonstration with fictional data, not a commercial product.
