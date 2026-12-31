# Cabin Atlas Phase 5 | From system diagrams to aircraft build status

Planning draft · 30 December 2026 · Fictional RA-52 · Offline demonstration

## The decision

Build a connected engineering and production view of one aircraft. Start with two questions a planner can answer by selecting a component.

1. What does this component depend on to function?
2. What needs to happen before the crew can finish installing it?

The distinction matters. A display needs power and data to function. That alone says nothing about whether the crew can mount it today. Show the engineering path, the work requirements and the recorded events separately, with links between them.

The earlier Codex discussion **Explore aircraft digital twin** (01a2be1a-c2f0-7991-bb76-89525f045dbf) began with customer configuration variability and the difficulty of maintaining thousands of jobs. It proposed connecting engineering evidence to work precedence, visualizing available work, labor and quality spatially, and eventually letting analysts or an assistant query those relationships. A later request prioritized understanding the systems before expanding installation exercises. This plan brings those ideas together. The sequence and demo data below are proposals.

## The demonstration to design around

Open **Aircraft status** for RA-52 Build 001. The header identifies the aircraft, source, latest report time and freshness. The landing view answers “What needs attention on this aircraft right now?” Select a flagged area to see the evidence behind its color. Keep the view steady when reports arrive.

- **Material shortage** — At row 7 left, highlight J-FL → W-LT-07L → LT-07L. Both mounts and harness retention are confirmed. A missing connector kit blocks an overdue connection. Show its promised date, affected inspection and closure, and an independent ready task. Nearby work stays independent unless a specific rule links it.
- **Quality hold** — On another run, a failed inspection prevents closure. Show the finding, corrective labor and pending reinspection. A repaired run elsewhere retains rework history without an active hold.
- **Incoming report** — Accept a newer kit receipt for the selected aircraft. The connection becomes ready if every other gate is satisfied. It stays overdue until finished. Update the diagram, counts, inspector and model together. Receipt never implies installation.
- **Unreported area** — Show what is unknown and how old the last evidence is. Keep unmodeled, unreported and explicitly incomplete work distinct.

Repeat the selection with Screen 7A. Show both paths feeding the display, then the seat-pair work package. A missing data lead can hold the data check while unrelated mechanical work continues. This second example tests whether the model generalizes beyond lighting.

## Starting point

- [Model generator](../model/model.py) produces the aircraft definition. [System graph](../src/systemGraph.mjs) combines passenger devices, air units and passenger service unit parts. [Lighting network](../src/network.js) already links a single-line diagram and 3D selection.
- [Manufacturing rules](../model/manufacturing.py) define 250 tasks in the current full lighting model. The [cabin exercise](../src/cabin.mjs) covers 216 unique tasks across 26 plans. Keep those denominators distinct. Count shared box work once.
- [Viewer guide](guide.md) describes the current seat-to-overhead-light shortcut. Preserve it as an explicit action. A user selecting Screen 7A should see its own coverage, even when no plan exists.
- Keep Systems, Engineering and Manufacturing, the current multi-select systems controls, optional installation exercises and the self-contained HTML. Leave the archived factory project independent.

## 5.1 Define what the records mean

Use the existing generated data and a shared lookup layer. A small set of typed records and relationships is enough to start. Keep the original IDs as aliases where namespaces differ. Validate mappings explicitly, especially between lighting and passenger power. Never merge parts by matching labels or proximity.

| Record | Meaning | Example relationship |
| --- | --- | --- |
| Definition and revision | Reusable design at a given revision | Revision B supersedes A |
| Aircraft and configuration | Which design applies to this build | Build 001 requires revision B at a position |
| Position and occurrence | Stable location and the item assigned there | A replacement keeps the position and changes the item ID |
| Interface and connection | What flows between identified endpoints | Power, data, air, call, oxygen or release signal |
| Work definition and task instance | Reusable method and scheduled work for one build | Connect this run after both mounts and retention |
| Requirement | An explicit gate with a reason and source | Kit received, inspection accepted or access available |
| Issue and corrective work | Finding, disposition and verification | Failed inspection requires correction and reinspection |
| Event | Dated observation against a specific record | Receipt, start, finish, hold, release or revision change |

