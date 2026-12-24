# Release notes

## Unreleased

### Added

- The globe shows seasonal sea ice in the Arctic and Southern oceans, following the date on the globe clock (monthly means for 2019–2023 from NASA’s AMSR2 sea ice concentration, about 300 KB, bundled so it works offline; months blend smoothly). Sea ice is grey-white, dimmer than glacier snow, with floes and leads in close-ups; it has no sun glint and stays dark at night. Far views and close-ups use the same data, so there is no seam. `tools/sea-ice.mjs` rebuilds the files.
- TEVEL2 (9 objects), Sateliot (9) and the HERMES Pathfinder gamma-ray burst CubeSats (6) have their own models at published sizes (1U 10 × 10 × 11.3 cm, 6U 20 × 10 × 35 cm, 3U with fold-out panels and a white detector unit) instead of the shared CubeSat and microsatellite models. Their collision masses stay on the old values unless published masses are switched on.
- Risk step: a new **Use published masses and sizes** option, off by default. When on, the collision and risk figures use published masses for satellite and rocket-stage types that have a source (for example Starlink V1.5 303 kg instead of 500 kg, TÜRKSAT 5A 3,500 kg instead of 4,500 kg), the offline sample objects get their real classes (Hubble is no longer a 100 kg microsatellite, rocket bodies are no longer 2 kg debris) and satellites up to 32 kg are sized from their CubeSat (U) dimensions, which cuts a 1U CubeSat's own cross-section to about a third. While it is off every number, saved project and shared link stays exactly as before.
- The site can also be published on Cloudflare Workers (`wrangler.jsonc`), with the same security headers as on Vercel. `SITE_URL` sets the address the page and sitemap point at.
- Without propulsion, the de-orbit card adds the lifetime left at the end of the mission, counting the descent during the mission, or warns that the satellite re-enters before the mission ends. The existing figure and the score are unchanged.
- GPS satellites are shown by block (IIR/IIR-M, IIF, GPS III) and GLONASS-K/K2 have their own model.
- The close-up 3D model of your own satellite follows your design: solar arrays, radiators, antenna, propellant tank, telescope, drag sail and the X-ray interior are sized from the engineering budgets and mission, and part labels show the real numbers.
- Close-up view: design warnings, a span and length overlay, an **Open the sail** view and photos with a caption.
- The text report includes the sensitivity of NPV.
- Globe: twilight colours on the Earth: a red-orange sunset limb, a faint night airglow, and city lights that come on through civil and nautical twilight.
- Globe: the aurora follows NOAA's live Kp index (shown in the layer list) and keeps the representative oval offline.
- Starlink V1.0, V1.5 and Direct to Cell satellites (about 3,700 objects) have their own 3D models instead of the generic flat-panel model; TÜRKSAT 5A, Sentinel-2 and Landsat 8/9 have their own entries.
- Rocket bodies: the Long March 4 third stage, the PSLV fourth stage (PS4), both IUS stages, the Pegasus third stage and the Scout fourth stage (about 200 objects) have their own 3D models sized from the GCAT stage table, instead of the shared Long March and solid-motor models; Rodnik-S satellites use the Gonets-M model. Masses used in the calculations are unchanged.
- More rocket-body models: Breeze-M/KM upper stages were drawn as Fregat, Molniya Blok L stages and Block DM ullage motor units (SOZ) were drawn as a whole Block DM; each now has its own model (about 260 objects). Rokot second stages (SL-19) and Jilin-1 Gaofen 03 satellites also have their own models. Masses used in the calculations are unchanged.
- Turkish satellites checked against published sources: GÖKTÜRK-1 has its own model (Proteus bus, HiRI telescope, two fixed three-panel arrays) instead of the Pléiades model; GÖKTÜRK-2 now has a hexagonal body with three fixed arrays; RASAT has its published 70 × 70 × 55 cm size and no gravity boom; TÜRKSAT 4A/4B and 6A have three-panel wings and the published span and antennas, and TÜRKSAT 4B shows its own name. Progress MS cargo ships have their own model with a cargo and refuelling module instead of the crewed Soyuz descent module; the Block DM engine nozzle has its published length and Kuiper no longer shows two laser-link labels. Masses used in the calculations are unchanged.
- Well-known spacecraft checked against published figures: Tiangong now shows all six solar wings (Tianhe kept its own pair); Sentinel-1 has its 21 m span and a right-looking tilted radar; Chandra (19.5 m), Tianzhou (14.9 m) and ICESat-2 (10 m) have their published array spans; the Envisat array shows its 14 panels; Cargo Dragon has its own model without escape engines or windows. Aqua has its published 16.7 m span instead of the shared Earth-science model’s 12.6 m. Masses used in the calculations are unchanged.
- CubeSats up to 32 kg are drawn at their standard size (1U to 16U, for example 3U at 10 × 10 × 34 cm) with rails, hinged panels and a payload that follows the mission (camera, patch antennas, radar panels or a dish); the close-up caption gives the U size. A star tracker is drawn only with standard or fine pointing, thrusters only when propulsion is chosen. The calculation still uses its own bus size.
- Own models for four groups that shared a generic one: Guowang (China SatNet, 258 objects), ICEYE radar microsatellites with the 3.25 m X-band antenna, GeeSAT and Kinéis. Masses unchanged.
- Own models for StriX radar satellites (4.9 m seven-panel antenna), CentiSpace navigation-augmentation satellites and Unseenlabs BRO ship-tracking CubeSats. Masses unchanged.
- Own models for Yaogan-30 triplet satellites (31 objects), QPS-SAR radar satellites with the 3.6 m dish, Capella Acadia radar satellites with the 3.5 m mesh reflector on its 3 m feed boom, and Planet Pelican imaging satellites (3 m span). Masses unchanged.

