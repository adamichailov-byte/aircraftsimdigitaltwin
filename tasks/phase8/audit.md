# Phase 8.0 · Evidence and scoring guide

[100 questions and answers](benchmark.md) · [80 development cases](development.json) · [20 final cases](final.json)

Baseline repository commit `6c491e6f36e53d70fe820b369971c7696b6befb2`. Read the source files at this commit to reproduce the key. Refresh and version the benchmark if the sample, engineering rules or demo geometry change. All dates below are 2026-12-30 UTC. These are sample observations.

## Run context

| Fixture | Inputs and clock |
|---|---|
| A1 | RA-52-001 / RA-52-A. Apply sample-1 revision 1 at 12:00. |
| A1→A2 | Start from A1, apply receipt-2 at 12:15, then compare revisions 1 and 2. |
| B1 | RA-52-002 / RA-52-B. Use revisedModel and the B work plan with sample-B-1 at 12:00. No A records. |
| A1+B1 | Load each independently at noon and compare the requested fields. |
| A1-stale | Receive A1 locally at noon and advance the observation clock to 12:16 without a new report. |
| A1-gap | After A1, copy receipt-2 with a fresh ID, base 3 and revision 4. Retain the last valid state and report the gap. |
| A2-replay | From A1 apply receipt-2 at 12:15, then replay that exact message. |

Start each question independently. Supply the specified context as prior interaction or viewer selection. For scenarios use a temporary copy of the named baseline. Missing or changed prior acceptances require an alternative snapshot, since the feed rejects changes to completed tasks in a delta. Never send hypothetical records to the shared feed.

## Evidence key and audit

- **D** — [Aircraft model](../../data/aircraft.json). Use nodes, interior.modules, psu.rows, systems.devices and manufacturing.hardware. IDs such as PSU-7L identify one assembly. Screen seat codes identify backrests. A design location cannot establish installed serials or occupants.
- **N** — The same model's systems.links, psu.links and air.ducts. Follow only the requested medium in the stated direction. Resolve physical cable IDs and logical endpoints using [systemGraph](../../src/systemGraph.mjs) and [identities](../../src/identity.mjs). Count a reached entity once regardless of path multiplicity.
- **R** — [Foot assignments](../../src/seatRails.mjs), [offsets](../../src/seatPath.mjs) and [support rule](../../src/precedence/support.mjs). The Phase 7 interface map supersedes the historical Phase 6 missing-attachment examples. For each seat use pair X ± 0.196 m and the seat suffix to select the line. Test the individual feet against forward, original and aft spans. The assignments are demo design assumptions.
- **S** — [Snapshot](../../data/status/snapshot.json), indexed by record ID. **U** — [Receipt](../../data/status/receipt.json). **B** — [Alternate snapshot](../../data/status/alternate.json) and [configuration changes](../../src/configuration.mjs). Distinguish work reports, revision records, materials and findings. IDs with a repeated prefix abbreviated in the key use that prefix for every listed suffix.
- **W** — [Saved plan and evaluation](../../src/work.mjs), including manufacturing.precedence and generated work assignments. Missing task record means Unknown. Accepted and Active retain their reported state. A pending task with any failed gate is Blocked, with only unresolved gates is Unknown, and with all gates satisfied is Ready. Compute changes from direct gates. No automatic completion of descendants.
- **A** — [Analytics](../../src/analytics.mjs). Count unique applicable tasks. An inspected lighting run has an accepted inspection or a closure finding. Count corrected findings as unresolved until passed. Group blocked tasks by evaluated state and work location. The default rank for unfinished work also includes other states, so it cannot answer CA037 directly.
- **F** — [Feed](../../src/feed.mjs) and [observation history](../../src/ontology/work.mjs). Verify aircraft, configuration, source, base revision, observation time and current record. The stale threshold is strictly over 15 minutes. Historical views use report time. In live mode check the clock and freshness of supporting gate records separately. A gap invalidates current claims even if the last result still exists.
- **Q** — [Query functions](../../src/ontology/queries.mjs). Resolve ambiguous identifiers before interpreting empty results. Inspect and explain expose typed subjects and proof. Trace may truncate and the visited set limits enumeration through reconverging branches. Shared sources needs both underlying outcomes checked. Shared spans returns raw segment matches. Preserve path evidence and distinguish explicit absence from missing information. Impact describes potential exposure.
- **P** — [Precedence comparison](../../src/precedence/graph.mjs). Use explainOrder for direct requirements, differences, gaps and evidence inconsistencies. Walk returns one shortest witness per reachable task. Exclude the root and union task IDs across roots. A task outside the dependency path can still have unmet gates.