Record source, revision and evidence type for relationships. Distinguish imported geometry, authored engineering assumptions, derived rules and simulated observations. A synthetic feed remains synthetic even when its geometry references CPACS. Each derived dependency must link to its rule and inputs. Allow authored exceptions with a reason.

Keep reusable definitions, the aircraft-specific plan and reported state separate. Generate the current view from the latest accepted evidence for the selected aircraft. A diagram, a mesh and a task can all refer to the same occurrence. Components without meshes remain searchable. Unknown coverage must remain visible.

**Exit test** — Resolve the row 7 light, harness, shared box and display from their existing IDs. Detect duplicate IDs, dangling references, invalid endpoint types, conflicting applicable revisions and cycles in task precedence. Allow valid network loops. Prove that a power connection alone creates no scheduling constraint.

## 5.2 Make the diagrams useful before adding status

Add a docked Diagram view in Systems. Default to a readable local path with one upstream and downstream level. Offer branch expansion, whole-system overview, isolate, fit and back. Group repeated rows and seat pairs at overview scale. All systems opens grouped networks with shared components shown once. Preserve the user's chosen system filters and camera on return.

Start with the lighting branch and Screen 7A power plus wired data. Select a line to see endpoints, medium, direction where known, logical versus physically routed coverage and evidence. Selecting a device focuses the same identity in the inspector, 3D and diagram. Reveal hidden context temporarily. Provide a named related assembly when a separate mesh is unavailable.

Then use the same controls for air supply and return, call signals, oxygen supply and release. Clearly mark model boundaries. Do not invent an upstream supply or imply that the illustration simulates electrical or pneumatic performance.

**Exit test** — Trace Screen 7A to both sources without changing selection. Navigate from a shared component to affected endpoints and back. Verify all five system filters, keyboard navigation, narrow layouts and offline use. Reconcile every displayed edge to the model.

## 5.3 Connect work to the diagram

Make Manufacturing open on the current part. Show **Ready work**, **Blocked work** and **History** beside the existing task plan. Selecting a blocker should reveal the missing requirement and highlight the relevant part. Provide a return path to the system diagram.

Start with the existing lighting plan. Add one seat-pair plan covering mechanical installation, power connection, data connection and separate checks. Specify the reason for every prerequisite and review it against the illustrated assembly. Use a shared box or harness task once across its consumers. Label other areas **No plan modeled**.

Calculate ready work from unfinished, applicable tasks with all required predecessors accepted, material available and holds cleared. Show every unmet gate. Distinguish unknown evidence from a confirmed block. Traverse only explicit production dependencies to find affected work. A physical neighbor or a downstream electrical load is context, not evidence of schedule impact.

**Exit test** — Withhold the row 7 kit. Verify the exact blocked task, downstream chain and an independently ready alternative. Remove one shared box prerequisite and verify the affected runs change together without double counting. Verify a missing data lead leaves unrelated seat work available.

## 5.4 Show the latest reported aircraft state

Treat the viewer as a read-only monitor. Start from a complete, timestamped snapshot for one aircraft. Apply validated updates as they arrive. Maintain one current state shared by all views. Let users inspect the last change and relevant issue history. Exclude shift scenarios, playback, artificial clocks, random mutations and timed task progression. Only a report can change a reported fact.

Bundle a clearly labeled **Sample data** snapshot in the offline HTML. Provide a local import for snapshots and updates. In a second local browser window on the same preview origin, a small test publisher can send individual sample reports on demand. Both inputs use the same validation and update path. No factory connection, credentials, hosted service or external data is needed.

