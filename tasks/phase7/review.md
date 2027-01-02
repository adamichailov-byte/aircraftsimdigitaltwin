# Phase 6 review | RA-52

**Decision** — Keep the model and begin Phase 7 in comparison mode. Defer authority over readiness and future AI answers. Phase 6 covers the current inventory well. Several checkmarks in [the original handoff](../todo.md) overstate evidence quality, especially steps 6, 14–16 and 18.

## What I checked

Reviewed the local working tree including uncommitted changes. Ran npm.cmd run check successfully, covering ontology, Phase 5, routing, PSU and exercises. Used separate in-memory Node probes on the original and deliberately altered inputs. No viewer rebuild, browser review or physical aircraft validation in this pass.

The [audit](../audit.md) totals reconcile with the focused suite. A has 13,697 entities and 28,791 assertions. Tests inspect 897 catalog entries, check 682 link rows and distinguish 630 transfers from 52 storage facts. Typed occurrence and transfer identities for W-LT-07L, separate power and content paths for 7A, and distinct work scope and task subjects are worth keeping. The 3,991 mapped rows include derived work and scope. They do not measure independent evidence or physical completeness.

## Required before relying on generated answers

1. **High · A recorded rule result can pass as its own proof.** [work.mjs](../../src/ontology/work.mjs#L32) projects existing prerequisites. [verifyProof](../../src/ontology/index.mjs#L85) accepts a nonempty evidence array with zero premises. In A, filtering assertions by first evidence origin derived and empty premises returned 10,008, including all 208 planner-generated orders and 832 generated actsOn assertions. For support:PSU-7L → oxygen:PSU-7L, explain stops at workPlan v1. This is evidence of planner behavior, insufficient to justify an independent engineering decision. Some results are legitimate imports. Classify those explicitly and require resolvable inputs plus a versioned rule for inferences. A baseline edge must never prove a proposed edge. Test by removing one required binding while keeping baseline order intact.
2. **High · A missing connection erases the need for it.** [services.mjs](../../src/ontology/services.mjs#L219) creates requirements inside the transfer loop. On a clone, omit only the data link targeting IFE-7A and rebuild. Its role still requires wired content but the function has only a power requirement. Separate required service slots from supplied interfaces. Report an unbound slot, preserve the power path and reject mismatched media. Record B inheritance explicitly. Current requirements cover only screens, USB and APs. Leave other functions unknown unless supported. A service need alone never orders assembly.
3. **High for live claims · The projection loses feed integrity.** After the snapshot and local receipt, skip to revision 4 based on 3. The feed rejects it and the [monitor](../../src/monitor.js#L217) warns. [observations](../../src/ontology/work.mjs#L76) still yields Ready for join:W-LT-07L with no gap flag. Keep the last valid state, mark it as historical and suppress current eligibility language until a valid full snapshot. Test recovery and isolate explicit replay from live state.
4. **Medium · Receipt evidence is one update behind.** [feed.mjs](../../src/feed.mjs#L74) pushes history before assigning the new receipt. With a fixed 12:16 UTC clock on 2026-12-30, the sample followed by the local receipt produces history receipts [null, null] while feed.receipt is 1798632960000. Compute once after validation and store on that same revision. Test two different local times, duplicate and rejected batches. Historical freshness should use an explicit evaluation clock, separately from current wall time.

## Remaining boundaries

- [Agent-facing queries](../../src/ontology/queries.mjs) vary in shape. sharedSources reduces ambiguous or unresolved inputs to top-level unknown. sharedSpans returns bare records. Require typed outcomes, path evidence and limitations before exposing these to Phase 8. A visited set supports reachability but cannot promise every alternative path after reconvergence.
- [Inspector](../../src/ontology/inspector.mjs#L31) selects A explicitly. B is verified programmatically. Parameterize before reusing it for B. Warm cache hits in designFor bypass supplied graph and plan validation. Reject mismatches even after caching.
- Feature counts and generator families do not establish one-to-one geometry coverage. Keep the prior audit limitation open. No inferred attachment from pixels, route overlap, seat feet or relative height. Only six seat pairs have railBelow evidence, with twelve relations total. Zero supportedBy assertions. The 32 mountedOn assertions describe illustrative cradles.
- The static model and observations are separated well. Keep lazy rendering, local textContent output and existing evaluator. Avoid rebuilding the full graph for each click. This was a targeted review, not a security or performance audit.

## Independent feasibility experiment

I selected operations by actedOnBy and verb, joined endpoints and hosts through typed neighbors, matched seat connection and check by the exact feed suffix, used a present matching shield task as an intermediate, and deduplicated ordered task ID pairs. For passenger services I traversed localPlenum, hasPart and storedBehind. For wiring I joined mountedOn, carriesConnection, hasSourceEquipment and targetEndOf with same-cable stages. Only after generation did I compare against precedes.

| Configuration | Imported tasks | Original model edges | Planner edges | Matched direct pairs | Missing | Extra |
|---|---:|---:|---:|---:|---:|---:|
| RA-52-A | 536 | 249 | 208 | 457 | 0 | 0 |
| RA-52-B | 537 | 249 | 209 | 458 | 0 | 0 |

This was a read-only feasibility check. It reused existing task definitions and hand-selected order patterns. It tests whether joins are possible. It cannot validate whether those patterns are necessary or discover missing operations. The [plan](plan.md) strengthens these checks, especially for missing shield tasks and local access.
