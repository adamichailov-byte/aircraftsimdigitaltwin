# Phase 8 progress

## 8.0 — Answer key complete

Pinned the model and sample reports at commit 6c491e6. Reviewed the ontology, work, feed, analytics and precedence logic. Captured the [audit](audit.md), [readable key](benchmark.md) and matching [development](development.json) and [final](final.json) records. The plan links all four artifacts.

To reproduce the baseline, build each design with designFor and read orderFor(design).comparison. Evaluate the A1 snapshot with workPlan and evaluate at the snapshot observation time. Group unique task IDs by plan.locations zone. Build B separately through compareBuilds. See the audit for the expected counts and calculation rules.

All 100 answer records are authored for the example aircraft. The reserved 20 are excluded from tuning. No live model was called or graded. Scenario and viewer actions specify future behavior. No changes to the viewer are needed for this checkpoint.

## 8.1 — Local provider preview

Implemented the [local setup](../../docs/ai-setup.md) with one provider per launch and explicit human verification of free tier, eligibility and quota. Guided examples returned 52 seats and 77 blocked tasks for A1 in Edge. Both adapters handled simulated function calls, malformed responses and HTTP 429 without further dispatch after throttling.

Owner confirmed a successful Cloudflare question in the initial viewer. Groq verification, provider comparison, hosted quota accounting and the full benchmark remain pending. See the [plan](plan.md).

## 8.2 — Grounded queries

The server now exposes typed name resolution, inspection, service traces, shared sources, seat and work totals, blocked areas, task gates, a single material receipt scenario and evidence. It selects the matching report and uses the existing ontology and work evaluation. Results include scope, outcome, typed records, facts, evidence, missing inputs and completeness. Traces use a maximum depth of 12 and evidence lists show up to 12 records.

Verified all ten guided examples and the supporting records control in Edge. Run `node tests/ai-queries.mjs` for repeatable checks across A1, A2, B1 and design-only mode. The live expanded tool selection still needs evaluation. To preserve the free allowance, the model selects one tool and Cabin Atlas formats the explanation locally. Model-generated prose and interactive links into the aircraft remain open. The next planned checkpoint is the 8.3 conversation interface.

## 8.3 — Ask Cabin Atlas

The local AI preview now has a header entry, collapsible conversation and small-screen sheet. The three opening suggestions and follow-up buttons run locally. Custom questions go through Send. The conversation keeps each answer's original report label, exposes supporting records on demand and links to typed ontology records. Explicit selections can be removed from the question. Report changes invalidate report-specific follow-ups. Closing the chat keeps history in the page until refresh or New chat.

Checked the seat selection, cross-view power and data follow-up, ontology navigation, history, keyboard dismissal, reset, mobile layout and A1 to A2 update in Edge. Used local examples and simulated provider calls. Query tests cover explicit names, ambiguous context and missing selections. Live model accuracy remains ungraded.

Next is 8.4, including controlled 3D focus, highlighting, diagram actions and restoring the previous view.