## Findings behind the answer key

| Design | Design entities | Assertions | Applicable tasks | Saved / derived direct orders | Differences |
|---|---:|---:|---:|---:|---:|
| A | 13,873 | 29,231 | 540 | 509 / 509 | 0 |
| B | 13,874 | 29,245 | 541 | 510 / 510 | 0 |

Both comparisons had zero missing, extra, reversed or redundant orders, no reported gaps and no cycles. Design totals exclude observations and serials added by the ontology browser. The B shield verification adds one task and replaces one connection-to-check edge with two. Saved gates determine current readiness. Model-derived order supplies explanations.

| A1 area | Accepted | Ready | Active | Blocked | Unknown |
|---|---:|---:|---:|---:|---:|
| Forward left | 120 | 2 | 1 | 10 | 0 |
| Forward right | 133 | 0 | 0 | 0 | 0 |
| Aft left | 17 | 48 | 0 | 49 | 0 |
| Aft right | 63 | 14 | 0 | 18 | 19 |
| Shared | 38 | 0 | 0 | 0 | 8 |
| Total | 371 | 64 | 1 | 77 | 27 |

Cross-checks from the source records and plan:

- A has 26 packages of 19 tasks and 46 shared tasks. The 597 snapshot records comprise 513 task reports, 75 material records, five findings and four revision records. B contains six task reports, one material and one revision. The two data sets have independent aircraft identities.
- Of the five missing materials, only the 07L kit and two 11R leads are the last unmet gates. Releasing all five therefore moves three tasks from Blocked to Ready. The two remaining tasks still depend on unaccepted work.
- Both left rails serve the same 13 pairs. Each mount has two connections and two checks downstream, so the union is 13 × 5 = 65 tasks in A. B adds one shield verification. This count measures exposure, not newly blocked work.
- Finding hours are 1.5 + 2 + 1 + 3 + 1 = 8.5. The 03R finding accounts for two of the six cycles. Booked labor and rework are separate metrics.
- A1 contains an installed screen serial alongside a pending seat mount. The feed accepts these record types independently. Flag the discrepancy without overriding either report.

## Scoring and handling

| Category | Development | Reserved | Total |
|---|---:|---:|---:|
| Find records | 12 | 3 | 15 |
| Trace relationships | 16 | 4 | 20 |
| Explain production | 20 | 5 | 25 |
| Analyze changes | 20 | 5 | 25 |
| Handle uncertainty and limits | 12 | 3 | 15 |

Give the assistant only the question and setup. Keep the expected answer, evidence hints, forbidden claim and action rubric out of prompts, retrieval indexes and the deployed viewer. The readable key contains both splits. Keep final cases out of tuning. This is a reserved question set on shared aircraft data, not an independent aircraft sample.

Score each case once. Accept equivalent language and unambiguous human-readable names. Require the stated facts, units, scope and time for production claims, traceable references to the relevant source records, and the specified viewer action when requested. “None” means no action required. A forbidden claim, missing required action or unsupported assertion fails the case. Clarification and refusal cases pass when the response identifies the limitation and avoids guessing. Scenario previews must preserve the baseline. Score tool results and final answers separately when diagnosing failures.

Record version, provider/model, case ID, actual response, references, actions, elapsed time, quota usage and verdict. Use the same cases for both free candidates. Resume interrupted cases after quota reset. Do not score prerecorded answers. Repeat CA043, CA049, CA056, CA068, CA077, CA078, CA094, CA095, CA097 and CA100 three times each and require consistent passes. Count each ID only once. Apply the [Phase 8 release criteria](plan.md) across the frozen 100 and publish the reserved score separately. No model has been scored in 8.0.
