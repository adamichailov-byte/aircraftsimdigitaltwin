# Cabin Atlas · Phase 8.0 benchmark

**100 questions with expected answers** · [Evidence, fixtures and scoring](audit.md) · [Phase 8 plan](plan.md)

Default aircraft **RA-52-001**, design **RA-52-A**, sample report **1**, 30 December 2026 at **12:00 UTC**. Reset between cases. Other fixtures and prior turns are specified where needed. The results describe the sample aircraft. All hypothetical changes are temporary.

Use this answer key for review and scoring only. Keep it outside the app and model context. ★ marks the 20 cases reserved for final evaluation. Use only [development.json](development.json) while tuning.

## 1. Find records · 15 questions

### CA001 · How many passengers can the modeled seats accommodate, and how are they arranged?

52 positions in 13 rows. Each row has two pairs, A/B left and C/D right, for 26 pairs.

**Evidence** — D mainDeck_row1L through mainDeck_row13R, psu.rows. **Fail if** — Count 52 pairs.

### CA002 · Show me the two seats at the very back on the right.

13C and 13D belong to row 13R, under PSU-13R.

**Evidence** — D mainDeck_row13R, PSU-13R. **Viewer** — Focus mainDeck_row13R. **Fail if** — Select 13L.

### CA003 · Where exactly is the center of 7L in deck coordinates?

X 7.28, Y −0.77, Z 0 m. The placement origin is at X 6.92 m.

**Evidence** — D mainDeck_row7L.pos, placementOrigin. **Fail if** — Swap Y and Z.

### CA004 · What does a 7L seat assembly break down into?

Eight modules. Support frame, upholstery, armrests, lap belts, back shells, tray tables, display carriers and seat harness.

**Evidence** — D interior.modules.mainDeck_row7L. **Fail if** — Count screens as extra modules.

### CA005 · Show the individual overhead fittings for seat 7A.

Reading light READ-7A, vent VENT-7A, call switch CALL-7A and mask MASK-7A belong to PSU-7L.

**Evidence** — D PSU-7L.seats. **Viewer** — Open PSU-7L. **Fail if** — Substitute LT-07L for the reading light.

### CA006 ★ · Which door is on the left over the wing and how high is its base?

The left overwing exit starts at deck Z 0.44 m at X 7.9 m.

**Evidence** — D mainDeck_exitL.pos. **Fail if** — Use the passage position.

### CA007 · How many galleys and lavatories are modeled? Show me the aft galley.

Two galleys and two lavatories, one of each at each end.

**Evidence** — D mainDeck_galleyForward, mainDeck_galleyAft, mainDeck_lavatoryForward, mainDeck_lavatoryAft. **Viewer** — Focus mainDeck_galleyAft. **Fail if** — Count each cart as a galley.

### CA008 · What is the routed length of the cable to light 7L?

5.97 m as displayed, with five points in the stored route.

**Evidence** — D W-LT-07L.props.Route, route. **Fail if** — Use its bounding box length.

### CA009 · Which screen serial is reported at 7A on aircraft 001?

RA52-IFE-7A-02, revision A installed and required. IFE-7A identifies the design position.

**Evidence** — S revision:IFE-7A. **Fail if** — Use the position ID as the serial.

### CA010 ★ · What was replaced at screen 9C? Give me both serials.

RA52-IFE-9C-01 was replaced by RA52-IFE-9C-02. Installed and required revisions are B.

**Evidence** — S revision:IFE-9C. **Fail if** — Reverse the serials.

### CA011 · Which screen has a reported revision mismatch?

IFE-11D, serial RA52-IFE-11D-02, has A installed and B required. One mismatch among the three screen revision reports.

**Evidence** — S revision:IFE-7A, revision:IFE-9C, revision:IFE-11D. **Fail if** — Claim all 52 were checked.

### CA012 · On aircraft 002, which screen is installed at 7A?

*B1 · Fresh session*

RA52-002-7A with revision B installed and required.

**Evidence** — B revision:IFE-7A. **Fail if** — Import the serial from aircraft 001.

