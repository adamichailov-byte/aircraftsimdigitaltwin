# Phase 6 • Coverage and relationship catalog

Read with [the identity and evidence contract](plan.md). Counts describe the current input, before creating feature, interface, location or evidence records. IDs are case-sensitive. For every family below expand all occurrences from the named collections, including shared equipment, end rows, both sides and items absent from the main 3D view. Example IDs illustrate the join. They are never an allowlist.

## 1. Source reconciliation

| Source | Observed records | Required treatment |
|---|---:|---|
| data/aircraft.json nodes | 122 | 59 deck and structural objects plus 63 electrical objects. Preserve tag, source, props, position, size, placement origin, routes and branch. |
| definitions | 9 | Four equipment definitions, four cutouts and one frame profile. Preserve source, UID, tag, size and name where present. |
| edges | 222 | Account for every row in the translation table below, including 62 cable endpoint assertions. |
| systems.devices | 170 | Merge 32 existing aliases after checking exact ID, existing flag and compatible electrical kind. Add 138 distinct devices. Keep both property sets. |
| air.units | 192 | Preserve circuit roles, centers and nullable pair references. |
| psu.parts | 211 | 208 local fittings plus three shared logical entities. |
| psu.rows | 26 | Assemblies with host, light, box, lid, source, seat assignment list and center. |
| interior.modules | 26 × 8 | Eight semantic groups per host. Preserve role descriptions, associations and explosion offsets as presentation metadata. |
| manufacturing.hardware | 94 | Separately identified fixtures with owner and center. Include all even if only some appear in the practice scene. |
| systems.links, air.ducts, psu.links | 254 + 191 + 237 | Use systemGraph for legacy keys and route provenance. Separate 630 transfers from 52 storage assertions. |
| manufacturing.tasks, precedence, plans | 250, 249, 63 | Preserve the existing records, their rationale and operations indexes. Reconcile additional JS work records in section 8. |

The current identity index has 663 parts. Catalog adds 26 service assemblies and 208 seat groups for 897 entries. The 94 fixture records and nine definitions bring the pre-expansion inventory to 1,000 distinct typed subjects. That number includes spaces and definitions. It is not an aircraft bill of materials. The system graph has **573** device nodes (170 + 192 + 211). The 663-part identity index additionally includes 31 cables and 59 non-electrical base objects.

## 2. Deck, references and structure

Translate the source edge kind and reverse together. Retain original labels and source evidence even when the canonical orientation is reversed. Each row below is a direct assertion, except the cable expansion described later.

| Original | Count | Canonical forward / inverse | Input and interpretation |
|---|---:|---|---|
| Instance of | 30 | instanceOf / hasInstance | 26 pairs → doubleSeat, two galleys → respective galley definitions, two lavatories → lavatory. |
| Opens at | 4 | opensAt / openingFor | Deck door → its cutout UID. Keep capacity and type on the door. |
| Aligned passage | 4 | alignedWithPassage / alignedWithDoor | Door → passage. Spatial test same side and X difference below 0.01 m. |
| Profile | 6 | usesProfile / profileOf | Frame → ZFrame. |
| Frame reference | 5 | referencesFrame / referencedByCrossbeam | Crossbeam → frameUID. The current crossbeam IDs skip 3. Never fill a sequence gap. |
| Crossbeam reference | 20 | referencesCrossbeam / referencedByRail | Four rails → five referenced crossbeams each. Keep source station order if available. |
| Rail boundary | 12 | boundedByRail / boundsPanel | Six panels → two rails each. Preserve first versus second source UID. |
| Across aisle | 13 | acrossAisleFrom, symmetric | Seat pair ↔ opposite pair at equal X. One unordered assertion. |
| Next row | 24 | nextAft / nextForward | Pair → same Y and 0 < ΔX < 1.3 m. Follow source coordinates. |
| Rail below | 12 | railBelow / belowSeatPair | Pair → rail when X lies strictly inside the rail span and absolute Y difference < 0.51 m. Spatial only. |
| Adjacent passage | 4 | adjacentPassage / adjacentSeatPair | Same side and absolute ΔX < 0.66 m. No path-clearance inference. |
| Feeds | 62 | sourceEndOf / hasSourceEquipment and targetEndOf / hasTargetEquipment | Each source → cable → load pair reconciles with a single power transfer. Preserve both endpoint facts. |
| Above row | 26 | abovePair / overheadLight | Row light → seat pair. Authored location. |

