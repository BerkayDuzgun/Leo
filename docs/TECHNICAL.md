<div align="center">

# Technical notes

**How Low Earth Orbit İ.M.T. works inside: the data, the formulas and the code**

[← Back to the README](../README.md) · [Open the site](https://leo-pied-delta.vercel.app)

</div>

These notes are for developers and technical reviewers. To install or use the site, the [README](../README.md) is enough.

| If you want to… | Read |
|---|---|
| Find your way around the code | [Architecture](#architecture), [File guide](#file-guide) |
| Check the numbers | [Calculation model](#calculation-model), [Scores](#scores), [Collisions](#collisions), [Cascade model](#cascade-model) |
| Compare the site with the paper | [Changes since the paper](#changes-since-the-paper) |
| Know where the data comes from | [Tracking data](#tracking-data), [Globe and imagery](#globe-and-imagery) |
| Run, change or publish the site | [Development](#development), [Publishing and security](#publishing-and-security) |

<details>
<summary><b>Full contents</b></summary>

- [Changes since the paper](#changes-since-the-paper)
- [Architecture](#architecture)
  - [File guide](#file-guide)
- [Tracking data](#tracking-data)
- [Calculation model](#calculation-model)
  - [Orbit](#orbit)
  - [Cash flow](#cash-flow)
  - [Monte Carlo](#monte-carlo)
  - [Coverage and ground contact](#coverage-and-ground-contact)
  - [Link, power and propellant](#link-power-and-propellant)
  - [Mass, pointing, heat and data delay](#mass-pointing-heat-and-data-delay)
  - [Data, radiation, camera and clouds](#data-radiation-camera-and-clouds)
  - [Station sharing, plane spreading and drag sail](#station-sharing-plane-spreading-and-drag-sail)
  - [Falling debris and launch carbon](#falling-debris-and-launch-carbon)
  - [Search for the best designs](#search-for-the-best-designs)
  - [Files for other programs](#files-for-other-programs)
- [Scores](#scores)
- [Collisions](#collisions)
  - [Statistics](#statistics)
  - [Breakup](#breakup)
  - [The animation](#the-animation)
  - [How close is the model?](#how-close-is-the-model)
- [Close approaches and avoidance](#close-approaches-and-avoidance)
- [Cascade model](#cascade-model)
- [Solar storms and space weather](#solar-storms-and-space-weather)
- [Disaster scenario](#disaster-scenario)
- [Timeline, re-entry and sky](#timeline-re-entry-and-sky)
- [Globe and imagery](#globe-and-imagery)
  - [Controls](#controls)
  - [Ground imagery](#ground-imagery)
  - [Clouds and stars](#clouds-and-stars)
  - [Spacecraft models](#spacecraft-models)
- [Report centre](#report-centre)
- [Interface](#interface)
  - [Languages](#languages)
  - [Presentation mode](#presentation-mode)
  - [Browser support](#browser-support)
- [Saving and sharing](#saving-and-sharing)
- [Offline use](#offline-use)
- [Development](#development)
- [Publishing and security](#publishing-and-security)

</details>

## Changes since the paper

The [paper](https://doi.org/10.5281/zenodo.25448375) describes version 3.0.0. This section lists what can make a number on the site differ from a number in the paper, and why. The [release notes](../CHANGELOG.md) list every change.

**One scoring rule is new.** The [engineering limit](#scores) caps the overall score at 49 when a design does not work physically, and at 34 when it fails in two or more ways. It came in 4.0.0. With the new options left off, the finance, compliance, sustainability and risk resilience scores give the same values as in 3.0.0 for the same inputs and tracking data. None of the nine ready-made business models reaches the limit.

**Tracking data changes with the date.** Object density and the cascade model use the tracking data of the day, as in 3.0.0, so the risk resilience score moves a little with each refresh. With fewer than 3,000 objects loaded, a built-in sample takes over. In 4.0.0 this sample was moved to the lower Starlink shells of December 2026 (about 470 km instead of 550 km). Without tracking data, the default project now scores 61.1 instead of 60.6, and the nine business models move by up to 0.9 points. Only risk resilience changes.

**The wait until an image reaches the ground is longer.** In 3.0.0 the imaging card took half the average time between station passes. It now uses the simulated gaps between contacts, the same as the [data delay card](#mass-pointing-heat-and-data-delay), because passes come in clusters. For the default project the wait goes from 0.86 hours to 2.0 hours. No score uses it.

**Everything else is off until you turn it on.** The options added in 4.0.0 and since (tax, loan, development years, satellite count, failures and spares, cost that grows, customer acquisition, correlated Monte Carlo trials, crossing time, plane spreading and the others in this document) start switched off or empty. A project from 3.0.0, or a share link made with it, gives the same results apart from the points above. Some options change the scores once you turn them on: the cash flow options through the finance score, and the crossing time and plane spreading through the power and propellant budgets, which the engineering limit checks.

**The globe changes no numbers.** Models, twilight, the aurora and the other pictures only read the results. See [Spacecraft models](#spacecraft-models) for the masses used in the collision tools.

To check these statements, the nine business models and the default project were computed with the code of version 3.0.0 and of today, both without tracking data.

## Architecture

The site is plain JavaScript, HTML and CSS. There is no framework and no server code: every calculation runs in the visitor's browser.

```mermaid
flowchart TB
  subgraph Sources
    CT[CelesTrak]
    NOAA[NOAA SWPC]
    MAPS[NASA GIBS, EOX, Esri]
  end
  GH[GitHub Actions<br>every 6 hours]
  subgraph Browser
    TLE[tle.js<br>tracking data]
    W[Web Worker<br>SGP4]
    S[State<br>your inputs]
    C["compute()<br>pure calculations"]
    UI[Panels and charts]
    G[3D globe]
    R[Reports]
  end
  CT --> GH --> TLE
  CT -. fallback .-> TLE
  TLE --> W --> G
  TLE --> C
  NOAA --> C
  NOAA -. Kp index .-> G
  S --> C --> UI
  C --> G
  C --> R
  MAPS --> G
```

**One update loop.** Every change to an input calls `update()` in `js/main.js`. It runs `compute(S)` on the whole project, adds the engineering budgets, the schedule and the Monte Carlo results, then redraws the panels, the globe and the saved state. The slow parts are cached and only run again when their own inputs change. In the Engineering step the pass, imaging and disaster cards wait until typing has stopped for 180 ms.

**Calculations don't touch the page.** `calc.js`, `biz.js`, `storm.js`, `breakup.js` and `kessler.js` take numbers and return numbers. This is what lets the tests run in Node without a browser.

**Classic scripts, shared scope.** The files load in order as ordinary `<script>` tags and share one global scope, so the page also works when opened straight from disk, where browsers block ES modules. The order in `index.html` matters, and two files must not declare the same global name; a test checks this.

> [!NOTE]
> Comments in the source code are in Turkish. Interface texts are kept in Turkish and English side by side.

### File guide

<details>
<summary><b>Page, styles and data</b></summary>

| File | Contents |
|---|---|
| `index.html` | Markup only |
| `css/app.css`, `css/fonts.css` | All styles; typefaces served from `fonts/` |
| `js/main.js` | Update loop, events, start-up, exchange rates |
| `js/export.js` | TXT, JSON, CSV and Excel export, file saving, Claude review |
| `js/data/domain.js` | Constants, business models, frequency bands, sample catalogue, ground stations |
| `js/data/land.js` | Coastlines for the globe and the ground track map |
| `js/data/stars.js` | 5,044 stars, constellation lines and country borders (made by `tools/gokyuzu.mjs`) |
| `js/data/history.js` | Timeline data, loaded on demand (made by `tools/gecmis.mjs`) |
| `js/data/clouds.js` | Average monthly cloud cover on a 5° grid, from NASA POWER |
| `js/data/pdf-font.js` | Font embedded for PDFs |
| `js/i18n/` | Dictionaries: `de`, `fr`, `es`, `pt`, `fi` |
| `js/tle/tle.js` | Tracking data: download, file reading, cache |
| `data/` | Tracking data shipped with the site as a fallback |

</details>

<details>
<summary><b>Calculations: <code>js/core/</code></b></summary>

| File | Contents |
|---|---|
| `util.js` | DOM helpers, language, number and currency formatting |
| `state.js` | Default project, merging, localStorage |
| `calc.js` | Orbit, cash flow, scores, engineering budgets, Monte Carlo, schedule |
| `plus.js` | Crossing time, command link, data storage, plane spreading, drag sail, station sharing, radiation dose, camera, clouds, falling debris, launch carbon, disposal rules, orbit and calendar files |
| `biz.js` | Customers and market, funding rounds, late launch, exit value, imaging plan |
| `spaceweather.js` | NOAA F10.7 solar flux: monthly measurements since 2007, cycle forecast, lifetime scaling |
| `storm.js` | Density rise, altitude loss and position drift in a solar storm |
| `share.js` | Share links and cleaning of imported projects |

</details>

<details>
<summary><b>Interface: <code>js/ui/</code></b></summary>

| File | Contents |
|---|---|
| `labels.js` | Turkish and English labels, glossary |
| `forms.js` | Form builders |
| `outputs.js` | Result panels and the text report |
| `charts.js` | Cash flow chart, ground track map, fallback Plotly globe |
| `goal.js` | Suggestions for a goal, launch vehicle comparison |
| `biz.js` | Market, funding and imaging cards |
| `risks.js` | Risk register, matrix, CSV |
| `budgets.js` | Mass, pointing, heat and data-delay cards, tax and loan table, uncertainty ranges, weight trial |
| `extra.js` | Cards for the calculations in `plus.js`, and the notice that explains a limited score |
| `scan.js` | Search for the best designs |
| `compare.js` | Differences between two designs, names of saved designs |
| `find.js` | Search for settings and result cards |
| `undo.js` | Undo and redo |
| `news.js` | What's new and the feedback link |
| `fold.js` | Cards that open and close on phones |
| `passes.js` | Pass prediction and your own ground stations |
| `sky.js` | Sky map |
| `decay.js` | Objects about to re-enter |
| `quake.js` | Disaster scenario |
| `storm.js` | Solar storm card |
| `show.js` | Presentation mode |
| `splash.js` | Loading screen: follows the scripts, the first calculation and the globe, then closes |
| `welcome.js` | Welcome screen and short tour |
| `faq.js` | Frequently asked questions |
| `motion.js` | Step transitions, score counter, theme change |
| `app.js` | App install and offline registration |

</details>

<details>
<summary><b>Globe, models and collisions: <code>js/globe/</code></b></summary>

| File | Contents |
|---|---|
| `globe.js` | Three.js globe: SGP4 worker, layers, search, follow, time speed |
| `links.js` | Links between your satellites and the data path to the ground |
| `tiles.js` | Earth up close: ground imagery, night lights and twilight (`earthLit()`) |
| `space.js` | Stars, Milky Way, Sun, Moon, clouds, aurora with the live Kp index, borders, constellations |
| `touch.js` | Phone, tablet and keyboard control |
| `eye.js` | View from a satellite, ground lock, footprint map, horizon circle |
| `near.js` | Turns nearby dots into models as you approach |
| `inspect.js` | Close inspection: part names, interior, model choice, photo |
| `side.js` | Two models and a person at the same scale |
| `deep.js` | Deep space tour |
| `materials.js` | Model textures, materials, shadow fix |
| `parts.js` | Part library: panels, antennas, thrusters, insulation, interior hardware |
| `inside.js` | 24 mission-specific interiors, from amplifier tubes to experiment racks |
| `models.js` | 18 generic models, the choice of model, and your own satellite sized from the design (`ourDims()`) |
| `fleet.js` | 26 real types: Starlink V2, geostationary, GLONASS, Landsat, Soyuz, Falcon 9… plus name matching and highlights |
| `fleet2.js` | 25 real types: Kuiper, ICEYE, Dove, O3b, NISAR, Fermi, Tianzhou… |
| `fleet3.js` | 17 real types: TÜRKSAT 6A, GÖKTÜRK-2, İMECE, GPS, Galileo, BeiDou… |
| `fleet4.js` | 15 real types: Crew Dragon, Space Shuttle, X-37B, James Webb, Mir, Sputnik 1… |
| `fleet5.js` | 37 real types: Sentinel-1, WorldView, MetOp, Envisat, NavIC, LightSail… |
| `fleet6.js` | 34 real types: Voyager, Cassini, Juno, Gaia, Vostok, Apollo, Skylab, Saturn V… |
| `fleet7.js` | 51 real types: TÜRKSAT 3A and 4A, TESS, SDO, Europa Clipper, Buran, Starship… |
| `fleet8.js` | 6 real types: Starlink V1.0, V1.5 and Direct to Cell, TÜRKSAT 5A, Sentinel-2, Landsat 8/9; the masses the collision tools use for them |
| `conj.js` | Encounter statistics and the 3D collision |
| `breakup.js` | NASA Standard Breakup Model and fragment lifetime |
| `fx.js` | Moment of impact: advancing fracture, sparks, foil, plasma |
| `analysis.js` | Debris analysis card and charts |
| `events.js` | Real collisions and break-ups |
| `kessler.js` | Cascade model |
| `kessview.js` | Cascade card, charts and year-by-year view |
| `socrates.js` | This week's close approaches |
| `avoid.js` | Avoidance manoeuvre |
| `highlight.js` | Highlight a fleet or the objects near your altitude |
| `history.js` | Timeline from 1957 to today |
| `record.js` | Collision video recording |

</details>

<details>
<summary><b>Reports, tools and publishing</b></summary>

| File | Contents |
|---|---|
| `js/report/report.js` | Report centre: detailed PDF, investor brief, slides, web report |
| `js/report/riskrep.js` | Risk report and the extra sections of the detailed report |
| `js/report/pptx.js` | The same slides as PowerPoint |
| `js/report/xlsx.js` | Cash flow as an Excel file with formulas, written without a library |
| `tools/serve.mjs` | Development server with live reload and a CelesTrak cache |
| `tools/build.mjs` | Packs the site into one HTML file |
| `tools/pack.mjs` | Joins and minifies the scripts and writes the site to publish to `yayin/` |
| `tools/veri.mjs` | Prepares the reduced copy of the tracking data |
| `tools/gokyuzu.mjs` | Makes the star, constellation and border data |
| `tools/gecmis.mjs` | Makes the timeline data from the satellite catalogue |
| `tests/calc.test.mjs` | Unit tests |
| `tests/site.test.mjs` | Checks on the published files and the security header |
| `tests/browser.mjs` | Opens the built site in a real browser |
| `sw.js` | Service worker for offline use |
| `manifest.webmanifest` | App manifest |
| `404.html` | Page for addresses that do not exist |
| `CHANGELOG.md`, `.github/ISSUE_TEMPLATE/` | Release notes and the feedback form |
| `vercel.json` | Vercel settings and security headers |
| `.github/workflows/` | `test.yml` runs the tests, `veri.yml` refreshes the data |

</details>

## Tracking data

The globe and the risk score use the CelesTrak GP catalogue. By default the site loads active satellites, four large debris clouds and rocket bodies, about 22,000 objects in all.

**Format.** Data is requested as OMM in CSV. The older TLE format only has room for five-digit catalogue numbers, so the more than 1,200 objects numbered above 99999 (December 2026) exist only in OMM. You can also load your own TLE, 3LE, OMM CSV or OMM JSON file.

### Where a visitor's data comes from

```mermaid
flowchart LR
  A{Saved copy<br>under 2 h old?} -- yes --> U[Use it]
  A -- no --> B{Copy on GitHub<br>under 12 h old?}
  B -- yes --> U
  B -- no --> C{CelesTrak<br>answers?}
  C -- yes --> U
  C -- no --> D["Use the newest copy available,<br>at worst the one in the data folder"]
```

| Layer | Rule |
|---|---|
| Browser (IndexedDB) | A group younger than 2 hours is never requested again. An open page looks for outdated groups every 15 minutes |
| GitHub `data` branch | GitHub Actions downloads, reduces and stores the data every 6 hours, so visitors on a shared network don't run into CelesTrak's limit |
| CelesTrak | Asked directly only if the GitHub copy is older than 12 hours or you press **Update now** |
| `data/` folder | Shipped with the site. On a first visit the newer of this copy and the GitHub copy is downloaded, once; if GitHub does not answer within 2.5 seconds, this copy is used |

The age of the data is always shown on screen.

> [!WARNING]
> CelesTrak refreshes its data every 2 hours and blocks addresses that download more often. After a 403 or 429 response, or an "already downloaded" message, the site leaves that group alone for 2 hours. During development, use `npm run dev`: requests then go through `/__celestrak`, and the server keeps each group in `.cache/celestrak/` for 2 hours, even if you clear the browser.

### What counts towards the risk score

- Satellites that climb above 2,100 km and rocket bodies appear on the globe and in search, but not in the density figures. The cascade model already counts rocket bodies as abandoned bodies.
- With at least 3,000 objects loaded, **object density** comes from the real catalogue and not from the built-in sample model. The scale is logarithmic, and the most crowded shell is 100.

## Calculation model

Constants: $`\mu`$ = 398,600.4418 km³/s², $`R_E`$ = 6,378.137 km, $`J_2`$ = 1.08263 × 10⁻³.

### Orbit

Orbits are circular or elliptical, from 160 to 2,000 km. For a circle, with $`a = R_E + h`$:

```math
v=\sqrt{\frac{\mu}{a}}\qquad T=2\pi\sqrt{\frac{a^3}{\mu}}\qquad \dot\Omega=-\tfrac32 J_2\left(\frac{R_E}{a}\right)^2 n\cos i
```

| Result | Method |
|---|---|
| Sun-synchronous inclination | $`\cos i = -(a/12352)^{3.5}`$. An orbit within 0.35° counts as Sun-synchronous |
| Longest eclipse | $`T\,\arcsin(R_E/a)/\pi`$ |
| Coverage radius | Ground circle that sees the satellite at least 10° above the horizon |
| De-orbit Δv | One burn that lowers the perigee to 50 km |
| Natural lifetime | A table by altitude for a typical satellite, interpolated logarithmically and divided by the solar factor below |
| Station keeping | Δv needed each year to make up for the decay |

**Elliptical orbits.** Tick **Elliptical orbit** and enter perigee and apogee. $`a`$ is then half the sum of the two radii.

| What | Altitude used |
|---|---|
| Period, coverage, ground contact, imaging | The circle with the same period (the mean altitude) |
| Lifetime | King-Hele's equations for drag near the perigee |
| Link and eclipse | Apogee, the worst case |
| Object density and collision odds | Averaged over the orbit by the time spent at each altitude |

**Solar activity.** When the Sun is active the atmosphere swells and satellites fall sooner. Density scales with the solar flux F10.7, written here as $`F`$:

```math
\text{solar factor}=\left(\frac{F}{140}\right)^{1+h/350}
```

$`F`$ is kept between 60 and 320. By default it is the average NOAA forecast from the launch month to the end of the mission, with 120 for months beyond the forecast.

The option **NOAA forecast, month by month** follows the flux through time instead. Past months use the measurements, later ones the forecast, and after it ends the month 11 years earlier. Each month uses up a part of the lifetime in proportion to that month's density. Fragments of real past events always use the measured months.

**Crossing time.** For a circular Sun-synchronous orbit you can choose the local time at which the satellite crosses the equator northbound. The angle between the Sun and the orbital plane is followed through the year in 5° steps, and the longest eclipse of the year is used for power and heat. Imaging light follows the same time. If no time is chosen, the Sun is taken to lie in the orbital plane, which gives the longest possible eclipse.

**Range.** The Risk step shows a low and a high value beside lifetime and collision odds. They combine these assumptions as independent factors: the band of the NOAA forecast (±20% without data), 1.5 for the area-to-mass ratio and 1.2 for the atmosphere model; and for collisions ±25% in body size, ±20% in the number of objects and ±25% in traffic. The shares are chosen, not measured.

Values the code gives at a few altitudes (53° inclination where it matters):

| Altitude (km) | Speed (km/s) | Period (min) | Sun-sync. inclination | Lifetime in years, quiet Sun (F = 70) | Average (F = 140) | Active Sun (F = 200) | De-orbit Δv (m/s) |
|---:|---:|---:|---:|---:|---:|---:|---:|
| 400 | 7.67 | 92.6 | 97.0° | 4.4 | 1 | 0.5 | 102 |
| 520 | 7.60 | 95.0 | 97.5° | 37 | 6.6 | 2.7 | 135 |
| 780 | 7.46 | 100.5 | 98.5° | about 1,200 | 125 | 40 | 203 |
| 1,200 | 7.25 | 109.4 | 100.4° | over 50,000 | 2,500 | 515 | 304 |

Lifetimes are orders of magnitude, not predictions for a given satellite.

<img src="img/altitude.jpg" alt="Altitude ruler showing object density from 160 to 2,000 km, and a scan of the overall score by altitude" width="100%">

The altitude ruler shows how crowded each shell is. The scan recomputes the whole project from 200 to 1,500 km in 20 km steps and marks the best altitude inside the range recommended for the business model.

### Cash flow

Figures are yearly, over a horizon of 3 to 15 years.

| Item | Rule |
|---|---|
| Investment | Launch + development + ground segment − grants, all at year 0 |
| Revenue | Five sources, growing at one rate. The first year is reduced by the ramp-up percentage |
| Cost | Operations + insurance, flat unless you enter a yearly increase |
| Yearly price change (optional) | Multiplies revenue on top of growth |
| Tax (optional) | On revenue − cost − depreciation − interest. The investment is written off evenly over the design life, and losses carry forward |
| Loan (optional) | Covers part of the investment and is drawn with it. Equal yearly payments over the term, $`L\,i/(1-(1+i)^{-n})`$; interest is on the remaining balance. NPV and IRR are then on the owners' money. The yearly cash tables on the site, in the reports and in the CSV show the loan received in its own column, so each row adds up to its net. The Excel file has Investment and Loan received columns at the end |
| Altitude and cost (optional) | Launch cost is divided by the relative lift capacity, $`1-0.00025\,(h-500)`$, and revenue moves by the percentage you enter per 100 km |
| Replacement (optional) | Launch + half the development cost each time the design life ends |
| Development years (optional) | Development and ground segment are spread evenly over 1 to 6 years, the last one being year 0. NPV is then discounted to the first year of spending |
| Satellite count (optional) | The amounts are taken to be for a reference number of satellites. Launch cost is proportional to the count. Half of development is fixed; the other half is production and becomes cheaper by the percentage you enter at each doubling (Wright's learning curve). You choose the share of revenue that follows the count |
| Failures (optional) | Each satellite is lost with the yearly probability you enter. Revenue follows the expected share of the planned satellites that still work, from the binomial distribution. Spares are in orbit from the start and age at the same rate |
| Spares (optional) | Each costs one satellite's share of the launch and half its share of development |
| Cost that grows (optional) | The chosen share of yearly cost moves with customer volume, without the effect of price changes |
| Customer acquisition (optional) | New customers of each year × the acquisition cost in the market card |
| NPV | Yearly cash flow at your discount rate |
| IRR | Found by bisection |
| Payback | The moment cumulative cash turns positive for good, interpolated within the year |

| Scenario | Revenue | Investment | Growth |
|---|---:|---:|---:|
| Pessimistic | × 0.75 | × 1.20 | −5 points |
| Base | × 1 | × 1 | as entered |
| Optimistic | × 1.20 | × 0.95 | +5 points |

Replacement is on by default, as in 3.0.0. All other optional items start switched off, so older projects and share links give the same result as before. The code is `cash()` in `js/core/calc.js`. The Excel file repeats this table with cell formulas; a test recalculates them and compares the results with the site.

The **sensitivity chart** moves one input at a time: revenue, investment and operating cost by ±20%, and growth by ±5 points. Each label names the adverse change first (for investment, +20%), in the same order as the two numbers beside the bar.

The **market card** can fill in the revenue boxes: each source is reachable customers × share won × yearly price. The **funding card** works month by month. Development is spread over the time before launch, 40% of the launch price falls 12 months before launch and 60% in the launch month, and the ground segment over the last 12 months. Revenue starts after three months of commissioning.

**Late launch.** The funding card repeats this month by month for a launch 6, 12 and 24 months later. Development, the ground segment and the first launch payment stay on their planned dates. The last launch payment, yearly costs and revenue move with the launch. Until then a share of the average monthly development spending goes on; you choose it, and it starts at 100%. A loan does not cover this extra spending. The rounds keep their dates. The table shows the funding need and the month the money runs out; it does not change the yearly cash flow or the scores. The code is `fundFlows()` and `fundCalc()` in `js/core/biz.js`, called with a delay of 0, 6, 12 and 24 months.

**Exit value.** The exit value is the last year's revenue × the multiple you enter (4 by default). By default everyone is paid by ownership. With the 1× non-participating preference on (off by default), each investor takes the larger of the money put in and the value of its shares. Rounds with the lowest price per share convert first. If the exit value does not cover the preferences, it is split in proportion to the amounts invested. The code is `exitSplit()` in `js/core/biz.js`. It does not affect the scores.

### Monte Carlo

1,500 trials vary the inputs at random (normal distributions) and record the NPV of each one.

| Input | Average | Standard deviation |
|---|---:|---:|
| Revenue | as entered | 22% |
| Investment | +8% | 15% |
| Operating cost | as entered | 12% |
| Growth | as entered | 5 points |

The four inputs are independent unless you enter a link between them. With a link of $`\rho`$, the deviations share one common factor, so low revenue tends to come together with cost overruns and slow growth.

The launch can also fail. With the default 95% success rate, about one trial in twenty loses a year and pays for a new launch and half the development cost. The result gives the chance of a positive NPV and the 10th, 50th and 90th percentiles. The random seed is fixed, so the same project always gives the same answer.

### Coverage and ground contact

- **Ground contact.** A circular orbit with J2 drift is propagated for 3 days over a rotating Earth in 20-second steps. When several stations see the satellite at once, that time is counted once.
- **Continuous coverage.** The *streets of coverage* method gives the number of planes and satellites needed. It was derived for near-polar planes (within 10° of 90°); at other inclinations the site labels the result an estimate.
- **Average coverage.** The share of the served latitudes in view at any moment, if $`N`$ satellites are spread at random: $`1-e^{-N f_1/f_2}`$. Here $`f_1`$ is the share of the Earth one satellite sees, and $`f_2`$ the share that lies within the orbit's latitudes.

### Link, power and propellant

<img src="img/engineering.jpg" alt="Ground track map, disaster response estimate and power budget" width="100%">

**Link.** Worst case, at the lowest allowed elevation:

```math
\mathrm{FSPL}=92.45+20\log_{10}d_{\mathrm{km}}+20\log_{10}f_{\mathrm{GHz}}
```
```math
\frac{C}{N_0}=\mathrm{EIRP}-\mathrm{FSPL}-L_{\mathrm{atm}}-1+\frac{G}{T}+228.6
```

The 1 dB covers losses inside the radio. The link needs an Eb/N0 of 4.5 dB. A margin below 3 dB gives a warning and a negative one an error.

| Band | L | S | C | X | Ku | Ka |
|---|---:|---:|---:|---:|---:|---:|
| Frequency used (GHz) | 1.5 | 2.2 | 6 | 8.2 | 12 | 26 |
| Atmospheric loss (dB) | 0.5 | 0.5 | 1 | 1.5 | 3 | 6 |

**Power.** The solar array must run the satellite in sunlight and charge the battery for the longest eclipse.

| Assumption | Value |
|---|---|
| Sunlight | 1,361 W/m² |
| Array losses / ageing | 0.85 / 2.5% a year |
| Path efficiency in eclipse / sunlight | 0.6 / 0.8 |
| Battery depth of discharge / efficiency | 30% / 0.9 |
| Battery / array mass | 150 Wh/kg / 2.8 kg/m² |

**Propellant.** Station keeping, de-orbit and 1.5 m/s a year for collision avoidance are added, with a 10% reserve. The rocket equation turns the total into mass:

```math
m_p=m\left(1-e^{-\Delta v/(9.80665\,I_{sp})}\right)
```

Specific impulse is 220 s for hydrazine, 250 s for green propellant and 1,500 s for electric propulsion.

**Command link.** The same formula from the ground to the satellite, in the uplink part of the chosen band. You enter the station EIRP, the satellite G/T and the command rate. The 4.5 dB requirement is the same.

### Mass, pointing, heat and data delay

These four cards raise a warning when the design does not add up. Only the mass card can affect the score, through the [engineering limit](#scores).

| Card | Method |
|---|---|
| **Mass** | Power, propellant, pointing and link terminals are calculated. Power is battery + array + 0.02 kg per watt; propulsion hardware is 3% of the satellite mass + 12% of the propellant; the radiator adds 3.3 kg/m² to the thermal share. The rest are typical shares of the satellite mass: payload 25% (or your own value), structure 20%, cabling 5%, computer 4%, thermal 3%, radio 3%. A 10% margin is added to everything except the propellant |
| **Pointing** | Four disturbing torques (gravity gradient, sunlight, air, magnetic field) and the time for a 30° turn give the size of four reaction wheels and the magnetic rods. The body is a cube with an edge of 0.22 × mass^⅓ metres (`sizeOf()` in `js/globe/conj.js`), the same size the 3D model uses. Component masses come from rough power laws |
| **Heat** | The body is insulated and heat leaves through a radiator. Its area holds 35 °C in the hottest case; the temperature after the longest eclipse follows from the same area at 70% power, and a heater keeps 0 °C |
| **Data delay** | Without links, the average wait from a random moment until the next station contact. One satellite on the circular orbit with J2 drift is followed for 14 days in 30-second steps over the selected stations; the wait is the sum of squared gaps ÷ twice the total time. Three days would make the result depend on the start time by up to 30%; 14 days bring this below 3%. The imaging card uses the same wait (`waitAvg()` in `js/core/calc.js`). With links between satellites, data is passed from neighbour to neighbour to one that sees a station: 5 ms per relay, 8 kg and 40 W per terminal. Neighbours must see each other above 80 km |

### Data, radiation, camera and clouds

These cards do not change the scores. Data storage and the camera appear after you enter their values.

| Card | Method |
|---|---|
| **Data storage** | Data rate while recording × recording time per orbit, compared with what the stations can receive in a day. The storage must hold the data from the longest gap between two contacts |
| **Radiation dose** | Dose in silicon behind flat aluminium, from curves published by [NASA/MSFC](https://ntrs.nasa.gov/citations/20240008413) (trapped particles at solar maximum plus one large solar event). The trapped part, the outer-belt electrons near the poles and the solar protons are scaled separately with altitude and inclination. The growth of the polar part was set from a [published 800 km value](https://www.opensourcesatellite.org/downloads/KS-DOC-01250_SAMV71_Radiation_Test_Report.pdf) of about 30 krad in 10 years behind 1 mm; for 4 mm, where that report gives about 3 krad, the model gives 2.4. Take the result as right within a factor of 2 to 3. Nothing is computed above 1,000 km |
| **Camera** | Ground pixel = altitude × pixel size ÷ focal length. Diffraction limit = 1.22 × 0.55 µm × altitude ÷ telescope diameter. The larger of the two counts, and it grows with the viewing angle |
| **Clouds** | Average cloud cover of each month at the target, [NASA POWER](https://power.larc.nasa.gov/) 2001–2025, on a 5° grid. The average time to a clear image is the revisit time ÷ the clear share of the sky |

### Station sharing, plane spreading and drag sail

These cards do not change the scores by themselves. The Δv of plane spreading goes into the propellant budget and appears only after you enter a release altitude, so it can bring a design under the [engineering limit](#scores). The code is `shareSim()`, `phaseCalc()` and `sailCalc()` in `js/core/plus.js`.

| Card | Method |
|---|---|
| **Station sharing** | One antenna talks to one satellite at a time. The fleet (up to 600 satellites; larger fleets are sampled) is propagated for 1 to 3 days in 30 or 60 second steps. At each step the antennas are handed out, starting with the station that sees the fewest satellites. The share is served time ÷ time in view of any station. "Needed" is the smallest tried number of antennas (1, 2, 3, 4, 6, 8, 12 and so on up to 128, plus the number you entered, 1 by default) that serves 99%. Shown for two satellites or more |
| **Plane spreading** | All satellites are released into one plane and drift at the difference between the J2 nodal rates of the release and working altitudes. Each plane is raised by a Hohmann transfer when it reaches its place: time to the last plane = (planes − 1) × spacing ÷ drift rate. The spacing is 360° ÷ planes, or 180° ÷ planes between 80° and 100° inclination, where planes are spread over half a circle. Station keeping while waiting uses the same rule as the working orbit. The card warns if the last plane is not filled within the design life. Off until you enter a release altitude; circular orbits only |
| **Drag sail** | Lifetime is inversely proportional to area ÷ mass, starting from the typical satellite of the lifetime table (0.013 m²/kg). A tumbling flat sheet has half its area as average cross-section: sail area = 2 × 0.013 × mass × (lifetime ÷ target − 1), for targets of 25, 5 and 1 years that are shorter than the lifetime. Shown when there is no active de-orbit and the natural lifetime is above 5 years. The sail does not enter the mass budget or the scores |

### Falling debris and launch carbon

**Falling debris.** The expected number of casualties is the area made dangerous by surviving pieces × the population density under the orbit ([NASA](https://ntrs.nasa.gov/api/citations/20170008876/downloads/20170008876.pdf)). That area is taken as proportional to mass and comes from two published re-entries: UARS (1 in 3,200) as the low value and ROSAT (1 in 2,000) as the high value. The result is compared with the usual limit of 1 in 10,000. Small satellites mostly burn up, so for them the value is too high.

**Launch carbon.** Propellant mass × kilograms of CO₂ per kilogram: 0.934 for kerosene, 0.386 for solid propellant, 0.472 for N₂O₄/UDMH and 0 for hydrogen ([source](https://egusphere.copernicus.org/preprints/2026/egusphere-2026-3050/egusphere-2026-3050-supplement.pdf)). Propellant masses come from the rockets' Wikipedia pages. Production, soot and water vapour are not included.

### Search for the best designs

The search tries about eight altitudes in the range recommended for the business model and seven satellite counts, from a third to three times the current one. For each pair it picks the number of planes that gives the shortest daily wait without a satellite in view at the target latitude, up to 240 satellites. A design is listed if no other one has a higher score for the same or a smaller investment.

### Files for other programs

| File | Contents |
|---|---|
| OMM (XML) | Mean elements of up to 1,000 satellites, for programs that read SGP4 elements |
| OEM | Position and speed each minute for one day, for up to 10 satellites |
| ICS | The passes in the list as calendar events with a reminder 10 minutes before |

## Scores

```math
\text{Overall}=0.40\,\text{Finance}+0.25\,\text{Compliance}+0.20\,\text{Sustainability}+0.15\,\text{Risk resilience}
```

**Engineering limit.** The overall score cannot pass 49 if one of these is true, or 34 if two or more are: the link margin is negative, propellant takes more than half of the satellite mass, or the subsystems need more than 110% of it. The link counts only when a band is chosen. The four part scores stay as they are, and the site also shows the total without the limit. None of the nine ready-made business models reaches this limit. The check uses the same link, power, propellant and mass budgets as the Engineering step, without the heat simulation and the contact time. The rule came in 4.0.0 and is the only change to the scores since the paper. The code is `engGate()` in `js/core/calc.js`; the score without the limit is kept as `R.raw`.

The verdict changes at 80, 65, 50 and 35 points.

| Finance (40%) | Points |
|---|---:|
| Payback: up to 3, 4, 5, 7 years, or later | 35, 28, 22, 14, 7 |
| NPV compared with the investment | 20 |
| IRR against your target and discount rate | 20 |
| NPV or payback in the pessimistic scenario | 15 |
| Variety of revenue sources | 10 |

| Sustainability (20%) | Points |
|---|---:|
| De-orbit plan, or natural re-entry within 5 or 25 years | 15, 10, 5 |
| Debris mitigation, avoidance, passivation, trackability | 8, 10, 6, 6 |
| Solar cell efficiency (and water recycling if crewed) | 20 |
| Carbon, reusable launch, propellant, brightness | 10, 10, 8, 7 |

**Compliance (25%)** is 70 × the share of mandatory items done + 30 × the share of recommended items done. There are 8 mandatory and 7 recommended items. Earth observation adds a remote-sensing licence, and crewed missions add a safety certificate. **Operated from Türkiye** adds the roles of the Turkish Space Agency (TUA) and the telecom regulator (BTK) to the items, and two more mandatory items for satellite internet. **Operated from the USA** adds the roles of the FCC and NOAA and two mandatory items: the FCC debris plan and the FAA payload review ([14 CFR 450.43](https://www.law.cornell.edu/cfr/text/14/450.43)). **Operated from France** adds the authorisation under the space operations act ([LOS](https://cnes.fr/en/projects/los)). Both also check the time limit for leaving orbit: 5 years for the [FCC](https://www.fcc.gov/space/faq-orbital-debris); in France 3 times the mission duration (1 to 25 years), 5 years from 100 satellites and 2 years from 1,000. It is information, not legal advice.

**Trying other weights.** The Compare step lets you change the four weights and see whether the ranking of your saved designs changes. It also draws 1,000 random weightings (each 5–60%) and shows how often each design comes first. The project's own score always uses the weights above.

**Risk resilience (15%)** is 100 minus the average of seven space risks, each scored from 5 to 98. A risk is medium from 35, high from 55 and critical from 75.

<details>
<summary><b>How each space risk is scored</b></summary>

| Risk | Rule |
|---|---|
| Drag | By natural lifetime: 95 under 0.3 years, 80 under 2, 60 under 8, 40 under 30, 25 under 200, otherwise 15. 12 less with propulsion |
| Debris | 0.85 × object density + 10, cut by 40% with collision avoidance |
| Cascade | Chain coefficient and yearly hit probability from the [cascade model](#cascade-model), adjusted for de-orbit, passivation and trackability |
| Radiation | 28 below 600 km, 48 below 1,000 km, 70 below 1,400 km, 85 above. 6 more between 60° and 120° inclination |
| Atomic oxygen | 80 below 350 km, 60 below 450, 40 below 550, 22 below 700, otherwise 10 |
| Thermal | 35 + 50 × the eclipse share of the orbit, 5 less if Sun-synchronous |
| Communications | Depends on the band, from 30 (S, X) to 62 (Ka). 25 more without a spectrum licence, 85 if no band is chosen |

</details>

Suggested improvements come from the same code. The site turns on each missing measure in turn, recomputes the project and sorts the measures by points gained.

## Collisions

### Statistics

The card in the Risk step uses the objects within 25 km of your altitude and a kinetic gas model.

| Quantity | Method |
|---|---|
| Flux | $`F=\rho\,v_{rel}`$, from the number of objects in the shell and the average crossing speed |
| Crossing speed | $`2v\sin(\alpha/2)`$, averaged over the neighbours' inclinations and random planes |
| Approaches closer than $`d`$, per year | $`F\,\pi d^2`$ |
| Lifetime collision probability | $`1-e^{-F A T}`$ |
| Probability of one encounter | $`P_c=\dfrac{R^2}{2\sigma^2}\,e^{-d^2/2\sigma^2}`$ with σ = 100 m |
| Manoeuvre threshold | $`P_c>10^{-4}`$ |

For a small satellite the number of manoeuvres can come out as zero. The highest value one pass can reach, $`R^2/2\sigma^2`$, is then below the threshold, and the card says so.

### Breakup

The fragments follow the NASA Standard Breakup Model (EVOLVE 4.0; Johnson, Krisko, Liou and Anz-Meador, *Advances in Space Research* 28(9), 2001). The coefficients were compared with [ESA's open-source version](https://github.com/esa/NASA-breakup-model-cpp).

1. **Energy.** A collision is catastrophic, meaning both bodies break up completely, if the smaller one brings at least 40 J for every gram of the larger one.
2. **Number of fragments** larger than $`L_c`$ metres:

   ```math
   N(\ge L_c)=0.1\,M^{0.75}L_c^{-1.71}
   ```

   $`M`$ is the total mass in a catastrophic collision. Otherwise it is the smaller mass times the square of the speed in km/s.
3. **Area-to-mass ratio** of each fragment, from the model's two-peaked distribution for its size.
4. **Speed gained**, where $`\chi=\log_{10}(A/M)`$. Light, flat pieces fly off faster. The direction is random, and the speed is capped at 90% of the impact speed:

   ```math
   \log_{10}\Delta v\sim\mathcal N(0.9\,\chi+2.9,\;0.4)
   ```
5. **Lifetime** from drag, averaged along the new orbit with the King-Hele method. Satellites and fragments share the same atmosphere.

At most 2,500 fragments are computed. In a larger collision each one stands for several.

<img src="img/breakup.jpg" alt="The moment of impact in 3D, and charts of the fragments by altitude, size, speed and time in orbit" width="100%">

### The animation

Start it with **Watch the simulation in 3D** on the card, or select an object on the globe and press **Simulate collision**.

- **Set-up.** The two orbital planes are turned so that the objects meet on the line where the planes cross, 8 minutes from now.
- **Approach.** The camera follows a few tens of metres behind your satellite. In the last few hundred metres it moves to a side view, and time slows to as little as 1/5,000. If you move the camera yourself, **Auto camera** brings it back.
- **Impact.** The break starts at the contact point and travels through the body. Panels split into cells, boxes into plates and cylinders into curved plates. In a collision that is not catastrophic, the large body survives and tumbles.
- **Afterwards.** **+1 h**, **+1 d**, **+30 d** and **+1 yr** show the fragments spreading into a ring. Each one moves on its own orbit with J2 drift and disappears when its lifetime ends.
- **Close approach.** In this mode the card shows the miss distance and the probability.

If the operating system asks for reduced motion, the flash and title animations are switched off.

### How close is the model?

We ran the model on three real events and compared the share of fragments still in orbit.

| Event | Time since | Model | Observed | Match |
|---|---|---:|---:|---|
| Fengyun-1C (2007) | 9.8 years | 66–69% | 83% | too low |
| Iridium–Cosmos (2009) | about 7 years | 74–77% | 58–68% | somewhat high |
| Cosmos 1408 (2021) | 0.75 years | 45–48% | 37% | somewhat high |
| Cosmos 1408 (2021) | 2.2 years | 19–22% | 3% | poor, far too high |

The ranges come from five random seeds. Fragments fall according to the solar activity that was measured month by month after each event. The observed shares are counted from the re-entry dates in the CelesTrak catalogue. The interceptor masses and the Cosmos 1408 impact speed were never published, so those inputs are assumptions.

**Could the atmosphere be the reason?** We compared the descent rates in the model with those of spent rocket bodies in the tracking data of 18 December 2026 (F10.7 of about 108). Their area-to-mass ratios are rough estimates from typical sizes and dry masses.

| Rocket body | Altitude | Number | Measured (km a year) | Model (km a year) |
|---|---:|---:|---:|---:|
| SL-3 | 400 km | 5 | 13.9 | 10.3 |
| SL-3 | 500 km | 7 | 5.0 | 3.6 |
| SL-14 | 600 km | 48 | 0.44 | 0.69 |
| SL-8 | 700 km | 10 | 0.36 | 0.67 |
| SL-8 | 800 km | 45 | 0.21 | 0.32 |
| SL-8 | 1,000 km | 149 | 0.08 | 0.04 |

The model is within a factor of two at these altitudes, with no steady bias. Halving lifetimes at 400–500 km would bring Cosmos 1408 closer (11% instead of 22% after 2.2 years), but the model would then fall faster than the rocket bodies do. Changing the table at 700–900 km hardly moves the Fengyun-1C result. The gap therefore comes mostly from the shape and weight of the fragments, which differ from one event to another, and the model was left as it is.

> [!WARNING]
> Orbits are idealised circles, and masses are typical values for each class of object. The simulation is for education and illustration. It is not an operational conjunction analysis.

## Close approaches and avoidance

<img src="img/avoidance.jpg" alt="The avoidance manoeuvre card with the cost of waiting, and the solar storm card with G1 to G5" width="100%">

**This week's list.** `tools/veri.mjs` downloads the seven-day CelesTrak SOCRATES list, about 170,000 rows, at most twice a day. Three filters make it short:

1. Pairs slower than 0.5 km/s relative to each other are dropped, because they fly together.
2. Both objects must have an orbit on the site.
3. The 60 most likely rows are kept, plus 12 for Turkish satellites and 6 for the stations and Hubble.

The result is `data/yakin.csv`. A visitor's browser never contacts SOCRATES.

**3D view.** SGP4 gives both positions and velocities at the closest moment, and from them the planes and the angle. The miss distance and probability are SOCRATES' own. Computing the miss from our orbit data would not be reliable, because its position error grows to kilometres as the data ages. In 12 encounters we checked, the relative speed matched SOCRATES to within 0.01 km/s.

**Avoidance.** The Clohessy–Wiltshire equations give the effect of a push along the direction of flight, where $`n`$ is the mean motion and $`t`$ the time left:

```math
\begin{aligned}
y&=\Delta v\left(\frac{4\sin nt}{n}-3t\right) &&\text{along the orbit}\\
x&=\frac{2\,\Delta v\,(1-\cos nt)}{n} &&\text{radial}\\
d&=\sqrt{\left(y\cos\tfrac{\alpha}{2}\right)^2+x^2} &&\text{useful shift}
\end{aligned}
```

$`\alpha`$ is the angle between the two velocities. The burn is placed at the best point within the last orbit. The propellant figure includes the burn back, and "Life used up" is the number of days of station keeping the same Δv would pay for.

## Cascade model

<img src="img/cascade.jpg" alt="Fragments and collisions over 100 years in three scenarios, where debris builds up, and the chain coefficient by altitude" width="100%">

The model asks whether one collision leads to others, an effect known as the Kessler syndrome. It divides 200–2,000 km into 36 shells of 50 km and moves forward in half-year steps. Each shell holds four kinds of object:

| Object | Starting number | Behaviour |
|---|---|---|
| Active satellites | Tracking data | Can manoeuvre; retired after 6 years on average |
| Abandoned bodies | 2,951 | Cannot manoeuvre; may explode |
| Fragments of 10 cm or more | 9,198 | Trackable; can destroy a satellite |
| Fragments of 1–10 cm | Scaled from the size law | Too small to track; can disable a satellite |

In each step:

1. Drag moves objects down to lower shells and out of orbit.
2. Collisions are drawn from a Poisson distribution with rate $`N_1N_2\,\sigma v/V`$, where $`v`$ = 10 km/s.
3. New fragments are spread over the neighbouring shells by the same breakup model as the 3D simulation.
4. Satellites reach the end of their mission and are either removed or abandoned.

| Scenario | Satellites removed at end of mission | Bodies removed | Explosions |
|---|---:|---:|---:|
| Business as usual | 90% | none | 4 a year |
| Good practice | 99% | 10 a year | 1 a year |
| No new launches | 90% | none | 4 a year |

- **Effect of your collision.** The model runs twice, with and without it. The difference is the effect of its fragments.
- **Chain coefficient.** The average number of new catastrophic collisions caused by one. Above 1, debris multiplies by itself.
- **Risk score.** The cascade is the seventh space risk, so it affects the overall score.

**How it compares.** We tuned the collision rate to resemble the [IADC comparison](https://conference.sdo.esoc.esa.int/proceedings/sdc6/paper/199/sdc6-paper199.pdf) by six space agencies. Under similar conditions over 200 years:

| | This model | IADC |
|---|---:|---:|
| Average time between collisions | 7.9 years | 5–9 years |
| Growth in fragments | 49% | about 30% on average |

On fragment growth, then, the model is somewhat pessimistic. The numbers of abandoned bodies and fragments come from [J. McDowell's catalogue](https://www.planet4589.org/space/stats/acdec.html) (26 November 2026); how the abandoned bodies and the fragments missing from the tracking data are spread over altitude is our assumption. Use the results to compare scenarios, not as a forecast.

## Solar storms and space weather

**Storms.** NOAA's G1–G5 scale corresponds to a Kp index of 5 to 9.

| Step | Method |
|---|---|
| Heating of the upper atmosphere | $`\Delta T = 28\,K_p + 0.03\,e^{K_p}`$ (Jacchia, 1977) |
| Rise in density | Diffusive equilibrium of N₂, O₂, O and He above 120 km (Walker, 1965) |
| Altitude loss | The normal daily loss multiplied by that rise |
| Position drift | $`\tfrac34\,n\,\dot a\,t^2`$ |

On an elliptical orbit the density rise is taken at perigee, where most of the drag acts. Once the drift passes 1 km, close-approach warnings are treated as unreliable and collision avoidance no longer lowers the debris risk on the card. The storm is assumed to stay at its peak the whole time, so results are near the upper limit.

At 400 km the model gives a 4.9-fold rise in density for G5. In the May 2024 storm, the NRLMSISE-00 model showed up to a 6-fold rise at that altitude ([Parker and Linares](https://arxiv.org/abs/2406.08617)).

**Everyday solar activity.** The latest F10.7 measurement and the solar cycle forecast come from NOAA SWPC and are kept for 12 hours. They scale orbital lifetime as described under [Orbit](#orbit). You can also enter a value by hand.

**Exchange rates.** When the currency is EUR or TRY, a button fetches the current rate: first European Central Bank data through frankfurter.dev, then open.er-api.com if that fails.

## Disaster scenario

This card answers one question: after an earthquake, how soon could your constellation deliver the first image?

For each satellite the site follows the full chain:

```mermaid
flowchart LR
  A[Earthquake] --> B[Command sent from the<br>first station in view] --> C[Satellite passes<br>over the area] --> D[Image sent to the<br>first station in view] --> E[Processing]
```

The satellite that finishes first counts. Because the time of an earthquake is a matter of luck, the calculation is repeated for every moment in the first half of the window. The card shows the median and the 90% value. Moments when no image arrives count as the longest wait.

| Setting | Value |
|---|---|
| Orbit | Circular with J2, in 20 s steps (40 s above 300 satellites) |
| Window | 48 to 336 hours, depending on the number of satellites |
| Large fleets | Above 600 satellites, an equal sample from every plane |
| Optical cameras | Sun at least 10° above the horizon |
| Starting positions | Fixed at the equinox, 20 March 2026 |

The fixed start means the same project gives nearly the same result at any hour of the day. The season still matters, because there is less daylight in winter. Clouds, links between satellites and the time needed to turn the satellite are left out. Neither this card nor the solar storm card changes the overall score.

## Timeline, re-entry and sky

<img src="img/sky.jpg" alt="Sky map above Ankara, and a list of objects expected to re-enter soon" width="100%">

**Timeline.** A 219 KB file holds the month of appearance and re-entry, type, altitude and inclination of about 71,000 objects from the CelesTrak satellite catalogue.

- The catalogue gives fragments the launch date of their parent. Because numbers are assigned in order, we date a fragment by the latest launch seen up to its number. The Fengyun-1C fragments therefore appear in 2007 and not in 1999.
- For objects that have re-entered, the catalogue keeps only the last altitude, so the altitude shown is estimated from their lifetime.
- The position of each dot along its orbit is illustrative.

**Re-entry.** The remaining time comes from the King-Hele relation, where $`n`$ is the mean motion, $`\dot n`$ its rate of change, $`e`$ the eccentricity, $`H`$ the scale height of the atmosphere, and $`I_0`$ and $`I_1`$ are Bessel functions:

```math
t=\frac34\,\frac{n}{\dot n}\,e\,\frac{I_0(z)}{I_1(z)}\qquad z=\frac{a\,e}{H}
```

A margin of ±25% covers solar activity and tumbling. Stations, visiting vehicles and satellites that are climbing are left out. Fleets with engines are listed separately.

**Sky.** Positions from SGP4 are converted to the horizon of the chosen place. A satellite counts as visible to the eye if the Sun is more than 6° below the horizon, the satellite itself is in sunlight and it stands at least 15° high. Its actual brightness is not considered, so the count is an upper limit.

## Globe and imagery

Three.js (r170) and satellite.js load from a CDN. Plotly (charts) and jsPDF (reports) load the first time they are needed, or while the page is idle after opening; `extLib()` in `js/core/util.js` does this. If they cannot, an older Plotly globe takes over. A Web Worker runs SGP4 for the whole catalogue, and between its updates each object is turned along its orbital plane, which keeps the motion smooth.

### Controls

- **Mouse.** Drag with the left button to turn and with the right button to pan. The wheel zooms towards the pointer. A click selects, a double click follows, and `Esc` lets go. **Now** returns to real time.
- **Touch.** One finger turns and two fingers zoom. While the globe sits inside the page, vertical swipes scroll the page; in full screen the Earth turns in every direction. **+** and **−** can be held down. Double-tap empty space to zoom in, or an object to follow it.
- **Keyboard.** When the globe has the focus, the arrow keys turn it, `+` and `−` zoom, `0` returns to the overview and `Enter` selects the object in the centre.
- **Close to the surface,** turning and zooming slow down. On a tall screen the overview moves back so the Earth isn't cut off at the sides.
- **Tools.** Search by name or NORAD number, choose layers, go full screen, and set the time speed from 1× to 21,600×.
- **Highlight.** At the bottom of the layer menu (☰), choose a fleet or **Your altitude**. The chosen objects turn bright, the others fade, and a line above the clock gives the numbers. Fleets are recognised by catalogue name, without rocket bodies and debris. **Your altitude** counts every object whose range from perigee to apogee comes within 25 km of yours. It also includes rocket bodies and high orbits that cross your altitude, so the total is higher than in the Risk step. No calculation uses it.
- **Clock.** Click the clock to enter a date and time in UTC. It can go up to 60 days from the date of the tracking data; beyond 14 days a message warns that positions are only approximate. **Now** returns to real time.

### Ground imagery

From far away the Earth is a single texture of about 10 km per pixel. Below 9,000 km the part in view is divided into tiles, as in a map app.

| Source | Detail | Used |
|---|---|---|
| NASA GIBS: Blue Marble by day, Black Marble by night | 500 m per pixel | Everywhere, zoom levels 0–7 |
| EOX Sentinel-2 cloudless, 2016 | 10 m per pixel | Levels 8–13, from 60° south to 82° north |
| Esri World Imagery | 1 m per pixel or better in most places | Levels 8–17, when enabled |

> [!IMPORTANT]
> Esri imagery is on by default only on localhost. On a published site, create a free ArcGIS key, restrict it to your site's address and put it in `ESRI_KEY` in `js/globe/tiles.js`. Without a key the site uses Sentinel-2.

**Keeping it fast**

- Tiles at the centre of the view come first. Downloads for places you have already left are cancelled.
- On desktop, the next zoom level is fetched before you need it.
- Esri requests are split between two addresses, because browsers open only six connections to each one.
- A new tile fades in over 650 ms on top of the coarser one, so the picture sharpens gradually.

**When something is missing**

- Esri has no building-level images for some places. The site asks Esri's tile map and stays one level up there.
- If Esri fails, Sentinel-2 takes over and Esri is tried again after 90 seconds. Errors are tracked separately for each source.
- If nothing can be reached, the single texture stays. If even that fails, the globe is drawn from coastline data.
- If the graphics card resets, Three.js restores most things itself. Tiles, clouds, the Milky Way and the reflections on models have no copy in memory, so `glRestored()` prepares them again.

**At night** only city lights show from far away. As you zoom in, the archive image brightens so that you can still find a place.

**Twilight.** The light follows the height of the Sun above the horizon at each point. Day and night blend between about −7° and +10°. City lights come on as the Sun sinks from +2° to −12°, through civil and nautical twilight. Below about 19° the day side turns red-orange towards the terminator, and the haze at the edge of the Earth turns orange in that band. The blue light of the sky fades out at −18°, the end of astronomical twilight. On the night side a faint green line of airglow is drawn at about 95 km, the height of the oxygen emission at 557.7 nm. The same shader, `earthLit()` in `js/globe/tiles.js`, lights the single texture and the tiles, so the seam does not show. Twilight is drawn only; no calculation uses it.

**From a satellite.** In the satellite's view you can lock on to a point on the ground. The camera keeps it in the centre until it drops below the horizon. None of these images are live: they are cloud-free composites or archive pictures.

### Clouds and stars

- **Clouds** come from the last full day of NASA's NOAA-20 satellite. Bright, colourless pixels count as cloud, and a comparison with the cloud-free map removes snow and desert. The date is in the layer menu. There is no image during polar night, so no clouds are drawn there, and without a connection the layer stays empty. The fine texture seen very close is illustrative, and clouds fade as you descend.
- **Stars** take their position, brightness and colour from the Hipparcos catalogue: 5,044 of them.
- **The Sun and Moon** are in their true direction. The Moon also has its true distance, size and phase.
- **The aurora** follows NOAA's planetary Kp index, a 3-hour value for the last 7 days. It is fetched when the page is idle and again every 3 hours. If the globe clock lies within 6 hours of the start of a published value, that value places the oval: its centre moves about 2.35° of magnetic latitude towards the equator for each step of Kp, from 67° at Kp 3, and it widens and brightens. The layer list shows the Kp in use. Offline, or at other times, the oval stays at a representative position (about Kp 3). The solar storm card overrides both with Kp 5 to 9 for G1 to G5. The code is `kpLoad()` and `aurora()` in `js/globe/space.js`. The shape and colours are illustrative, and no calculation uses the aurora.
- The Milky Way texture is illustrative.

### Spacecraft models

<img src="img/inspect.jpg" alt="TÜRKSAT 6A with labelled parts, and the same satellite with its interior visible" width="100%">

There are 229 models: 18 generic and 211 real types. They are built in code from a part library, and their textures (foil, solar cells, radiators, paint) are drawn on a canvas, so no model files are downloaded. Sizes are close to the published figures; surface detail is illustrative.

- **Choosing a model.** A real object gets its model from its name. An unknown name becomes a small satellite or a CubeSat. Your own satellite is chosen by mission type, and its propulsion and dark coating follow your design. Spacecraft that are no longer in orbit or not in the public data, such as Sputnik 1, Apollo, Voyager and Mir, can be opened from the list in the inspection view.
- **Approaching on the globe.** Within about 700 km, the nearest five dots turn into models. They are drawn larger so you can see them, and shrink to true size over the last 100 metres or so. With the pointer on a satellite, the camera locks on until you zoom well out. Above 60× time speed, nearby models are hidden.
- **Inspecting.** **Part names** explains each part. **Show inside** opens the body, with hardware to suit the mission: amplifier tubes for communications, atomic clocks for navigation, capacitors for radar. **Photo** saves a PNG. Solar panels follow the Sun.
- **Highlights.** Clicking the empty search box lists well-known objects such as the ISS, TÜRKSAT 6A, GÖKTÜRK-1, İMECE, Hubble and GPS.
- **Starlink.** Catalogue names STARLINK-1000 to 2999 get the V1.0 model, STARLINK-3000 to 9999 the V1.5 model, and names from STARLINK-10000 to 19999 marked DTC the Direct to Cell model, about 3,700 objects in all. Names from STARLINK-30000 get the V2 Mini model.

**Your own satellite.** Its close-up model follows the design. `ourDims()` in `js/globe/models.js` reads the results of the Engineering step and the parts are sized from them. Nothing is calculated again, and no result changes.

| Part | Size taken from |
|---|---|
| Body | A cube with an edge of 0.22 × mass^⅓ metres, as in the pointing card |
| Solar arrays | The array area of the power budget, shared between the wings. Each wing keeps its panel shape and gets up to 6 panels (1 to 4 per side on a CubeSat) |
| Downlink antenna | The transmit gain you enter: $`G = 0.55\,(\pi D/\lambda)^2`$, so $`D = (\lambda/\pi)\sqrt{G/0.55}`$, with λ from the frequency of the chosen band. Below 12 cm a horn is drawn instead of a dish |
| Propellant tank | Propellant mass ÷ density: 1,010 kg/m³ for hydrazine, 1,470 for green propellant (AF-M315E), 1,600 for xenon at 150 bar. The tank drawing is scaled by the cube root of the volume, between 0.15 and 1.9 times its normal size, so its size is approximate |
| Radiator | The area of the heat card, at most the whole body surface |
| Telescope | The diameter you enter in the camera card, or else the smallest diameter at which diffraction does not blur the ground pixel. Only when focal length and pixel size are entered |
| Drag sail | Only without propulsion: the 5-year size from the drag sail card, or the 25-year size if the lifetime is shorter than that. **Open the sail** shows it deployed |
| Interior | The mission's hardware; radar hardware for Earth observation without daylight imaging |

Part labels show these numbers. The close-up view also warns when the design would be hard to build: arrays larger than 12 body faces, a radiator larger than the body, a tank over a quarter of the body volume, a dish wider than 1.2 times the body, or a telescope wider than 0.9 times the body (`ourWarn()`). The warnings are not part of the score.

**Masses.** Each real type has a published mass. The collision tools use `massOf()` in `js/globe/conj.js` for the energy of an impact and the number of fragments; no score uses it. Six types were added after 4.0.0: Starlink V1.0 (260 kg), V1.5 (303 kg) and Direct to Cell (about 800 kg, an estimate), TÜRKSAT 5A (3,500 kg), Sentinel-2 (1,140 kg) and Landsat 8/9 (2,700 kg). For these, `massOf()` still uses the masses of the models the objects had before: 500 kg for the three Starlink types (the mass of a generic active satellite), 4,500 kg for TÜRKSAT 5A and 2,000 kg for Sentinel-2 and Landsat. The new values wait for the maintainer's approval (`js/globe/fleet8.js`). For the same reason the catalogue's H3 upper stages are not yet matched to the H-IIA stage model, which would raise their mass from 1,500 to 3,100 kg.

## Report centre

<img src="img/reports.jpg" alt="Pages from the detailed report, the investor brief and the slide deck" width="100%">

Every report uses the selected language and currency.

| Report | Contents |
|---|---|
| **Detailed report**<br>A4, about 30 pages | Cover with the globe and score, executive summary, eight chapters and appendices with the method, glossary, all inputs and saved scenarios. Covers cash flow, Monte Carlo, sensitivity, altitude options, engineering budgets, market, funding rounds, imaging plan, risk matrix and cascade effects |
| **Risk report**<br>A4, about 25 pages, PDF or HTML | Matrix and details of all 18 risks, how they change with altitude, collision odds, a sample collision and its fragments, cascade tables by year, the measured effect of each precaution, monitoring plan, sources |
| **Investor brief**<br>A4, 1 page | Score, radar chart, key financial figures, cash flow, strengths, weaknesses, next steps |
| **Slides**<br>16:9, 17–19 slides, PDF or PPTX | The whole project in a dark theme. The collision and roadmap slides appear only if the project has an encounter and a launch date |
| **Web report**<br>HTML | One file with SVG charts that prints well and fits phones |

PDFs use Noto Sans, downloaded from jsDelivr on first use (about 1.2 MB) and kept for the session. If the download fails, an embedded font is used.

## Interface

The site opens in the light theme, and your choice of theme is remembered. The neighbouring objects table shows eight rows until you open the rest. On phones the active step is scrolled into view, and in long steps only the main input and the main result start open; press a heading to open another card. The first press of `Tab` offers a link that skips to the content.

**Search.** The magnifier and Ctrl+K search the labels, hints and card headings of all nine steps; accents and capitals don't matter. Inputs are read from the page. Result cards are drawn only when their step opens, so their headings are also listed in `FIND_CARDS` in `js/ui/find.js`. If you add or rename a result card, update that list; a browser test checks that every entry exists.

**What changed.** The Compare step runs the calculation for two designs with the current language and currency, compares the rows of the report's input appendix plus the compliance items and notes, and lists only the differences.

**Score bar.** `js/ui/motion.js` keeps the height of the sticky score bar in the CSS variable `--bar`. `scroll-padding-top` uses it, so `scrollIntoView()` and keyboard focus stop below the bar. Use `soft()` as the scroll behaviour; it respects reduced motion. A button that opens a hidden file input has `data-pick="input id"`.

### Languages

The site speaks English (default), Turkish, German, French, Spanish, Brazilian Portuguese and Finnish.

Every text in the code is a pair: `L('türkçe', 'english')`. The other languages are looked up in `js/i18n/<language>.js` **by the English text**. If there is no entry, the English shows.

Texts that contain values use the `Tx` template:

```js
L(`${n} uydu`, Tx`${n} satellites`)   // dictionary key: "{0} satellites"
```

- A translation can move `{0}` to another position.
- `{1?plural:single}` writes the first form if value 1 is set, otherwise the second.
- If you change an English text, change its key in all five dictionaries too.
- A dictionary is downloaded only when its language is chosen. The single-file build contains them all.
- On the first visit the page is in English. If the browser asks for another supported language, the welcome screen offers it with a button and doesn't switch by itself.
- `?lang=tr` in the address chooses the language, and `sitemap.xml` and the `hreflang` links list one address per language.
- The choice is stored as `leo-lang`, apart from the project. Opening a file or a shared link doesn't change the language.
- `nLoc()` and `dLoc()` format numbers and dates, and `pcW()` places the percent sign.

**Frequently asked questions** live in `js/ui/faq.js`. The accuracy figures there (`FAQ_ACC`) are typed in by hand from the three tests described in the [README](../README.md#how-accurate-is-it). If the revenue, cost or lifetime model changes, repeat the tests and update them.

### Presentation mode

The scenes are listed in `showScenes()` in `js/ui/show.js`, each with a duration, title, caption and function to run. Scenes of variable length, such as a collision, move on when the event ends. A presentation doesn't change the project, and the globe and clock go back to where they were. `showStart(scenes)` can play another list; the deep space tour works this way. The planets in that tour are drawn by shaders, and their sizes and distances are illustrative.

### Browser support

Where `<input type="month">` is missing (desktop Firefox, Safari), separate year and month lists appear.

## Saving and sharing

| | How it works |
|---|---|
| **Autosave** | The project is written to the browser's localStorage (`leo-designer-v2`) shortly after each change. Up to 20 saved designs are kept |
| **Share link** | Only the fields that differ from the defaults are compressed and placed after the `#` in the address. Browsers never send that part to a server |
| **Opening a link** | A shared project is shown without overwriting your own |
| **Imported data** | Files and links go through `cleanProject()`: unknown fields are dropped, numbers limited, angle brackets replaced, and decompression stops at 1 MB |

## Offline use

`sw.js` asks the network first for the site's own files and uses the saved copy if there is no answer within 4 seconds. A new version of the page replaces the saved one only after all of its scripts and styles are saved, so an interrupted update cannot break offline use. The dictionary of the chosen language is saved too. Libraries with a version number and textures are downloaded once. Satellite data stays in IndexedDB; if the browser does not open the database within 5 seconds, the data is kept in memory for that visit. A Web Worker cannot download satellite.js while offline, so the page passes its own copy to the worker.

The service worker is off on localhost, so that you don't see old files while developing. Add `?sw` to the address to test it.

## Development

You need Node.js 18 or later. The site itself needs no packages. `npm install` brings in two development tools: esbuild, which minifies the published files, and puppeteer-core, which drives the browser tests.

| Command | What it does |
|---|---|
| `npm run dev` | Serves the site at `localhost:5173` and reloads it when a file changes |
| `npm test` | Runs the 114 unit tests |
| `npm run build` | Writes the single-file version to `dist/leo-imt.html` and the site to publish to `yayin/` |
| `npm run test:site` | Opens `yayin/` in Chrome or Edge and runs the 13 browser tests |
| `npm run veri` | Refreshes the tracking data in `data/` |
| `node tools/gecmis.mjs satcat.csv` | Rebuilds the timeline from a CelesTrak `satcat.csv` you have downloaded |

Add `?nolive` to the address to switch off live reload.

**What the tests cover**

- *Calculations:* orbit, finance, file reading, breakup, cascade, sky, storms, disaster scenario, radiation, failures, orbit files, undo and translations.
- *Published files:* the security header matches the scripts, every outside address is allowed, local files exist, no global name is declared twice, the app can be installed, and the single-file build works.
- *Browser:* every step on a computer and a phone, all seven languages, share links, undo, the design search, the site search, the comparison of two designs, the keyboard, the folding cards and the 3D globe, with the security headers switched on.

**Automatic jobs on GitHub**

| Workflow | When | What |
|---|---|---|
| `test.yml` | Every push and pull request | Unit tests, build and browser tests |
| `veri.yml` | Every 6 hours | Downloads the tracking data and writes it to the `data` branch as a single commit, so the repository doesn't grow |

## Publishing and security

Vercel runs `npm run build` and publishes the `yayin/` folder. `tools/pack.mjs` joins the scripts into two files: the application, and the detailed spacecraft models, which load after the first screen is drawn. File names contain a hash of their content, so browsers can keep them for a year and still get new versions at once. If esbuild is missing, the files are joined but not minified.

`vercel.json` sets the security headers:

| Header | Effect |
|---|---|
| `Content-Security-Policy` | Only known scripts and addresses are allowed |
| `X-Content-Type-Options` | Browsers don't guess file types |
| `Referrer-Policy` | Other sites see only the domain |
| `Permissions-Policy` | Camera, microphone, payment and USB are off. Location is available to the site itself |

> [!TIP]
> Inline scripts in `index.html` are allowed by their hash. If you change one, run `npm test`: it tells you the new hash to put in the header. A new outside service must be added to `connect-src`.

---

<div align="center">

[← Back to the README](../README.md) · [Data sources](../README.md#data-sources) · [Limits](../README.md#limits) · [Licence](../README.md#licence)

</div>
