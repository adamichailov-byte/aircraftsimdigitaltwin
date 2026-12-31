# Cabin Atlas routing coverage

Run `node tests/check-routing.mjs` from the repository root after building. The report counts directed links in the generated model. Supplied and generated counts describe routes, while boundary and bundled counts are subsets of those routes.

| Source and medium | Links | Supplied | Generated | To boundary | Logical only | Bundled |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Systems power | 169 | 31 | 138 | 0 | 0 | 138 |
| Systems data | 85 | 0 | 85 | 0 | 0 | 33 |
| PSU call | 53 | 0 | 52 | 52 | 1 | 52 |
| PSU power | 54 | 0 | 54 | 2 | 0 | 54 |
| PSU release | 26 | 0 | 26 | 26 | 0 | 0 |
| PSU oxygen | 52 | 0 | 52 | 0 | 0 | 0 |
| PSU containment | 52 | 0 | 0 | 0 | 52 | 0 |
| Air supply | 133 | 133 | 0 | 0 | 0 | 0 |
| Air return | 58 | 58 | 0 | 0 | 0 | 0 |
| **Total** | **682** | **222** | **407** | **80** | **53** | **277** |

The 629 drawn routes produce 9,236 distinct sampled segments. The previous 1,690 segments used mostly orthogonal runs. The new count includes fillet samples and separate owner transitions. A link counts as bundled when at least one segment is shared with another link. The 277 bundled links include shared floor runs and screen and charging branches. These counts describe relationships and visible geometry separately.

### Physical route model

The 31 lighting harnesses and 191 air runs retain their supplied deck XYZ polylines. The 407 generated routes include 80 that stop at an illustrative boundary. CALL-CTRL, ATT and RELEASE have no assigned physical positions. The controller-to-attendant link and the 52 containment links remain logical.

`seatPath.mjs` derives 208 hosted routes from the device and host records. Each of the 26 seat boxes has two incoming feeds. Its outputs serve 52 screens with independent power and data and 52 USB-C sockets with power alone. Both media follow the inboard front leg, using the same angled member on each bank. The local view starts at the foot disconnect. The longitudinal floor spans split at takeoffs. The seat box output follows the crossrail and backrest edge, with the USB branch peeling off below the screen. The monitor plug coordinates include the screen tilt. `psuPath.mjs` supplies local fitting and service paths for the twin units.

`systemGraph.mjs` retains the directed relationships and nominal centres. The physical sections identify deck, frame, shell and device ownership. `geometry.js` converts deck XYZ to scene XZY, applies the assembly offsets, and renders neutral jackets or highlighted paths from the same samples. For a separated joint the renderer draws short terminal stubs and a translucent, non-selectable alignment guide. Each route hit retains its eligible edges. Coincident spans with different owners or media stay separate.

### Checks

`node tests/check-routing.mjs` checks source data, topology, ordered sections and clearance against simplified volumes. It samples five heights in each of the 52 leg runs. All 260 samples passed, with 10 mm minimum modeled free space beyond the jacket at those stations. The clearance test uses an illustrative 4 mm jacket radius. Display emphasis increases the visible line width in the cabin.

`node tests/check-geometry.cjs` checks nominal placement, transformed plug faces, clipping, tray movement and reassembly. The maximum measured gap at a seat terminal was 0.000454 mm across 33,360 endpoint comparisons. All 130 hosted devices and 26 PSU occurrences passed the placement checks. The checks covered 100 overview states, 20 local separation cycles and 50 seat-to-PSU switches. The retained resource counts sampled every ten switches stayed at 450 geometries and 30 textures. The test checks geometric correspondence, not full collision clearance. The source and distribution equipment use nominal connection points. The air runs retain their supplied geometry. The local PSU hoses are illustrative flexible spans. Stowed mask geometry and supply hoses are concealed behind the door. The model does not calculate cable slack, electrical loading, installation tolerances or the mechanics of mask deployment.

### Renderer comparison

Edge with SwiftShader, 1280 × 720 at pixel ratio 1. The same 24-frame slider and orbit sequence ran in each view. Median intervals include browser scheduling and software rendering. These timings describe this test host.

| View | Draws before → after | Triangles before → after | Median frame interval before → after |
| --- | ---: | ---: | ---: |
| Opening | 2,888 → 909 | 662,902 → 725,550 | 467 → 467 ms |
| Local pair | 97 → 44 | 18,264 → 62,136 | 133 → 100 ms |
| Local PSU | 113 → 52 | 23,108 → 24,656 | 67 → 83 ms |

The all-layers opening used 1,278 draws and 844,566 triangles, compared with 3,260 and 772,926 at baseline. The fully separated X slice used 1,304 draws and 809,934 triangles, compared with 3,363 and 694,994. The comparison uses each view’s own visible extent and camera.

Batching by owner and reusing the seat, device and vent geometry reduced draw calls. The local seat uses more triangles for the contoured upholstery and connectors. The PSU view showed a higher median interval. The offline HTML grew from 1,176,357 to 1,196,758 bytes.
