# Seat feet and rail precedence | RA-52 A and B

This update supersedes the hypothetical attachment example in the [original audit](audit.md). The CPACS inputs and data/aircraft.json remain unchanged. The [design policy](../../src/seatRails.mjs) explicitly assigns each individual foot to a rail line and a section. These are fictional design choices, with no claim about certified attachments, fasteners, structural load paths or floor installation order.

| Seat suffix | Line | Deck Y (m) | Feet | Pairs depending on line |
|---|---|---:|---:|---:|
| A | L2 | −1.02 | 26 | 13 |
| B | L1 | −0.52 | 26 | 13 |
| C | R1 | 0.52 | 26 | 13 |
| D | R2 | 1.02 | 26 | 13 |

Each seat has front and aft fittings at X offsets of −0.196 and +0.196 m from the seat pair center. The deck attachment datum is the rail top at Z 0.01 m. Independent IDs such as RA52/7A/front identify each interface. The mountedOn relation links a foot to its rail and seatedIn identifies its section. Both are traversable in reverse. The original railBelow relationship still describes the spatial test at the pair center only.

| Section | X range (m) | Feet | Basis |
|---|---|---:|---|
| Forward | 2.25–2.4 | 4 | Demo extension, front of row 1 |
| Original | 2.4–4.9 | 24 | Source span, aft of row 1 through front of row 4 |
| Aft | 4.9–12.8 | 76 | Demo extension, aft of row 4 through row 13 |

## Operational effect

Each installation establishes one rail and both extensions. The saved plan now gates mounting on the two corresponding installation records. Independently, [rule R1](../../src/precedence/support.mjs) follows frame membership, four foot slots, section ownership, the two rail lines and their installation operations. Each direct order has two witnesses. A missing or conflicting interface withholds both proposals for that pair and produces a diagnostic. A geometry depiction alone cannot justify attachment.

For 7L the direct parents are install:Fuselage_paxRailL1 and install:Fuselage_paxRailL2. A pending seat task requires both to be accepted before becoming Ready. The two connection tasks still depend on the seat mount. An already accepted mount keeps its reported status if evidence later goes missing, with an inconsistency flagged by explainOrder.

| Design | Entities | Assertions | Tasks | Direct orders | New orders | Missing or extra |
|---|---:|---:|---:|---:|---:|---:|
| A | 13,873 | 29,231 | 540 | 509 | 52 | 0 |
| B | 13,874 | 29,245 | 541 | 510 | 52 | 0 |

The sample generator reports the four rail installations accepted before mounting in A and both left lines accepted for the limited 7L example in B. A now contains 513 task reports, with 371 accepted, 64 ready, 77 blocked, one active and 27 unknown. Previous report files without these operations do not imply acceptance.

## Checks

Run node tests/precedence.mjs for full per-slot checks, removal of a section, duplicate mapping, wrong-side and displaced fitting, missing installation, report gates and exact graph comparisons. Run npm.cmd test for integration. Select a seat pair in Engineering and open Engineering relationships. In Manufacturing → Aircraft status, choose Screen 7A → All tasks → Mount seat pair → Why this order?
