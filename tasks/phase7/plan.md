# Phase 7 | Explainable assembly precedence

**Subsequent update** — The seat support experiment has been superseded by the [RA-52 demo rail mapping](rails.md). Original planning assumptions follow.

**Goal** — Given a task on a specific design, answer what must happen first, which modeled relationships justify that order, what could proceed independently and what remains unknown. Separately show which current observations satisfy the existing gates. Keep the five systems, offline viewer, simple Aircraft status and existing operation IDs. No scheduling, new system, task authoring screen, external service or chatbot.

Read [the review](review.md) and [implementation checklist](todo.md). This is a proposed RA-52 demo policy. Matching an old order does not certify a process.

## First example to build

Select W-LT-07L as a cable. Resolve its carried power transfer and both equipment interfaces. The join operation requires the cable retained and both endpoints mounted. These prerequisites can converge in any order allowed by their own predecessors.

```text
access → route → retain ─────────┐
site J-FL   → mount J-FL ────────┼→ join → inspect → close
site LT-07L → mount LT-07L ──────┘
```

The three direct parents have four additional distinct ancestors. The connector kit is a material condition on join. With the snapshot, show the missing kit. With receipt, join becomes Ready and inspect remains Blocked. Neither action changes the seven ancestors. J-FL is shared, so deduplicate its mount across branches. A missing endpoint association should yield an incomplete join explanation even if all reported gates pass.

## Architecture and trust

1. **Inputs.** Freeze a configuration-specific view of engineering facts, task identities, action roles, scoped subjects and fixtures. Adapt the existing verbs at one boundary. Validate against task parts, medium, configuration and actual typed connection IDs. Bind a task's primary workpiece separately from participating equipment. A join acts on three parts but terminates one cable. A seat check covers a feed with several loads. Do not assign one check per load.
2. **Rule policy.** Each rule records ID, version, scope, applicable configurations, positive predicates, excluded cases, rationale, source of the assumption and review status. Distinguish design, illustrative assumption and verification policy. No generic “connected means installed first.” An approved demo rule licenses one direction between specified operation roles. A broader policy needs separate review.
3. **Inference.** Give rules a restricted fact reader. Exclude precedes, requiresPriorTask, task order in arrays, plans, scope, packages, reports, deadlines and old reason text. Existing task inventory can be imported independently of prerequisites. For sensitivity tests strip the projected edges after loading, before rule execution. Use immutable, typed bindings and stable IDs. Report missing, conflicting, ambiguous or inapplicable matches explicitly. Never guess the first target.
4. **Output.** Key direct proposals by configuration, before ID and after ID. Keep an array of independent proofs per pair. Each proof includes rule and version, concrete bindings, assertion IDs, source fields, assumptions and limitations. Verify every premise resolves within this design and reaches a source or explicitly identified policy. Reject circular proof, missing premise, unsupported origin and wrong medium. Keep unresolved evaluations separate with expected role, relevant subject and reason.
5. **Comparison.** Compare immediate pairs against imported orders only after deriving. Report exact match, baseline only, proposal only, reverse conflict and redundant via longer path. Report incompatible cycles in each graph and their tentative union with a witness path and rule IDs. Never union into production state automatically. Sort outputs deterministically. Total counts alone cannot pass.
6. **Queries.** Return direct predecessors, all distinct ancestors with a witness path, descendants potentially affected by a hypothetical delay, and parallel candidates with no ordering path either way. Absence of a path proves only that no order is known in the selected graph. Expose completeness and assumptions. Never claim resources, access or labor are available.
7. **Live state.** Keep evaluate authoritative. Read material, findings, acceptance, freshness and gaps separately by aircraft and revision. Preserve Unknown and historical Accepted. Flag inconsistent observations without rewriting facts. If a proposed predecessor is unmet, describe a difference for review. Do not change status. Cache static proposals by design and rule version, independently of reports.

## Candidate rule catalog

Counts are direct pairs expected on intact inputs. Evaluate each row only within the listed scope. Rules encode proposed demo assumptions about workflow. Geometry identifies affected objects where supported. It does not dictate the sequence.