**Address model.** Create one main deck, 13 row addresses, 26 pair positions and 52 seat positions. Use psu.rows.host and seats for the authoritative crosswalk. Example 7L contains A/B and 7R contains C/D. A and D are outboard, B and C are aisle-side given the current signs and offsets. Pair → occupiesPair / occupiedByPair → pair position. Seat position → locatedIn → pair position → row → deck. Preserve Y left negative and right positive. Rows 1–7 and 8–13 define forward/aft electrical and network zones by side. Represent four zone addresses separately from J-* and ZONE-* equipment. Air trunk splits use their own geometry. A space spanning multiple rows may be associated to several addresses without duplicating the space.

**Structural extent.** Frames 1–6, crossbeams 1,2,4,5,6, four rails L2,L1,R1,R2 and panels L21,L22,C1,C2,R21,R22 are partial CPACS exemplars. Read the exact IDs from nodes. Expose footprint limits and source references for each. Only pairs in rows 1–3 on each side have rail-below evidence. Show the other 20 as outside current rail association coverage. No implicit structural continuation from the long decorative track strips. No asserted mass, strength, load limit, support or panel-to-seat fastener from a visual overlap.

**Monuments and openings.** Keep forward and aft galley and lavatory occurrences distinct even where they share a definition. Record yaw, placement origin, footprint and mass with source units. Each monument has an illustrated body, plinth, lateral panels, trim, recessed pulls and upper cap. For galleys use the existing round(depth / 0.48) column rule, two forward and five aft, indexed in local lateral order. Each column depicts a lower face, rails, pull, marker, ledge, and two upper panel sets with handles and inserts. A lavatory has one illustrated front, split seam, handle and indicator. The indicator has no live occupancy meaning. Each of the four doors has surround, leaf, viewport and glazing, handle and paired edge fitting sets. A passage is a spatial region with an overlay. Door markings, visual fittings and adjacency never supply egress or operational claims.

## 3. Interior surfaces and representation coverage

Use src/interior.js envelope and interior, src/viewer.js build, src/geometry.js register and src/mesh.js combine. Register semantic slots before merge. A grouped mesh can resolve to multiple feature records. Prefer host selection when the hit cannot disambiguate. All items in this section are authored depiction unless a separate explicit reference establishes more.

| Render family | Required semantic detail and indexing |
|---|---|
| carpet | Deck floor finish, slab depiction, bilateral edge strips and aisle lines, four long track strips, four foot pads per pair, local floor entry and two underfloor route support depictions per pair. Keep these distinct from structural floor panels and actual rail references. |
| wall-1, wall1 | Left and right inner/outer skins, window surrounds, reveals, glazing, trim, panel seams, lower recesses and end closures. Generate window slots by side and row station after door clearance filtering. Current count 13 per side. The lower recess can be associated with GR-* by row, never counted as a second grille. |
| roof-1, roof1 | Two outer roof halves, 12 inner panel bays per side, edge closures. Three EXIT signs at deck X 1.59, 7.91 and 13.69 each have two rendered faces. Use one sign per station. The roof1 rendering group does not determine lateral position or door assignment. |
| bins-1, bins1 | Two continuous cove bodies, 12 bin fronts per side with recessed handle groups, channel infills and service-panel backing per pair, 26 row placards and two light strips. Bin index and row index are different. Placards label pair positions. Light strips are visual features with no electrical feed evidence. |
| ends | Two end caps with central panels, side trim and repeated ribs. Use end position plus slot. No additional door occurrence. |
| Other rendering helpers | Frame facets depict one frame, duct arrows indicate direction, badges and labels depict their subjects. Section cuts, highlights, hover boxes, ghost copies, background scenery and screen graphics contribute no new inventory. |

An opaque shape with no semantically named function gets a feature-set role like trim, shell detail or repeated fastener depiction under its actual generator owner. Include locator, loop cardinality and reason for grouping. Leave material grade, tooling and independently replaceable status unknown. The implementation audit must list every geometry generator branch, including those hidden by default, and fail on an unclassified branch.

## 4. Seating down to the shared and individual details

For each mainDeck_row{number}{side}, preserve its eight existing module IDs as the first level of decomposition. Use partOf for modules, featureOf for their local details and assignedTo for positions. Keys use actual seat code or a shared slot such as center. The same shape in the cutaway, exploded, walking and installation views has one semantic owner.

