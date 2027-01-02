# Phase 6 • RA-52 coverage and verification

Run `node tests/ontology.mjs --audit` from the repository root. Each source row has one disposition. Targets count the direct mappings recorded in the coverage index. A target can be an entity or an assertion and can appear in more than one mapping. The design totals include generated features, ports, work and representations. They are not a bill of materials.

| Source | Rows | Resolved | Aliases | Partial | Targets |
|---|---:|---:|---:|---:|---:|
| nodes | 122 | 122 | 0 | 0 | 122 |
| definitions | 9 | 9 | 0 | 0 | 9 |
| edges | 222 | 222 | 0 | 0 | 222 |
| systems/devices | 170 | 138 | 32 | 0 | 170 |
| air/units | 192 | 192 | 0 | 0 | 192 |
| psu/parts | 211 | 211 | 0 | 0 | 211 |
| psu/rows | 26 | 26 | 0 | 0 | 26 |
| interior/modules | 208 | 208 | 0 | 0 | 208 |
| manufacturing/hardware | 94 | 94 | 0 | 0 | 94 |
| systems/links | 254 | 254 | 0 | 0 | 1,016 |
| air/ducts | 191 | 191 | 0 | 0 | 764 |
| psu/links | 237 | 156 | 0 | 81 | 792 |
| manufacturing/tasks | 250 | 250 | 0 | 0 | 250 |
| manufacturing/precedence | 249 | 249 | 0 | 0 | 249 |
| manufacturing/plans | 63 | 63 | 0 | 0 | 478 |
| workPlan additional tasks | 286 | 286 | 0 | 0 | 286 |
| workPlan additional prerequisites | 208 | 208 | 0 | 0 | 208 |
| workPlan scope | 999 | 968 | 31 | 0 | 1,030 |

All 3,991 rows have a mapping. The checks found zero rejected or unclassified rows in these collections, zero unresolved mapped targets and no conflicts in the base design. The 32 device aliases share existing electrical occurrences. The 31 scope aliases apply to both a cable and its transfer. The 81 partial PSU links comprise 80 paths to a boundary and one logical call transfer without geometry. The 52 storage relations have no routing requirement.

## Generated records and representation limits

| Design | Entities | Assertions | Tasks | Direct prerequisites |
|---|---:|---:|---:|---:|
| RA-52-A | 13,697 | 28,791 | 536 | 457 |
| RA-52-B | 13,698 | 28,805 | 537 | 458 |

A includes 689 occurrences, 208 seat modules, 94 fixtures, nine source definitions or references, 6,645 features, 1,037 representations, 630 transfers, 1,260 interfaces, 863 routes and 1,144 hosted sections. There are 629 global routes and 234 local PSU details. The 9,236 render spans are generated on demand. Of these, 1,749 have multiple links, involving 277 distinct links.

The geometry test verifies the 17 interior batch layers before and after merging. The feature catalog uses named generator families and groups repeated details such as fasteners and trim by role and count. Source slots retain local positions, Z rotation, shape and layer. The geometry coverage check is at layer and semantic family granularity. It does not individually verify the correspondence between every primitive and every feature, or independently reconcile all generator branches. A merged object can still select its owner. A feature can be explored through the owner's relationships even where it has no separate mesh.

The static design index is cached per model and configuration. The viewer builds it on first expansion of Engineering relationships. One local Node run measured about 886 ms for cold construction, 108 ms for 897 catalog inspections, and 36 ms for 500 cached power traces. These are local observations, not performance guarantees. Reordering source maps preserved the fingerprint, assertion keys and example answers.

## Evidence gaps

- Six seat pairs in rows 1–3 have two geometric rail matches each. The other 20 pairs have no rail match. No seat-foot attachment or structural load path is specified. The seat mount operation has no structural prerequisite.
- ATT, CALL-CTRL and RELEASE lack deck coordinates. The 80 partial routes retain both logical endpoints. The controller-to-panel call link is logical only. Cable cut lengths, connector pinouts and operating limits remain unknown.
- 340 catalog items and 209 link records lack work scope. In A, 509 of 536 tasks have reports. Three material assignments have no observation, all in row 13R. B has six records in its sample. These are distinct coverage measures.
- The existing work graph expresses the example's authored constraints. To infer a floor-before-seat rule, add an explicit mounting interface, the support installation operation, its applicable configuration and a reviewed order rule. A general access rule needs an identified access envelope, obstruction state and affected operation. The local cover example alone cannot supply them.

## Using the result

In Engineering, Systems, Diagram or Aircraft status select an item and expand **Engineering relationships**. Follow a relationship to its target and use the local Back button to return. Expand **Evidence** for source references. Aircraft status includes the current report context. The original model JSON remains available through the existing export.

The browser-independent entry points are in `src/ontology/design.mjs`, `queries.mjs` and `work.mjs`. Call `designFor(model)` or `designFor(model, 'RA-52-B')`. Use `inspect`, `trace`, `sharedSources`, `sharedSpans`, `impact`, `descendants`, `releaseStorage`, `compareDesigns` and `explain` with the resulting design. For historical work use `observations(design, plan, feed, revision)` and pass that result as the build option to inspect. A raw cable ID needs an explicit type. The viewer selects the transfer in Diagram and the occurrence in the part inspector.

The three worked examples in cases.md are executable checks in tests/ontology.mjs. Screen 7A has independent upstream power and data paths. Seat pair 2L has two rails below it and four depicted feet. The 7L connector kit receipt changes the join to Ready while inspection remains Blocked.