### Faster

- Browser tests: the zoom-to-5-km check no longer takes 13 minutes on GitHub CI (software rendering, 0.3–0.5 s a frame) and no longer starves the test running next to it. It used about 190 single wheel notches with a frame wait after each; now it measures one notch high up and one at the floor (the step size per altitude), descends and climbs back in a few large wheel events, in a 640 × 400 window. The asserts are the same or stricter: the floor at 5 km at the centre and off-centre, step size relative to altitude, zooming back out. The run ends with a summary of every check’s time, longest first (also in the GitHub job summary). `LEO_GL=swiftshader` renders in software as on CI.
- Browser tests: the extreme-design model check computes each of its two forced designs once per batch instead of once per model (480 recalculations → 12), and the five longest checks start first so neither browser sits idle at the end. At 4× CPU slowdown with two browsers the suite takes 576 s instead of 761 s; no check was dropped.
- The Engineering step opens about three times faster: the disaster-scenario card draws at once and computes its result a moment later, with identical results.
- Phones load half-size day and night textures, about 67 MB less graphics memory, and the globe does no position work while the clock is paused.
- Phones: approaching a satellite for the first time no longer freezes the page for seconds: model shaders are compiled while the globe is idle (about 5 s → 0.6 s at 4× CPU slowdown). Opening a close-up reuses the model already built for the near view (ISS close-up about 2.6 s → 0.1 s), and repeated parts of large models are cached.

### Fixed