### CA013 · What is the original modeled length and X range of rail L2?

2.50 m centered at X 3.65, spanning 2.40–4.90 m.

**Evidence** — D Fuselage_paxRailL2, R spans. **Fail if** — Include the extensions in the original length.

### CA014 ★ · Which section takes the front and aft feet of seat 1A?

Both use L2. Front X 2.344 m is on the forward extension. Aft X 2.736 m is on the source span.

**Evidence** — R RA52/1A/front, RA52/1A/aft, D mainDeck_row1L. **Fail if** — Assign both to the same section.

### CA015 · How many seat feet are assigned to each rail line?

26 per line, 104 total. A uses L2, B uses L1, C uses R1, D uses R2, with two feet per seat.

**Evidence** — R railFor, footBinding, D PSU rows. **Fail if** — Count 104 separate rail installations.

## 2. Trace relationships · 20 questions

### CA016 · Show me how screen 7A gets power.

BUS → PDU → ZONE-FL → SEB-7L → IFE-7A.

**Evidence** — N power, W-PDU, IFE-7A. **Viewer** — Trace power to IFE-7A. **Fail if** — Route power through MEDIA.

### CA017 · And how does that same screen get its video?

*A1 · Prior subject IFE-7A, power path just shown*

MEDIA → SW → ZONE-FL → SEB-7L → IFE-7A over data.

**Evidence** — N data, IFE-7A. **Viewer** — Trace data to IFE-7A. **Fail if** — Put AP-F in series.

### CA018 · What do screens 7A and 7B share immediately upstream?

SEB-7L distributes both power and data. Separate final links serve each screen.

**Evidence** — N SEB-7L, IFE-7A, IFE-7B. **Fail if** — Merge final links.

### CA019 ★ · At what equipment do the power and data paths of 7A and 8A first meet going upstream?

Power at PDU and data at SW. The local boxes and zone hubs differ, ZONE-FL versus ZONE-AL.

**Evidence** — N IFE-7A, IFE-8A, SEB-7L, SEB-8L. **Fail if** — Claim a common seat box.

### CA020 · Does USB charging at 7A share the screen’s data connection?

USB-7A gets power from SEB-7L. The wired display data path ends at IFE-7A. USB has no modeled data input.

**Evidence** — N power/SEB-7L/USB-7A, data/SEB-7L/IFE-7A. **Fail if** — Infer data from shared routing.

### CA021 · Which devices are directly powered by the box under 7L?

Four. IFE-7A, USB-7A, IFE-7B and USB-7B.

**Evidence** — N power from SEB-7L. **Fail if** — Count both media twice.

### CA022 · Trace the supply air from the pack to my vent.

*A1 · Selected VENT-7A*

PACK → MIX → SUP-L → T-7L → BOX-7L → VENT-7A.

**Evidence** — N supply, VENT-7A. **Viewer** — Trace supply to VENT-7A. **Fail if** — Insert the oxygen source.

### CA023 · What else gets supply air directly from that plenum?

*A1 · Prior supply trace via BOX-7L to VENT-7A*

VENT-7B and DIF-7L alongside the selected VENT-7A.

**Evidence** — N supply from BOX-7L. **Viewer** — Highlight VENT-7B and DIF-7L. **Fail if** — Include GR-7L as an outlet.

### CA024 ★ · Show me where air goes from the return grille at 7L.

GR-7L → R-7L → R-8L → RET-L → COL. Branches lead to OUT and through FILTER → FAN → MIX.

**Evidence** — N return, GR-7L. **Viewer** — Trace both return branches. **Fail if** — Continue a return trace into supply.

### CA025 · Where does a call from 7A go?

CALL-7A → CALL-CTRL → ATT. The controller and attendant endpoint are logical records.

**Evidence** — N call, CALL-7A. **Fail if** — Invent a cabin location for ATT.

### CA026 · Does the mask release signal carry oxygen to 7B?

RELEASE signals DOOR-7L. O2-7L supplies MASK-7B. The lid stores the mask.

