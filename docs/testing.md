# Testing

All results below come from runs against the deployed system: Lovable (published), Supabase, n8n Cloud, and **mock AI mode**. Evidence screenshots are in `screenshots/`.

## Summary

15 test cases were designed and run. All 15 passed. Three bugs and one misconfiguration were found during testing and fixed. They are listed below.

## Test table

| Test ID | Scenario | Expected Result | Actual Result | Status | Evidence |
|---|---|---|---|---|---|
| TC01 | Job completion creates a feedback request | One request and a hashed token per completed job | Request created, link generated | Pass | [link-generated.png](../screenshots/link-generated.png) |
| TC02 | Duplicate job completion | No second request; `skipped_duplicate` logged | Still one request; duplicate logged | Pass | [duplicate-job-completion.png](../screenshots/duplicate-job-completion.png) |
| TC03 | Positive feedback | `ready_to_post`, no draft, no alert | As expected | Pass | [positive-feedback.png](../screenshots/positive-feedback.png) |
| TC04 | First-time mild negative | `private`, 1 draft, 0 alerts | As expected | Pass | [mild-negative.png](../screenshots/mild-negative.png) |
| TC05 | Severe negative | `private`, urgent, 1 draft, 1 alert | As expected | Pass | [severe-negative.png](../screenshots/severe-negative.png) |
| TC06 | Repeat negative customer | `escalated`, urgent, 1 draft, 1 alert, reason "1 previous" | As expected | Pass | [repeat-negative.png](../screenshots/repeat-negative.png), [repeat-negative2.png](../screenshots/repeat-negative2.png) |
| TC07 | Uncertain feedback | `human_review`, 1 review record | As expected | Pass | [human-review.png](../screenshots/human-review.png) |
| TC08 | Invalid AI output | Rejected, `is_valid=false`, sent to human review | Rejected, `needs_review` | Pass | [invalid-output1.png](../screenshots/invalid-output1.png), [invalid-output2.png](../screenshots/invalid-output2.png) | 
| TC09 | AI or processing failure | Failure logged, feedback kept, then recovered | Failure logged, feedback kept, recovered by the retry sweep | Pass | [14-tc09-failure-logged.png](../screenshots/14-tc09-failure-logged.png), [14b-tc09-recovered.png](../screenshots/14b-tc09-recovered.png) |
| TC10 | Notification failure | Failure recorded | Failed `manager_notified` events logged | Pass | [15-tc10-notification-failed.png](../screenshots/15-tc10-notification-failed.png) |
| TC11 | Branch managers cannot see other branches | Only own branch data | Northside and Riverside managers saw only their own branch | Pass | [17-tc11-northside.png](../screenshots/17-tc11-northside.png), [17-tc11-riverside.png](../screenshots/17-tc11-riverside.png) |
| TC12 | Public cannot read private records | Rejected, no rows | 401 on `feedback`, `customers`, `manager_alerts` | Pass | [18-tc12-public-denied.png](../screenshots/18-tc12-public-denied.png) |
| TC13 | Expired token rejected | 410 `link_expired` | 410 returned | Pass | [16b-tc13-expired.png](../screenshots/16b-tc13-expired.png) |
| TC14 | Duplicate submission blocked | 409 `already_submitted` | 409 returned | Pass | [16-tc14-duplicate.png](../screenshots/16-tc14-duplicate.png) |
| TC15 | Invalid webhook secret rejected | 403 | 403 returned | Pass | [16c-tc15-403.png](../screenshots/16c-tc15-403.png) |

## Bugs found during testing

1. **Repeat detection counted other customers' complaints.** The routing code used every customer's negative history, so first-time complaints were escalated as repeats. Fixed by filtering history by `customer_id` and excluding the current feedback in `Decide Route`. Retested: TC04 to TC06 pass.
2. **Retry schedule was set to daily.** WF5's trigger ran once a day instead of every 15 minutes. Corrected to 15 minutes.
3. **Retry log field error.** The `Log Retry` node merged two fields. Fixed.
4. **WhatsApp token expired.** The temporary token expired and sends failed. The failure was recorded (TC10). The token was renewed and sending works again.

## Test types

- **Integration and end-to-end:** TC01 to TC10 (job, form, Supabase, n8n, dashboard).
- **Security:** TC11, TC12, TC13, TC15.
- **Reliability:** TC02, TC08, TC09, TC10, TC14.
- **Not done:** automated unit tests, and automated CI test runs. All tests were run manually.

## Limits of this evidence

- AI runs in mock mode, so these results do not measure real AI accuracy.
- TC13 to TC15 were first run in earlier build phases. TC15 was re-run with a screenshot.
- Feedback links are simulated, so email delivery was not tested.