| ID | Required binding and reason | A | B |
|---|---|---:|---:|
| F1 | Same equipment with explicit mountedOn cradle and matching fixture. Verify site before mounting so the interface position can be checked. | 32 | 32 |
| W1 | Same carried cable, access and route operations with matching local fixtures. The example policy checks access before routing. | 31 | 31 |
| W2 | Cable retainedBy its own saddle. Route before retaining that span. | 31 | 31 |
| W3 | Cable and matching retention fixture. Retain before joining to avoid relying on a connector for support in this demo. | 31 | 31 |
| W4 | Resolve carriedBy, startsAt and endsAt, interface owners and cable endpoint facts. Require each distinct endpoint mount before joining that cable. | 62 | 62 |
| W5 | Same cable and endpoints. Join before inspecting the termination. | 31 | 31 |
| W6 | Same coveredBy fixture and matching inspection and closure. Example policy keeps that local point accessible through inspection. | 31 | 31 |
| S1 | Incoming power or data feed to a hosted SEB. Mount its exact seat pair before connecting each feed. | 52 | 52 |
| S2 | Connect before checking the same ordinary feed. Exclude the shielded variant by design applicability. | 52 | 51 |
| S3 | B shielded data feed ZONE-FL to SEB-7L with revised 7A branch. Connect → shield → check. Missing shield task yields a gap, never an ordinary bypass. | 0 | 2 |
| P1 | Identify support via PSU localPlenum BOX. Require panel support before supply at that box with the two fitted vents. | 26 | 26 |
| P2 | Same panel's two call switches through hasPart. Require support before the bundled call connection. | 26 | 26 |
| P3 | Same panel's source and two oxygen-fed masks. Require support before the bundled hose operation. | 26 | 26 |
| P4 | Both masks storedBehind the same commanded lid. Verify release after that panel's hose operation by demo policy. | 26 | 26 |
| **Total** | **Unique immediate pairs** | **457** | **458** |

Cross-check P1–P4 using full panel membership and actual action subjects. The separate return grille gets no support prerequisite from proximity. Two mask witnesses support one pair. Oxygen flow, lid storage and release command retain different meanings. W1 and W6 imply no cabin-wide access envelope. W4 includes all five upstream cables. Power and data checks on one seat remain independent. The shielded material stays a gate. Never promote 78 materials, report findings, common hubs, shared paths or the 340 unscoped catalog items into new tasks.

## Move beyond reproducing existing work

**Validation by change.** Remove a baseline pair only. The candidate must survive and appear as proposal only. Remove an engineering premise only. The affected proposal must disappear with a reason, even if its old edge remains. Reverse an old order and return a cycle witness. Swap two hosts, remove a mask association, cross-wire a cable endpoint and delete the B shield operation in isolated fixtures. Each test must localize the failure. A receipt or camera change must leave the proposal set identical.

**First new rule experiment — seat support.** Use 2L as a positive test only in a synthetic, opt-in fixture. Current six pairs with rail coverage and twenty without coverage must all return insufficient evidence. Record what is missing for each pair. Do not extend rails or create real work in the viewer.

- Supply an explicit reviewed mapping from each required foot slot to a particular support interface, applicable design, and the operation establishing that support. Identify whether the prerequisite is installation or acceptance. Require a complete set and an assumption that support must be established before mounting.
- In a test fixture, map four foot slots to two supports with two distinct operations. Expect two direct parents of seat mount and four evidence paths. One shared operation yields one parent. Omit one foot or provide conflicting supports and mark the result incomplete, withholding the proposed set. A corresponding 7L query must remain unknown.
- A floor panel, trim strip, crossbeam or rail below a seat cannot substitute for this mapping. To assert floor → rail → seat, each additional interface, task and rule needs its own evidence. Until reviewed, keep these facts out of A and B.

**Later access experiment.** A new cross-component closure rule would need an operation requiring an identified access region, a closure that obstructs it in the applicable state, explicit alternatives and an agreed ordering policy. Sharing a route or fixture alone is insufficient. Defer this until a supported example exists.

## Presentation and exit

Start with headless tests. Then add one collapsed “Why this order?” section within the existing task detail. Show direct reasons first, a separate material or inspection line and a small comparison warning only when needed. Expand to evidence and ancestors. Keep existing selection and return navigation. No second planning surface.

Phase 7 is complete when every current pair is accounted for, every proposal is explainable, mutation tests discriminate changes, unknowns remain visible, and status is unchanged. Adoption as an authoritative rule set is a separate decision. Phase 8 can consume bounded queries only after testing refusal to infer missing facts, including unsupported seat attachments and stale readiness.
