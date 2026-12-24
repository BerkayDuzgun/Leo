<div align="center">

<a href="https://leo-pied-delta.vercel.app"><img src="docs/img/banner.jpg" alt="Low Earth Orbit İ.M.T.: Will your satellite business fly? Earth surrounded by tracked satellites and debris" width="100%"></a>

<br>

[![Open the site](https://img.shields.io/badge/Open_the_site-e4572e?style=for-the-badge)](https://leo-pied-delta.vercel.app)

[![Tests](https://img.shields.io/github/actions/workflow/status/BerkayDuzgun/Leo/test.yml?label=tests)](https://github.com/BerkayDuzgun/Leo/actions/workflows/test.yml)
[![Satellite data](https://img.shields.io/github/actions/workflow/status/BerkayDuzgun/Leo/veri.yml?label=satellite%20data)](https://github.com/BerkayDuzgun/Leo/actions/workflows/veri.yml)
![JavaScript, no framework](https://img.shields.io/badge/JavaScript-no_framework-f7df1e?logo=javascript&logoColor=black)
![Three.js r170](https://img.shields.io/badge/Three.js-r170-000000?logo=threedotjs)
![7 languages](https://img.shields.io/badge/languages-7-0e7483)
[![DOI](https://zenodo.org/badge/github/1502419156.svg)](https://doi.org/10.5281/zenodo.25447274)
[![Apache 2.0 licence](https://img.shields.io/badge/licence-Apache_2.0-15223b)](LICENSE)

[Features](#features) · [Tour](#tour) · [Accuracy](#how-accurate-is-it) · [Quick start](#quick-start) · [How it works](#how-it-works) · [Data sources](#data-sources)

</div>

**Low Earth Orbit İ.M.T.** is an early feasibility tool for satellite ventures. You describe the orbit, the satellite and the business model. It works out the finances, the engineering budgets, sustainability, compliance and collision risk together, and gives the project a score out of 100.

It runs entirely in the browser, with nothing to install and no account. Your project stays on your device unless you choose to share a link. *İ.M.T.* stands for *İş Modeli Tasarımcısı*, Turkish for "business model designer".

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/img/interface-dark.jpg">
  <img src="docs/img/interface-light.jpg" alt="The Mission step: nine business models, four scores at the top and the 3D globe on the right" width="100%">
</picture>

## Features

<table>
<tr>
<td width="50%" valign="top">

### 🌍 Orbit, as it is now
- About 22,000 satellites, rocket bodies and pieces of debris at their computed positions
- NASA cloud imagery from the last full day, 5,044 real stars, and the Moon and Sun in place
- Twilight on the Earth, and an aurora that follows NOAA's live Kp index
- Close approaches expected this week, playable in 3D
- What is passing overhead, and what is about to re-enter

</td>
<td width="50%" valign="top">

### 🛰️ Spacecraft up close
- 229 satellite, station and rocket models in real size
- Your own satellite drawn from your design: arrays, antenna, tank and radiator sized from the budgets
- Part names, and a look inside that changes with the mission
- Side-by-side size comparison with a person for scale
- The view from any satellite, and an eight-stop deep space tour

</td>
</tr>
<tr>
<td valign="top">

### 💥 Risk and collisions
- Slow-motion collisions with the NASA Standard Breakup Model
- Avoidance manoeuvres: how early, how much push, how much propellant
- Cascade effects over 50, 100 and 200 years
- Solar storms from G1 to G5
- A register and matrix of 18 risks

</td>
<td valign="top">

### 💰 Business and engineering
- NPV, IRR, payback, three scenarios and a 1,500-trial Monte Carlo run
- Tax, loans, satellite failures and spares, development years, and costs that grow with business
- Funding rounds, the effect of a late launch, the exit split, market size and launch vehicle comparison
- Link, power, propellant, mass, pointing, heat and radiation budgets
- Coverage, ground contact, antennas shared by the fleet, data storage, camera sharpness and cloud cover
- Time and propellant to fill the orbital planes, and the size of a drag sail when there is no active de-orbit
- A search for the best altitude, number of satellites and planes
- Compliance and sustainability checklists, with options for Türkiye, the USA and France
- PDF, PowerPoint and web reports, and an Excel file with live formulas
- Orbit files for GMAT and STK, and passes for your calendar

</td>
</tr>
</table>

## Tour

### See what is already up there

Positions come from [CelesTrak](https://celestrak.org) tracking data and are computed with the SGP4 model. Drag to turn the globe, scroll to zoom towards the pointer, and click any dot to see what it is.

<img src="docs/img/orbits.jpg" alt="Low Earth orbit up close, and the wider view out to the geostationary ring" width="100%">

### Take a satellite apart

Click the search box and pick one of the **Highlights**, such as the ISS, Hubble or TÜRKSAT 6A. Part names explain what each piece does. **Show inside** opens the body and reveals the hardware that suits its mission.

<img src="docs/img/inspect.jpg" alt="TÜRKSAT 6A with labelled parts, and the same satellite with its interior visible" width="100%">

<details>
<summary><b>Model gallery: 30 of the 229 models</b></summary>
<br>

<img src="docs/img/models.jpg" alt="Thirty spacecraft models, from Sputnik 1 and Apollo to the James Webb telescope and Starship" width="100%">

| Group | Some of the models |
|---|---|
| Communications and navigation | Starlink V1.0, V1.5, V2 Mini and Direct to Cell, Kuiper, OneWeb, Iridium, Globalstar, O3b, TÜRKSAT 3A, 4A, 5A and 6A, Inmarsat, GPS, GLONASS, Galileo, BeiDou, NavIC |
| Earth observation | Landsat, Sentinel-2, GÖKTÜRK-2, İMECE, ICEYE, NISAR, Sentinel-1, GOES, Meteosat, SWOT, ICESat-2, GRACE-FO, MetOp, Envisat |
| Astronomy and science | Hubble class, James Webb, Chandra, Gaia, Euclid, Kepler, TESS, Planck, SDO, SOHO, Fermi |
| Small satellites and servicing | Dove, Lemur-2, HawkEye 360, GHGSat, LightSail, BİLSAT-1, İTÜpSAT1, MEV, ADRAS-J |
| Stations and crew vehicles | ISS, Tiangong, Mir, Skylab, Salyut, Soyuz, Shenzhou, Crew Dragon, Starliner, Orion, Space Shuttle, Buran, Starship |
| Deep space | Voyager, Cassini, Juno, Parker, New Horizons, Rosetta, Lucy, Europa Clipper, JUICE, DART, Psyche, BepiColombo, Venera |
| Early spaceflight | Sputnik 1, Explorer 1, Vanguard 1, Vostok 1, Mercury, Gemini, Apollo, Corona, TIROS-1, Telstar 1 |
| Rocket stages | Falcon 9, Centaur, Zenit-2, Long March, Delta II and IV, Fregat, Electron, Ariane 4, 5 and 6, H-IIA, Saturn V, Vulcan, New Glenn, Vega |

Sizes are close to the published figures. Surface detail is illustrative.

</details>

### Look through a satellite's eyes

The camera takes the satellite's place. Look to the horizon, or zoom in and lock on to a spot on the ground while the satellite moves on at about 7 km a second. The ground image is an archive picture, not a live one.

<img src="docs/img/satellite-view.jpg" alt="The horizon seen from orbit, and İstanbul seen from a satellite" width="100%">

### Watch a collision, one millisecond at a time

This is Iridium 33 hitting Cosmos 2251 on 10 February 2009 at 11.55 km a second. Run the same simulation with your own satellite and any object on the globe, then follow the fragments for an hour, a day, a month or a year.

<div align="center">
<img src="docs/img/collision.webp" alt="Animation: two satellites meet in slow motion and break into hundreds of fragments" width="800">
</div>

### Look back to 1957, and 200 years ahead

The timeline shows how orbit filled up, year by year. The cascade model asks what happens next if launches carry on as today, if everyone follows good practice, or if launches stop.

<img src="docs/img/timeline.jpg" alt="Every tracked object in orbit in 2026, and a simulated future with more debris" width="100%">

### Put the risks in order

The register combines space and business risks, ranks them and places them on a matrix. Next to it are this week's closest approaches from CelesTrak SOCRATES; **Watch in 3D** takes both objects to the moment they pass.

<img src="docs/img/risk.jpg" alt="Risk register with a likelihood and impact matrix, and a table of close approaches" width="100%">

### Test the money

Scores and charts update as you type. Three scenarios, a sensitivity chart and a Monte Carlo run show how much the result depends on your assumptions.

<img src="docs/img/finance.jpg" alt="Cash flow for three scenarios, sensitivity bars, Monte Carlo distribution and scenario table" width="100%">

### Check that the design works

See where the satellite passes, when it can talk to a ground station, and whether the power, link and propellant budgets close. The disaster scenario estimates how soon your constellation could deliver a first image after an earthquake.

<img src="docs/img/engineering.jpg" alt="Ground track map, disaster response estimate and power budget" width="100%">

### Travel further out

Put two spacecraft and a person next to each other, or visit eight probes at the places they explored.

<img src="docs/img/deep-space.jpg" alt="The ISS beside Sputnik 1, Parker at the Sun, Juno at Jupiter and Cassini at Saturn" width="100%">

### Take the report with you

| Output | Format | Contents |
|---|---|---|
| **Detailed report** | PDF, about 30 pages | Every result with charts, method, glossary and all inputs |
| **Risk report** | PDF or web page, about 25 pages | All 18 risks, collision odds, cascade effects and how much each measure helps |
| **Investor brief** | PDF, 1 page | Score, key figures, strengths, weaknesses and next steps |
| **Slides** | PDF or PowerPoint, 17 to 19 slides | The whole project, ready to present and edit |
| **Cash flow** | Excel or CSV | The Excel file has live formulas: change an input and everything recalculates |

<img src="docs/img/reports.jpg" alt="Pages from the detailed report, the investor brief and the slide deck" width="100%">

### Use it on your phone

<img src="docs/img/phone.jpg" alt="The site, the full-screen globe and TÜRKSAT 6A on a phone" width="100%">

## How accurate is it?

We tested the forecasts against three real companies. Each time we entered only what was known at the start, let the tool forecast five years, and compared the result with what the company later reported.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/img/accuracy-dark.svg">
  <img src="docs/img/accuracy-light.svg" alt="Forecast and actual revenue for Iridium NEXT, 2019 to 2023, and Globalstar, 2014 to 2018" width="100%">
</picture>

| Accuracy | Iridium NEXT, 2019–2023 | Globalstar, 2014–2018 | Planet Labs, fiscal 2022–2026 |
|---|---:|---:|---:|
| Annual revenue | 96.5% | 95.4% | 88.1% |
| Operating cost (OpEx) | 88.7% | 90.5% | **51.8%** |
| Operating profit (EBITDA) | 92.6% | 58.9% | no match, see below |
| **Average of the three** | **92.6%** | **81.6%** | – |
| If the starting values had simply stayed flat | 87.2% | 74.9% | 56.0% (revenue only) |
| Orbital period | 99.95% | 99.99% | not tested |

Accuracy is 100 minus the mean absolute percentage error.

> [!IMPORTANT]
> Profit is the hardest number to forecast. Globalstar had a thin margin, so errors of 5–10% in revenue and cost grew much larger in EBITDA, which is the difference between them. For low-margin projects, look at the probability range and not at a single figure.

> [!WARNING]
> Planet Labs shows where the simple rule breaks. It was growing fast and spending ahead of its revenue, so its cost more than doubled while the forecast kept it flat. The tool predicted a profit in years when the company made a loss. For a company like this, enter a **share of costs that grows with business** in the Finance step. With that share at 100%, the cost accuracy rises from 51.8% to 71.6%. We chose the share after seeing the result, so this is not a forecast test.

Three companies are still a small sample. Other kinds of project may turn out differently.

<details>
<summary><b>Iridium NEXT: yearly results, inputs and sources</b></summary>
<br>

A communications constellation of 66 satellites at 780 km. Figures are in million US dollars.

| Year | Revenue: actual | Revenue: forecast | Error | EBITDA: actual | EBITDA: forecast | Error |
|---|---:|---:|---:|---:|---:|---:|
| 2019 | 560.4 | 560.0 | −0.1% | 331.7 | 330.0 | −0.5% |
| 2020 | 583.4 | 602.0 | +3.2% | 355.6 | 372.0 | +4.6% |
| 2021 | 614.5 | 647.2 | +5.3% | 378.2 | 417.2 | +10.3% |
| 2022 | 721.0 | 695.7 | −3.5% | 424.0 | 465.7 | +9.8% |
| 2023 | 790.7 | 747.9 | −5.4% | 463.1 | 517.9 | +11.8% |
| **Total** | **3,270.0** | **3,252.7** | **−0.5%** | **1,952.6** | **2,102.7** | **+7.7%** |

**Reading the result**

- First-year revenue and cost were inputs. Counting only years 2 to 5, financial accuracy is **90.8%**.
- Cost is the weakest point. The tool keeps annual cost flat; the real figure rose to $327.6 million in 2023, an error of 29.8% for that year.
- Revenue depends on the growth rate you enter. We entered 7.5%; the real average was 9.0%.
- The tool also correctly showed that the investment would not pay back within five years, and it flagged the Iridium 33 and Cosmos 2251 debris near 780 km.

| Input | Value |
|---|---|
| Orbit | 780 km, 86.4° inclination, 66 satellites in 6 planes |
| Satellite mass | 860 kg |
| Investment | $3,000 million (launch 510, development and build 2,300, ground segment 190) |
| First-year revenue / cost | $560 million / $230 million |
| Revenue growth / discount rate | 7.5% / 10% |
| Horizon | 5 years |

Satellite tracking and space weather were switched off, so that today's data could not leak into a 2019 forecast. Actual OpEx is revenue minus operational EBITDA. The real orbital period is about 100.4 minutes; the tool gives 100.45.

Iridium filings on sec.gov: [2018 results and 2019 outlook](https://www.sec.gov/Archives/edgar/data/1418819/000119312519055501/d715493dex991.htm), [2018 annual report](https://www.sec.gov/Archives/edgar/data/1418819/000141881919000005/irdm_12312018x10k.htm), [2020 results](https://www.sec.gov/Archives/edgar/data/1418819/000119312521037283/d130609dex991.htm), [2022 results](https://www.sec.gov/Archives/edgar/data/1418819/000141881923000008/pressreleaseq42022.htm), [2023 results](https://www.sec.gov/Archives/edgar/data/1418819/000141881924000006/pressreleaseq42023.htm).

</details>

<details>
<summary><b>Globalstar: yearly results, inputs and sources</b></summary>
<br>

Globalstar completed its 24 new satellites at 1,414 km in 2013. We used one rule: revenue keeps growing at the 2013 rate (8.4%) and cost stays at its 2013 level. First-year revenue is therefore a forecast too. Figures are in million US dollars.

| Year | Revenue: actual | Revenue: forecast | Error | EBITDA: actual | EBITDA: forecast | Error |
|---|---:|---:|---:|---:|---:|---:|
| 2014 | 90.1 | 89.7 | −0.4% | 17.4 | 18.8 | +8.0% |
| 2015 | 90.5 | 97.2 | +7.4% | 16.0 | 26.3 | +64.6% |
| 2016 | 96.9 | 105.4 | +8.8% | 20.5 | 34.5 | +68.1% |
| 2017 | 112.7 | 114.2 | +1.4% | 32.2 | 43.3 | +34.7% |
| 2018 | 130.1 | 123.8 | −4.9% | 40.6 | 52.9 | +30.4% |
| **Total** | **520.2** | **530.2** | **+1.9%** | **126.7** | **175.9** | **+38.8%** |

| Input | Value |
|---|---|
| Orbit | 1,414 km, 52° inclination, 24 satellites in 8 planes, 700 kg each |
| Investment | $1,070.7 million (satellites and other 683.2, launch 255.9, ground network 131.6) |
| First-year revenue / cost | $89.66 million / $70.86 million |
| Revenue growth / discount rate | 8.4% / 10% |
| Horizon | 5 years |

The real orbital period is the one shared by 23 satellites in the CelesTrak records (114.081 minutes; the tool gives 114.089).

Globalstar filings on sec.gov: [2013 annual report](https://www.sec.gov/Archives/edgar/data/0001366868/000114420414014640/v369443_10k.htm), [2014 results](https://www.sec.gov/Archives/edgar/data/0001366868/000136686815000010/gsat20141231-ex991.htm), [2015 annual report](https://www.sec.gov/Archives/edgar/data/0001366868/000136686816000113/gsat-20151231x10k.htm), [2017 results](https://www.sec.gov/Archives/edgar/data/0001366868/000136686818000005/gsat20171231-ex991.htm), [2018 annual report](https://www.sec.gov/Archives/edgar/data/1366868/000136686819000020/gsat-20181231x10k.htm).

</details>

<details>
<summary><b>Planet Labs: yearly results, inputs and sources</b></summary>
<br>

An Earth-observation company with about 200 satellites. The rule is the same as for Globalstar: revenue keeps growing at the rate of the starting year (18.2% in fiscal 2021) and cost stays at its level in that year. Fiscal years end on 31 January. Figures are in million US dollars, and cost is revenue minus adjusted EBITDA.

| Fiscal year | Revenue: actual | Revenue: forecast | Error | Cost: actual | Cost: forecast | Error |
|---|---:|---:|---:|---:|---:|---:|
| 2022 | 131.2 | 133.8 | +2.0% | 172.3 | 124.4 | −27.8% |
| 2023 | 191.3 | 158.1 | −17.3% | 248.1 | 124.4 | −49.9% |
| 2024 | 220.7 | 186.9 | −15.3% | 276.0 | 124.4 | −54.9% |
| 2025 | 244.4 | 221.0 | −9.6% | 255.0 | 124.4 | −51.2% |
| 2026 | 307.7 | 261.2 | −15.1% | 292.2 | 124.4 | −57.4% |
| **Total** | **1,095.2** | **961.0** | **−12.3%** | **1,243.5** | **621.9** | **−50.0%** |

Adjusted EBITDA was −41.1, −56.8, −55.3, −10.6 and +15.5; the forecast gave +9.4, +33.7, +62.5, +96.6 and +136.8. A percentage makes no sense when the real figure is negative or close to zero, so none is given.

Only revenue and cost were compared. The investment and the orbit were not part of this test.

Planet Labs filings: [registration statement with fiscal 2020 and 2021](https://www.sec.gov/Archives/edgar/data/1836833/000119312521235398/d142229ds4.htm), [fiscal 2022 results](https://www.sec.gov/Archives/edgar/data/1836833/000183683322000008/exhibit991.htm), [fiscal 2024 results](https://sec.gov/Archives/edgar/data/0001836833/000183683324000030/exhibit991q42024.htm), [fiscal 2026 results](https://s29.q4cdn.com/903184914/files/doc_news/2026/Mar/19/PL-Press-Release-FY26-and-Q4-Earnings.pdf).

</details>

<details>
<summary><b>Collision model: compared with three real events</b></summary>
<br>

The table shows the share of fragments still in orbit after the time given.

| Event | Time since | Model | Observed | Match |
|---|---|---:|---:|---|
| Fengyun-1C (2007) | 9.8 years | 66–69% | 83% | too low |
| Iridium–Cosmos (2009) | about 7 years | 74–77% | 58–68% | somewhat high |
| Cosmos 1408 (2021) | 0.75 years | 45–48% | 37% | somewhat high |
| Cosmos 1408 (2021) | 2.2 years | 19–22% | 3% | poor, far too high |

The ranges come from five random seeds. Fragments fall according to the solar activity that was measured month by month after each event. The observed shares are counted from the re-entry dates in the CelesTrak catalogue. The interceptor masses and the Cosmos 1408 impact speed were never published, so those inputs are assumptions. The method is described in the [technical notes](docs/TECHNICAL.md#how-close-is-the-model).

</details>

## Quick start

To try it, just [open the site](https://leo-pied-delta.vercel.app). To run it on your own computer you need [Node.js](https://nodejs.org) 18 or later. You don't need to install any packages to run it.

```bash
git clone https://github.com/BerkayDuzgun/Leo.git
cd Leo
npm run dev
```

Then open `http://localhost:5173`. The globe and satellite data need an internet connection the first time.

| Command | What it does |
|---|---|
| `npm run dev` | Starts a local server and reloads the page when a file changes |
| `npm test` | Runs the calculation, data and collision tests |
| `npm run build` | Writes the single-file version to `dist/` and the site to publish to `yayin/` |
| `npm run test:site` | Opens the built site in Chrome or Edge and checks it (run `npm install` and the build first) |
| `npm run veri` | Refreshes the satellite data that ships with the site |

**Publish it elsewhere:** Vercel reads `vercel.json`. Cloudflare Workers reads `wrangler.jsonc`: build with `npm run build` and deploy with `npx wrangler deploy`. The build writes the same security headers to `yayin/_headers` for Cloudflare. Set `SITE_URL` (for example `SITE_URL=https://leoimt.com`) so the page, sitemap and robots file point at that address; without it they point at the Vercel address. `LEO_BASE=http://127.0.0.1:8787/ npm run test:site` runs the browser checks against `npx wrangler dev`.

**Install it as an app:** press **Install app** on the site. If you don't see the button, choose *Add to Home Screen* in the browser menu (on iPhone: Safari → Share). The installed app also opens offline, using the last saved data.

## Using it

1. **Mission:** choose a business model, altitude, inclination and number of satellites.
2. **Engineering, Sustainability, Finance, Compliance:** fill in what you know. The scores change as you type.
3. **Risk:** look at the neighbours in your orbit and run a collision.
4. **Plan:** set the schedule and milestones.
5. **Results:** see what to fix first and download the report.
6. **Compare:** put saved designs side by side.

> [!TIP]
> Not sure where to start? On the first step, press **Fill typical values for this model**. To show your project to someone, press **▶ Presentation** for a full-screen tour that runs by itself.

<details>
<summary><b>Globe and presentation controls</b></summary>
<br>

| Action | Mouse or keyboard | Touch |
|---|---|---|
| Turn the Earth | Drag, or the arrow keys | One finger |
| Zoom | Scroll wheel, or `+` and `−` | Two fingers, or **+** and **−** |
| Select an object | Click, or `Enter` for the one in the centre | Tap |
| Back to the overview | `0` | **Reset** button |
| Follow an object | Double-click | Double-tap |
| Pause time (full screen) | Space | Pause button |
| Leave the current view | `Esc` | ✕ button |
| Change presentation scene | ← and → | Arrow buttons |
| Undo and redo | `Ctrl+Z` and `Ctrl+Y` | Arrow buttons at the top |

</details>

The site opens in English. You can switch to Turkish, German, French, Spanish, Portuguese or Finnish at the top right, and your choice is remembered. A link such as [`?lang=tr`](https://leo-pied-delta.vercel.app/?lang=tr) opens the site in that language.

The welcome screen (**?**) has three ready-made examples: a national imaging satellite, an Internet of Things constellation and a debris removal mission.

### How the score is built

| Part | Weight | What it looks at |
|---|---:|---|
| Finance | 40% | Payback, present value, return, the pessimistic scenario and how varied the revenue is |
| Compliance | 25% | Mandatory and recommended items on the regulatory checklist |
| Sustainability | 20% | Debris and disposal, energy use and environmental impact |
| Risk resilience | 15% | Seven space risks, such as debris, drag, radiation and communications |

Good finances can't make up for a satellite that cannot fly. If the link does not close, propellant takes more than half of the mass, or the subsystems need more than 110% of it, the overall score is limited to 49. With two or more of these problems the limit is 34.

## How it works

```mermaid
flowchart LR
  A[CelesTrak<br>orbit data] --> B[SGP4<br>positions]
  B --> C[3D globe]
  B --> D[Risk and<br>collisions]
  E[Your inputs] --> F[Calculations<br>and scores]
  D --> F
  F --> G[PDF, slides,<br>web report]
```

The site is plain JavaScript, HTML and CSS, with no framework. It runs straight from the source files; for the published site, the scripts are joined and minified. [Three.js](https://threejs.org) draws the globe, [satellite.js](https://github.com/shashwatak/satellite-js) propagates the orbits and [jsPDF](https://github.com/parallax/jsPDF) writes the PDFs. All calculations run in the browser.

```
index.html    the page
css/          styles
js/core/      calculations: orbit, finance, scores
js/ui/        forms, panels and charts
js/globe/     3D globe, spacecraft models, collisions
js/tle/       satellite tracking data
js/report/    PDF, slides and web reports
js/i18n/      translations
fonts/        typefaces
tools/        development server, bundler, data fetcher
tests/        automated tests
docs/         technical notes and images
```

The [technical notes](docs/TECHNICAL.md) cover the formulas, the scoring rules, the collision and cascade methods, the caching rules and each file in the code.

## Data sources

| Source | Used for |
|---|---|
| [CelesTrak](https://celestrak.org) | Orbits of satellites, rocket bodies and debris |
| [CelesTrak SOCRATES](https://celestrak.org/SOCRATES/) | Close approaches in the next seven days |
| [NASA GIBS](https://nasa-gibs.github.io/gibs-api-docs/) | Earth imagery and clouds |
| [AMSR2 sea ice concentration](https://nsidc.org/data/au_si25) via NASA GIBS (JAXA GCOM-W1 AMSR2; NASA NSIDC DAAC) | Seasonal sea ice on the globe: monthly means for 2019–2023, built once into `data/sea-ice-*.png` (0.5°, three months per file, one month per colour channel) |
| [MODIS/Terra monthly snow cover (MOD10CM)](https://nsidc.org/data/mod10cm) via NASA GIBS (NASA NSIDC DAAC) | Seasonal snow on land: monthly means for 2019–2023, built once into `data/snow-*.png` (0.25°, three months per file) by `tools/snow.mjs` |
| [Sentinel-2 cloudless](https://s2maps.eu) by EOX IT Services GmbH (contains modified Copernicus Sentinel data 2016 & 2017) | Closer ground imagery, 10 m per pixel. Its low-resolution global mosaic, compared with Blue Marble, gives the desert colour correction in `data/desert-gain.png` |
| [Esri World Imagery](https://www.arcgis.com/home/item.html?id=10df2279f9684e4a9f6a7f08febac2a9) (Esri, Vantor, Earthstar Geographics, GIS User Community) | Building-level imagery. On by default only on localhost; a published site needs an ArcGIS key in `js/globe/tiles.js` |
| [NOAA SWPC](https://www.swpc.noaa.gov) | Solar activity, and the Kp index for the aurora on the globe |
| [NASA POWER](https://power.larc.nasa.gov/) | Monthly cloud cover, 2001–2025 |
| [J. McDowell, GCAT](https://www.planet4589.org/space/stats/acdec.html) | Counts of abandoned bodies and parts |
| [Frankfurter](https://frankfurter.dev), [ExchangeRate-API](https://www.exchangerate-api.com) | Exchange rates |

Launch prices and capacities are approximate and come from public sources as of December 2026.

## Limits

> [!WARNING]
> The results come from approximate models and are meant for education and early feasibility work. Don't use them for operational collision analysis, engineering decisions or investment advice.

The [release notes](CHANGELOG.md) list what changed in each version. To report a problem or suggest an idea, [open a feedback form](https://github.com/BerkayDuzgun/Leo/issues/new?template=feedback.yml).

## Citing this project

If you use Low Earth Orbit İ.M.T. in a paper, a thesis or a report, please cite it. **Cite this repository** on the GitHub page gives the reference in APA and BibTeX, taken from [CITATION.cff](CITATION.cff).

The DOI [10.5281/zenodo.25447274](https://doi.org/10.5281/zenodo.25447274) always leads to the latest version. Each release also has its own DOI on Zenodo; version 3.0.0, which the paper describes, is [10.5281/zenodo.25447275](https://doi.org/10.5281/zenodo.25447275).

```bibtex
@software{duzgun_leo_imt_2026,
  author  = {Düzgün, Berkay},
  title   = {{Low Earth Orbit İ.M.T.: an open-source feasibility tool for satellite ventures}},
  year    = {2026},
  version = {4.0.0},
  doi     = {10.5281/zenodo.25447274},
  url     = {https://github.com/BerkayDuzgun/Leo}
}
```

A 50-page paper explains every function, formula and test of the tool: [Low Earth Orbit İ.M.T.: an open-source tool that links business feasibility with orbital debris risk](https://doi.org/10.5281/zenodo.25448375) (preprint, not peer reviewed). Cite it when you refer to the methods or the validation results. The paper describes version 3.0.0; the [technical notes](docs/TECHNICAL.md#changes-since-the-paper) list which numbers can differ in later versions, and why.

```bibtex
@misc{duzgun_leo_imt_paper_2026,
  author    = {Düzgün, Berkay},
  title     = {{Low Earth Orbit İ.M.T.: an open-source tool that links business feasibility with orbital debris risk}},
  year      = {2026},
  publisher = {Zenodo},
  doi       = {10.5281/zenodo.25448375},
  note      = {Preprint}
}
```

## Licence

Low Earth Orbit İ.M.T. is released under the [Apache License 2.0](LICENSE). This summary is for information only; the licence text is what applies.

| You may | You must | Not included |
|---|---|---|
| Use it, commercially too | Include the licence and the notices in [NOTICE](NOTICE) | Any warranty: the software is provided as is |
| Change and distribute it | State which files you changed | Liability of the authors for damages |
| Use contributors' patents within this software | Keep copyright and attribution notices | Rights to the Low Earth Orbit İ.M.T. name as a trademark |

Satellite data, NASA imagery, fonts and libraries have their own terms, listed in [NOTICE](NOTICE). Versions published before 19 December 2026 are under the MIT licence.

<div align="center">
<br>

**[Design your mission →](https://leo-pied-delta.vercel.app)**

</div>