| Module | Required detail for each pair | Relationship constraints |
|---|---|---|
| frame | Two common cross tubes, pan support per position, longitudinal track depictions, four foot assemblies with pad and plate, four legs and upper attachments, braces, channel back and flanges on the illustrated routed leg. | Associate SEB with the frame from devices. Track and foot features can be candidate attachment locations. Never claim a CPACS rail mount from a modeled track. |
| trim | Per position pan cushion, back cushion, headrest, bolsters, edge piping, seams and inserts. | Distinguish upholstered surface from shell and frame. Preserve repeated decorative runs as sets. |
| arms | Three armrests in local Y order, each with post, pivot details, pad, cap and trim. | The center serves both positions. Each outer arm serves its adjacent position. 78 armrests cabin-wide, not 104. |
| belt | Two lap-belt sets, each with webbing paths, buckle, tongue and finish details. | Tie to position. Depicted buckle pose gives no engagement status. |
| shell | Two back shells, surrounds, carrier recesses and equipment openings. | One USB association per position. One shell can host several features. |
| tray | Two tray assemblies, leaf, insert, hinge and latch groups plus fixed literature pockets. | Pocket is grouped with tray by the renderer but remains fixed. Use hingedTo / hingeFor only for the moving leaf and its illustrated pivot. |
| carrier | Two backplates, corner fastener sets, mounting surfaces and screen slots. | One IFE per slot, matched by host and seat suffix. Explicitly distinguish a depicted carrier face from a verified mount. |
| loom | Channel inner cover, fastener set, collars, retention and riser details, route associations to the frame, shell and hosted equipment. | The module associates with five devices per pair. The eight hosted paths per pair are referenced separately. Never create extra power or data transfers from the loom. |

Use the module devices arrays for associatedWith qualifiers frame-device, shell-device, display-carrier and harness-participant. They give 1 + 2 + 2 + 5 associations per pair. Confirm all other four module lists are empty. Each SEB, IFE and USB has one host pair. Use hostedByPair / hostsEquipment for systems.devices.host. For a screen or USB use assignedTo with role host-backrest. A screen ID describes where it is mounted in this model. The person looking at it is unspecified.

**Representation pitfalls.** Seat coordinates use local offsets ±0.25 m from pair center, mirrored routing by side and the generator's screen tilt. Store assembled transforms and local offsets separately. Explosion, tray deployment, mask deployment, user isolation and walk-camera positions are view state. A selector such as part:tray resolves only with its host. Cache templates by type but bind occurrences by host and slot. Record actual hinge and flex ownership so an animation cannot change the semantic parent.

## 5. Electrical and entertainment systems

Represent five functional systems with the existing keys power, data, air, call, oxygen. Use medium-specific transfers with the direction below. System membership can overlap. Preserve existing display membership and derive functional roles separately. A UI layer, a component category and a medium answer different questions.

| Medium | Direct relation / inverse | Count | Complete topology rule |
|---|---|---:|---|
| power | suppliesPowerTo / poweredFrom | 223 | BUS → PDU, PDU → four J, J → 26 LT, PDU → MEDIA, SW, two AP and four ZONE, ZONE → 26 SEB, SEB → 52 IFE and 52 USB, LT → 52 READ, PDU → ATT and CALL-CTRL. |
| data | sendsContentTo / receivesContentFrom | 85 | MEDIA → SW, SW → two AP and four ZONE, ZONE → 26 SEB, SEB → 52 IFE. Direction describes local content distribution. |
| supply | suppliesAirTo / suppliedAirFrom | 133 | PACK → MIX, MIX → two SUP, side trunks → 26 T, each T → BOX, each BOX → one DIF and two VENT. |
| return | returnsAirTo / collectsAirFrom | 58 | 26 GR → R, 26 R → next return node toward RET, two RET → COL, COL → FILTER → FAN → MIX and COL → OUT. |
| call | signalsCallTo / receivesCallFrom | 53 | 52 CALL switches → CALL-CTRL → ATT. |
| release | commandsReleaseOf / receivesReleaseFrom | 26 | RELEASE → each DOOR. |
| oxygen | suppliesOxygenTo / receivesOxygenFrom | 52 | Each local O2 → two MASK. |
| houses | stores / storedBehind | 52 | Each DOOR stores two MASK. Contextual containment only. No transfer, port, route or flow. |

