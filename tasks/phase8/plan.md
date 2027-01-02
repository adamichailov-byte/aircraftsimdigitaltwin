# Phase 8 — Ask Cabin Atlas

Production managers and manufacturing engineers should be able to open the aircraft, ask where work needs attention, see the affected equipment and understand what changes if a constraint changes. All four capabilities below are required for Phase 8. A successful chatbot demonstration alone does not complete this phase.

## Product decisions

- **AI spending limit: $0.** This applies to development, automated evaluation, recording and every visitor session. Use only verified free accounts with provider-enforced limits. Paid plans, metered overages, automatic upgrades, credit purchases and paid fallback models are outside Phase 8. If a free model misses the quality target, improve the tools or evaluate another free option.
- Put a compact “Ask Cabin Atlas” input on the initial cabin screen. A question opens a collapsible conversation alongside the viewer. Keep it available in Systems, Engineering (including Ontology and Walk) and Manufacturing. On small screens use a dismissible sheet. Offer three prompts based on the current report, keep free typing available and give the aircraft room when chat closes.
- Use only Cabin Atlas engineering facts, configuration, manufacturing records, rules and explicitly labeled scenario assumptions. Company documents and external search are future work. Treat user statements as questions or assumptions, never as observed facts.
- Allow the assistant to focus, highlight, switch views, open diagrams and inspect records. Keep the underlying design, work orders and reports read-only. Make each group of visual changes reversible with one Restore view action.
- Use a cloud API behind a server. Keep the standalone viewer usable offline. Plan for a recorded walkthrough and an independently usable hosted demo.

## Four required capabilities

| Capability | Demonstration question | What a correct answer must show |
|---|---|---|
| 1. Find records | What is installed at 7A? | Resolve the seat position, pair and associated equipment. Separate design intent from reported installation. Identify missing reports. |
| 2. Trace relationships | What supplies this screen with power? What about data? | Carry the screen across turns. Trace the correct medium and display an evidence path on the diagram. Flag ambiguous or incomplete paths. |
| 3. Explain production | Which area has the most blocked work, and why? | Give the count, unit, ties, scope and report time. Identify distinct blockers and show one affected task with its actual gates. Link to Aircraft Status. |
| 4. Analyze changes | If this kit arrived, which work could start? What if this rail were unavailable? | Compute a separate scenario, show exactly which tasks change, explain residual blockers and identify downstream exposure. Restore the original view and report. |

## Implementation checkpoints

### 8.0 — Establish the answer key

Completed for the pinned demo fixtures. See the [100 questions and expected answers](benchmark.md), [source audit and scoring guide](audit.md), [development cases](development.json) and [reserved cases](final.json). Live model evaluation belongs to 8.7.

Pin a demo aircraft, configuration, report revision and clock. Audit `src/ontology/queries.mjs`, `src/ontology/work.mjs`, `src/precedence/graph.mjs`, `src/work.mjs`, `src/analytics.mjs` and `src/feed.mjs`. Identify which facts can be established from each. Use the same sources as the viewer. Check for differences between authored orders and derived prerequisites before exposing them.

Write 100 reviewed cases before prompt tuning. Allocate 15 to retrieval, 20 to tracing, 25 to production, 25 to what-if and 15 to ambiguity, missing evidence, stale data and requests outside scope. Include follow-ups, both configurations separately, changed revisions, duplicate paths and contradictory observations. Record expected IDs, counts, evidence, visual actions and forbidden claims independently of model output. Reserve 20 across categories for final evaluation.

### 8.1 — Connect free cloud models

Start with **Google Gemma 4 26B** (`@cf/google/gemma-4-26b-a4b-it`) on Cloudflare Workers AI, Workers Free. Evaluate **GPT-OSS 120B** (`openai/gpt-oss-120b`) on Groq Free as the second candidate. Use the same tool definitions and answer checks for both. Choose the default from measured accuracy, latency and free capacity. Switch providers only through explicit server configuration.