- 34 geostationary satellites that were drawn with a generic model now use the model of their bus. 27 Orbital (Northrop Grumman) STAR-2 / GEOStar-2 and GEOStar-3 satellites get a new model with the 1.7 × 1.8 m GEOStar-2 base: Koreasat 6, SES-1/2/3/8, Optus D1/D3, Thaicom 6/8, Thor 5, Horizons-2, MEASAT-3a, Mexsat 3, Sky Mexico-1, Star One C3, Azerspace 1, Amazonas 4A, Intelsat 11/15/16/18/23/28, NSS-9 and Galaxy 30 (4.3–5 m tall, 18 m span, 23 m for Galaxy 30); SES-19 and Al Yah 3 are drawn as GEOStar-3 (2.1 × 2.3 m base, 22 m span) (Orbital GEOStar-2 and Intelsat 15 data sheets; Wikipedia "GEOStar-2", "GEOStar-3"; KeepTrack bus pages; Gunter's Space Page). Nimiq 4, Badr-5, Eutelsat Hotbird 13C and Eutelsat 7 West A use the Eurostar E3000 model, EchoStar 14, Hispasat 30W-5 and Nusantara Satu the SSL 1300 model (Gunter's Space Page, KeepTrack). Collision calculations keep the masses of the models they replace.
- Close-up view: the 13 GRUS and 39 IRIDE Earth-observation satellites were drawn as the 15 kg GHGSat with an infrared gas camera and a cryocooler; they now use the optical microsatellite model (GRUS about 80 kg with a 2.5 m camera, Gunter’s Space Page; IRIDE HEO about 70 kg, Wikipedia “IRIDE”). HAIYANG-2A to 2E were drawn as the COSMO-SkyMed radar satellite; they have their own HY-2 model with the radar altimeter dish, the rotating scatterometer and the microwave imager on the Earth-facing side and one solar wing (Gunter’s Space Page “HY 2”; body size approximate). HAIYANG-3A, which carries a radar, keeps the radar model. Collision masses are unchanged.
- CI: the browser-test job may run for up to 20 minutes (was 10); the full suite now takes about 9–10 minutes on GitHub's runners and was being cut off.
- The globe zooms in much closer: down to 5 km above the ground, anywhere on screen. Before, the closest was 76 km at the centre of the screen. Zooming toward a place off-centre stopped at about 860–1,140 km, because the zoom limit counted from the point the camera turns around, and that point moves with the cursor. Near the ground, one wheel notch now moves about a fifth of the height, so the camera no longer jumps hundreds of kilometres into the ground; far away, zoom speed is unchanged. Close to the ground, dragging turns the view more slowly. Satellite follow and close-up views are unchanged.
- Satellite-data job: when CelesTrak briefly gives no data, the job keeps the previous copy (if it is under 36 hours old) and finishes with a warning instead of failing, so no false "Run failed" e-mail is sent; it still fails when the copy is older or missing. GitHub Actions moved to checkout/setup-node v5 (Node 24).
- On phones the globe clock button is 24 px tall instead of 14 px, so it is easier to tap. The German interface translates the rideshare launch class ("Mitflug (Rideshare)") instead of showing the English word.
- Extreme inputs no longer produce infinite numbers: a power draw of billions of watts no longer drives the cold-case temperature to −∞ (it stays above absolute zero), absurd antenna gains no longer give an infinite maximum data rate, and a funding round placed in the last month of the plan shows “–” for its annual return in the report instead of an infinite percentage. Ordinary inputs give exactly the same results as before.
- On leoimt.com, opening the site with `?lang=` set the page's canonical address to the Vercel address instead of leoimt.com; it now stays on the domain the page was served from.
- After a new release, language dictionaries (German, French, Spanish, Portuguese, Finnish) and the history data could come from the browser cache for up to 4 hours on leoimt.com (Cloudflare tells browsers to keep `.js` files that long), so new text showed in English. Their addresses now carry a content hash, and the offline cache keeps only the latest copy of each.
- leoimt.com now sends Strict-Transport-Security like the Vercel address, and tells browsers not to keep `sw.js`.
- When CelesTrak cannot be reached, the page no longer asks it again every time you come back to the tab. A failed group waits for the next 15-minute check; **Update now** still asks at once.
- Without WebGL (or when the fallback view cannot load), the orbit box no longer says “Drag to rotate” above the note that 3D drawing is off.
- Browser tests no longer depend on timing: wait limits are doubled on CI (`CI=true`) and scale with `LEO_CPU`. Language switches and site-search lookups wait up to 15 s for the change instead of 2.5–3 s, and the first-visit tour and undo checks wait for the scroll or value they check instead of a fixed pause.
- More payloads that were drawn with a generic model get their own. Eight ORBCOMM OG2 satellites (FM103–FM119) use a new model: a 1 × 0.5 m SN-100A box, one deployable 400 W solar array and a VHF antenna boom, about 13 m end to end (KeepTrack "SN-100A"; Wikipedia "Orbcomm (satellite)"; Gunter's Space Page "Orbcomm OG2"). Fengyun-2G and 2H use a spin-stabilised drum 2.1 m across and about 4.5 m tall (Gunter's Space Page "Feng Yun 2"). Koreasat 5, the only Spacebus 4000C1, uses the Spacebus model at 4 m tall; Thaicom 4 (iPStar) and Eutelsat 117 West A (Satmex 8) use the SSL 1300 model; Koreasat 116 (ANASIS-2) uses the Eurostar E3000 model (Gunter's Space Page; Wikipedia "Spacebus"). Hulianwang Jishu Shiyan test satellites and Jilin-1 Kuanfu stay as they were, because no dimensions are published. Masses used in calculations are unchanged.
- Three groups of old rocket bodies no longer share the generic rocket-body model. Atlas sustainer sections (ATLAS D/F/H R/B and ATLAS 14E–75E R/B, 13 objects) are drawn 3.05 m wide and 22.0 m (Atlas D), 21.2 m (Atlas H) or 20.0 m (Atlas E/F) long, with the stainless-steel balloon tank, one LR105 sustainer engine and two LR101 vernier engines; the booster engines dropped away with their skirt before orbit (GCAT stages “Atlas D/E/F/H”; Wikipedia “SM-65 Atlas”). Soyuz Blok I third stages (SL-4 R/B) are 6.7 × 2.66 m with the four-chamber RD-0110 engine (GCAT “11S510”). N-I second stages (N-1 R/B) are 5.4 × 1.62 m with the Mitsubishi LE-3 engine (GCAT “LE-3”; Wikipedia “N-I (rocket)”). Combined objects named “… & SL-19 R/B” use the Rokot second-stage model. Masses used in the calculations are unchanged; with published masses on, the Atlas core counts 3,500 kg and Blok I 2,410 kg (GCAT dry masses).
- Whole-Earth view (from about 4,000 km out, fully above 9,000 km), compared with DSCOVR EPIC and Himawari full-disk images: the open ocean is an even dark blue instead of showing the continental shelves (North Sea, Sunda, Patagonia) as wide light-blue bands; the sun glint on the sea is a soft grey-white patch, dimmer than clouds, instead of a saturated white spot; and with the Sun behind the viewer the edge of the atmosphere is a thin blue-white line instead of a purple ring (the orange twilight layer now shows mainly when looking towards the Sun). Close-up views are unchanged.
- Close-up deep sea is no longer streaked with Blue Marble's baked seafloor shading. Below 9000 km, open water from the NASA tiles takes its colour from a ~10 km average, so the depth tint stays and the NW-lit ridges and trenches go: no more dark blurry blotches in the Sea of Marmara or ridges in the Black Sea, and no dark slope shadows in the Bahamas' deep channels. The average fades out near tile edges, so no seams appear.
- The Great Lakes no longer show grey sea-ice patches in mid-lake in summer and early winter. NASA's AMSR2 data shows 10–30 % false ice on lakes and around small islands all year. Below 60° latitude, the value at the end of the melt season (August–September in the north, February–March in the south) is now subtracted from every month (`tools/sea-ice.mjs`; `data/sea-ice-*.png` reprocessed). Real seasonal ice, such as Hudson Bay, the Baltic and the Sea of Okhotsk, is unchanged.
- The ISS and Tiangong models match the stations as of late 2026. The ISS gains the three pressurised elements it was missing: the BEAM expandable module on Tranquility's aft port (4.01 m long, 3.23 m across; still used for storage), the bell-shaped Bishop airlock on Tranquility's port side (2.01 m across, 1.8 m), and PMA-3 with the IDA-3 docking adapter on Harmony's zenith port (Wikipedia "Bigelow Expandable Activity Module", "Bishop Airlock Module", "Pressurized mating adapter", "Assembly of the International Space Station"). Its eight iROSA roll-out arrays were already drawn; the last pair, 2A and 3B, went up in October and November 2026 (Wikipedia "Roll Out Solar Array"). On Tiangong, the Wentian and Mengtian labels were swapped: Wentian sits on the starboard port and Mengtian on the port side (Wikipedia "Tianhe core module", "Tiangong space station"); no new module had been launched by 2026. Hubble checked and unchanged (NASA "Hubble's design"). Masses used in calculations are unchanged.
- Your satellite's 3D model follows more of the design. A pressurised module (stations, labs, tourism, factories, depots, mining) now shows Hall thrusters at its aft end when electric propulsion is chosen and no engines when propulsion is none; before, it always had chemical reboost engines. Its antenna is now a dish sized from the link gain, or a horn below 12 cm, with the gain and diameter on its label. With green propellant the thruster is labelled "Green-propellant thruster" (HAN-based AF-M315E monopropellant, about 50% denser than hydrazine and less toxic; Wikipedia "Green Propellant Infusion Mission") instead of "Chemical thruster". Checked and unchanged: the solar cell area equals the array area from the power budget on every model, the body follows the mass (CubeSat U size below 25 kg), the telescope follows the aperture input, and the payload follows the mission (telescope, radar, reflector or phased array, patch antennas on CubeSats). Masses used in calculations are unchanged.
- Qianfan satellites are drawn with a 3 m body and a single 10 m solar wing instead of 2.3 m and 7.6 m, and the OneWeb body is 1.3 m tall instead of 1.1 m, matching the GCAT sizes listed by KeepTrack (Qianfan bus: 0.3 × 3 m flat box, 10 m span; OneWeb Arrow bus: 1.3 × 1 m, 5 m span). The Starlink V1.0/V1.5, V2 Mini and Direct to Cell models were checked against the SpaceX FCC data compiled by J. McDowell (V1.5: 2.8 × 1.3 m body, one 2.8 × 8.1 m wing; V2 Mini: 4.1 × 2.7 m body, two 4.1 × 12.8 m wings, 29 m span) and the Starlink Direct to Cell update (2.7 × 2.3 m phased array) and already matched. Masses used in calculations are unchanged.
- More geostationary satellites get the model of their bus, only where a bus list names them. 14 Lockheed A2100 satellites (Astra 4A, EchoStar 10, Nimiq 2, JCSAT-3A/5A/12/13/17, Arabsat-6A, Hellas-Sat 4, Vinasat-1; the smaller A2100A for Vinasat-2 and BSAT-3B/3C) use an A2100 model: 3.7 × 1.8 m base, 6 m tall, 26 m span (14.7 m for the A2100A) (Lockheed Martin LM2100 data sheet, NASA RSDO; KeepTrack bus pages; Wikipedia "A2100"). 19 Spacebus 4000 satellites (Koreasat 5A/6A/7, Nilesat 201/301, Thor 6, Eutelsat 7B/16A/21B/36B/174A/8 West B, SGDC and others) use a Spacebus 4000 model with a 2.2 × 2.0 m base and the height and span of their version: B2 5 m and 30 m, B3 3.7 m and 30 m, C3 5.1 m and 38 m, C4 5.5 m and 37 m (Wikipedia "Spacebus"; KeepTrack). Six Boeing 702 satellites use a 702MP model, 7 m tall with a 44 m span (Horizons-3e, Amos-17, JCSAT-18, Nusantara Lima), or its 702SP version, 4.6 m and 40 m (Eutelsat 115 West B, 117 West B) (KeepTrack; Wikipedia "Boeing 702"). Military satellites and buses without a source stay on the generic model. Masses used in calculations are unchanged.
- Geostationary satellites whose bus is named in a source no longer all share the generic GEO model. 44 SSL 1300 satellites (EchoStar 11–25, AsiaSat 5–9, Telstar 11N/18V/19V, Nimiq 5/6, SES-4/5, Star One C4/D1/D2, JCSAT-15/16/2B and others) use a 1300 model: 2.2 × 2.4 × 5.6 m body with north/south communications panels, about 31 m span (Maxar 1300 data sheet, NASA RSDO; KeepTrack bus figures; satellite list from Wikipedia "SSL 1300"). 23 Eurostar E3000 satellites (Astra 2E/2F/2G/3B/5B, Eutelsat 3B/9B/70B/KA-SAT, SES-6/10/11, Yahsat 1A/1B and others) use an E3000 model: 2.4 × 2.4 × 4.5 m body and four 3.915 × 2.28 m panels per wing, about 36.5 m span (Wikipedia "Eurostar (satellite bus)"; ESA "E3000 Second Generation Solar Array"; KeepTrack). Satellites whose bus no source names stay on the generic model. The Nuri (KSLV-II) third stage (4 objects) is drawn 3.5 × 2.6 m with one KRE-007 engine instead of the generic rocket body (Wikipedia "Nuri (rocket)"), and the seven OV1 propulsion modules use the Altair-2 motor model they carried (Wikipedia "Orbiting Vehicle"). Masses used in calculations are unchanged.
- Objects named "QIANFAN nn OBJECT x" (27, Qianfan satellites not yet named in the catalogue; one launch carries 18 and QIANFAN 17 OBJECT A–T are exactly 18) use the Qianfan model instead of a CubeSat. Jilin-1 video satellites Shipin 03–08 (JILIN-1 03 … 08) have their own 1.23 × 0.64 × 2.10 m model with body-mounted solar panels instead of the generic microsatellite (Wikipedia "Jilin-1"; Gunter's Space Page). Titan IV Centaur stages (11) have their own Centaur T model, 9.2 × 4.4 m with the 4.3 m hydrogen tank, the 3 m oxygen tank and two RL10 engines, instead of the 10.6 m Titan second stage (GCAT stages; Wikipedia "Centaur"). Masses used in the calculations are unchanged; with published masses on, Centaur T counts 2,775 kg (GCAT) and the Jilin-1 video satellites 230 kg (Wikipedia).
- Close-up deserts (Sahara, Arabia, Australia, the US Southwest) are no longer bright yellow or orange next to the tan Blue Marble seen from farther out: a bundled 0.25° colour correction (about 200 KB, from the Sentinel-2 cloudless and Blue Marble global mosaics, `tools/desert.mjs`) tones them down. It is fixed to the Earth, so it has no seams at tile edges; it only darkens, so green and grey land such as Türkiye and the Alps, salt flats and snow keep their colours.
- On the night side, Greenland, Svalbard and Antarctica no longer glow light grey-white: the faint night-time ground light now compresses bright surfaces such as snow and ice, while dark land and sea stay as before.
- Close-ups at the South and North Pole no longer show a dark smudge and radial streaks at the pole point: map tiles are now sampled at their true ground scale (a degree of longitude shrinks towards the poles), instead of the GPU dropping to a blurry mip level.
- At night, close-up views from orbit (about 400–800 km) no longer show the ground lit like an overcast day: the moonlight floor is now about 8 % of daylight instead of up to half, so cities stand out on a dark ground as in ISS photos. City lights are sodium orange, turning whiter only in the brightest cores, instead of one pale cream colour.
- Globe: the computed mountain shading on the whole-Earth view (above 9,000 km) is off once the sun is below the horizon. It used to shade slopes on the night side and in twilight as strongly as in daylight (about 5 % brightness), lit by a sun that had already set.
- Globe clouds: at sunset cloud tops turn orange and then dark the way the ground does (their colour used to come from the higher cloud-top sun and stayed whiter than the ground). A thick, even cloud deck is no longer dimmed by about 25 % as if it shadowed itself, so clouds are as bright against land and sea as in DSCOVR and ISS photos. Toward the horizon clouds now sit behind the same blue haze as the ground instead of fading out about 3 % inside the edge, so seen from 400 km they reach the horizon. In Satellite's view at a wide angle clouds cover the ground as in a photo (they used to be about one third transparent at ISS height); zooming in still clears them.
- Globe aurora: the oval is centred on the geomagnetic pole and shifted toward the night side by magnetic local time (about 67° magnetic latitude at midnight, 76° at noon for Kp 3), instead of moving as a whole with the season. It is mostly oxygen green with a fainter red layer at about 250 km above it, which shows as a red fringe over the green at the horizon; the purple edge is gone.
- Titan III Transtage (37 objects) has its own 4.6 × 3.1 m model with a control section, four tanks in an open frame and two AJ10-138 engines instead of the 10.6 m Titan second stage (Wikipedia "Transtage"; GCAT stages). CZ-6A (31), CZ-8/8A (18) and CZ-12 (12) upper stages have their own models instead of the 5 m CZ-5B core: CZ-6A 11.5 × 3.35 m with one YF-115 and a note on its breakups, CZ-8 12.4 m with two YF-75 at 3.0 m (CZ-8A 3.35 m), CZ-12 10 × 3.8 m with two YF-115 (Wikipedia "Long March 6A", "Long March 8", "Long March 12"; GCAT stages). Masses used in the calculations stay those of the old types; with published masses on, the Transtage counts 2,000 kg and CZ-6A 6,000 kg (GCAT).
- Globe: at about 80 km over a coast there is no longer a blurry, darker band along the shore. Sea in the Sentinel-2 close-up imagery is tinted to the Blue Marble shallow-sea blue and keeps its own waves and sediment, and changes to the NASA colour offshore only where the NASA tile shows clean sea, not the blurred land-and-sea pixels at the coastline. Dark forests in the close-up imagery lose most of their extra blue.
- Tests: the Earth-light browser test waited for "a 2048-pixel day texture", which the offline painted map also is, so on a slow machine it could measure before the Blue Marble image arrived and fail with every brightness 4–8 times too high. It now waits for the real image and the relief map.
- The most common rocket bodies now have their published sizes and look. Kosmos-3M second stage (SL-8, 286 objects): 6.0 × 2.4 m instead of 6.9 × 2.8 m, without the four unsourced side tanks, with the 11D49 engine and four exhaust steering nozzles (GCAT stages). Zenit second stage (SL-16): 11.3 × 3.9 m instead of 12.6 × 4.6 m, a large fixed RD-120 nozzle and the four-chamber RD-8 steering engine (GCAT; Wikipedia "Zenit-2"). Ariane 5 upper stage: the ESC-A with its equipment bay is 6.4 × 5.4 m instead of 9.7 × 6.3 m, with the large hydrogen tank above an open truss holding the Ariane 4 oxygen tank and the HM7B engine (Wikipedia "Ariane 5"). Tsyklon-3 third stage 2.9 m long instead of 3.6 m (GCAT "S5M"); Fregat 2.0 m instead of 3.2 m (Wikipedia "Fregat"); Vostok Block E 2.9 m instead of 4.0 m (GCAT, Wikipedia); Centaur 12.7 × 3.25 m with an RL10C-sized nozzle instead of 13.6 × 3.6 m (Wikipedia "Centaur"). Long March 2C/2D second stages have one main engine and four steering verniers instead of two equal nozzles, and CZ-2D stages are drawn longer than CZ-2C (7.8 and 10.4 m). Shenzhou is 8.8 m long with a 2.5 m return capsule (was 8.2 m). Masses used in the calculations are unchanged.
- Globe: the Moon is grey and about as bright as dark land on the Earth (its real reflectance, about 12%) instead of as bright as the Sahara. Its sunlit side shades like lunar dust (a full Moon is an evenly lit disc), earthshine on its night side follows the Earth's phase as seen from the Moon (brightest at a thin crescent) instead of a constant glow, and during a lunar eclipse it turns dark red inside the Earth's shadow.
- Globe: stars, the Milky Way and the Sun stay fixed at infinity as the camera moves (they used to shift by up to 5° when zoomed out), and they dim when the sunlit Earth or the Sun fills the view, as in a real exposure; on the night side and from far away they are as bright as before.
- Globe: close-up Sentinel-2 imagery now matches the NASA Blue Marble view it replaces (fitted on twelve regions) instead of turning suddenly orange and over-bright below about 250 km, and open sea in it keeps the NASA colour, so a curved seam no longer appears offshore. NASA tiles waiting for a sharper image are no longer brightened, so neighbouring tiles at different detail levels match.
- Sentinel-1 model: the two 10 m solar wings now lie along the flight direction like the 12 m radar antenna, and the body is tall and narrow (3.4 × 1.3 × 1.3 m), so the whole satellite is about 21 × 2.5 × 4 m as ESA gives it (ESA, Sentinel-1 facts and figures; eoPortal). The wings still turn to the Sun.
- Sentinel-2 no longer borrows the Landsat solar wing: one wing of three panels, 7.1 m² in all, on a 3.4 × 1.8 × 2.35 m body (ESA, Sentinel-2 facts and figures; eoPortal). Landsat 8/9 has its 2.4 × 2.4 × 3 m body (NASA, Landsat 8 spacecraft design).
- Soyuz model: the descent module has the same olive thermal blanket as the orbital module instead of a dark one. Iridium NEXT wings span 9.4 m (eoPortal).
- Globe: sun glint on the sea is a bright, slightly warm-white patch, sharp when the Sun is high and stretched out and orange when it is low (a wave-slope model with Fresnel reflection), instead of a soft grey blob. It appears only on open water, not on land, snow or sea ice, and is covered by clouds.
- Globe: the daily cloud image no longer leaves straight-edged artefacts. Where the satellite has no data (polar night, gaps between passes) the clouds fade out irregularly over about 1,000 km instead of ending in a stepped straight line; at the 180° meridian, where the day's image starts and ends, the clouds cross-fade instead of leaving a cloud-free strip; flat mid-grey veils that are not clouds (the satellite's own sun glint on the sea, haze, brightness jumps between passes) are removed. Thick cloud decks show the image's own brightness and some relief instead of one flat colour. The mask is worked out once per image, in small steps.
- Globe: coastlines and country borders dim to about a third on the night side, where they stood out against the dark Earth; they stay as bright as before by day, and the layer switches still turn them on and off.
- ISS model: the six main ammonia radiators now have eight panels each at the published 23.3 × 3.4 m (they had six panels and were about 19 m long), and the four photovoltaic radiators (13.6 × 3.12 m, seven panels) beside the solar-wing pairs, which were missing, are added (NASA ISS ATCS overview). TÜRKSAT 5A/5B: solar-array span from 25 m to the published 34 m.
- Globe: the day–night line on the Earth is no longer a wide grey band. Sunlight now fades with the Sun's height and turns orange-red near the horizon (on the ground and on the clouds, single image and close-up map tiles alike), and the night side stays dark instead of a grey-blue haze.
- Globe: the air at the Earth's edge is a soft blue band that fades into space instead of a thin white line; after sunset the Earth's shadow rises through it, so the upper air stays blue above the dark ground as in photos from the space station.
- “Highest rate with 3 dB margin” is limited by a typical bandwidth for the band and 4 bit/s/Hz, with a note stating the assumption; a 4 kg S-band CubeSat showed 2,348 Mbps. Scores, daily volume and the data budget are unchanged.
- Very small attitude torques and wheel momenta of CubeSats are shown in nN·m and mN·m·s instead of 0.0.
- The ISS has its real layout: Columbus on the starboard side, Kibō on the port side, Unity, Tranquility and the Cupola, a truss of about 110 m and eight roll-out arrays (iROSA). Hubble has its published 4.2 m diameter and arrays; the Tiangong module lengths and the GPS IIF size follow published figures.
- Translations: the NPV sensitivity sentence and the investment chart caption in the report were in English in the other languages; a test now fails when a used sentence is missing from any language.
- Turkish: percentages take the right suffix (“%81’i”, “%6’sı”) instead of “… kadarı”; clearer wording of design warnings and part labels.
- The imaging card says that the wait comes from a 14-day simulation of the gaps between station contacts.
- Accessibility: keyboard focus stays on the globe button you pressed; layer and part-label buttons announce on and off; the layer button, full-screen button and tour steps have spoken names; the tour is announced as a dialog.
- Phones: the Highlight list in the globe’s layer menu is no longer cut to a few letters.
- Sensitivity chart labels name both directions in the order of the numbers (for example “Capex +20% / −20%”), and the favourable value keeps its sign.
- The funding table in the reports starts with the opening cash and says that funding rounds appear only in the last column.
- Compare: after a second snapshot, “What changed?” shows the previous snapshot against the open project instead of two identical designs.
- The IRR goal suggestion starts at the project’s target return.
- Values that round to zero no longer show as “-0.0”; the mass warning shows decimals for light satellites; “1 spare adds”.
- The falling-debris verdict says the 1:10,000 limit applies to each satellite; the risk register explains why its levels can differ from the environment scores.
- Phones: sensitivity bars keep their width, round names in the cash chart no longer hide behind the dots, and the close-up view no longer hides the model under its card.
- Galileo solar wings (2 × 2 panels, 14.7 m span) and the Falcon 9 second stage (length and colour) match published figures.
- The close-up camera frames every model, from a 1U CubeSat to a 30 m module, including long wings, radar panels and the opened sail.
- Part labels match what is drawn and the Engineering step: a small gateway antenna drawn as a horn is called a horn, Isp is written as in the Engineering step (1500 s), and areas and propellant use the same rounding.
- Browser tests run at most eight browsers at once; starting all of them together overloaded the processor and made page loads time out at random.
- Close-up view: a forced model stays shown in the Model menu after leaving and returning; Dimensions turn off for each new object; Put beside hides Dimensions, brings Part names and Rotate back when removed, counts the opened sail and keeps its labels off the person figure, the zoom buttons and each other; the open sail is labelled “open”; on phones, dimension numbers stay clear of the card and bars; the close and pause buttons have spoken names.
- Progress cargo ships have their own model (cargo and refuelling modules, no windows); the Block DM nozzle has its published size; Kuiper shows one laser-link label.
- On phones, a dimension whose whole line runs under the card or bottom bar shows its number just above the bar.
- Browser tests run at a fixed simulation time tied to the bundled data (override with LEO_T), so their result no longer depends on the day they run.
- Map tiles stay within their memory cap: tiles are also trimmed while hidden and during fast time, so repeated close-ups no longer leave thousands of hidden tile meshes (on a phone up to about 235 MB of textures before, 60 tiles now).
- Translations: about 450 model part labels and names in German, French, Spanish, Portuguese and Finnish now use established spaceflight terms (for example Momentenkreisel, gyrodynes, matriz en fase, eclusa de ar), and every part label fits the phone label box; Turkish labels use the same terms as the rest of the site.
- 3D models: a sweep of every model kind fixed parts that floated apart (Starliner service module, Meteor-M deck, Fengyun-3 dish, Swift struts, Chandrayaan-3 dish, Venera air brake, Varda capsule), end caps and panels that flickered where they lay exactly on another surface (16 spacecraft, Long March 4, Dove, Apollo LM), and stated sizes that did not match the drawing (for example Kepler showed a 3.4 m span for a 2.8 m model). A test now checks every model.
- Model textures are uploaded while the globe is idle, removing a small hitch the first time a material appears.
- Part labels point at their part: thruster labels sit on a nozzle instead of inside the housing, gateway horn labels on a horn, and the telescope door, flat-panel star tracker, station reboost engines, ISS Kibō and upper-stage helium sphere labels on their parts. A test checks every label of every model.
- More part labels sit on their part: star trackers at the baffle mouth (GÖKTÜRK-1, GÖKTÜRK-2, Sentinel-6, OSIRIS-REx, Psyche), and points that were in empty space on 16 models (for example the X-37B tail, Rokot verniers, MetOp ASCAT, Molniya petals) now touch their part. The GLONASS laser reflector is no longer buried in its base plate.
- Mir: the Shuttle docking module now sits at the outer end of Kristall, where STS-74 fitted it in 1995, instead of inside the core node. OSIRIS-REx and Psyche star trackers no longer touch the high-gain dish. The labelled Rokot vernier is one you can see from the side.
- README and docs images that show 3D models were retaken with the current models (inspection, model gallery, deep space, phone, orbits, banner with 229 models).
- Long model names in the inspection Model and Put beside menus are no longer cut off; the selected name wraps over two or three lines, on phones too.
- Phone: in side by side, long craft names such as the International Space Station wrap instead of being cut off (German, Finnish, Turkish and others).
- Slow connections: when three.js arrives after the 15 s fallback, the 3D globe now replaces the fallback view properly; meanwhile the fallback says the globe is still loading, and on phones it keeps updating until the globe actually starts.
- Compare step: saved designs with the same name are told apart by altitude, save time or list number in the pickers and table headers. Saved names are unchanged.

## 4.0.0 (December 2026)

Scores can differ from version 3.0.0 in one case: when a design does not work physically. Without tracking data, the risk resilience score can also move by up to about 1 point, because the built-in sample of objects now follows the lower Starlink shells. The published paper describes version 3.0.0; [Changes since the paper](docs/TECHNICAL.md#changes-since-the-paper) lists every difference. Everything else below is off until you turn it on, so other projects and shared links give the same numbers as before.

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
- What a late launch does to the funding need and to the month the money runs out, for 6, 12 and 24 months
- What founders and each investor get at different exit values, with an optional 1× preference for investors

**Engineering and imaging**
- Crossing time of Sun-synchronous orbits, with its effect on eclipse, power, heat and imaging
- Command link from the ground to the satellite
- Data produced, downlink capacity and storage
- Radiation dose behind aluminium shielding up to 1,000 km
- Ground station antennas shared by the whole fleet: usable contact time, daily downlink and antennas needed
- Time and propellant to fill all orbital planes from one launch
- Size of a drag sail, when there is no active de-orbit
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
- Highlight on the globe: Starlink, OneWeb, Kuiper, Qianfan and Guowang, navigation or Turkish satellites, or everything within 25 km of your altitude (☰ menu)
- Choose the date and time of the globe by clicking its clock
- A page for addresses that do not exist, these notes and a feedback form
- A search for every setting and result card in the nine steps: the magnifier at the top or Ctrl+K
- In the Compare step, a list of the inputs that differ between two designs and what they do to the results
- Saved designs can be named; a repeated name gets a number
- On the first visit the welcome screen offers your browser’s language with one button

### Fixed

- A browser too old to open a share link now says so instead of calling the link broken.
- In the Excel file, the customer acquisition column says it is already included in the operating cost.
- With tax or a loan, the caption of the report's yearly revenue and cost chart says that net cash is after tax and loan payments.
- Chart text is at least 9 px on phones and on wide screens. Charts are drawn for the width of their box and again when you turn the phone.
- On narrow screens the risk matrix labels use two lines and chart legends wrap; Finnish scenario names in the cascade charts are no longer cut off.
- On phones, messages appear above the Globe button, use the width of the screen and keep clear of the notch and home bar.
- The message shown when JavaScript is off is also in Turkish.
- In Safari, **Copy link** copies the link, and the report preview is no longer stopped as a pop-up.
- In Firefox, recording the collision video works.
- On iPhones, tapping the language, video format and globe menus no longer zooms the page, and downloads still work if you confirm them late.
- With a loan, the yearly cash tables on the site, in the reports and in the CSV show the loan received, so each row adds up to its net. The Excel file has live Investment and Loan received columns at the end.
- The average wait until data reaches the ground now comes from the simulated gaps between contacts. It assumed evenly spaced passes and was too short: 48 minutes instead of about 2 hours for the default project. Scores do not change.
- The search for the best designs counted the effect of the number of satellites twice when "costs follow the number of satellites" was on, so the list did not match the design you got after applying it.
- The schedule now uses the same time to leave orbit as the Sustainability step when the solar forecast is month by month.
- Search and goal results are cleared when the solar activity, launch date or tracking data changes.
- With "costs follow the number of satellites" on, applying the launch estimate made from mass wrote the wrong cost.
- The launch estimate no longer rounds to zero for very small satellites.
- With the market calculation on, a goal suggestion gave slightly different numbers after you applied it.
- The market card's break-even share, margin and revenue per customer now use the revenue that enters the cash flow when altitude or the number of satellites changes it.
- The market section of the reports said the acquisition cost was left out of the cash flow even when it was included.
- The investment chart in the reports now includes the spare satellites.
- The cash table in the reports showed each balance one month too late and could leave out the last months.
- Expected losses in the risk register now follow the altitude and satellite count options, and include spares in a launch failure.
- The text report now gives every amount in USD, as the site says. Some sections used the selected currency.
- The replacement cost under the analysis horizon is shown in the selected currency.
- "Fill with typical values" now also resets the altitude your costs refer to.
- The Excel file shows no IRR when a loan covers the whole investment, like the site.
- With a chosen crossing time, the power section of the report used the longest eclipse of any orbit, not the one at that time. Its chart broke when the satellite never enters shadow, and charge cycles were counted anyway. The longest eclipse is now the same number everywhere.
- The pass list and the disaster scenario are recomputed when the crossing time changes.
- **Load JSON**, **Add from JSON** and the tracking data file button can be used from the keyboard.
- Items reached with Tab, the tour and **Globe** no longer end up under the score bar.
- After the tour, the step bar on phones shows the open step again. Tab stays inside the tour while it is open.
- The previous and next step buttons move the keyboard focus to the new step, and on phones the step is shown at once instead of the page header.
- Changing the language in the welcome screen no longer loses the keyboard focus.
- Box outlines and switches that are off, highlighted buttons and the message in the globe area have enough contrast.
- On touch screens sliders and small buttons are taller, and iPhones no longer zoom in when you tap a box.
- Page scrolling follows the system’s reduced motion setting.
- The page description for search engines and link previews follows the language, and a slider at 1 shows “1 yr”.
- The Earth no longer turns black after the graphics card resets, for example when a computer wakes up.
- The satellite's view closes if the satellite is missing from refreshed data. Before, it silently moved to another satellite.
- The timeline no longer opens by itself after you leave a presentation while its data is loading.
- **Download the video** now says why it cannot start when the 3D view is not available, and the message no longer blames the connection when WebGL is off.
- Tracking data loads even if the browser never answers a request to open its database.
- After a first visit in German, French, Spanish, Portuguese or Finnish, the site now opens offline in that language.
- An update that is cut off halfway no longer stops the site from opening offline.
- In full screen, the space bar presses the button that has the focus instead of always pausing.

### Faster

- On phones the form can be used about 2.5 seconds sooner on a slow connection: the large Earth photo is no longer downloaded at start-up on narrow screens.
- Typing in the Engineering step takes about 32 ms per change instead of 211, and in the Risk step about 60 instead of 91. The pass, imaging and disaster cards are refreshed when you stop typing.
- Only the open step is drawn, so typing is quicker.
- On phones the 3D globe starts after the page is ready.

### Checked and left as it was

- The breakup model still keeps too many fragments of Cosmos 1408 and too few of Fengyun-1C in orbit. A denser atmosphere would fix the first one, but it would disagree with the measured descent of rocket bodies. The comparison is in the [technical notes](docs/TECHNICAL.md#how-close-is-the-model).

## 3.0.0 (December 2026)

First release with a DOI: [10.5281/zenodo.25447275](https://doi.org/10.5281/zenodo.25447275). This is the version described in the [paper](https://doi.org/10.5281/zenodo.25448375).
