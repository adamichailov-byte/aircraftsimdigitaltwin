# Cabin Atlas viewer guide

Open [CabinAtlas.html](../CabinAtlas.html) directly in a WebGL 2 browser. The page embeds the viewer and aircraft data. No server or external network is needed.

Try Row 1L → Rail below → Crossbeam reference → Frame reference. The first step is inferred from overlapping deck coordinates. The other two follow explicit XML references. Selecting a structural item opens its connections in Ontology. Show links highlights one hop. Select an Instance of relationship to see other occurrences. Double-click to focus. Walk follows a fixed aisle path.

## Data

[model.py](../model/model.py) reads [fuselageDecks.xml](../data/cpacs/fuselageDecks.xml) and [fuselageStructure.xml](../data/cpacs/fuselageStructure.xml) from [DLR-SL CPACS](https://github.com/DLR-SL/CPACS/tree/38b5ac6632f8751a3f30fa0eff6ab7c5c106a4a1/examples). See the [CPACS license](../data/cpacs/license.txt). These examples have been combined, filtered and adapted to the illustrated cabin. RA-52 is a demo name.

aircraft.json keys nodes and definitions by CPACS uID. Edge a → b uses kind in the forward direction and reverse in the other. Spatial links are calculated in model.py. No electrical connectivity or manufacturing sequence is inferred. Coordinates are metres. placementOrigin is the source equipment translation. pos uses a footprint centre for display. Structural members use schematic sections and nominal locations. Three.js uses (X,Z,Y) with Y up. Display dimensions are unsuitable for fit or clearance decisions.

This importer targets the included example pair. It assumes symmetric double-seat envelopes, 0/180° monument rotation and the example's structural naming. It checks shared section definitions, reference targets and fixture counts. It is not a general CPACS validator.

## Rebuild and test

Run the [root build and test commands](../README.md#build-and-test). The build regenerates [aircraft.json](../data/aircraft.json) and bundles [viewer.js](../src/viewer.js) into the offline page. The tests save screenshots in the system temporary directory under `cabin-atlas-tests`. The [reference screenshots](screenshots/) document earlier viewer states.

## Workspaces and navigation

Open the workspace menu beside the Cabin Atlas title. Choose a workspace to restore its most recent view. The menu stays open with that workspace’s views until you choose one, click outside or press Escape.

- **Systems** opens in Cabin. Check any combination of Electrical power, Entertainment and connectivity, Environmental control, Cabin communication and Emergency oxygen. All systems selects all five. Select it again to clear the checks. Cabin returns to the aircraft view. Shared equipment stays visible while any selected system uses it.
- **Engineering** includes 3D model, Ontology and Walk. Open Ontology to search records or relationships, follow a linked record, and use Back to return to the previous results.
- **Manufacturing** opens Aircraft status with sample data.

The first visit offers a quick tour. Select **Tour** to replay it or press Escape to dismiss it. The initial view is the assembled cabin cutaway. Drag to orbit, right-drag to pan, and scroll to zoom. Fit frames the view. In Walk, drag to look and use W/S or scroll to move. Press / to open Parts, type a name, ID or seat such as 7A, and use the arrow keys and Enter to select. Use Systems to browse functional groups or Assemblies to find a seat row or overhead unit. Select a group to see its members in Parts and use the parent link to go back. Search covers the whole cabin. A component without linked work has an explicit message. Engineering can show a related seat pair when the selected fitting has no separate mesh. Select a fitting in the model or the inspector and open Connections for the system path. Back returns to the preceding selection. Escape closes open controls and panels before returning to Engineering.

Whole shows the illustrative exterior sleeve, including window positions and end boundaries. Cutaway exposes the interior. Sliced clips the model at the indicated deck station. Along cabin moves the plane in X, and Across cabin moves it in Y. Reverse side changes which half is visible. The slider separates the cabin layers at overview scope and individual fittings in local views. Layers lists the geometry available in the current view. Turn on Wiring for power, Data network for wired data, and Ducts for supply and return. Hide Floor and Furnishings to see the underfloor routes. Call signals, Oxygen supply and Release signals have separate controls. Select a route to see its endpoints and provenance. See [routing coverage](ROUTING.md) for counts and assumptions. Show all restores visibility and Reset restores the defaults. Systems only hides the shell and furnishings in the cabin overview. A hidden selection can be temporarily revealed in the inspector. The overview and detailed views remember separate visibility settings. More provides camera presets, a Screen 7A shortcut, reassembly and reset. These controls change the display only. The sleeve and offsets are illustrative and the section is uncapped.

## Electrical view

Choose Systems → Electrical power and select a light to open its lighting schematic. Select the distribution unit to explore its power branches. The view opens a cutaway with 26 fixtures above the 26 double-seat modules. Left and right branches split between rows 7 and 8. This is an original example, not wiring extracted from CPACS.

- Select a fixture in 3D or the diagram. Teal is the selected element. Orange highlights the route back to the supply, plus any downstream loads. Trace only removes unrelated geometry. Fit view restores context.
- The inspector lists the path in supply order. Select any cable or box there, in 3D, or on the schematic. The four junctions feed 7, 6, 7 and 6 lights. Selecting the PDU includes every load. Reach the corresponding seat through Above row.
- lighting.py adds 63 nodes, 62 directed Feeds edges and 26 synthetic placement links to aircraft.json. Cable route points use deck XYZ in metres. Each cable is an independent selectable node. The shared graph in network.js drives highlighting and the single-line diagram. Path lengths are illustrative polyline distances. This example omits return conductors, protection, connector pins and electrical calculations.
- Validation walks the upstream graph from every electrical node and checks fixture path lengths. The Edge test checks a 3D lamp, a thin wire, a diagram lamp, an upstream path, a branch and reset. See [lighting](screenshots/lighting.png) and [branch](screenshots/branch.png).

## Systems workspace

CabinAtlas.html opens in Systems → Cabin. Choose a connection in a screen inspector to trace power or wired data. Clear trace returns to the combined view. Select a device on the aircraft, in the explorer, or on a power or data path. Use Parts to find a device, or More to open Screen 7A. Double-click a seatback display or choose Explode seat pair to separate the two displays, charging ports and under-seat unit from their host. The Pull apart slider changes display offsets only. Assemble restores deck coordinates, and Fit recentres the view. A–D identify backrests from left to right. They are not passenger viewing assignments.

The systems.py builder writes aircraft.json systems.devices and systems.links. The 170 device records include 32 existing lighting and distribution devices. The lighting wire objects are represented as links with their original cable IDs. These counts overlap the base model. Host identifiers refer to original CPACS double-seat modules. Other hardware and topology are fictional. The generated passenger service paths illustrate plausible routing corridors. They are schematic and unsuitable for installation decisions. Power and data are independent directed relationships. Data arrows trace the local content distribution path, not the full directionality of network traffic. No Internet gateway, capacity, load, redundancy or radio coverage is simulated.

Choose the PDU or cabin switch, then Trace dependents. Immediate outputs appear as lines. Downstream counts and highlighting follow every hop of the selected relationship type. This reports connectivity, not a prediction of aircraft failure. A display has a power dependency through the PDU and a content dependency through the switch. The charging outlet has only the power dependency. Wi-Fi access points have a separate power feed and a wired uplink. Their presence is not required for wired seatback playback in this model.


## Physical cabin and seat pairs

Engineering → Walk starts near the aft galley facing forward. Drag to look around and use W/S to move along the aisle. The enclosed walk view includes curved overhead bins, handles, row markers, window surrounds, ceiling coves, cabin trim, furnishings and screen faces. The cutaway views omit the roof and near wall for access.

In Systems select a display and choose Explode seat pair. Select a physical layer in 3D or use the eight assembly buttons. Lower trays and Stow trays pivot the two tables. Move the slider to zero to see the assembled pair. The physical jackets and electrical traces share the same route samples. Each entry in aircraft.json interior.modules has a host-derived ID and related devices where applicable. The 208 entries describe pairs of parts or assemblies, not individual manufactured parts.

The model preserves CPACS equipment placement and uses original demonstration detailing. It is not an airframer cabin, an approved layout, a fit study or a validated motion simulation. Bins, labels and windows are visual context, not individually tracked equipment. See the [backlog](BACKLOG.md) for deferred work.

### Seat and cabin inspection

Open **Parts**, search for **7A**, and choose **Screen 7A**. Choose **Electrical power** or **Wired data** for the upstream path. **Explode seat pair** opens a close view of the host. Set **Pull apart** to zero, then choose **Seat harness** in Physical assemblies. The inner leg cover shifts aside and the upholstery and back shell become translucent. Orbit from the front and below to see the foot, input plugs and electronics box. Move behind the seat to see the retained output harness, the short USB branch and the two display connections. Choose the harness again to close it. Use **Layers** to show one medium at a time. **Lower trays** moves the tables around their pivots and leaves the pockets fixed.

In **Whole**, the exterior and inner liner follow the same sampled transverse profile. The widest part of the inner liner is about 1.46 m from the centreline. The shoulder accommodates the service ducts and the crown is about 2.17 m above the deck. The section uses a display thickness of roughly 85 mm at the window belt. Openings follow the actual seat stations and avoid the door surrounds. The unit spacing preserves the larger gap between rows 7 and 8. **Sliced** at X 7.29 m shows the section near row 7. The section plane exposes the cut faces of individual parts.

The seat pair uses a low-resolution profile in the cabin and a denser version in the local view. Both use the same station positions and socket locations. The model uses local canvas textures and original graphics. The cabin is an illustrative segment of the fictional RA-52. The shrouds, sleeves, connector faces, routing corridors, appliance details and service offsets are visual assumptions. See [routing coverage](ROUTING.md) for the measurements and limitations.

Visual references for proportions, material transitions and fitting details

- [Aviation Week, Mark Nensel’s E190-E2 demonstration cabin gallery](https://aviationweek.com/gallery-flying-embraers-e190-e2-demonstration-aircraft)
- [RECARO R3 economy seat](https://www.recaro-as.com/en/aircraft-seats/economy-class/r3.html)
- [Dschwen, airplane overhead controls](https://commons.wikimedia.org/wiki/File:Airplane_overhead_controls.jpg)
- [Astronics cabin reading lights](https://www.astronics.com/product?productgroup=Lighting+Systems&subproduct=reading+lights)

## Air distribution

In Parts choose Air distribution, or click an outlet in Engineering → Walk. Focus frames the selected component. Select another outlet, a duct, or a path button to follow the network. A picked supply segment selects its downstream fitting. A picked return segment selects its upstream fitting. Orange indicates the traced network, blue the remaining supply, and purple the remaining return. Cones indicate flow direction. Use Isolate path and Hide seats to see the complete route without obstructions. Pull apart separates the overhead and underfloor equipment while maintaining connectivity.

For example, VENT-7A and VENT-7B share BOX-7L with DIF-7L. SUP-L feeds 26 personal outlets. MIX feeds all 52. GR-7L connects the row to the underfloor return, with recirculation through COL → FILTER → FAN → MIX and an exhaust branch from COL to OUT. Air passes through shared cabin space between outlets and grilles. A row association does not imply that all air from a vent enters the nearest grille.

The air.py builder writes aircraft.json air.units (192 components) and air.ducts (191 directed connections with deck XYZ polylines). Row equipment references the corresponding CPACS seat-pair occurrence via pair. The ducts, equipment, geometry and routing are illustrative. The model stops at the conditioned inlet and exhaust boundaries. It does not calculate airflow, temperature, pressure, filtration performance, structural clearance or passenger comfort.

## Passenger service units

In Parts choose Passenger service units, or click a PSU fitting in Engineering → Walk. Each of the 26 overhead assemblies is anchored to a CPACS double-seat pair and combines two air vents, two reading lights, two attendant call buttons and two oxygen masks behind a shared hinged cover. Seat labels follow the CPACS layout; for example, PSU-7L serves seats 7A and 7B.

The psu.py builder writes aircraft.json psu.rows (26), psu.parts (211) and psu.links (237). Select a fitting in 3D, in the explorer, or in the path strip below the viewport. Orbit the assembly to see its service side. Fit restores the oblique view. The service side shows the plenum, lighting and call leads, release connection and oxygen hoses. Stow masks and Show masks rotate the shared cover, and Explode separates the individual fittings. These short local runs are illustrative and do not replace the routed systems in the Air distribution or Electrical views.

Each fitting follows a logical path:

- Air vent: the existing supply duct chain from PACK through the row duct and box to the selected seat vent. Trace ductwork opens the Air distribution view on that vent.
- Reading light: cabin supply BUS → PDU → row junction → row light unit → selected reading light. Trace lighting opens the Electrical view on the row light unit.
- Attendant call: the seat switch reports to the shared call controller and then the attendant panel. The controller and panel have separate PDU power feeds.
- Oxygen mask: the local oxygen source feeds only the two masks under its cover. The separate Release command → compartment cover signal represents the compartment release boundary. Trigger logic, oxygen sizing and cabin-wide annunciation are outside this model.

Selecting a device in the path strip opens its existing system view. Run `node tests/check-psu.mjs` to validate all 26 assemblies, 52 seats and their logical paths, and `node tests/test.cjs` for the browser interactions and screenshots. The fittings, local runs and functional paths are fictional demonstrations on the CPACS layout, not a certified oxygen, call or lighting installation.

## Aircraft status

Open Manufacturing → Aircraft status. Build 001 has 540 distinct applicable tasks. Each of 26 positions has eight lighting, five seat and six passenger service operations. The remaining 46 tasks cover shared distribution work and the four seat rail installations. The initial report covers 513 tasks. Shared box operations count once.

- Select **Connector kit 07L missing**. Open **Why this order?** to see three earlier tasks, the separate kit condition, and the engineering evidence for each proposed order. Expand the upstream list for all seven earlier tasks. Use **All tasks** to switch steps, then **Report details** for timing, dependent work and technical relationships. Use **Aircraft overview** to return to the same layer.
- Select **Delay** for minutes past the baseline due time. Completed work uses the recorded finish. Open work uses the snapshot time for bundled data and the current UTC time for local updates. A downstream dependency can be waiting before its own deadline.
- Select **Rework**. Row 6L has a corrected termination awaiting reinspection. Row 5L has an accepted repair. The figures are booked corrective person-hours. Gray means the view lacks relevant evidence.
- Under **Progress**, open **Browse all examples** and select **Screen 7A**, then **Diagram**. Choose Power, Data or Both. Select a connection to inspect its endpoints and routing evidence. Use Overview to choose a source or lighting branch. Branches expands downstream choices. Fit frames the model. On narrow screens, use Details to switch between the diagram and inspector.
- Ready means the modeled prerequisites, material and quality gates are satisfied. Active and Accepted are reported states. Blocked means at least one gate failed. Unknown means a task or required evidence is missing. No plan modeled means the part has no applicable work definition.

### Cabin layers and comparisons

The order explanation applies demo rules to the selected design. Reports still use the saved work plan. A missing relationship can leave a proposed order unknown. Select **Screen 7A → All tasks → Mount seat pair → Why this order?** to see how the four seat feet depend on two rail installations. Look under **Engineering relationships** on the seat pair to see each foot, station and rail section.

The RA-52 demo assigns A to L2, B to L1, C to R1 and D to R2. The original rail spans run from X 2.4 to 4.9 m. Teal extensions continue each line to X 2.25 and 12.8 m. All 104 foot assignments and the extension lengths are illustrative design assumptions. Each rail installation covers its full extended line. The demo reports include four accepted rail installations for Build 001 and the two relevant left rails for the partial Build 002 sample. A stale report or missed update describes the last known state only.

Choose **Aircraft overview** to return to cabin totals. Open **Compare areas or builds** and choose **By row**, **By side**, **By zone** or **By system**. Select a group to highlight its scope and inspect its task records. Shared work appears once in the cabin totals. Row and side totals exclude shared distribution tasks, which have their own group. Select a component to see its package, including shared prerequisites.

- **Quality** shows distinct lighting installations with corrective work divided by inspected lighting installations. A finding counts as evidence of inspection. The sample has five affected runs among 15 inspected. Rates based on fewer than five inspections are flagged. A missing inspection count gives no rate.
- **Labor** compares booked and planned person-hours on tasks with both values. Corrective hours are tracked separately. **Rework** includes six corrective cycles, 8.5 hours and one open hold.
- **Revisions** shows only reported equipment revisions. Screen 11D has a mismatch, Screen 9C was replaced and Light 5L was repaired. Select an item to see the installed and required versions and serial history.
- **Compare builds** compares the two fictional aircraft at 7L. Build 002 uses the revised Screen 7A with a shielded data harness. Its connection is accepted and its shield inspection is ready. The final network check must wait for that inspection. The second snapshot covers only this change. Each build retains its own records.

The reference in tests/seat-reference.json was written from the installation assumptions before inspecting generated dependencies. The original seat plan had four direct requirements before the shared rail tasks were added. The revised plan initially included a redundant direct connection-to-network-check dependency. The current plans match six requirements for A and seven for B, with continuity between connection and the final network check. The choice to check shielding and the order of inspection are authored engineering assumptions. The graph supplies the affected endpoints and the work generator applies the rules to the matching equipment.

### Local reports

Run `npm run build` and `npm run preview`. Open http://127.0.0.1:5174/ and http://127.0.0.1:5174/publisher in separate windows. Select the row 7 harness in the viewer. Send the kit receipt once. The connection becomes ready, the inspection stays blocked and the selected harness remains in view. Reload to restore the bundled snapshot. Alternatively, open CabinAtlas.html and use **Sample report → Import report (.json)** to load data/status/receipt.json. Reports stay in memory.

The publisher sends explicit fictional reports over a same-origin BroadcastChannel. Listening means the viewer can receive messages. Each observation becomes stale after 15 minutes. The last known records stay visible. The bundled snapshot is labeled Sample report. The Test report label indicates when a local update becomes stale. Receipt time is local to the viewer. Opening the viewer never advances work.

### Diagram coverage

Open Systems → Diagram and choose a system or one of the example components. Air vent 7A traces supply from the inlet. Return grille 7L traces return air to the mixing manifold. Branches exposes the alternate outlet at the collector. Call 7A shows signaling to the attendant panel and the controller power feed. Mask 7A shows the oxygen source, release command and logical stowage relationship. A shared controller without a separate mesh uses the selected service unit as physical context. The overview groups repeated devices by type. Long paths scroll horizontally.

### Report format

See data/status/snapshot.json and data/status/receipt.json for examples. Version 1 uses the aircraft RA-52-001, configuration RA-52-A, a stable source, a unique report ID and an increasing integer revision. All observed, recorded, promised, due and finished timestamps use UTC. A snapshot replaces the declared cabin coverage. Omitted records become unknown. An update identifies its base revision and replaces only the named records in full.

Task records use pending, active or accepted. Accepted tasks require a finish time. Material records include a label, promised time and missing or received status. Findings identify a closure task and include detail, corrective action, hours, cycles and open, corrected or passed status. Passing reinspection clears the hold. Revision records use revision: followed by a position ID, required and installed revisions, a serial and an installed, repaired or replaced status. Replacements include the previous serial. Task records can include plannedHours and bookedHours. An exact duplicate has no effect. Invalid batches are rejected together. A revision gap requires a newer complete snapshot.
