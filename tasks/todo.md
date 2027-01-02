# Cabin Atlas • Phase 6 implementation handoff

## Prompt for the implementing agent

Work in C:\SeniorDesign\AircraftFeasibility. Implement the Phase 6 ontology for every current modeled family and occurrence. Read [plan.md](plan.md), [coverage.md](coverage.md) and [cases.md](cases.md) before editing. They define the decisions, relationships, exceptions and expected answers. Use the checklist below in order. The first examples are tests of a cabin-wide design. Finish every family before declaring completion.

Inspect Git status and preserve existing work, particularly the removal of Task planning. Keep the five current systems, existing build and report identifiers, offline HTML, tour, Cabin progress, combined overlays and diagram navigation working. Do not introduce new aircraft systems, new physical assumptions disguised as facts, task generation, an AI service or a UI redesign. No push or deployment. Save progress after each checkpoint in this checklist and record the actual tests, counts, unresolved evidence and next action. Keep changes local unless the user gives further instructions.

Use small independent adapters and shared indexes. Suggested new files below are responsibilities, not mandatory filenames. Reuse existing logic and avoid duplicating the viewer graph or feed evaluator. Use pure browser-compatible modules. Build the static index once per design, refresh observations independently and keep render data lazy. Never put a second hand-maintained copy of aircraft.json into the project.

## Checkpoint 1 • Source and identity