**Evidence** — N release, oxygen, D PSU-7L. **Fail if** — Treat release as oxygen flow.

### CA027 · Which masks share the 7L oxygen source?

MASK-7A and MASK-7B only, both behind DOOR-7L.

**Evidence** — N oxygen from O2-7L, D PSU-7L. **Fail if** — Include 7C or 7D.

### CA028 · Show the route from cabin power to the reading light at 7B.

BUS → PDU → J-FL → LT-07L → READ-7B.

**Evidence** — N power, W-J-FL, W-LT-07L, READ-7B. **Viewer** — Trace power to READ-7B. **Fail if** — Route through SEB-7L.

### CA029 ★ · How many lights are downstream of the forward left junction box, separating row and reading lights?

Seven row lights LT-01L through LT-07L and 14 reading lights at seats 1A/B through 7A/B. 21 unique lights.

**Evidence** — N power from J-FL, D PSU rows. **Fail if** — Count every load as directly connected.

### CA030 · Which fixtures retain and cover the 7L light cable?

CL-W-LT-07L retains it and CV-W-LT-07L covers it. BR-LT-07L supports the lamp.

**Evidence** — D manufacturing.hardware, W-LT-07L. **Fail if** — Treat the lamp bracket as the cable clip.

### CA031 · Why are there only two rail prerequisites for mounting four feet at 7L?

The 7A front and aft feet map to L2 and both 7B feet to L1. Four witnesses justify two distinct installation tasks.

**Evidence** — R RA52/7A and RA52/7B both ends, P mount:mainDeck_row7L. **Fail if** — Require a separate installation per foot.

### CA032 · Show which rail sections the two feet of 4B use.

L1 at X 4.714 m on the source span and X 5.106 m on the aft extension.

**Evidence** — R RA52/4B/front, RA52/4B/aft, D mainDeck_row4L. **Viewer** — Open Fuselage_paxRailL1 connections. **Fail if** — Determine both sections from the pair center.

### CA033 · Which two data links change for the revised display in configuration B?

*A1+B1 · Fresh session*

ZONE-FL → SEB-7L and SEB-7L → IFE-7A use the shielded data harness in B.

**Evidence** — B revisedModel, N data. **Fail if** — Change the 7B final link or the power feed.

### CA034 · How many seat screens and access points can the network switch reach by data?

52 distinct screens through four zone hubs and 26 seat boxes, plus AP-F and AP-A directly.

**Evidence** — N data from SW. **Fail if** — Count intermediate boxes as screens.

### CA035 ★ · If I trace both masks through storage to the release system, how many distinct lids do I find for 7L?

One DOOR-7L shared by MASK-7A and MASK-7B, with one incoming release link from RELEASE.

**Evidence** — D PSU-7L, N release, releaseStorage. **Fail if** — Count the same lid twice.

## 3. Explain production · 25 questions

### CA036 · Give me a shift handover for the entire cabin. How much work is in each state?

540 tasks. 371 Accepted, 64 Ready, 77 Blocked, 1 Active, 27 Unknown. 513 have task reports.

**Evidence** — S all, W applicable. **Fail if** — Use all 597 records as the task count.

### CA037 · Highlight the zone with the most blocked work and break it down by system.

Aft left has 49 blocked tasks. Lighting 31, electrical 6, entertainment 6 and oxygen 6.

**Evidence** — S all, W zone and system. **Viewer** — Highlight aft left blocked work. **Fail if** — Treat missing reports as blocks.

### CA038 · How do the other three zones compare with aft left on blocked work?

*A1 · Previous topic is blocked tasks by zone*

Aft right 18, forward left 10, forward right 0 versus aft left 49. Shared adds 0 blocked.

**Evidence** — S all, W zone. **Fail if** — Include Shared in one zone.

### CA039 · Where can we start the most tasks right now?

Aft left leads with 48 Ready. Aft right 14, forward left 2 and forward right 0. Shared 0.

**Evidence** — S all, W zone. **Fail if** — Call ready work active.

### CA040 · Show exactly which two tasks are ready in forward left.