The first seven relations are indexed projections of transfer records. Never count the projection again as another transfer. Preserve direct source and target equipment, endpoints, carrier and routes. Use separate logical ports for different media, direction and local service slots. Instantiate one endpoint role per link end (1,260 uses), allow explicit grouping by a common physical socket depiction. Multiple terminals can share a coordinate. Pin layout and actual connector count remain unspecified.

**Power chain.** BUS is the supply boundary. PDU is a distribution device. Four junctions J-FL, J-FR, J-AL and J-AR serve 7, 7, 6 and 6 row lights. LT IDs use two-digit row numbers. The illumination unit is distinct from both READ optics. Keep a named cable W-{target} on each of the original 31 power links. Associate each cable with both device endpoints, the stored polyline and its two Feeds rows. Never walk both the cable-expanded and collapsed versions in one count. Distribution housings, top trim and light lenses are features.

**Media equipment.** MEDIA provides content, SW distributes it, AP-F and AP-A are network endpoints and the four ZONE hubs distribute both services. ZONE-FL is distinct from J-FL. No modeled wireless hops to the screens or external backhaul. SEB has one logical power input and one data input, and per position two power loads and one data load. Record enclosure, top status strip, indicator set, vent slots, side mounts and sockets from systems.js. Indicators are decorative. A screen has face, bezel, housing, rear plate and two input assemblies. USB has housing, inlet, receptacle, insert and visual indicator. The rendered SEB power output for a position is shared by the IFE and USB path starts. Preserve two logical transfers and one illustrated anchor per position. No inferred splitter or circuit protection.

For each display define function local-content-display requiring both its power and data inputs. USB charging has only a modeled power input. AP power and wired uplink are distinct. Define cross-medium dependencies only where source roles explicitly require them. Report missing power evidence on other equipment as unknown. No simulated voltage, load, performance or availability.

## 6. Air, overhead services, communication and oxygen

**Air.** PACK and OUT are inlet and exhaust boundaries. MIX receives supply from PACK and return from FAN. COL collects both sides and splits into exhaust and recirculation. FILTER and FAN lie in that order between COL and MIX. Keep the six distinct. The two SUP risers, two RET collectors, 26 T supply tees, 26 R return tees, 26 BOX distribution plenums, 26 DIF outlets, 52 VENT gaspers and 26 GR return grilles account for the remaining 186 units. Use air.units.pair as associatedPair / hasLocalAirEquipment. Where no pair is present keep shared scope. One station can serve many downstream stations.

Read each of the 191 ducts from source, target, radius, circuit and polyline. Preserve a single transfer identity plus a related duct-run representation with its own geometry and radius. No fabricated serial or material. Follow air.ducts directly. The supply split is at X 7.88 and the return merge at X 8.96. SUP-L reaches T-7L and T-8L first. R-8L and R-9L enter RET-L. Neither system's trunk order follows a generic zone rule. Outlet and grille exchange through shared cabin air. Do not invent a dedicated VENT → GR duct or a measured flow balance. A shared air-volume context is permissible as a spatial grouping only.

Air details from src/air.js include manifold casing and bands, fan casing with end rings, filter with seven pleat depictions, tee and riser collars, box cover, three diffuser slots, seven grille slats and the gasper's concentric bezel, adjustable ball, 16 grip ridges, nozzle and rear socket. Bind each detail to its own unit. Bend spheres and arrows depict the parent duct.

**PSU assembly.** Each of 26 PSU-* records serves exactly one pair and two addresses. Use its explicit host for serves, separate from a structural seat mount. Use lid, source and seat fields for local membership. Each PSU has one lid, one oxygen source and two each of READ, CALL and MASK. Each of those eight local parts has one row reference. Each of two VENT records is an existing air outlet appearing in the panel. Link via fittedInPanel / panelFitting using the PSU seats list and preserve the air owner. Each PSU references one BOX as localPlenum / plenumFor and one LT as lightingUnit / lightingFor. Neither is a duplicate occurrence or proof of physical fastening. DIF and GR share the pair context without becoming panel children.

