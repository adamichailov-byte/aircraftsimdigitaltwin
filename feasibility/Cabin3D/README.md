# Cabin Atlas

Open CabinAtlas.html directly in a WebGL 2 browser. The page embeds the viewer and aircraft data. No server or external network is needed.

Try Row 1L → Rail below → Crossbeam reference → Frame reference. The first step is inferred from overlapping deck coordinates. The other two follow explicit XML references. Selecting a structural item opens the separate structure view. Show links highlights one hop. Select an Instance of relationship to see other occurrences. Double-click to focus. Walk follows a fixed aisle path.

## Data

model.py reads ../fuselageDecks.xml and ../fuselageStructure.xml from [DLR-SL CPACS](https://github.com/DLR-SL/CPACS/tree/38b5ac6632f8751a3f30fa0eff6ab7c5c106a4a1/examples). See ../license.txt. These examples have been combined, filtered and adapted to the illustrated cabin. RA-52 is a demo name.

aircraft.json keys nodes and definitions by CPACS uID. Edge a → b uses kind in the forward direction and reverse in the other. Spatial links are calculated in model.py. No electrical connectivity or manufacturing sequence is inferred. Coordinates are metres. placementOrigin is the source equipment translation. pos uses a footprint centre for display. Structural members use schematic sections and nominal locations. Three.js uses (X,Z,Y) with Y up. Display dimensions are unsuitable for fit or clearance decisions.

This importer targets the included example pair. It assumes symmetric double-seat envelopes, 0/180° monument rotation and the example's structural naming. It checks shared section definitions, reference targets and fixture counts. It is not a general CPACS validator.

## Rebuild and test on Windows

Use Python 3.12, Node.js 24 and Edge. From this directory run npm.cmd ci, then node build.cjs. The build regenerates aircraft.json and bundles viewer.js into template.html. Run node test.cjs for headless Edge interaction checks and screenshots. Tests use software WebGL and a fixed viewport. They cover canvas picking, workspace transitions, subview memory, selection and saved progress.

## Workspaces and navigation

The header switches between three workspaces. Each workspace owns a small set of views, shown as tabs in the bar above the 3D viewport:

- **Systems**: Passenger systems and Electrical. The view bar also holds the Example view list, scope, Explode slider, Fit and Assemble.
- **Engineering**: 3D model, Plan, Walk and Structure. The view bar holds Show links, zoom, Fit view and Reset; Access detail appears when hardware detail is available.
- **Manufacturing**: Task planning and Cabin progress. The view bar holds Access detail for the selected task, zoom, Fit view and Reset.

Each workspace remembers its last subview. Leaving Cabin progress for another workspace and returning to Manufacturing restores Cabin progress, and the highlighted workspace always matches the active view. Selecting an electrical or structural object from the explorer can change view, and the header follows that change. Reset and Esc return to Engineering → 3D model. Saved cabin progress is independent of navigation.

## Electrical view

Choose Systems → Electrical, or select any light from the explorer. The view opens a cutaway with 26 fixtures above the 26 double-seat modules. Left and right branches split between rows 7 and 8. This is an original example, not wiring extracted from CPACS.

- Select a fixture in 3D or the diagram. Teal is the selected element. Orange highlights the route back to the supply, plus any downstream loads. Trace only removes unrelated geometry. Fit view restores context.
- The inspector lists the path in supply order. Select any cable or box there, in 3D, or on the schematic. The four junctions feed 7, 6, 7 and 6 lights. Selecting the PDU includes every load. Reach the corresponding seat through Above row.
- lighting.py adds 63 nodes, 62 directed Feeds edges and 26 synthetic placement links to aircraft.json. Cable route points use deck XYZ in metres. Each cable is an independent selectable node. The shared graph in network.js drives highlighting and the single-line diagram. Path lengths are illustrative polyline distances. This example omits return conductors, protection, connector pins and electrical calculations.
- Validation walks the upstream graph from every electrical node and checks fixture path lengths. The Edge test checks a 3D lamp, a thin wire, a diagram lamp, an upstream path, a branch and reset. See lighting.png and branch.png.

## Manufacturing view

Open Manufacturing → Task planning with a seat, electrical component or harness selected. A seat opens the corresponding overhead light. Electrical also offers Installation plan for the current selection. The task pane shows the direct prerequisites on the left and direct successors on the right. All listed prerequisites apply. Click either side to follow an edge. The inspector lists related operations and the parts involved in the step. Isolate task hides the surrounding cabin.

The synthetic planning model uses each selectable cable as a separate harness run. The parts list comes from the example electrical graph. Mounting sites, supports, local covers, checks and ordering rules are author assumptions. The model does not include actual work instructions or authorization to perform aircraft maintenance. It tracks no execution state.

manufacturing.py creates aircraft.json manufacturing.tasks, manufacturing.precedence and manufacturing.plans. Each edge carries a basis and a reason. The related operations list is an index. Only the precedence edges constrain order. Each light can be mounted independently of cable routing. Both endpoint mounts and cable retention are required before connecting a run. Inspection requires both ends to be connected. Closure depends on inspection because the assumed cover hides the run.

The build verifies that all 63 electrical objects have plans, all task parts and edge endpoints exist, and the precedence graph is acyclic. The 250 operations and 249 edges are separate from the 122 cabin objects and 222 engineering relationships.

## Mounts and visual access

In Task planning, choose Light 7L and click Inspect exposed run. The local close-up uses the actual routed cable segment, two retaining straps and a hinged cover. Select Close local access to view the next operation, or toggle the cover in the inspector without changing tasks. Reset view restores the inspection angle. Cabin view restores the broader context. Select Mount light 7L and Separate mount to expose its cradle.

The 94 fictional hardware assemblies are indexed separately in manufacturing.hardware. Each carries an owner and deck location. Tasks refer to hardware IDs. BR means mounting cradle, CL means harness saddle and CV means cover. These are illustrative fixtures, not verified aircraft hardware. The viewer displays the active task's hardware. The visibility indicator tests the camera ray to a single point at the centre of the saddle against the cover mesh only. It does not evaluate full-run visibility, tool clearance, actual installation status or inspection acceptance. Cover and mount controls preview geometry without completing tasks.

## Step-through installation

In Manufacturing → Task planning select a lamp or its individual harness, then Start installation. The separate 3D exercise starts with prepared support hardware and an open cover. It covers one light, its branch cable and the local junction box. It does not model energization, upstream cabling or adjacent installations.

Choose Perform step for a suggested order, or select any task on the left and try it. Only the prerequisite edges define the mandatory order. If a step is blocked, select a listed prerequisite to explore it. Choose Close local access before inspection and Preview early closure to see why the cover must be reopened. The preview does not complete the task. Undo reverses the most recent accepted step, or cancels an early-closure preview. Restart light clears only the eight lamp-specific tasks. Exiting keeps accepted work on the shared cabin. Early closure preview is temporary.

The 3D transitions illustrate state changes. Installation checks are simulated acknowledgements. This exercise is fictional and provides no aircraft installation instructions or inspection approvals.

Run node check-exercise.mjs to verify the 26 plans and node test.cjs for the browser workflow. Run node check-psu.mjs to verify every passenger service assembly. The data model and precedence edges in aircraft.json remain authoritative for these example plans. exercise.mjs handles exercise state and installation.js renders the interactive view.

## Shared cabin progress

Use Manufacturing → Cabin progress to see all four branches and start or resume an individual light. Each branch shares one box location check and one mounting operation. The remaining eight tasks belong to the light and its run. The cabin counts 216 unique tasks across the 26 ten-step plans. A mounted box can therefore give seven lights two completed prerequisites while counting only two completed tasks cabin-wide. A light is ready to connect only after both endpoint mounts and cable retention. Connected does not mean inspected, closed or electrically powered.

Light and harness states are coloured on the full cabin. Grey planned objects remain selectable. Select a junction box to see all branch dependencies or select a light for its ready tasks. The installation window also reports shared readiness. Undo applies to actions in the current visit. Restart light keeps the shared junction work. Reset changes the camera and selection only. Clear cabin progress in Cabin progress requires confirmation.

Successful steps are stored in localStorage under cabin-atlas.ra52.installations.v1. Use one active viewer tab in the same browser profile and keep the local HTML at the same location. Browser restrictions or private browsing can make storage temporary. No server or cross-device synchronization is provided. The source XML and aircraft.json remain unchanged.

## Systems workspace

CabinAtlas.html opens in Systems → Passenger systems. Select a device on the aircraft, in the explorer, or on a power or data path. The Example view list switches between Passenger services, Air distribution, Seatback IFE, USB-C power, Wi-Fi access point, Cabin lighting and the PDU; choosing any other device shows Custom selection. Double-click a seatback display or choose Explode seat pair to separate the two displays, charging ports and under-seat unit from their host. The Explode slider changes display offsets only. Assemble restores deck coordinates, and Fit recentres the view. A–D identify backrests from left to right. They are not passenger viewing assignments.

The systems.py builder writes aircraft.json systems.devices and systems.links. The 170 device records include 32 existing lighting and distribution devices. The lighting wire objects are represented as links with their original cable IDs. These counts overlap the base model. Host identifiers refer to original CPACS double-seat modules. Other hardware and topology are fictional. The passenger service paths are schematic, not routed harnesses. Power and data are independent directed relationships. Data arrows trace the local content distribution path, not the full directionality of network traffic. No Internet gateway, capacity, load, redundancy or radio coverage is simulated.

Choose the PDU or cabin switch, then Trace dependents. Immediate outputs appear as lines. Downstream counts and highlighting follow every hop of the selected relationship type. This reports connectivity, not a prediction of aircraft failure. A display has a power dependency through the PDU and a content dependency through the switch. The charging outlet has only the power dependency. Wi-Fi access points have a separate power feed and a wired uplink. Their presence is not required for wired seatback playback in this model.

The existing lighting exercises remain in Manufacturing. The passenger systems do not create new installation tasks. Use Engineering → 3D model or Structure for the original CPACS explorer and structure view.

## Physical cabin and seat pairs

Engineering → Walk starts near the aft galley facing forward. Drag to look around and use W/S to move along the aisle. The enclosed walk view includes curved overhead bins, handles, row markers, window surrounds, ceiling coves, cabin trim, furnishings and screen faces. The cutaway views omit the roof and near wall for access.

In Systems select a display and choose Explode seat pair. Select a physical layer in 3D or use the eight assembly buttons. Lower trays and Stow trays pivot the two tables. Move the slider to zero to see the assembled pair. The electrical traces are logical overlays, separate from the illustrative physical loom. Each entry in aircraft.json interior.modules has a host-derived ID and related devices where applicable. The 208 entries describe pairs of parts or assemblies, not individual manufactured parts.

The model preserves CPACS equipment placement and uses original demonstration detailing. It is not an airframer cabin, an approved layout, a fit study or a validated motion simulation. Bins, labels and windows are visual context, not individually tracked equipment. See BACKLOG.md for deferred work.

## Air distribution

In Systems choose Air distribution from the Example view list, or click an outlet in Engineering → Walk. Focus frames the selected component. Select another outlet, a duct, or a path button to follow the network. A picked supply segment selects its downstream fitting. A picked return segment selects its upstream fitting. Orange indicates the traced network, blue the remaining supply, and purple the remaining return. Cones indicate flow direction. Use Isolate path and Hide seats to see the complete route without obstructions. Explode separates the overhead and underfloor equipment while maintaining connectivity.

For example, VENT-7A and VENT-7B share BOX-7L with DIF-7L. SUP-L feeds 26 personal outlets. MIX feeds all 52. GR-7L connects the row to the underfloor return, with recirculation through COL → FILTER → FAN → MIX and an exhaust branch from COL to OUT. Air passes through shared cabin space between outlets and grilles. A row association does not imply that all air from a vent enters the nearest grille.

The air.py builder writes aircraft.json air.units (192 components) and air.ducts (191 directed connections with deck XYZ polylines). Row equipment references the corresponding CPACS seat-pair occurrence via pair. The ducts, equipment, geometry and routing are illustrative. The model stops at the conditioned inlet and exhaust boundaries. It does not calculate airflow, temperature, pressure, filtration performance, structural clearance or passenger comfort.

## Passenger service units

In Systems choose Passenger services from the Example view list, or click a PSU fitting in Engineering → Walk. Each of the 26 overhead assemblies is anchored to a CPACS double-seat pair and combines two air vents, two reading lights, two attendant call buttons and two oxygen masks behind a shared hinged cover. Seat labels follow the CPACS layout; for example, PSU-7L serves seats 7A and 7B.

The psu.py builder writes aircraft.json psu.rows (26), psu.parts (211) and psu.links (237). Select a fitting in 3D, in the explorer, or in the path strip below the viewport. Rear connections shows four colour-coded local runs: blue for air, orange for lighting power, violet for the call circuit and yellow for oxygen. Stow masks and Show masks rotate the shared cover, and Explode separates the individual fittings. These short local runs are illustrative and do not replace the routed systems in the Air distribution or Electrical views.

Each fitting follows a logical path:

- Air vent: the existing supply duct chain from PACK through the row duct and box to the selected seat vent. Trace ductwork opens the Air distribution view on that vent.
- Reading light: cabin supply BUS → PDU → row junction → row light unit → selected reading light. Trace lighting opens the Electrical view on the row light unit.
- Attendant call: the seat switch reports to the shared call controller and then the attendant panel. The controller and panel have separate PDU power feeds.
- Oxygen mask: the local oxygen source feeds only the two masks under its cover. The separate Release command → compartment cover signal represents the compartment release boundary. Trigger logic, oxygen sizing and cabin-wide annunciation are outside this model.

Selecting a device in the path strip opens its existing system view. Run node check-psu.mjs to validate all 26 assemblies, 52 seats and their logical paths, and node test.cjs for the browser interactions and screenshots. The fittings, local runs and functional paths are fictional demonstrations on the CPACS layout, not a certified oxygen, call or lighting installation.
