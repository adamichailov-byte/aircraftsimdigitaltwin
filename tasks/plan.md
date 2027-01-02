# Cabin Atlas • Phase 6 ontology design

**Decision for implementation.** Cover the full current RA-52 cabin. A user should be able to select any modeled item and ask what it is, where it is, what it belongs to, what attaches there, which services cross its interfaces, what else shares those services, and how we know. The same answer should be available from Engineering, a system trace and Aircraft status. A missing answer must be intelligible.

This is a design and handoff. Its baseline is the working tree after the Task planning removal, aircraft schema 5 and the existing A/B samples. Preserve the removal. No additional aircraft systems, higher fidelity geometry, generated assembly orders, AI integration or live external data acquisition belong in this phase.

## Reading order

1. This file defines identity, evidence, query semantics and completion.
2. [Coverage and relationship catalog](coverage.md) defines each family, endpoint, direction, multiplicity, representation and exception. All rows are in scope.
3. [Acceptance cases](cases.md) specifies paths, counterexamples, counts and reporting requirements.
4. [Agent handoff](todo.md) is the implementation order and checkpoint checklist.

## Architecture

Keep the Python builders as sources for the current engineering records. Keep the existing JS graph, work, configuration and feed functions as sources for their derived records. Build a deterministic, browser-independent ES module projection over these inputs, with a read-only index per design configuration and separate aircraft observations. Use the same projection for Node checks and the offline viewer. Keep original IDs, exported aircraft.json and current public calls usable. No graph server or extra service is needed.

Use a small declarative vocabulary with stable terms and explicit constraints. Each term has an ID, human label, inverse label, legal subject and object types, meaning, evidence requirements, cardinality scope and allowed traversal modes. Unknown terms fail validation. A family template expands repeated occurrences by joining source records. Templates are rules for interpreting this model, never extra claims about an actual aircraft.

### Identity and scope

| Kind | Identity and examples | Meaning |
|---|---|---|
| Design | RA-52-A or RA-52-B plus immutable model fingerprint | A set of design assertions. B inherits common records and overrides only the specified comparison. |
| Build | RA-52-001 paired with A, RA-52-002 paired with B | Aircraft whose reports are being examined. Never join builds by bare subject ID. |
| Definition | definition / doubleSeat, profile / ZFrame, opening / Fuselage_paxDoorL1 | Source type, structural profile or aperture. An opening is a referenced geometric feature, not a reusable door type. |
| Location | deck / main, row / 7, pairPosition / 7L, seatPosition / 7A, zone / FL | Addresses and groupings. Positions persist across equipment changes. |
| Occurrence | occurrence / mainDeck_row7L, occurrence / IFE-7A | Design item at a location. The seat pair is one occurrence with two positions. |
| Assembly or feature | occurrence / PSU-7L, module / mainDeck_row7L.tray, feature / [host, role, slot] | Addressable parent, existing layer or smaller illustrated feature. A feature may have no independent mesh. |
| Interface | interface / [owner, medium, direction, role, slot] | Logical endpoint on one owner. Multiple logical endpoints may share one depicted socket. |
| Connection | connection / W-LT-07L or connection / data/ZONE-FL/SEB-7L | One directed transfer, distinguished by medium. A connection may reference a separate cable occurrence. |
| Path | route / [connection, representation], section / [route, ordinal] | Geometry supporting a connection. A route can be partial. |
| Installed item | [aircraft, serial] linked to the occurrence via a report | Create only from explicit serial evidence. Preserve predecessor serials. Never fabricate serials for the rest of the cabin. |
| Work | [configuration, task ID], [configuration, material ID], [configuration, package ID] | Existing operations, prerequisites, material requirements and reporting groups. |
| Observation | [aircraft, configuration, source, report ID, record ID] | Immutable report fact with times and revision. The same record ID can change over time. |
| Representation | [view, owner, semantic role, stable slot] | Geometry, annotation, diagram badge or pick target that depicts a subject. Many representations may refer to one subject. |

Use typed tuples internally. Examples above use slash separators for reading only. On disk use a reversible tuple encoding such as a JSON array of strings in fixed order. Preserve raw punctuation, case and zero padding. Never split IDs on every colon, slash or hyphen. Keep design scope on all keys except genuinely shared vocabulary. For comparison align by typed local identity plus explicit correspondence, retaining both configuration IDs. Record the input fingerprint separately from stable local identity so a new export can still be compared.

