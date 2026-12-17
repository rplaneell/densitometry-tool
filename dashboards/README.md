# Gel densitometry dashboard: customizable version

`proteinquant_customizable.html` is the original page with a design layer added on top. The page's own scripts are byte identical to the original (checked on every build), its visible text and chart markup are unchanged, and nothing scientific is recalculated. `proteinquant_ORIGINAL_untouched.html` is the file exactly as received.

## What was added
- **One palette** (sapphire, ocean blue, neon jade, with amber reserved for samples and warnings). Every legacy colour in the page's stylesheet and drawn charts is mapped to colour tokens, so a theme change recolours everything.
- **Calm by default** (the page's own calm mode), compact intro, left step menu on wide screens, wider content, J and K keys to move between sections, `?` for help, `C` for Customize.
- **Interactive explorer** under the results (step 4), built with Apache ECharts 5.5.1 inlined unmodified (licence in `third_party/`). Read only: it reads `window.__state` and the page's own results table. Hover shows the page's own formatted numbers, wheel or drag zooms, standard curve view included.
- **Customize panel** (button in the top bar): colour theme (sapphire and jade, ocean and coral, slate and teal, graphite for print, colour blind safe), accent colour, text size, spacing, heading font, corner shape, contrast, step menu position, intro size, motion, and plot options (bars or dots, value labels, grid, mark size, label size, 95 % range, sort, log axis, palette). Export, import and reset settings. Nothing is stored in the browser unless "Remember on this device" is ticked.

Tested on the page's built in simulated gels: every plotted value, range, control point and the fitted curve equals the page's numbers exactly, after every setting change.

`layer_sources/` holds the injected sources and `build.py`, which assembles the page from the original file.

## Visual direction (current default theme: Hydrophobic glass)
Inspired by two reference images of water shaped glass molecules and a glass sphere in a sphere. Deep steel blue scene, content on frosted glass slabs, the gel inside a glass sphere, fine water droplets, one ice cyan accent, sharp and scaled for 4K. Full notes in `../docs/DESIGN_DIRECTION_HYDROPHOBIC_GLASS.md`. The earlier sapphire and jade, ocean, slate, graphite and colour blind safe themes remain in the Customize panel.

## Step 6, Compare (`proteinquant_compare.html`)
Your current protein quant page with one new section at the end, "06 Compare". It only reads results the page already calculated, so it never changes a lane, a curve or a number. When the same CSVs were loaded into the page with and without this section, every concentration, 95 % range and pair verdict came out the same.

- **Samples you choose:** tick samples from one gel or several to get a dot plot with 95 % ranges and a table of the pairs you picked. The verdicts are the same ones Step 5 gives.
- **Same sample, different dilutions:** tick a sample name to pick its lanes on every gel, or tick single lanes by hand. A plot of mg/L against µL of original sample shows whether the readings are linear. On one gel this uses the page's own Step 4 dilution rule, and gives the same verdicts. Across gels, the allowed spread uses the total scatter of those gels, the same scatter Step 5 uses for samples on different gels. This cross gel version is an extension of the page's rules and still needs a statistical check.
- **Standard curves side by side:** overlay the recta patró in use, saved control gels and each sample gel's curve, with their control bands. Tables compare A, b and the working range, show how two curves would read the same band (a reading aid, not a statistical test), and compare control bands against a reference curve you choose.

**Averaging by name and dilution.** In this file, the averaging switches in Step 4 and Step 5 treat lanes as the same sample only when they have the same name AND the same dilution (an empty dilution counts as 1:1). "Sample 1" at 1:5 and "Sample 1" at 1:10 are no longer averaged together; the dilution check is where they belong. An averaged entry is named with its dilution, for example "Old 1:1 (1:5) (n=2)". Nothing else changes: with averaging off every number is the same as before.

CSV and SVG downloads, English and Catalan, works on a phone screen, hidden when printing. To rebuild it from a newer page, run `python3 layer_sources/patch_average_by_dilution.py your_page.html step1.html`, then `python3 layer_sources/build_compare.py step1.html proteinquant_compare.html`. The sources are `layer_sources/compare.js` and `compare.css`.
