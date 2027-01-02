# Phase 7 implementation handoff

After approval, work locally in C:\SeniorDesign\AircraftFeasibility. Read [review](review.md), [plan](plan.md), [Phase 6 audit](../audit.md) and [acceptance cases](../cases.md) first. Preserve existing changes and historical Phase 6 documents. Keep the offline viewer and sample data intact. No push or deployment. Do not reinstate Task planning. Save progress in tasks/phase7/progress.md after each checkpoint with test results, actual counts, limitations and next action.

Follow the order below. Each item depends on the previous checkpoint. Use the listed modules as starting points. Add focused tests before changing behavior. Hold the existing work plan fixed as the comparison baseline.

## 0 · Close review findings

- [x] **0a · Feed integrity** (small, src/feed.mjs, src/ontology/work.mjs, tests/ontology.mjs). Reproduce both receipt and gap failures in the review. Verify snapshot → two timed updates → duplicate → gap → full recovery. Check replay clock independently. Run node tests/phase5.mjs and node tests/ontology.mjs.
- [x] **0b · Service requirements** (medium, ontology services, index, queries and tests). Declare supported requirements independently of connectivity. Remove only 7A data and verify two required services, one unbound, power intact. Verify USB, AP and B. Record any changed inventory counts with explanations.
- [x] **0c · Evidence** (medium, ontology index, work, design and tests). Distinguish imported planner results from new derivations. Validate evidence references, rule version and premise closure for rule inputs. Reject circular and missing proof. Test cold and cached configuration mismatch. Document unrelated legacy evidence gaps separately.

**Gate** — npm.cmd run check passes. Baseline work and status counts unchanged. No existing order can serve as an engineering premise.

## 1 · Vertical slice through a single cable

- [x] **1a · Bind operations** (medium, new src/precedence/bindings.mjs and tests/precedence.mjs). Validate typed identity, verb, subject, fixture, endpoints and configuration for W-LT-07L. Reject ambiguous raw cable and missing or multiple bindings. Test projected inputs without baseline orders.
- [x] **1b · Generate and explain** (medium, precedence rules, proof and tests). Apply F1 and W1–W6 to this branch. Verify exactly three direct join parents, seven ancestors, inspect then close, and no order between the two mounts. Remove endpoint evidence and verify the correct gap.

**Gate** — node tests/precedence.mjs passes. Capture one full proof and a failed match. Confirm kit receipt does not change any proposed pair.

## 2 · All existing families

- [x] **2a · Electrical** (small, rules and tests). Expand to 32 cradles and 31 harnesses. Verify 249 unique pairs, including 62 endpoint mounts. Test a shared junction, an upstream harness, swapped endpoints and an unrelated cover.
- [x] **2b · Seats** (medium, bindings, rules and tests). Match S1–S3 across all 26 hosts. Verify 104 A and 105 B pairs. Test 7L B substitution, missing shield, USB exclusion, row 1 versus 10 and left versus right.
- [x] **2c · Passenger services** (medium, bindings, rules and tests). Verify 104 pairs per design, two masks per lid, bundled switches and vents, no inferred return prerequisites. Break one membership at a time.

**Gate** — Compare exact pair sets only after generation. Require zero unexpected differences in intact A and B. Report counts by rule and distinguish multiple proofs from multiple orders.

## 3 · Independent validation and new inference

- [x] **3a · Graph checks** (medium, precedence comparison, queries and tests). Implement immediate, transitive, reverse, redundant and cycle diagnostics. Exercise missing baseline edge, reversed order, duplicate proof and a multi-edge cycle. Compare stable results under input reordering and alternating A/B.
- [x] **3b · Attachment experiment** (small, test fixture and rules). Run the 2L experiment from the plan. Show four witnesses and two parents only in the opt-in test. Confirm no new seat support constraints in either real sample. Report missing facts for all 26 hosts.
- [x] **3c · State boundary** (medium, query adapter and tests). Snapshot, receipt, missing material, active work, finding, stale and gapped feed must preserve original evaluator outcomes and static proposal IDs. Confirm sample Ready count changes 64 → 65 and Accepted stays 367.

**Gate** — Demonstrate a relationship change affects a proposal while deleting an old order alone does not. Record any baseline disagreement for review. Never tune rules by task ID to force parity.

## 4 · Viewer and release checks

- [x] **4a · Read-only explanation** (medium, src/monitor.js, ontology inspector, CSS and browser test). Show the compact explanation in existing detail. Verify correct configuration, keyboard access, navigation, receipt refresh, stale and gap warnings, narrow and desktop layouts. Keep unsupported answers explicit.
- [x] **4b · Integration** (small, package.json, task audit and standalone output). Add precedence checks to npm.cmd run check. Run npm.cmd run build and npm.cmd test. Open rebuilt CabinAtlas.html offline. Verify tour, combined overlays, diagrams and Aircraft status. Compare generated HTML against sources and record timing for first use and repeat selection.

**Return** — Local HTML, test evidence and counts, unresolved differences, a cable proof, B shield example, seat support unknown and one synthetic positive result. Keep rule adoption and AI integration separate.
