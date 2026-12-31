# Aircraft file feasibility study

## Decision

Use DLR’s CPACS short-range cabin for the first engineering and manufacturing demonstration. Add one explicitly fictional cabin lighting circuit using the CPACS connections example as a schema reference. Keep the FlightGear Cessna as an independent test of whether selectable geometry can be linked to existing system logic. Choose the Cessna first instead if a recognizable aircraft and a pre-existing matching system are essential. Defer the Shuttle until someone can fund reconstruction or supply a segmented crew compartment.

No inspected package delivered a matched native CAD assembly, physical wiring definition and approved manufacturing plan. This is a file-level assessment. It does not certify a configuration, validate real aircraft engineering, demonstrate TiGL import, or verify a Unity conversion.

## Evidence and limits

### DLR CPACS

[Source snapshot](https://github.com/DLR-SL/CPACS/tree/38b5ac6632f8751a3f30fa0eff6ab7c5c106a4a1/examples) · [generator](https://github.com/DLR-SL/CPACS/blob/38b5ac6632f8751a3f30fa0eff6ab7c5c106a4a1/documentation/scripts/deck.py) · [Apache 2.0](../../data/cpacs/license.txt)

- [fuselageDecks.xml](../../data/cpacs/fuselageDecks.xml) declares CPACS 3.5. Lines 921 onward place the passenger deck at (4.6, 0, −0.55) m. Each of 26 modules references the same doubleSeat definition at lines 1477–1502. Thus 52 places are represented by 26 selectable modules. Individual cushions, fittings and mounts would be original additions. Seat envelopes measure 0.72 × 1.02 × 1.12 m. The 0.79 m pitch increases to 1.25 m between rows 7 and 8. Two galleys, two lavatories, four spaces, an aisle and four doors complete the layout. All 30 type references and four door-to-cutout references resolve within this document.
- [fuselageStructure.xml](../../data/cpacs/fuselageStructure.xml) supplies 8 frames, 26 stringers, 6 longitudinal floor beams and 8 floor panels. All 16 section subtrees, 15 segment subtrees and the fuselage profile compare equal after whitespace removal. Reuse one fuselage, scope IDs to their original files and resolve duplicate definitions before overlaying the structure. Matching shapes do not establish seat attachment, clearances or a validated combined configuration.
- [simpleSystems.xml](simpleSystems.xml) is a shape catalogue. [systems_fuelCellPod.xml](systems_fuelCellPod.xml) has 9 component records and 13 connections including electrical, mechanical, fluid and heat relationships. Some endpoints are external or ATA chapters. This is a separate example with no documented cabin integration. The CSV uses normalized relationship labels and preserves source direction. Do not infer causal precedence from that direction.
- [Cabin.html](Cabin.html) reads as a simplified plan derived from XML placements. The plan omits tapered upper surfaces and uses deck coordinates. It includes a separate network table and fictional manufacturing examples. The Python extraction runs independently of TiGL. The 3D implementation should start with procedural envelopes and preserve source IDs when replacing them with detailed artwork.

### FlightGear Cessna 172P

[Source snapshot](https://github.com/c172p-team/c172p/tree/66ae50bd092ab2487caea3f53fbee7640920cdb9) · [GPL v2 text](LICENSE)

The two sampled AC3D files contain 136 poly objects in Models/c172-common.ac and 103 in Models/Interior/Panel/c172p-panel/c172p-interior.ac. These counts include visual objects and interaction targets. They are neither part counts nor a complete vehicle. Models/c172p.xml line 750 references the panel XML, saved locally as panel.xml. Its line 5 references the interior mesh. Other instruments, textures and includes were not collected as a runnable simulator package.

Verified simulator trace for the white dome light, by static inspection of the standard panel variant:

1. c172p-interior.ac lines 9955 and 10185 name DomeLightWhite and DomeSwitchWhite.
2. panel.xml lines 249–284 bind the switch to controls/switches/dome-white.
3. Nasal/electrical.nas lines 409–420 set the cabin supply based on the interior-light breaker and account for white light load.
4. Systems/als-lights.xml lines 125–147 combine supply, switch and brightness into sim/model/lightmap/dome/factor.
5. panel.xml lines 178–184 bind that factor to the lamp material.

This supports a switch-to-lamp explorer. A shader factor is not a physical wire. Cable routing, connectors, real part numbers and production instructions would need separate evidence or synthetic records. Before redistributing a converted model review asset-specific notices and GPL obligations. Keep the benchmark separate from original cabin assets.

### NASA Space Shuttle

NASA Science main GLBs [A](https://science.nasa.gov/3d-resources/space-shuttle-a/), [B](https://science.nasa.gov/3d-resources/space-shuttle-b/), [C](https://science.nasa.gov/3d-resources/space-shuttle-c/) and [D](https://science.nasa.gov/3d-resources/space-shuttle-d/) are stored as a.glb through d.glb. Counts are scene metadata.

| Main GLB | Nodes | Meshes | Primitives |
|---|---:|---:|---:|
| A | 177 | 176 | 234 |
| B | 2 | 1 | 1 |
| C | 2 | 1 | 1 |
| D | 2 | 1 | 42 |

A uses generic names such as pCylinder4. No node name matched seat, galley, cabin, locker or middeck. This does not rule out embedded surfaces or other assets. D’s additional individual downloads were outside this sample. [Orbiter drawings](space-shuttle-orbiter-drawings.pdf) page 9 describes the crew decks. [NASA diagram index](https://www.nasa.gov/history/diagrams/shuttle.htm) lists the middeck arrangement and a conceptual galley. Use as reconstruction references after selecting a consistent era and configuration. No direct object-to-drawing identity was established. Review [NASA media guidelines](https://www.nasa.gov/nasa-brand-center/images-and-media/) and third-party credits before publication.

## First build and acceptance test

1. Engineering — generate the cabin and register the structural overlay. Pick row 7L and retrieve mainDeck_row7L, its doubleSeat definition, dimensions, deck transform and source. Selecting all instances must highlight exactly 26 modules. Check the aft lavatory rotation and the widened exit passage. Verify mesh-to-ID preservation after conversion.
2. Systems — create a clearly marked demonstration power source, branch, switch and two lamps for rows 7–8. Link logical connections to geometry. Selecting a lamp must highlight its branch without selecting the adjacent lamp as the same instance. Keep endpoints independent of any inferred cable path.
3. Manufacturing — attach a fictional installation and inspection plan to that branch and a removable cover. Give each precedence edge a reason and its origin. For example, require inspection before closure only where the demonstration cover hides the inspection area. Switching to a cover with an access opening should flag that rationale for review. Keep installation activities separate from engineering facts.

Store source file, revision, object ID and evidence class on every record. Distinguish source facts, derived geometry and synthetic relationships. Do not combine the fuel-cell network or Cessna equipment with the cabin as source facts.

## Reproduction

Run python audit.py from this folder using Python 3.12. It rebuilds the offline plan, relationships.csv, object-names.csv and checksums.txt from local snapshots. The latter records hashes of assessed XML, AC3D, GLB, Nasal, schema and PDF files. c.json and p.json preserve repository tree snapshots. The HTML selection logic was exercised for all 30 placements with a simulated DOM. No visual browser or 3D runtime test was performed.
