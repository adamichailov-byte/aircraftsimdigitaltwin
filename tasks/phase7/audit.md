# Phase 7 verification | Cabin Atlas

## Seat attachment update

See [rail verification](rails.md) for the current totals, active R1 rule and revised sample reports. The following review records the original Phase 7 baseline before adding rail work.

## Scope

The viewer proposes task order for the existing RA-52 sample. Rules operate on imported operation roles, typed task subjects, fixtures and engineering facts. The saved graph still controls status. Matching that graph checks consistency with the demo policy. It does not establish real-world installation requirements.

| Configuration | Design entities | Assertions | Tasks | Electrical | Seats | Passenger services | Direct matches | Missing / extra |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| A | 13,857 | 28,951 | 536 | 249 | 104 | 104 | 457 | 0 / 0 |
| B | 13,858 | 28,965 | 537 | 249 | 105 | 104 | 458 | 0 / 0 |

Neither sample has a cycle or redundant direct order. The 160 additional entities per configuration are required service inputs for displays, charging outlets and access points. Each slot has a distinct binding to its current interface. Unplugging a service no longer erases its requirement. Coverage counts from the [Phase 6 audit](../audit.md) describe the earlier projection.

## Try these examples

1. Open Manufacturing → Aircraft status → Connector kit 07L missing → Why this order? The two endpoint mounts and the cable retention task must precede connection under the demo policy. Expand the seven upstream tasks, then Evidence and assumptions. The W4 proofs include the port, carried connection, cable endpoint and both task bindings. The material receipt changes eligibility only. Inspection waits for connection.
2. Open Compare builds → Why this order? B requires the shield check between data connection and verification. Removing the shield task leaves an incomplete explanation. The ordinary check cannot bypass it.
3. Choose a seat pair and its mounting operation. A missing attachment map leaves structural prerequisites unknown. In Engineering relationships the rail links describe relative position only.

## Reproducing the comparison

Run node tests/precedence.mjs and node tests/ontology.mjs from the repository root. The rules test removes all saved prerequisites from the facts passed to the generator, compares exact ordered pairs and checks every aircraft JSON evidence locator used by a proposal. It removes facts individually to exercise negative cases. Reordered assertions produce identical results. A change to the saved baseline alone has no effect on rule output.

For programmatic use pass a design from designFor to orderFor or explainOrder in src/precedence/graph.mjs. The latter accepts a task ID and optional matching observations. Ancestor and descendant queries return one shortest witness per task. Parallel candidates have no ordering path in the proposal graph. They can still share resources or access. Gap, stale and historical indicators accompany recorded task states. A candidate delay is not an observed delay.

One local Node timing sample with the design already loaded measured 57 ms for the first order index on A and 25 ms for B. Repeated explanations of the 7L join averaged 0.20 ms and 0.15 ms respectively over 100 calls. These exclude browser rendering and design construction.

## Limits to retain

- The engine uses the same inventory of existing operations and task subject mappings as the saved plan. The sequencing policies were chosen with knowledge of the current demo. New task discovery and automatic rule approval are outside scope.
- 104 seat feet have no authored support assignment. Twelve railBelow links concern six seat pairs. The remaining twenty pairs have no rail coverage. Test-only 2L mappings yield four witnesses for two operations, or one shared prerequisite. No synthetic support task enters either aircraft.
- Local saddles and covers only support local reasoning. The source lacks general access envelopes and load paths. The earlier geometry limitation on individual generator primitives remains. Generated routes are imported geometry, excluded from order proofs.
- A rule can explain an existing operation without modeling every possible constraint. General AI use still needs bounded question handling, review of unsupported requirements, ambiguity and incomplete-path handling beyond these queries. No AI service, scheduling, external data connection or deployment was added.