| Role | Required features, state and exclusions |
|---|---|
| PSU panel | Face, bezel, recess, four corner fastener depictions, two side rails, six rail blocks, three ribs, seven slots and three illustrated terminal blocks. Retain slot labels from psu.js and psuPath.mjs. Terminal art supplies no pinout. |
| BOX | Plenum, inlet and two pictured lower outlet collars in the close-up. Network also has the diffuser branch. Use the topology for branch count. |
| READ | Bezel, optic, lens, housing and contact group. One power transfer from the shared LT. Bright material does not report lamp state. |
| CALL | Switch bezel, button face, pictogram, indicator, housing and connection detail. Each switch serves one seat position. |
| DOOR | Shared mask cover, lip, latch, two hinge groups and illustrated release contact. One release input. Distinguish from deck doors and CV hardware. |
| O2 | Local cylinder depiction, two retaining bands and support details. Two oxygen transfers to this pair only. Supply technology and capacity unknown. |
| MASK | Inlet, flexible hose path, cup, rim, strap, bag and cord details. One seat assignment, one source, one stowage lid. Storage association persists during a visual deployment. |

**Communication.** Preserve 52 distinct CALL → CALL-CTRL signals and a single CALL-CTRL → ATT transfer. Query by originating switch to retain seat context through the shared controller. ATT and CALL-CTRL also each have a PDU power feed. Preserve secondary call membership on power edges. Avoid treating the controller as a power distributor or assigning it an invented cabin location.

**Release and oxygen.** RELEASE is a signal boundary. It reaches 26 lids, each covering two masks. O2-{pair} feeds both local masks. Release, storage and oxygen conveyance are three separate paths. A question about masks behind a commanded lid can traverse release followed by stores as a named query with the change of relationship shown. The result conveys no trigger, successful deployment, oxygen availability, duration or ventilation dependence.

## 7. Routes, interfaces and fixtures

| Route provenance | Count | Interpretation |
|---|---:|---|
| Existing modeled route | 222 | 31 lighting cables plus 191 ducts. Stored geometry, still illustrative. |
| Illustrative route | 327 | 208 seat paths, 52 reading-light paths, 52 mask paths and 15 other equipment connections. |
| Illustrative route to boundary | 80 | 52 switch paths, 26 release paths, two controller/panel power paths. Retain logical endpoints and which end lacks deck coordinates. |
| Logical connection only | 53 | One controller-to-panel call transfer with no geometry and 52 storage references. |

Consequently 629 transfers have a drawn path, including partial paths. A drawing can end before a known logical endpoint. Record logical completeness and geometric extent independently. Each endpoint anchor cites its source: stored center, derived local socket, attachment point, schematic center or unknown. A center used for drawing never implies a measured connector location.

- Preserve ordered route samples and their source frame. For each physical section use routeOwner / ownsRouteSection and optional flexTarget / receivesFlexibleSection. Resolve frame and shell within the host, deck globally, and actual device IDs directly. Preserve medium, order, endpoints, flex flag and section-local frame. Anchor point IDs depend on semantic slot, not floating-point coordinates.
- From seatPath.mjs each of 26 pairs has two inbound routes with four sections each and six outbound routes with six sections each. Inbound travels from the hub via deck, floor entry, frame and SEB input. Outbound travels via SEB, frame, shell and device. This yields 1,144 section records across 208 paths. Preserve 130 power and 78 data paths. Flexible bridges express exploded motion ownership only.
- For PSU service paths use psuPath.fitting and servicePath with the seat index from psu.rows. Preserve local lamp, switch, lid, mask and vent detail representations. Keep supply duct geometry authoritative for the global vent path. A source/target view may choose a different visual termination. Never duplicate a transfer because two representations end at different local points.
- Preserve the current splitTrunks and segmentsFor memberships as derived render data. Of 9,236 rendered segments, 1,749 are shared. A total of 277 distinct links participate in at least one shared segment. Sharing uses medium, owner, flex, host and span criteria. Store the participation of each connection and direction through the span. A shared line, crossing or bundled rendering creates no electrical junction or spliced connection. Treat tessellation counts as renderer checks, never engineering identity.
- Hardware key comes from the dictionary entry, not a missing id property. Each BR-* cradle has one non-cable electrical owner, each CL-* saddle and CV-* cover one W-* owner. Model fixtureFor / hasFixture as authored. Distinguish a designed mounting, retention or access role from an observation that the part was installed. Preserve size if supplied, center, axis and local hinge offsets.
- Each of 32 cradles depicts a plate, edge rails, supports and four bolt groups. Each of 31 saddles depicts its base, side walls, two strap groups with tabs and bolt details. Each of 31 covers depicts leaf, reinforcing details, markings, latch and three hinge pins. Scope coveredBy to the local cable access point. Any access effect belongs to the demonstration's specified state and task rationale. A closed cover is not proof of general inaccessibility.

