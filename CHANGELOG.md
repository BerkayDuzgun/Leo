# Release notes

## Unreleased (planned as 4.0.0)

Scores can differ from version 3.0.0 in one case: when a design does not work physically. The published paper describes version 3.0.0. Everything else below is off until you turn it on, so other projects and shared links give the same numbers as before.

### Changes to the score

- The overall score is limited to 49 if the link does not close, propellant takes more than half of the satellite mass, or the subsystems need more than 110% of it. With two or more of these the limit is 34. The site shows the reason and the score without the limit. Finance, sustainability, compliance and risk scores do not change.

### Added

**Finance**
- Satellite failures and spare satellites
- Development spread over up to six years before launch
- Cost, revenue and series production discount that follow the number of satellites
- A share of the yearly cost that grows with business
- Customer acquisition cost in the cash flow
- Monte Carlo trials in which bad outcomes come together
- All of these also work in the Excel file

**Engineering and imaging**
- Crossing time of Sun-synchronous orbits, with its effect on eclipse, power, heat and imaging
- Command link from the ground to the satellite
- Data produced, downlink capacity and storage
- Radiation dose behind aluminium shielding up to 1,000 km
- Camera sharpness from focal length, pixel size and telescope diameter
- Monthly cloud cover at the target, from NASA POWER

**Sustainability and compliance**
- Risk to people from debris that reaches the ground
- Carbon dioxide released by the launch
- Rules of the USA (FCC, FAA, NOAA) and France (LOS)

**Tools**
- Undo and redo (Ctrl+Z, Ctrl+Y)
- A search for the best designs by altitude, number of satellites and planes
- Orbit files (CCSDS OMM and OEM) for programs such as GMAT and STK
- Satellite passes as a calendar file
- Links between satellites and the data path to the ground, drawn on the globe
- A page for addresses that do not exist, these notes and a feedback form

### Faster

- Only the open step is drawn, so typing is quicker.
- On phones the 3D globe starts after the page is ready.

### Checked and left as it was

- The breakup model still keeps too many fragments of Cosmos 1408 and too few of Fengyun-1C in orbit. A denser atmosphere would fix the first one, but it would disagree with the measured descent of rocket bodies. The comparison is in the [technical notes](docs/TECHNICAL.md#how-close-is-the-model).

## 3.0.0 (December 2026)

First release with a DOI: [10.5281/zenodo.25447275](https://doi.org/10.5281/zenodo.25447275). This is the version described in the [paper](https://doi.org/10.5281/zenodo.25448375).
