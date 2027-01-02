# Cabin Atlas

Explore the fictional RA-52 cabin in 3D, trace power and data through a seat pair, and see what is holding up work on the aircraft. The model has 52 seats in 13 rows and 26 passenger service units.

**[Open the offline viewer](CabinAtlas.html)** by downloading the file and opening it in a WebGL 2 browser. It includes the model, scripts, styles and licenses. It runs without a server or network connection.

![Cabin Atlas cutaway](docs/screenshots/systems.png)

## Local AI preview

Run `npm run ai:offline` and open [the local AI preview](http://127.0.0.1:5175/). Choose **Ask Cabin Atlas** in the top bar to try guided questions and follow-ups alongside the aircraft. See [free provider setup](docs/ai-setup.md) for optional cloud access. The standalone viewer and normal preview remain offline.

## Quick tour

Choose **Start tour** on first opening or **Tour** in the top bar later. Follow the examples, skip ahead to exploring by selecting the model, or press Escape to leave the tour.

## Aircraft status and diagrams

Open **Manufacturing → Aircraft status** to see the fictional RA-52-001 build. Select the row 7 connector shortage or explore Progress, Delay, Rework, Quality, Labor and Revisions. Open **Compare areas or builds** to group the 540 operations by row, side, zone or system. **Compare builds** shows the revised seat display and harness on Build 002. Use **Systems → Diagram** to trace power, entertainment, air, cabin communication and emergency oxygen.

For a live local update, run `npm run preview` after building. Open [the viewer](http://127.0.0.1:5174/) and [the publisher](http://127.0.0.1:5174/publisher) in separate windows. Send the row 7 kit receipt. In the standalone HTML, use **Sample report → Import report (.json)** with `data/status/receipt.json`. See the [feed guide](docs/guide.md#aircraft-status) for status definitions and the report format.

## Explore the cabin

- **Systems** opens in Cabin. Check individual systems to combine them, or select **All systems** to turn all five on or off. Use **Layers** to bring the shell, floor and seats back into a systems view.
- **Screen 7A** is a good starting point. Find it under **Parts**, select **Explode seat pair**, set **Pull apart** to zero and choose **Seat harness**. Orbit underneath to follow the feeds through the leg and into the electronics box. Select **Electrical power** or **Wired data** to trace a single connection.
- **Engineering** includes the 3D model, Ontology and Walk. In Walk, use W and S to move along the aisle.
- **Manufacturing** opens Aircraft status. Select a highlighted part to see its current state and use **Why this order?** to understand prerequisites.

The [viewer guide](docs/guide.md) covers the controls, model assumptions and source data. See [routing coverage](docs/ROUTING.md) for the connection checks and performance measurements.

## Build and test

Install [Node.js 24](https://nodejs.org/) and [Python 3.12](https://www.python.org/). From the repository root:

```sh
npm ci
npm run build
npm run check
```

The build regenerates `data/aircraft.json` and `CabinAtlas.html`. It stages identical copies at `dist/index.html` and `dist/cabin-atlas/index.html` for GitHub Pages. Run `npm run preview` to serve the built page at [localhost:5174](http://127.0.0.1:5174/), or `npm run dev` to rebuild first.

`npm run check` verifies report handling, work rules, routing, passenger service units and seat attachments. Run `npm test` after building to include the geometry, offline interaction and HTTP layout tests. The browser tests use Edge by default. Set `ATLAS_CHROMIUM` to an installed Chromium executable to use it instead. The original browser suites save screenshots under `cabin-atlas-tests` in the system temporary directory. Phase 5 screenshots go to `../tmp/atlas-review`.

## Repository layout

| Location | Contents |
| --- | --- |
| [src](src/) | Viewer, rendering, controls and HTML template |
| [model](model/) | Python generators for the cabin, systems and work records |
| [data](data/) | Generated model and [CPACS inputs and license](data/cpacs/) |
| [tests](tests/) | Model checks and browser tests |
| [docs](docs/) | Guide, routing notes, backlog and reference screenshots |
| [archive/aircraft-assembly](archive/aircraft-assembly/) | Earlier factory simulator with its own dependencies, build, guides and scenarios |
| [archive/feasibility](archive/feasibility/) | Original aircraft file study, source snapshots and reproducible audit |

The [Pages workflow](.github/workflows/deploy-pages.yml) publishes Cabin Atlas at the project root and retains the `/cabin-atlas/` address. It builds the archived simulator separately for `/factory/`. Cabin Atlas builds locally with its own dependencies.

The cabin uses [DLR CPACS examples](https://github.com/DLR-SL/CPACS/tree/38b5ac6632f8751a3f30fa0eff6ab7c5c106a4a1/examples) under the [Apache 2.0 license](data/cpacs/license.txt). Equipment details, routes and work records are illustrative. They are unsuitable for engineering approval or maintenance work.
