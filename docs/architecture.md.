# AutoCare Insight: Architecture

AutoCare Insight turns customer feedback from a multi-branch car service business into scored, routed and actionable cases. Humans approve every reply and every public post.

## 1. System overview

```mermaid
flowchart TD
    STAFF["Staff: Service Jobs page"] -->|Mark complete| MJC["Edge Function: mark-job-complete"]
    MJC --> DB[("Supabase PostgreSQL<br/>Auth + RLS + audit")]
    MJC -->|webhook + secret| WF1["n8n WF1: Job completion<br/>creates request and secure link"]
    WF1 --> DB

    CUST["Customer"] --> FORM["Public feedback form<br/>/submit/token, no login"]
    FORM --> SF["Edge Functions: get-feedback-request,<br/>submit-feedback"]
    SF -->|validates token, saves feedback first| DB
    SF -->|webhook + secret| WF2["n8n WF2: Analysis<br/>claim, history, mock AI, validate, store"]
    WF2 --> DB
    WF2 --> WF3["n8n WF3: Routing"]
    WF3 --> DB
    WF3 -->|alert created| WF4["n8n WF4: Manager notifications"]
    WF4 --> DB
    WF4 -.->|optional| WA["WhatsApp Cloud API"]

    ERR["n8n WF5: Failure handling<br/>error catcher + retry sweep"] -.-> DB
    WF1 -.-> ERR
    WF2 -.-> ERR
    WF3 -.-> ERR
    WF4 -.-> ERR

    DASH["Lovable dashboard<br/>queues, alerts, review, analytics"] <-->|reads and updates under RLS| DB
    DASH -->|human review decision| SHR["Edge Function: submit-human-review"]
    SHR --> DB
```

## 2. Routing logic (WF3)

```mermaid
flowchart TD
    A["Analysed feedback"] --> B{"AI valid and<br/>confidence at or above 0.70?"}
    B -- No --> HR["Human review queue<br/>nothing is guessed"]
    B -- Yes --> C{"Polarity"}
    C -- Positive --> POS["Ready-to-post queue<br/>human reviews, copies, posts manually"]
    C -- Negative --> D{"Previous negative<br/>feedback by customer_id?"}
    C -- Neutral or ambiguous --> HR
    D -- Yes --> REP["Escalated, urgent<br/>draft reply + manager alert"]
    D -- No --> E{"Severity"}
    E -- "80 and above" --> SEV["Private queue, urgent<br/>draft reply + manager alert"]
    E -- "below 80" --> MILD["Private queue<br/>draft reply, no alert"]
```

## 3. Components

| Component | Responsibility | Never does |
|---|---|---|
| Lovable (React) | Dashboard and public form | Holds secrets, calls n8n, makes routing decisions |
| Supabase | Data, Auth, RLS, Edge Functions, audit trail | Business orchestration |
| n8n | Triggers, scoring, routing, notifications, retries | Send replies or publish reviews |
| Mock AI | Rule-based scorer returning the same JSON a real model would | Final decisions (output is validated) |

## 4. Workflows

| ID | Name | Trigger | Output |
|---|---|---|---|
| WF1 | Job completion | Webhook from `mark-job-complete` | Feedback request, hashed token, simulated message |
| WF2 | Feedback analysis | Webhook from `submit-feedback` | Validated analysis row, then calls WF3 |
| WF3 | Routing | Webhook from WF2 | Queue, priority, draft, alert or human review |
| WF4 | Manager notifications | Webhook from WF3 | Alert delivery status (simulated or WhatsApp) |
| WF5 | Failure handling | Error trigger and 15-minute schedule | Logged failures, up to 3 retries |

## 5. Reliability and security decisions

- **Feedback is saved before n8n is called.** If n8n fails, the failure is logged and WF5 retries.
- **Idempotency.** Unique constraints and status checks block duplicates: one request per job, one submission per request, an atomic claim on analysis, a `delivery_status` check on alerts.
- **Webhooks use a shared secret header.** Requests without it get 403.
- **Tokens are stored as SHA-256 hashes.** Expired tokens return 410, used tokens 409.
- **RLS limits access by organisation, role and branch.** Browsers cannot insert or delete, and update only specific columns. Privileged writes go through Edge Functions or n8n with the service role.
- **Humans decide.** No reply is sent and no review is posted automatically.

## 6. Known limitations

- AI runs in **mock mode** (rule-based). A real provider needs only to replace the scoring and draft nodes.
- Feedback links are **simulated**, not emailed.
- WhatsApp is optional and uses a temporary test token.
- Draft replies are templates that quote the customer's words.
- The dashboard refreshes after actions and on reload, with no live push updates.