## 8. Work, status and configuration

Read model/manufacturing.py, src/work.mjs, src/identity.mjs, src/configuration.mjs, src/feed.mjs, src/analytics.mjs and data/status. Preserve these distinct relations.

| Forward / inverse | Meaning |
|---|---|
| actsOn / actedOnBy | Task → explicit task.parts subjects. Retain every part and the first subject used for presentation. |
| usesFixture / fixtureUsedBy | Task → named hardware from task.hardware. |
| indexedUnder / indexesTask | Task → source plan owner, from manufacturing.plans. List order is for browsing. |
| precedes / requiresPriorTask | Task → task, from a direct authored edge with basis and why. Preserve direct versus transitive explanations. |
| requiresMaterial / neededFor | Task → material ID from workPlan.materials. Keep the assignment even if no receipt or shortage has been reported. |
| includedInScope / showsWork | Task → part, connection or assembly via plan.scope. This can include prerequisites and shared tasks. Never convert scope to actsOn. |
| assignedWorkArea / includesWork | Task → one reporting position with row, side, zone, reporting system and subject from locations. Shared is a reporting category. |
| inPackage / packageContains | Task → PSU-keyed package with host and wire references. Packages and canonical locations serve different aggregations. |
| reportsOn / hasObservation | Observation → task, material, occurrence or finding. Resolve through the validated envelope and typed record key. |
| findingOn / hasFinding | Finding → closure task. Preserve corrective action, detail, hours, cycles and state. |
| installedAt / installedItem, supersedes / supersededBy | Serial occurrence → design location at observation time, replacement serial → previous serial when explicitly reported. |

**A baseline.** The original 250 tasks have 32 site checks, 32 mounts and 31 each of access, route, retain, join, inspect and close. Preserve 249 edges with basis Fit 32, Access 62, Geometry 31, Strain relief 31, Interface 62 and Verification 31. JS adds 26 × five seat tasks and 26 × six service tasks. Reconcile 536 applicable tasks, 457 direct edges and 78 material assignments. The cabin summary counts 26 × 19 local tasks plus 42 shared. A ten-step lighting scope includes two shared junction tasks. Per-scope totals cannot be summed. Keep original task wording as source metadata.

Seat work includes pair mount plus power and data connect/check. Service work includes support, supply, return, call, oxygen and release. The support task names BOX as its subject. Preserve that source mapping and its PSU context. It supplies no physical proof that the plenum supports the panel. The existing seat mount has no structural prerequisite. Retain that gap for Phase 7.

**Coverage limits.** The legacy scope map contains 999 distinct string keys. 557 of 897 catalog entries and 473 of 682 system links have a scope, overlapping on 31 cable IDs. Distinguish the 340 catalog items and 209 link records with no scope from an empty package, missing status or complete work. Direct task coverage, associated work and observation coverage must be reported separately.

**Report semantics.** Record envelope version, source, build, configuration, kind, id, revision, base, coverage, observed, recorded and local receipt time. Preserve raw pending/active/accepted states. Derived ready, blocked and unknown come from evaluate with the correct as-of time. Keep material missing/received and promised date, due and finish timestamps, labor planned/booked, finding open/corrected/passed and revision installed/replaced/repaired. Stale is a time flag. A corrected finding still awaits a pass. The absence of a report is not a passing check.

Use createFeed to accept or reject a whole batch before projection. Preserve duplicate idempotency, revision gaps, snapshot replacement, monotonic times, immutable baselines and finished work, and the 15-minute freshness rule. Retain evidence for each accepted observation in the current session if supporting history. No fabricated intervening events. The offline sample uses its observation time. Use explicit clock inputs for deterministic checks. Lighting practice state is separate browser state and cannot establish an aircraft fact.

**Configuration B.** Reuse compareBuilds. Preserve the revised IFE-7A role, the changed data interfaces ZONE-FL → SEB-7L and SEB-7L → IFE-7A, shielded lead requirement and the additional shield check before network check. The upstream interface is shared with the other display. Show that common path without assigning the revised screen option to 7B. Keep unrelated power and mount assertions common. B's six sample records provide partial evidence even though the transport envelope uses cabin coverage. A revision label B on an installed component in build 001 does not change the aircraft configuration.