Build the alias index by namespace. A lookup without a type can return candidates. A typed lookup must resolve uniquely or return an explicit ambiguity. For example W-LT-07L in an electrical diagram denotes a connection, in the part tree a cable, and in old work scope a shared lookup key. Preserve all three behaviors. A raw 7A search may suggest all related entities. It cannot equate a screen, a position and a passenger.

### Required records

| Record | Required information |
|---|---|
| Entity | typed key, class, display name, original namespace/key, applicable design, evidence reference, geometry availability, optional aliases and properties |
| Property | owner, controlled term, typed value, unit if dimensional, frame or reference point when spatial, original value, evidence, applicability |
| Assertion | subject, predicate, object, qualifiers, scope, supporting evidence IDs, optional derivation ID and premise IDs |
| Evidence | source artifact, version or hash, exact locator such as JSON pointer or CPACS UID and field, origin category, limitations |
| Interface | owner, medium, direction, functional slot, optional anchor and physical socket reference, evidence |
| Transfer | source and target interfaces, medium, legacy edge ID, origin, interface wording, optional carrier, route references and boundary endpoint |
| Derivation | versioned rule, input assertion IDs, parameters and output. Reject self-support and cycles in proof chains. |
| Coverage entry | source locator, target keys, disposition, expected multiplicity, reason for alias, grouping, partial representation or omission |

Construct an assertion key from scope, subject, term, object and semantic qualifiers such as seat slot or role. Merge matching assertions by union of evidence while preserving each source. Inverses are indexed views of that assertion. Store symmetric pairs once in sorted order. Separate disjoint configurations. If two simultaneous assertions violate a functional constraint, expose both as conflicting and block unique traversal until reconciled. Never silently choose the last one. An explicit later accepted report supersedes an observation in the current projection only.

### Evidence and absence

- **Source reference** records an explicit CPACS UID, field or relationship. Resolve against the named XML file and its digest. A builder's display title and approximate 3D profile can have different evidence from the UID on the same entity.
- **Authored model** covers the synthetic equipment, topology, roles and explicit design assumptions. Preserve the builder, record and configuration. A stored route can still be illustrative.
- **Spatial inference** cites input positions, frame, algorithm, tolerances and generator version. It can describe relative position only.
- **Depiction** identifies a visible shape or group by its generator, owner and loop slot. It cannot establish a load path, approved fastener, work instruction or actual installation.
- **Reported** facts cite the aircraft, report, revision and observation. Preserve sample versus local receipt and source. A sample is evidence about the demo build.
- **Derived** answers include their premises and rule. Keep all origin categories along a path. A mixed chain retains its weakest limitations.

Use explicit outcomes for known, explicitly absent, unknown, outside modeled boundary, inapplicable and conflicting. Attach partial coverage and freshness separately. A failed lookup means unresolved identity. Zero returned neighbors means no matching assertions in this scope. Only an explicit exclusion or a declared complete relation for that class justifies a negative claim about the model. For example USB is explicitly power-only here, while a missing FAN power link leaves its electrical supply unknown. Reserve false for a supported negative. Keep stale evidence visible with its time.

### Geometry and detail policy

Canonical coordinates are deck metres, X aft, Y right and Z up. Preserve source origin and transformations. Viewer XYZ is deck XZY. Distinguish footprint base, placement origin, nominal center, route bounds, local anchor and shape pivot. Normalize mass to kg, yaw to degrees, radii and lengths to metres, durations to minutes or hours with their original units. Preserve source strings and precision. Never infer cable length from bounding size. Mark polyline length, displayed rounded length and physical cut length separately. The last is unknown.

Every modeled semantic detail gets a stable parent and role. Give a detail an individual key when it has a distinct attachment, service, motion, selection, work association or repeated semantic slot. For indistinguishable decorative repetition use a named feature set with multiplicity or generator rule and stable ordinal expansion. Store shape dimensions and transforms only when the generator defines them. Record how to recover the source primitives before batching. Triangle indices, mesh UUIDs, clipped pieces, repeated views, fillet samples, texture pixels and lighting effects are representation data. A coarse view may resolve only to a parent. Never promise independent selection for a merged mesh.

### Relationship contract

The catalog below uses singular forward terms. Index the inverse for every term. The displayed inverse must describe the role, e.g. a rail **lies below** a seat pair, it does not thereby **support** the pair.