Show aircraft and configuration, source, observation time, last receipt and freshness. Separate connection health from data age. Never label a bundled snapshot as live. Preserve last known values on disconnect with a visible warning. Use real elapsed time only for freshness and derived lateness. For a static sample, anchor schedule metrics to its labeled as-of time.

Use unique report IDs, aircraft and configuration IDs, source, monotonic per-aircraft revision, UTC timestamps and typed changes. Validate before applying a whole report. Ignore duplicates, flag conflicts and prevent older reports from overwriting newer facts. On a revision gap retain the last good data and require a fresh snapshot to resynchronize. Keep exercise saves isolated.

**Exit test** — Send a single receipt from another window while the harness is selected. Verify every view updates without reload or camera reset. Confirm no unrelated task advances. Check duplicates, stale data, missed updates, recovery, wrong aircraft, invalid records and offline use.

## 5.5 Add manufacturing layers

Use one primary color scale at a time. Allow issues, holds and revision changes as optional symbols. Keep the legend, units, scope, time window and coverage visible. Add text or patterns for color-independent reading. Clicking a region opens the records behind its value.

| View | Calculation and interpretation |
| --- | --- |
| Build progress | Accepted applicable tasks divided by unique applicable tasks. Show in progress, ready, blocked and unknown separately. Label task share distinctly from labor share. |
| Delay | Open lateness is time past baseline due while unfinished. Completed lateness uses actual finish. Preserve the baseline across forecast updates. Show material lateness separately from task lateness. |
| Rework | Show open findings, distinct affected installations, repeat cycles and corrective labor hours separately. A failed check can create a finding without any labor yet booked. |
| Quality history | For a selected cohort, divide distinct installations requiring rework by distinct inspected installations. Show both counts and flag small samples. Zero inspections means no rate. |
| Labor | Compare actual booked person-hours with planned hours for equivalent scope. Split original work and correction hours. Elapsed waiting time is separate. |
| Revision and replacement | Compare required revision, installed revision and replacement history at a position. Distinguish design change, physical swap and repair of the same item. |

Begin at part level, then aggregate by row, side, zone and system. Highlight exact affected meshes first. Avoid interpolating color across unobserved cabin space. Keep shared work in a shared group or use documented allocations that sum to one. Reconcile every total to unique records. Use a table for ranked hot spots and show the denominator beside each rate.

**Exit test** — A late but finished connection retains historical delay. A repaired and accepted run loses its active hold while retaining corrective hours. A new revision on a second fictional build leaves the first build unchanged. Missing inspection coverage never appears as perfect quality.

## 5.6 Demonstrate configuration changes

Create a second fictional build with a revised seat equipment option and changed harness requirement. Compare the affected parts, links, required work and inspection scope. Show why each difference exists. Preserve completed records against the revision actually installed. An approved change can create new work without rewriting history.

Use this comparison to test the original research question. Author a small reference list of required dependencies independently, then compare generated rules against it. Review missing and extra constraints and record which needed human judgment. Keep automatic planning, optimization, AI assistance and enterprise integrations for later.

## Delivery order and review

1. **First review** — Select row 7 and Screen 7A in synchronized diagrams. Inspect the relationship evidence. Resolve identity and coverage issues here.
2. **Second review** — Inspect concurrent material and quality issues and send a single report. Verify independent work, freshness, history and the seat-pair example.
3. **Third review** — Expand diagram coverage across all five systems and cabin-wide lighting status. Review layer totals and drill-downs against a hand-calculated snapshot.
4. **Fourth review** — Compare two configurations and assess which precedence rules can be derived reliably.

At each review, save a checkpoint, rebuild the standalone HTML, run the repository checks and browser suite, and inspect the desktop and narrow-screen views offline. Preserve the existing exercise, navigation and system toggles. Record missing coverage and known assumptions alongside the demo.

**Recommended scope for the next implementation prompt** — First and second reviews only. Require the row 7 story to work end to end with progress, delay and rework visible on the selected branch. Defer broader heat maps and configuration comparison until the underlying numbers can be verified.