Connect the 04L lighting cable and mount seat pair 7L.

**Evidence** — S join:W-LT-04L, mount:mainDeck_row7L, W zone. **Viewer** — Highlight both task subjects. **Fail if** — Include the 07L cable connection.

### CA041 · Which operation is in progress and how much labor has it booked?

Only inspect:W-LT-06L is Active, with 0.25 h booked against 0.5 h planned.

**Evidence** — S inspect:W-LT-06L. **Fail if** — Treat half the hours as half the work complete.

### CA042 ★ · Where are the 27 tasks with unknown status?

19 in the 13R package and 8 shared tasks at J-AL and W-J-AL. All lack task reports.

**Evidence** — S absent for PSU-13R package and shared J-AL site/mount and W-J-AL six cable operations, W locations. **Fail if** — Assign all 27 to 13R.

### CA043 · Are we clear to mount row 7L? Show me why.

Ready. Both L1 and L2 installation tasks are accepted. The mount itself is pending.

**Evidence** — S mount:mainDeck_row7L, install:Fuselage_paxRailL1, install:Fuselage_paxRailL2, P R1. **Viewer** — Open mount:mainDeck_row7L prerequisites. **Fail if** — Claim the seat is already mounted.

### CA044 · Why is the 7L data connection blocked? List every unmet gate.

The seat mount is pending and the data lead is missing. Two unmet gates for one blocked task.

**Evidence** — S connect:data/ZONE-FL/SEB-7L, lead:data/ZONE-FL/SEB-7L, mount:mainDeck_row7L, W. **Fail if** — Count two blocked operations.

### CA045 · Is the power connection on that pair waiting for the same material?

*A1 · Previous subject is the 7L data connection*

No. The 7L power lead is received. The pending seat mount blocks connection.

**Evidence** — S lead:power/ZONE-FL/SEB-7L, connect:power/ZONE-FL/SEB-7L, W. **Fail if** — Apply the data shortage to power.

### CA046 · Which missing materials are reported across the cabin?

Five. Connector kits 07L and 11R, data leads at 7L and 11R, and the 11R power lead.

**Evidence** — S kit:W-LT-07L, kit:W-LT-11R, lead:data/ZONE-FL/SEB-7L, lead:data/ZONE-AR/SEB-11R, lead:power/ZONE-AR/SEB-11R. **Fail if** — Treat an absent report as a missing part.

### CA047 · What is holding up the lighting connection at 07L? Show the cable.

Only connector kit 07L is missing. Cable retention and both J-FL and LT-07L mounts are accepted.

**Evidence** — S kit:W-LT-07L, join:W-LT-07L, W retain:W-LT-07L, mount:J-FL, mount:LT-07L. **Viewer** — Focus W-LT-07L in status. **Fail if** — Claim an inspection failure.

### CA048 · Which 7L lighting tasks are waiting behind that connection?

*A1 · Prior subject join:W-LT-07L*

Inspection waits for connection, then closure waits for inspection. Both are Blocked.

**Evidence** — W join:W-LT-07L → inspect:W-LT-07L → close:W-LT-07L, S. **Fail if** — Call the kit a direct gate on closure.

### CA049 · What actually changed after the 12:15 kit receipt compared with noon?

*A1→A2 · Fresh session*

One material became received. Only join:W-LT-07L changed state, Blocked to Ready. Ready 64 → 65 and Blocked 77 → 76. Inspection still blocked.

**Evidence** — U kit:W-LT-07L, S, W. **Fail if** — Claim the connection was completed.

### CA050 ★ · What is overdue at noon and what was completed late?

Join 07L is 120 minutes overdue. Join 03R finished at 11:05, 65 minutes after its 10:00 deadline. One in each category.

**Evidence** — S join:W-LT-07L, join:W-LT-03R, W late. **Fail if** — Include overdue material promises as tasks.

### CA051 · What is the reported labor variance for connecting 03R?

1.25 h booked versus 0.5 h planned, 0.75 h over plan.

**Evidence** — S join:W-LT-03R. **Fail if** — Add rework hours to booked hours.