| Forward / inverse | Legal endpoints and restrictions |
|---|---|
| instanceOf / hasInstance | occurrence → reusable definition. Type inheritance covers compatible definition properties only. |
| partOf / hasPart | physical or illustrative constituent → direct assembly. One primary parent per scope, acyclic. Transitive only for an explicit descendants query. |
| featureOf / hasFeature | dependent shape or functional detail → owner. One owner. Grouped appearances can depict it repeatedly. |
| locatedIn / containsLocation | address or occurrence → primary spatial container. Keep the location tree acyclic. |
| assignedTo / hasAssignment | occurrence or assembly → seat, pair or zone address with role. Cross-cutting groupings can overlap. |
| serves / servedBy | device or assembly → position, pair, cabin or service recipient. Require a documented role. No passenger occupancy inference. |
| associatedWith / hasAssociation | module or assembly → item, qualified by source role. Only for explicit weak associations. Exclude from causal traversal. |
| mountedOn / carries | component → support at a named interface. Require an explicit design assertion, reference or labeled assumption with attachment role. |
| supportedBy / supports | component → structural member with explicit support evidence. No automatic inference from mounting, boundaries or adjacency. |
| retainedBy / retains, coveredBy / covers | run or feature → retainer or cover. Qualify by local span, state and evidence. |
| storedBehind / stores | stowed item → compartment lid. This is the canonical reverse of the source houses relation. |
| hasInterface / interfaceOf | owner → endpoint. One owner per endpoint. |
| startsAt / originates, endsAt / terminates | connection → respective interface. Exactly one of each per transfer. |
| carriedBy / carriesConnection | connection → explicit physical carrier. No invented cable for a drawn line. |
| follows / describesConnection, sectionOf / hasSection | connection → route, ordered section → route. Direction and section ownership survive geometry sharing. |
| belongsToSystem / includesMember | subject → functional system, qualified by role and medium. Many-to-many. |
| depicts / depictedBy | representation → subject, with selection fallback. A shared segment can depict many transfers. |
| requiresService / requiredBy | function → required service at a specific interface. Explicit conditions only, including AND groups. |
| references, spatial relations, work and reports | Use the narrower terms in the coverage catalog, each with its own inverse and evidence constraints. |

Keep precise relationship types even if the inspector groups them together. Only inverse indexing, narrowly scoped containment closure, explicit service tracing, shared-source intersections and documented geometric rules may derive new answers by default. Two objects that use the same support, route, power source or definition are peers under that specific criterion. Never flatten those links into a universal dependency.

## Query contract for Engineering and future AI

A query supplies design, optional build and as-of report, typed start key, permitted relation families, direction, depth or a named traversal. Return subject, matches, ordered assertion paths, evidence, limitations, coverage and any truncation. Resolve ambiguity before traversal. Validate once per design, index incoming and outgoing assertions, visit by typed key plus traversal state, and use deterministic sorting. Pagination must not silently change totals.

- **Inspect** returns identity, type, location, parent, direct components, interfaces, incoming and outgoing links, and evidence. Include available work and observation links only with build context. Provide a compact first view and on-demand detail.
- **Trace** follows one medium and direction through transfers and owners. Upstream and downstream traversals start separately. Avoid sideways jumps at a common source. Return boundary reasons. A path may be logically complete with partially drawn geometry.
- **What is shared?** Intersect two upstream traces for one medium. Return nearest common suppliers and the longer common path separately. Sharing route geometry uses a different query over section memberships.
- **What could be affected?** Return direct dependents, reachable downstream subjects and explicit requirements separately. Label reachable items as candidates. Traversal cannot prove outage, delay, removal order or safety. Crossing media requires a named requirement and evidence. Configuration diffs must show changed properties, interfaces and rules individually.
- **Explain** returns an inspectable proof to source facts for each claim. Unknowns must identify the missing link. A later assistant can phrase these results and refer to typed IDs. It must never supply a missing edge.

## Phase boundaries and decisions

Phase 6 owns complete coverage, vocabulary, evidence and query validation. A later UI pass can use the same queries. Phase 7 can propose prerequisites from reviewed attachment and access rules. Keep generated proposals separate from the existing authored work graph and compare them with it. Phase 8 can expose bounded query tools and test grounded answers against the acceptance cases. No schedule simulation is required.

Two engineering decisions remain genuinely open. Which seat-to-rail attachments should become explicit design assumptions, and which additional task constraints should be accepted as valid for this fictional build? Both default to unknown until documented. Neither blocks coverage of the current evidence.

Implementation order and the definition of done are in [the handoff](todo.md).