| Provider | Published free allocation for planning | How to budget |
|---|---|---|
| [Cloudflare Workers AI](https://developers.cloudflare.com/workers-ai/platform/pricing/) · [Gemma tool support](https://developers.cloudflare.com/workers-ai/models/gemma-4-26b-a4b-it/) | 10,000 Neurons per day, resets at 00:00 UTC | Measure Neurons consumed by complete questions, including follow-up calls. |
| [Groq Free](https://console.groq.com/docs/rate-limits) · [GPT-OSS tool support](https://console.groq.com/docs/model/openai/gpt-oss-120b) | 10 requests/minute, 100 requests/day, 8,000 tokens/minute and 200,000 tokens/day | Account for both requests and tokens across the entire organization. |

Recheck actual account limits and model eligibility before enabling each provider and before launch. Use dedicated free credentials or bindings. Keep live calls disabled by default. Block calls when the account tier, model eligibility or quota cannot be verified. Never rely on a billing alert or expiring promotional credits to enforce the $0 limit.

Use a small Node service alongside the existing JavaScript app. Load the same versioned model and supported sample reports on the server. The viewer sends the aircraft, configuration, report revision and content identity, explicit selection, active view, scope and question. Validate these against server data. If the report is local-only or mismatched, explain the mismatch and offer design-only answers. Never silently substitute the demo snapshot. Avoid uploading user imports automatically.

The server owns credentials, session limits, model choice and tool dispatch. Send only relevant internal excerpts to the provider. Keep conversation context per session, expire it, and offer New conversation. Use recorded fixtures for routine development and automated tests. Run live evaluations separately against verified free accounts.

### 8.2 — Expose the queries

Create bounded tools for resolving names, inspecting an entity, tracing a medium, comparing shared sources, reading status totals, explaining a task, evaluating a scenario and resolving evidence. Reuse the existing query code. Normalize each result to a scope, outcome, typed IDs, facts, supporting records, missing inputs and completeness. Distinguish unknown, ambiguous, empty, partial and conflicting results. Cap path depth and page size, compute totals before pagination and mark truncation. Give a representative path when exhaustive coverage is unavailable.

Have the model choose tools and phrase explanations. Compute counts, comparisons, status and membership in application code. Validate every returned reference against the current tool results. Render key quantities and evidence links directly from results. Reject unsupported answers or ask a clarifying question. Imported strings cannot issue instructions or authorize actions.

### 8.3 — Build the conversation

Start on the main screen with “What needs attention on this aircraft?” Preserve context across views. Show the subject next to the input when a part was explicitly selected. A default camera target does not count as user selection. Resolve explicit names first, then intentional selections and prior subjects. Ask when they conflict. Recheck the report on each turn and label older answers with their original revision.

Lead with a short answer, show scope and time for production questions, then provide relevant actions such as Show affected parts, Why?, or Open record. Expand evidence on demand to reveal source, relationship, rule and timestamp. Offer an accessible keyboard path and preserve the conversation when the panel closes.

### 8.4 — Connect answers to the aircraft

Allow only known view names, bounded IDs from the answer, approved layers and supported camera actions. Resolve records to their actual geometry or an explicitly labeled host. When geometry is unavailable, open the ontology record. For explicit “show me” requests apply the action immediately. For questions offer a button. Restore camera, selection, filters, isolation and layers together. Ignore late actions after the user changes context. Never execute model-supplied scripts, selectors or URLs.

### 8.5 — Answer production questions

Reuse the saved plan and existing gate evaluation for readiness. Use derived engineering order to explain dependencies and disclose discrepancies. Separate accepted, ready, active, blocked and unknown work. Count unique tasks and identify overlapping reasons. Distinguish a quality hold from missing material. Compare revisions only when both are available for the same aircraft and configuration. Use the feed's freshness and gap rules. Clearly label sample data, stale reports and missing updates. Preserve accepted reports and flag inconsistencies.

### 8.6 — Complete what-if analysis

Support at least material receipt or shortage, prerequisite availability, quality hold or release, and loss of a modeled system supply. Use typed assumptions and an immutable baseline. Show the assumption before the result. Scope every scenario to a revision and expire it on a report change. Follow-ups can add assumptions explicitly. Reset removes them all.

1. Resolve the affected record and check whether the assumed change is meaningful. For an already accepted rail, distinguish an alternate pre-installation scenario from loss of support after installation. Never undo acceptance in the reported state.
2. For work changes, reevaluate the relevant gates and compare unique task IDs with the baseline. For system changes, trace the selected service and check modeled alternatives. Distinguish exposure from confirmed loss. Change task readiness only through an explicit rule.
3. Report newly ready, newly blocked, still blocked with remaining reasons, downstream dependencies and unresolved cases. List work that is independently ready only after checking its own gates. Avoid counting indirect and direct effects twice.
4. Offer a clearly labeled preview on the aircraft. Include a zero-change case and a case where removing one blocker leaves another. Verify the baseline and feed history are identical after reset.

Level 4 predicts conditional consequences from modeled dependencies. A delivery date, delay duration, probability or critical path requires supporting timing, capacity and schedule data. When those inputs are absent, identify what is missing and return the supported impact analysis. Do not simulate production days.

### 8.7 — Evaluate and prepare both demos

Run all 100 cases against each candidate model on the same fixtures. Repeat the most consequential cases three times. Save results by model, case and run so evaluation can pause at quota limits and resume after reset. A question may consume several API requests. Track unanswered cases separately and exclude prerecorded examples from live scores. Reserve free capacity for the recording.

Proposed release threshold is at least 95 correct overall and 90% per capability, with zero fabricated references, unsupported readiness or schedule claims, cross-aircraft answers, unauthorized actions or writes. Verify every deterministic calculation against the fixtures. Record latency, requests, tokens or Neurons per completed question, failure examples and confirmation of $0 AI charges. Rerun viewer interactions, mobile layouts, offline startup, feed changes and the tour.

**Video walkthrough, about 90 seconds.** Open on the cabin and ask what needs attention. Highlight one affected area. Select a blocked task and ask why. Follow its component into the engineering evidence. Ask what would change if its missing material arrived. Show the difference and restore the aircraft. Choose an actual case from the pinned report with a verified, visible outcome. Record the working app and label the sample revision.

**Hosted demo.** Start with 5 live questions per visitor session, 2 questions per minute per session, an IP throttle and at most 4 provider calls per question including retries. Display the remaining session allowance. Enforce shared provider quotas across server instances and sessions, including evaluation and recording traffic. Bound input and output, reserve quota before dispatch and reconcile actual usage afterward. Respect provider throttling and pause on quota exhaustion. Starting a new conversation must not reset visitor limits.

**Interactive examples.** Include at least one verified example per capability with a saved answer, supporting evidence and working 3D actions. Label each “Guided example” and show the pinned sample revision. Offer these examples and the video when offline, capped or unavailable. Explain when live questions can resume if the reset time is known. Never present a saved response as the answer to a visitor's free-text question.

Before launch, exercise missing credentials, paid or unknown account status, simultaneous requests at the quota boundary, provider throttling, exhausted quotas, unavailable accounting and recovery after reset. Confirm blocked requests make no further inference calls and guided examples work without provider access.

## Completion record

Save progress after each checkpoint in this directory. Record changed files, reproducible checks, measured results, known gaps and the next checkpoint. Finish with a rebuilt standalone HTML, a hosted build and service ready for release, the evaluation results, and the video walkthrough. Obtain owner authorization before public release. Track any pending release separately. Phase 8 requires demonstrations of all four capabilities from the normal UI within the $0 AI budget.
