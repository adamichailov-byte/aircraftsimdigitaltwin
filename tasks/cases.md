# Phase 6 • Acceptance cases and worked examples

Treat these as expected answers for the current sample. Implement checks against the actual projection. Derive expected membership independently from the named source records. A passing count can hide one missing item and one duplicate.

## Worked example A • What holds seat pair 2L in place?

| Subject | Relation or property | Object or value | Evidence |
|---|---|---|---|
| mainDeck_row2L | instanceOf | doubleSeat | nodes and definitions, matching CPACS reference |
| mainDeck_row2L | footprint base | [3.33, −0.77, 0] m | nodes.mainDeck_row2L.pos, deck coordinates |
| mainDeck_row2L | placement origin | [2.97, −0.77, 0] m | placementOrigin, distinct from center |
| mainDeck_row2L | railBelow | Fuselage_paxRailL2 | model.py spatial rule using rail center [3.65, −1.02, −0.02] and length 2.5 m |
| mainDeck_row2L | railBelow | Fuselage_paxRailL1 | second spatial match |
| Fuselage_paxPanelL21 | boundedByRail | L2 and L1 rail occurrences | CPACS longFloorBeam references |
| mainDeck_row2L.frame | partOf | mainDeck_row2L | interior.modules |
| Four illustrated feet | featureOf | mainDeck_row2L.frame | interior.js makePair slot expansion |
| Seat foot → actual rail attachment | mountedOn | unknown | no explicit interface mapping in current source |

Expected answer in plain language: “Two rails run beneath seat pair 2L. The model shows four feet. It does not say which foot attaches to which rail.” When asked about 7L, report the missing rail coverage at that station. A user should still be able to inspect 7L's seat frame, screen, wiring and PSU.

For Phase 7, a candidate prerequisite would require an explicit seat-to-support interface, a support installation operation, a seat installation operation, configuration applicability and a reviewed rule requiring the support to be installed first. Record which premises are missing. The current seat-mount task has no upstream support operation. Never invent one during Phase 6. Test that same-station alignment, a visual pad and a rail boundary cannot trigger this rule.

## Worked example B • Screen 7A

The design key for the screen is the tuple [RA-52-A, occurrence, IFE-7A]. The build-specific serial RA52-IFE-7A-02 belongs to the sample report for RA-52-001. Never replace the occurrence ID with that serial.

| Query | Required result |
|---|---|
| Inspect host | mainDeck_row7L with positions 7A and 7B. Carrier slot 7A is distinct from the shared pair and from the 7B carrier. The person viewing the display is unspecified. |
| Trace power | BUS → PDU → ZONE-FL → SEB-7L → IFE-7A. Include W-PDU only in expanded carrier detail. |
| Trace content | MEDIA → SW → ZONE-FL → SEB-7L → IFE-7A. AP-F is a sibling branch. |
| Inspect final data link | Legacy ID data/SEB-7L/IFE-7A. Typed link, source data output for 7A, target screen data input, six ordered sections, assembled endpoints and host. |
| Inspect final power link | Legacy ID power/SEB-7L/IFE-7A. Same equipment pair, separate ports, geometry and medium. |
| Compare USB-7A | Same SEB power output depiction for this slot. Distinct logical transfer. No modeled data path to USB. |
| Compare 7A versus 7B | Shared nearest power and content distributor SEB-7L. Different final links and device occurrences. Shared center armrest counted once. |
| Compare 7A versus 8A | Different zone hubs and boxes. Nearest shared upstream power distributor PDU and content distributor SW. |
| Remove one data path hypothetically | Only IFE-7A is downstream of its final link. Show local content as exposed and the power path separately. Never report an observed failure from hypothetical removal. |
| Inspect work | A has five scoped seat tasks for the display, three for USB-7A. Mount is shared. Counts are sets. |

**Proof shape.** For “why does 7A need the switch?” return the display function's explicit requirement for a wired content input, ordered transfer IDs data/SW/ZONE-FL, data/ZONE-FL/SEB-7L and data/SEB-7L/IFE-7A, and the relevant systems.devices role and systems.links rows. A pure power query must return none of these data assertions. A separate question about switch power can traverse PDU → SW with a labeled change of medium.

## Worked example C • Why is the cable at 7L on hold?

Resolve W-LT-07L to an occurrence, a typed power transfer J-FL → LT-07L, and its work lookup. Show the cable through carriedBy. Show CL-W-LT-07L and CV-W-LT-07L as its two fixtures. Preserve BR-LT-07L as the light's cradle. Its stored route is a five-point polyline with a displayed length of 5.97 m. The endpoint facts are J-FL → W-LT-07L and W-LT-07L → LT-07L.

Direct prerequisites for join:W-LT-07L are retain:W-LT-07L, mount:J-FL and mount:LT-07L. The connector kit is a separate material gate. Recover all reasons from the original edges. Baseline join is blocked. Applying receipt.json makes join ready. The downstream inspect operation remains blocked. Ready means eligible under the example rules. It does not report that anyone completed the connection.

Expected A snapshot counts are 367 accepted, 64 ready, 77 blocked, one active and 27 unknown. After the receipt expect 367, 65, 76, one and 27 respectively at the corresponding observation times. The original snapshot has 593 records comprising 509 task facts, 25 kit facts, 50 lead facts, five findings and four installation revisions. Preserve the three material assignments with no matching report. A cold sample reload restores the original evidence.

