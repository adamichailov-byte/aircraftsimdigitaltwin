# Cabin Atlas routing coverage

Run `node check-routing.mjs` from Cabin3D after building. The report counts directed links in the generated model. Supplied and generated counts describe routes, while boundary and bundled counts are subsets of those routes.

| Source and medium | Links | Supplied | Generated | To boundary | Logical only | Bundled |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Systems power | 169 | 31 | 138 | 0 | 0 | 138 |
| Systems data | 85 | 0 | 85 | 0 | 0 | 85 |
| PSU call | 53 | 0 | 52 | 52 | 1 | 52 |
| PSU power | 54 | 0 | 54 | 2 | 0 | 54 |
| PSU release | 26 | 0 | 26 | 26 | 0 | 0 |
| PSU oxygen | 52 | 0 | 52 | 0 | 0 | 0 |
| PSU containment | 52 | 0 | 0 | 0 | 52 | 0 |
| Air supply | 133 | 133 | 0 | 0 | 0 | 0 |
| Air return | 58 | 58 | 0 | 0 | 0 | 0 |
| **Total** | **682** | **222** | **407** | **80** | **53** | **329** |

There are 629 routes and 1,690 distinct displayed segments. Bundling counts a link once when at least one segment has the same endpoints and medium as another link. Partially overlapping runs can still overlap visually. The seven connection media use separate instanced meshes.

The 31 lighting harnesses and 191 air runs use their supplied deck polylines. The other paths are illustrative. Seat feeds follow floor-adjacent corridors to the zone and seat electronics boxes. Local branches rise along the seat pair. Overhead runs follow the lighting equipment and the passenger service unit attachment points. The source model contains three remote endpoints without physical positions. Runs involving CALL-CTRL, ATT and RELEASE terminate at illustrative boundaries. The controller-to-attendant link remains logical, as do the 52 mask containment relationships.

The geometry inspection uses a test-only build of the same viewer source. Run `node check-geometry.cjs` to check 130 hosted devices, 26 overhead assemblies, the two section axes and directions, all five separation positions and 20 additional reassembly cycles. The check samples renderer draw counts with all layers enabled. The counts depend on the viewport and visible geometry.