- [x] **1. Reproduce the inventory.** Inputs are model/*.py, data/aircraft.json, src/systemGraph.mjs, src/catalog.js and src/identity.mjs. In a focused Node check inventory every source collection, field set and alias. Verify 573 device nodes, 663 identity parts, 897 catalog entries, 94 fixtures and nine definitions. Report any changed baseline with exact affected IDs before interpreting it. Small, no dependencies.
- [x] **2. Implement typed keys and provenance.** Depends on 1. Suggested ontology/identity.mjs and ontology/evidence.mjs under src plus focused tests. Preserve case, slots and raw keys. Verify W-LT-07L has distinct occurrence and transfer keys, and IFE-7A in builds A and B resolves in scope. Test ambiguity and invalid aliases. Medium.
- [x] **3. Implement the relation registry and validation.** Depends on 2. Add ontology/terms.mjs and ontology/index.mjs. Validate legal endpoints, inverse lookup, source references, conflict handling, single-parent constraints and acyclic composition. Check both a repeated assertion with two evidence sources and a conflicting one. Medium.

**Gate.** Run the new focused checks plus npm.cmd run check. Verify source inputs are unmodified. Save an inventory comparison and outstanding gaps.

## Checkpoint 2 • Deck, structure and seat assemblies

- [x] **4. Project every base entity, definition and source edge.** Depends on 3. Adapter for model/model.py and model/lighting.py outputs. Test all 222 edge dispositions, source frames, four openings, spatial predicates, 2L and 7L. Defer carrier joins to task 8 while retaining their source references. Medium.
- [x] **5. Expand location and interior membership.** Depends on 4. Join model/interior.py output with psu.rows and devices. Test all seat slots, 208 modules, 260 module associations and shared versus individual features across both sides. Medium.
- [x] **6. Account for shell and detail geometry.** Depends on 5. Use src/interior.js, src/viewer.js and src/mesh.js. Add a generator-to-owner manifest or equivalent registrations before batching. Verify the named surface families, counts, landmark slots, mirrored seat geometry, nonmoving pockets and merged selection fallback. Medium.

**Gate.** Run focused checks and node tests/check-geometry.cjs. Verify every base entity has source evidence and every visual family has an explicit classification. Record unsupported mount assertions as gaps.

## Checkpoint 3 • Service topology

- [x] **7. Normalize transfers and storage.** Depends on 3–5. Adapt src/systemGraph.mjs output. Check all 682 rows and 1,260 logical endpoint uses. Require medium, direction, provenance and typed references. Test the storage exclusion and ambiguous cable keys. Medium.
- [x] **8. Map all power, data and lighting equipment.** Depends on 7. Join systems.devices, systems.links, lighting endpoints and seat modules. Reconcile 31 explicit cables, four zones and every hosted load. Verify the complete screen case, shared sockets and the USB negative case. Medium.
- [x] **9. Map environmental equipment.** Depends on 7. Use model/air.py output and src/air.js. Verify every duct circuit, radius, branch direction, shared trunk and outlet. Trace the two distinct split stations. Medium.
- [x] **10. Map all overhead service assemblies.** Depends on 8–9. Use model/psu.py output, src/psu.js and src/psuPath.mjs. Verify 26 assemblies, 211 parts, 52 existing vents, logical controllers, call and release boundaries and oxygen storage. Medium.

**Gate.** Run the complete medium matrix in cases.md, node tests/check-routing.mjs and node tests/check-psu.mjs. Include reverse traces and verify a combined system selection cannot multiply physical occurrences.

## Checkpoint 4 • Geometry and work evidence

- [x] **11. Bind routes, sections and visual owners.** Depends on 6–10. Use src/seatPath.mjs, src/psuPath.mjs, src/systemGraph.mjs and src/geometry.js. Verify all 629 drawn transfer paths, 80 boundary paths, 1,144 hosted sections and the shared segment membership sets. Medium.
- [x] **12. Map the 94 fixture records.** Depends on 8. Inspect model/hardware.py and src/hardware.js. Test every owner, local access scope and feature set. Check exercise state cannot change design assertions. Small.
- [x] **13. Map authored work.** Depends on 10–12. Adapt src/work.mjs and src/identity.mjs. Keep actsOn, scope, material, area, package, fixture and precedence relations distinct. Verify A totals, 999 scope keys and the unscoped source sets. Medium.
- [x] **14. Add configuration and reports.** Depends on 13. Use src/configuration.mjs, src/feed.mjs and src/analytics.mjs. Test the B override, sample counts, missing records, correction versus acceptance, serial history, stale data, idempotent receipt, invalid reports and revision gaps. Medium.

**Gate.** Run node tests/phase5.mjs and node tests/check-exercise.mjs plus focused checks. Compare scope sets and states by ID with the current evaluator and preserve existing feed behavior.

## Checkpoint 5 • Prove the ontology is usable

- [x] **15. Implement inspect, trace and shared-source queries.** Depends on 14. Add a pure query module and tests. Require a typed path, evidence and completeness for every result. Run the worked examples and all rows, sides, shared equipment and boundaries. Medium.
- [x] **16. Implement explain and qualified downstream queries.** Depends on 15. Exercise cross-medium requirements, candidate impact, missing evidence, configuration comparison, conflicts and cycle protection. Confirm no change to the authored work DAG. Medium.
- [x] **17. Connect the read model to existing consumers.** Depends on 16. Use small compatibility adapters for the existing Engineering inspector, catalog, diagrams and status as appropriate. Verify that the same selected subject resolves consistently across views. Preserve concise presentation and put evidence behind existing detail affordances. Avoid loading all fine geometry on every interaction. Medium.
- [x] **18. Close the coverage audit.** Depends on 17. Include the focused checks in the normal test command. Produce the source reconciliation and gap report specified in cases.md. Verify determinism and compare startup and repeated selection against the baseline. Small.

**Final gate.** From the repository root run npm.cmd run build and npm.cmd test. Review the standalone CabinAtlas.html and the local preview. Check desktop and narrow views, selection and return navigation, combined systems, diagrams, the tour, a local feed receipt and an offline import. Verify the generated HTML matches the current sources. Record failures and fix regressions. Report completion by source family with explicit evidence gaps. A passing build alone cannot establish coverage.

## What to return

Give the user the updated standalone file, changed files, test results, counts, known limitations and three traceable example answers. Include the precise missing premises for the seat-to-floor rule and other possible future rules. Leave decisions about new engineering assumptions, Phase 7 generation and Phase 8 AI to the next planning discussion.