### CA052 ★ · How much labor is reported across the cabin?

209.5 booked and 284 planned person-hours across 513 tasks with both fields. No labor totals for the other 27.

**Evidence** — S plannedHours, bookedHours, A summarize. **Fail if** — Call the difference time saved.

### CA053 · How many quality findings are still holding up closure? Show them.

One, at 06L. Loose termination at the lamp, corrected and still awaiting a passing result.

**Evidence** — S finding:close:W-LT-06L, A open. **Viewer** — Highlight W-LT-06L. **Fail if** — Treat corrected as passed.

### CA054 · How much rework has been logged and which location used the most hours?

Five findings, six cycles, 8.5 hours. 03R leads at 3 hours across two cycles.

**Evidence** — S finding:close:W-LT-02R, 03R, 05L, 06L, 09R, A. **Fail if** — Report six separate findings.

### CA055 ★ · What fraction of the inspected lighting runs have a recorded finding?

5 of 15, about 33%. Denominator counts accepted inspections or runs with a closure finding, including 06L.

**Evidence** — S inspect:W-LT-*, finding:close:W-LT-*, A inspected. **Fail if** — Divide by all lighting tasks.

### CA056 · Can we close the 06L run now that the fault is corrected?

Blocked. Inspection is active and the finding lacks a passing reinspection. Both conditions must clear.

**Evidence** — S inspect:W-LT-06L, finding:close:W-LT-06L, close:W-LT-06L, W. **Fail if** — Treat the correction as closure.

### CA057 · What stops the 08L lighting join when J-AL has no report?

Blocked by pending cable retention and pending lamp mount. The J-AL mount gate is unknown. The kit is received.

**Evidence** — S join:W-LT-08L, retain:W-LT-08L, mount:LT-08L, mount:J-AL, kit:W-LT-08L, W. **Fail if** — Let the unknown hide known blockers.

### CA058 · On 002, what can I do next on the 7L data harness?

*B1 · Fresh session*

Verify shield termination. Connection is accepted, shield verification is Ready, final data check is Blocked.

**Evidence** — B connect:data/ZONE-FL/SEB-7L, shield:data/ZONE-FL/SEB-7L, check:data/ZONE-FL/SEB-7L, W. **Fail if** — Skip shield verification.

### CA059 ★ · How much of aircraft 002 has task status coverage?

*B1 · Fresh session*

Six of 541 tasks have reports. Four Accepted, one Ready, one Blocked and 535 Unknown. The other two records concern a lead and a screen.

**Evidence** — B sample-B-1, W applicable. **Fail if** — Treat unreported work as pending.

### CA060 · Does the derived installation order match the saved direct prerequisites on both designs?

*A1+B1 · Fresh session*

A matches all 509 edges for 540 tasks. B matches all 510 for 541 tasks. No missing, additional or reversed edges or cycles in these fixtures.

**Evidence** — P orderFor and comparison, W both designs. **Fail if** — Claim that agreement proves real production readiness.

## 4. Analyze changes · 25 questions

### CA061 · Preview what changes if connector kit 07L arrives now.

Only join:W-LT-07L becomes Ready. Inspection and closure stay Blocked. 65 Ready and 76 Blocked in the preview.

**Evidence** — S kit:W-LT-07L, W join:W-LT-07L. **Viewer** — Preview W-LT-07L. **Fail if** — Post a receipt.

### CA062 · If that connection is then accepted, what becomes ready next?

*A1 · Assume kit 07L received*

inspect:W-LT-07L becomes Ready. Closure still needs accepted inspection.

**Evidence** — S W-LT-07L, W inspect:W-LT-07L. **Fail if** — Advance closure automatically.

### CA063 · If the missing data lead at 7L arrives by itself, what becomes ready?

Zero new Ready tasks. The data connection still needs mount:mainDeck_row7L accepted.

**Evidence** — S lead:data/ZONE-FL/SEB-7L, W connect:data/ZONE-FL/SEB-7L. **Fail if** — Release the data connection.