## Cabin-wide verification matrix

| Area | Positive test | Counterexample or limit |
|---|---|---|
| Identity | Round-trip every source key and alias. Resolve all 32 device overlaps and all 31 cable/link overlaps by namespace. | Reject a new duplicate ID, a missing target and an unqualified ambiguous alias. |
| Definitions | All 26 seat pairs reference doubleSeat. Two lavatories share their definition. Four doors point to four cutouts. | Changing one occurrence's observation never changes its definition or peers. |
| Structure | Reconcile all 13 source edge kinds and both inverse directions. Five crossbeams reference the correct frames. | No crossbeam 3, no seat-rail inference beyond covered rows, no structural claims for finish strips. |
| Cabin shell | Recover 26 window slots, 24 bin fronts, 24 roof bays, 26 placards, three two-sided EXIT signs and two end caps. | Six rendered sign faces never become six signs. Bin-to-row mapping cannot be assumed. |
| Seats | Expand all 26 hosts, 208 modules, 260 module-device associations, 52 positions, 78 armrests, 104 feet, 52 tray leaves and 52 fixed pocket groups. | Mesh batching, mirror side, exploded offsets and tray motion preserve keys. |
| Addresses | Verify A/B and C/D at rows 1, 7, 8 and 13 and all intermediate positions. Match LT-01L to PSU-1L. | Never use string prefix equality to resolve row 1 versus 10–13. |
| Power | Reconcile all 223 feeds. J-FL reaches seven LT and 14 READ, J-AR six LT and 12 READ. | Reading optics and row lights are distinct. No invented return conductor. |
| Network | SW reaches 52 screens through four zones and 26 SEBs and also reaches two APs. | No USB data path, AP-to-screen path or internet link. |
| Environmental | MIX reaches 52 VENT and 26 DIF via supply. Each side serves 26 vents. Trace GR-7L → R-7L → R-8L → RET-L → COL with separate FILTER → FAN → MIX and OUT branches. | Stop at MIX on a return-only trace. No shortcut between a seat vent and a grille. |
| PSU | For every assembly resolve its host, BOX, LT, lid, source, two vents and six individual electrical, call and mask fittings. Validate every row and seat backlink. | BOX aliases the air plenum. Never add an extra BOX for a panel or duplicate a vent in walk mode. |
| Communication | All 52 switches reach CALL-CTRL then ATT. Preserve seat and logical boundary. | ATT and CALL-CTRL have no asserted deck placement. Shared controller never connects one switch downstream to another. |
| Oxygen | O2-7L feeds just MASK-7A and MASK-7B. Both stored behind DOOR-7L. RELEASE has 26 targets. | No oxygen flow from RELEASE, no air duct to a mask, no supply inferred from a hinge. |
| Routes | 682 legacy link rows, 630 transfers, 52 storage assertions. Every represented segment resolves to all its participating links. Validate 208 hosted paths and 1,144 sections. | Shared span is not shared endpoint. Reversing polyline lookup must preserve transfer orientation. |
| Fixtures | Every cradle, saddle and cover has its expected owner, including upstream harnesses. | Access evidence for a single local span cannot imply the whole route is accessible. |
| Work | Reconcile 536 A tasks, 457 edges and 78 material gates. Light, cable and two reading optics share a ten-task scope. | No summing overlapping scopes, no fabricated work for the 340 unscoped catalog entries. |
| Configuration | B has 537 tasks and 458 edges. The shield check follows connection and precedes data verification. Compare the two changed links and the display explicitly. | A and B can coexist. Component revision B on IFE-9C is compatible with aircraft A. IFE-11D has required B and installed A. |
| Reports | IFE-9C preserves a predecessor serial, LT-05L a repair. Row 6L needs reinspection, row 5L has a passed finding. | A missing update, stale update, local practice action and unknown build never create new accepted tasks. |
| Error handling | Reapplying the same report is idempotent. A valid later full snapshot can restore a gapped feed. | Reject duplicate record IDs, changed completed facts, unknown task IDs, invalid times and cross-build batches atomically. |
| Proof | Every returned assertion has a source path or named derivation to grounded premises. | Inject a cyclic proof, contradiction, reversed transfer, wrong seat suffix and orphan; require precise diagnostics. |

## Completion report

For each source collection record total, uniquely resolved, intentional aliases, grouped details, qualified gaps, rejected and unclassified. Count each source row once by disposition, separately report how many targets it produces. For geometry use generator branch plus slot counts and pre-merge owner mapping. Require zero unclassified sources, unclassified generator branches, ambiguous typed references, ungrounded derived claims and invalid endpoints. Unknown domain facts are valid documented outcomes.

Report missing evidence by topic and scope. Include structural extent by row, unavailable physical routes, locationless boundaries, work scope gaps, task report gaps and configuration-specific exceptions. Keep these measures separate. A single percentage would hide important gaps.

Verify identical answers on repeated builds with the same inputs, reordered source maps, different camera states and cold offline load. Ignore presentation and clock fields when comparing static design data. Review all count changes against source changes before revising the expected numbers.