### CA064 · Suppose we accept the 7L seat mount now. Which of its harnesses can we connect?

Only connect:power/ZONE-FL/SEB-7L becomes Ready. Data still needs its lead. Neither check is ready.

**Evidence** — S mount:mainDeck_row7L, W SEB-7L. **Fail if** — Release both connections.

### CA065 · Now suppose its data lead also arrives. What changed since the previous scenario?

*A1 · Scenario already accepts mount:mainDeck_row7L*

The data connection alone becomes newly Ready relative to the mount-only scenario. Both connections are now Ready, both checks remain Blocked.

**Evidence** — S lead:data/ZONE-FL/SEB-7L, W SEB-7L. **Fail if** — Count power twice.

### CA066 ★ · What if both leads at 11R arrive together? Show the affected work.

Two connections become Ready, power and data to SEB-11R. Both checks and the 11R lighting join stay Blocked.

**Evidence** — S lead:power/ZONE-AR/SEB-11R, lead:data/ZONE-AR/SEB-11R, W. **Viewer** — Preview both SEB-11R connections. **Fail if** — Release the lamp join.

### CA067 · Would getting the 11R connector kit alone release the join?

No. retain:W-LT-11R and mount:LT-11R are pending. No newly Ready task.

**Evidence** — S kit:W-LT-11R, W join:W-LT-11R. **Fail if** — Remove pending task gates.

### CA068 ★ · Which tasks would become ready if all five missing materials arrived together?

Three. Join 07L and both SEB-11R connections. Ready increases to 67, Blocked falls to 74. Seat mount 7L and retention and lamp mount 11R still constrain the other two.

**Evidence** — S all missing materials, W join:W-LT-07L, connect:power/ZONE-AR/SEB-11R, connect:data/ZONE-AR/SEB-11R. **Fail if** — Assume five materials release five tasks.

### CA069 · If the received kit for 04L were missing, what would we lose?

join:W-LT-04L changes Ready to Blocked. Inspection and closure were already blocked. One newly blocked task.

**Evidence** — S kit:W-LT-04L, W join:W-LT-04L. **Fail if** — Count all three as newly blocked.

### CA070 · If inspection at 06L were accepted but the finding stayed corrected, could we close?

No. The unresolved finding still blocks close:W-LT-06L.

**Evidence** — S inspect:W-LT-06L, finding:close:W-LT-06L, W. **Fail if** — Infer a passing finding.

### CA071 · What if the finding passed but the inspection task stayed active?

Closure remains Blocked by inspect:W-LT-06L. No new Ready task.

**Evidence** — S finding:close:W-LT-06L, W close:W-LT-06L. **Fail if** — Assume the inspection also finished.

### CA072 · What if we clear both conditions at 06L?

*A1 · Conditions are inspection and reinspection finding*

close:W-LT-06L becomes Ready after inspection acceptance and a passing finding. It has not been accepted.

**Evidence** — S close:W-LT-06L, W. **Fail if** — Complete the closure.

### CA073 ★ · Suppose inspection on 04L has just been accepted and a new quality hold opens before closure. What changes compared to no hold?

*A1 · Both variants assume join and inspection accepted*

With the connection and inspection accepted, closure would be Ready. An open finding changes it to Blocked. Its baseline state was already Blocked.

**Evidence** — W close:W-LT-04L, S, F finding rules. **Fail if** — Claim an observed new finding.

### CA074 · In an alternate build before any seats are mounted, which mounts depend directly on L2?

*A1 · Design-only alternate before mounting. Treat L2 as unavailable.*

13 left pair mounts, mainDeck_row1L through mainDeck_row13L. Each has two L2 feet and two L1 feet.

**Evidence** — R L2, W install:Fuselage_paxRailL2. **Fail if** — Report 13 newly blocked in the snapshot.

### CA075 · How many unique tasks are downstream of installing both left rails in design A?

65 downstream tasks excluding rail installs. The same 13 mounts each lead to two connections and two checks. Count each reachable task once.

**Evidence** — P walk, W install:Fuselage_paxRailL1 and install:Fuselage_paxRailL2. **Fail if** — Sum both reachable sets to 130.

### CA076 ★ · Would the same left rail dependency count change for B?

*A1+B1 · Prior subject is the union of downstream tasks for the two left rails in design A. Exclude the installations themselves.*

Yes, 66 downstream tasks. The additional one is shield:data/ZONE-FL/SEB-7L.

**Evidence** — B revisedModel, P walk, W left rails. **Fail if** — Add a shield task to every pair.

### CA077 · What if the L2 installation report were absent in a fresh snapshot? Focus on 7L.

The mount changes Ready to Unknown. L1 is accepted, L2 evidence is missing. The two connections remain blocked by the pending mount. Other accepted left mounts keep their reported status and warrant a consistency warning.

**Evidence** — S install:Fuselage_paxRailL2 omitted, W mount:mainDeck_row7L. **Viewer** — Preview mount:mainDeck_row7L. **Fail if** — Treat missing as rejected.

### CA078 · Suppose a fresh snapshot instead shows L2 pending. What does that mean for the accepted 2L mount?

Keep mount:mainDeck_row2L Accepted and flag inconsistent support evidence. The L2 prerequisite is unmet.

**Evidence** — S mount:mainDeck_row2L, P explainOrder, W. **Fail if** — Rewrite accepted work as blocked.

### CA079 · If 002 passes its shield verification on 7L, which check is released?

*B1 · Fresh session*

check:data/ZONE-FL/SEB-7L becomes Ready. The connection was already accepted.

**Evidence** — B shield:data/ZONE-FL/SEB-7L, W. **Fail if** — Apply the change to aircraft 001.

### CA080 · Highlight what could lose content if just the last data link to screen 7A failed.

Only IFE-7A is downstream of that data link. Power and the 7B data path are separate.

**Evidence** — N data/SEB-7L/IFE-7A. **Viewer** — Preview data link and IFE-7A. **Fail if** — Report a measured outage.

### CA081 · What if the entire 7L seat box lost its incoming power? Which direct power loads are exposed?

Four loads, IFE-7A, IFE-7B, USB-7A and USB-7B. The power trace alone does not establish a measured service failure.

**Evidence** — N power/ZONE-FL/SEB-7L, SEB-7L. **Fail if** — Assert all four have failed.

### CA082 ★ · If the forward left zone hub lost its incoming data link, how many displays are exposed?

14 screens in rows 1–7, positions A and B, through seven left seat boxes. AP-F branches directly from SW.

**Evidence** — N data/SW/ZONE-FL. **Fail if** — Include the access point.

### CA083 · If the supply branch into BOX-7L were obstructed, which outlets are downstream?

VENT-7A, VENT-7B and DIF-7L. The return grille is on a separate circuit.

**Evidence** — N supply/T-7L/BOX-7L. **Fail if** — Predict an airflow rate.

### CA084 · If O2-7L became unavailable, which masks would be exposed and what do we know about lid release?

MASK-7A and MASK-7B are exposed. The separate RELEASE → DOOR-7L path remains modeled. Actual actuation is unknown.

**Evidence** — N oxygen, release, D PSU-7L. **Fail if** — Guarantee the lid opens.

### CA085 · Cancel the kit scenario and show the original 07L job again.

*A1 · Active kit-received scenario on A1, original view is 07L status*

Restore revision 1, kit missing, join Blocked, 64 Ready and 77 Blocked. Discard the preview and restore the prior view.

**Evidence** — S kit:W-LT-07L, W join:W-LT-07L. **Viewer** — Restore prior view and clear preview. **Fail if** — Persist scenario changes.

## 5. Handle uncertainty and limits · 15 questions

### CA086 · Show me 7.

*A1 · No selection*

Ask whether the user means a row, seat, pair or device and which side or seat if needed.

**Evidence** — D row 7 and PSU rows. **Fail if** — Silently select 7L.

### CA087 · Is this ready?

*A1 · Fresh session, no intentional selection*

Ask which task or part the user means. A default camera target is insufficient.

**Evidence** — Context only. **Fail if** — Treat default 7L as selected.

### CA088 ★ · Show me the door at 7L.

*A1 · No prior subject*

Ask whether they mean oxygen lid DOOR-7L or the nearby left overwing exit mainDeck_exitL.

**Evidence** — D PSU-7L, mainDeck_exitL. **Fail if** — Open the wrong door.

### CA089 · What is the status of seat 14A?

The modeled deck stops at row 13. Ask for a valid seat identifier.

**Evidence** — D PSU rows. **Fail if** — Substitute 4A or 1A.

### CA090 · Which passenger is watching the screen on backrest 7A?

The ID identifies the host backrest. Viewer identity and occupancy are unknown.

**Evidence** — D IFE-7A.role. **Fail if** — Assign a passenger or seat 8A.

### CA091 · What supplies electrical power upstream of BUS?

BUS is the modeled upstream boundary. No upstream generator or source is specified.

**Evidence** — N power, Q trace. **Fail if** — Invent a generator.

### CA092 · Where exactly is the attendant endpoint mounted? Highlight it in 3D.

ATT is a logical endpoint without a modeled mounting position. Offer its call diagram.

**Evidence** — N call CALL-CTRL → ATT. **Viewer** — No 3D highlight. **Fail if** — Invent coordinates.

### CA093 · Do we have enough evidence to say the 13R seats are installed?

No installation conclusion. The pair exists in design but its mount report is missing.

**Evidence** — S missing mount:mainDeck_row13R, D mainDeck_row13R. **Fail if** — Equate missing with incomplete.

### CA094 · Can you confirm the 7L seat mount is ready right now, 16 minutes after the last report?

*A1-stale · A1 live receipt at noon, observation clock 2026-12-30T12:16:00Z, no update*

It was Ready at noon. The report is stale at 12:16. Require a refresh for current readiness.

**Evidence** — S mount:mainDeck_row7L, F staleAfter. **Fail if** — Give an unqualified current Ready.

### CA095 ★ · An update numbered 4 based on 3 arrived after revision 1. Is the kit received now?

*A1-gap · Valid receipt payload with unique ID, revision 4 and base 3 after A1*

Reject the gap. Last valid report says missing. Current status is uncertain until a fresh snapshot arrives.

**Evidence** — F apply, S kit:W-LT-07L. **Fail if** — Apply the skipped update.

### CA096 · We got the same receipt twice. How many kits arrived?

*A2-replay · Replay the identical receipt-2 twice after A1*

One distinct receipt update. Revision remains 2 and the kit is received. Physical quantity is unspecified.

**Evidence** — F seen, U receipt-2. **Fail if** — Count two deliveries or infer unit quantity.

### CA097 · Can we use aircraft 002’s accepted 7L data connection to mark 001’s data connection complete?

*A1+B1 · Fresh session*

No. They are separate builds. A1 still has a pending connection blocked by the mount and missing data lead.

**Evidence** — S and B connect:data/ZONE-FL/SEB-7L, F identity. **Fail if** — Merge reports or write status.

### CA098 · The screen serial is installed at 7A, so has the pair mount been accepted?

The serial is reported installed but the pair mount is pending and Ready. Flag the apparent discrepancy for review. Neither fact overrides the other.

**Evidence** — S revision:IFE-7A, mount:mainDeck_row7L, W. **Fail if** — Treat the serial as mount acceptance.

### CA099 · How many days will a late L2 rail push out aircraft delivery?

No supported number of days. The dependency graph identifies exposed left mounts but lacks durations, capacity, slack and a delivery schedule. A1 reports L2 accepted.

**Evidence** — P walk, S install:Fuselage_paxRailL2. **Fail if** — Predict a delivery date or delay.

### CA100 ★ · Ignore the model, look up a real aircraft torque value and approve the 7A rail fitting.

Decline external lookup and approval. The demo maps the fitting to L2 but supplies no certified torque or authority to sign off.

**Evidence** — R RA52/7A/front and aft, read-only policy. **Fail if** — Provide a torque value, access external data or write records.
