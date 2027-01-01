# Geografie

[Open Geografie on your phone](https://psticea.github.io/geografie/)

A Romanian-language atlas for practising place names on an unlabelled map. Open directly in **Explorează**, or select **Quiz** for 5, 10 or 20 questions. No account, online services, build step or runtime dependencies.

## Run locally

Use Node.js 22+ and npm. From this directory in Windows PowerShell:

```powershell
npm.cmd start
```

Open **http://127.0.0.1:3000**. Stop with Ctrl+C. For independent local sessions run `$env:PORT=0; node .\server.js` and use the unique loopback URL printed by that process. The server serves only `public`. The application can also be hosted as static files. A copied link needs an origin reachable by the recipient; a loopback URL only works where the app is running locally. Clipboard access needs HTTPS or localhost; otherwise a selectable link appears.

Portrait Explore opens at regional scale. Tap a dot, city label, river or region, then follow a nearby suggestion, or open **Index**. The ring marks the selected city and the blue line follows its river. The outline in **Harta întreagă** tracks the visible area in Explore and short map searches. Pan away from a city and **Revino la…** replaces its nearby suggestions. In **Straturi**, switching off **Râuri** with **Orașe** on stops direct river selection but keeps all 57 courses as landmarks. Turn both off for relief alone.

Zoom continuously with two fingers or the wheel, or use +/− for country, region and local detail. In short portrait quizzes the opening view may crop the east and west. Drag sideways, use the arrows or tap **Harta întreagă** to see the whole country. The exam starts with all 20 markers and keeps your view between questions, bringing a marker into view only when you must name it. Keyboard: Tab to the map, use arrow keys to move the dashed locator, Enter to select. In an exam the arrows visit the current category in printed marker order, not question order.

**Quiz → Începe testul** starts five mixed questions by default. Find a place, choose its name, or alternate. Questions are drawn before play, not adapted to your score. After answering, look for a town from the clue marked by a dark label and dashed pointer on the short-quiz map. Mixed results show a score by topic. Revisit mistakes or, after a perfect score, browse the places you recognised. **Test nou, la întâmplare** draws a new quiz with the same settings; **Repetă testul** repeats the original.

An ambiguous touch between crowded symbols magnifies the cluster without recording a guess. A clear tap answers immediately. A correct tap on a river or relief unit keeps that part of the map in view. After a mistake, the view adjusts if needed to show the correction and the wrong tap together. A leader separates close symbols. Use **Următoarea** or **Vezi rezultatul** to advance. Find help and optional sound under **Meniu**. Use **Copiază linkul** there during a quiz or directly on the result screen to share a fresh attempt.

In **Ce râu este?**, follow the thick track with a dashed white centre. Map searches never show that track. After a relief answer, blue strokes trace the rivers in the clue. Comparison labels stay outside the highlighted area, including in review; if space runs out, read the clue below the map.

Quiz uses the 149 names on the subject maps: 77 settlements, 38 waterways (including Șieu on the city sheet) and 34 relief units. Explore adds 19 schematic local streams for remembering town locations. They never compete with quiz answers.

## Verify

```powershell
npm.cmd ci
npm.cmd test
npm.cmd run test:browser
```

The browser checks launch and close their own server on a free port. They use installed Edge on Windows. For concurrent readers sharing a checkout, install once before testing and run `npm.cmd run test:browser -- --reporter=dot --output="test-results\reader-$PID"` from separate PowerShell processes. For Chrome set `$env:BROWSER_CHANNEL='chrome'`; on other platforms use `npm` instead of `npm.cmd` and install Playwright Chromium with `npx playwright install chromium` before the browser checks.

- `tests/atlas.test.js`: reference inventory, city–river joins, anchors, boundaries and branches.
- `tests/reference.test.js`: independent reference-sheet controls, 77 dot centres, 41 close pairs, 310 channel samples, 111 interior, 106 border and 68 opposite-side probes. See the [verification thresholds](docs/project/04-requirements.md).
- `tests/quiz.test.js`: 200 exam seeds, 32 seeds per short length and subject filter, answer independence, clue coverage, marker placement, scoring, replay and link contents.
- `npm.cmd run test:browser -- --grep "map-first|two taps"`: 393 × 852 touch checks for visible land height, navigation and close cities, both kinds of finish and one-tap fresh rounds.
- `npm.cmd run test:browser -- --grep "discovery stays|portrait searches|river forks"`: 77 city panels across eight phone sizes, stable larger searches, reference-town labels and ambiguous confluences.
- `npm.cmd run test:browser -- --grep "all 34 relief|river naming|landscape toolbar"`: both directions and recaps, whole-area caption clearance, comparative waterways, contrasting river targets and six landscape sizes.
- `tests/phone.spec.js`: touch all features, compare full highlights, isolate layers, pinch, rotate, answer both ways, finish sessions, review errors and open a copied round in a separate browser context. Also checks phone outline width, paired labels, keyboard focus, text enlargement and repeated taps during feedback. At 320×568, relief seeds 2, 30 and 59 check that the full correction fits without moving the map; exam seeds 5 and 8 check wrapped answer choices.
- Focused checks: `npm.cmd run test:browser -- --grep "keyboard focus|double-tapping|second Next|double-clicking|arrow keys|57 courses|short portrait|western wrong|exam retains|help and clipboard"`. The text test verifies a 32 px root before using Enter on the last choice in all five seed 6 relief questions. The review tests tap **Înainte** twice at the same coordinates 200 ms apart across city-to-river transitions in exams 7, 3 and 32. Other checks repeat **Următoarea** on phones and double-click **Vezi rezultatul** after a perfect desktop quiz.
- Additional regressions: `npm.cmd run test:browser -- --grep "repeated start|southern exam|off-anchor|local-stream disclosure"`. These cover repeated start and retry input, full exam badge and numeral bounds on opening and reset, zoomed correct taps away from a river or region's default anchor, and the local-stream note on a 320×568 phone.
- Reproduce an exam: <http://127.0.0.1:3000/?seed=32&n=20&topic=all&mode=both>. A link identifies the seed and session settings, not progress. Replay assumes the same atlas and generator version.

For five independent cold-start checks:

```powershell
foreach ($run in 1..5) {
  npm.cmd run test:browser -- --reporter=dot
  if ($LASTEXITCODE -ne 0) { throw "Browser run $run failed" }
}
```

### Reproduce the map comparison

```powershell
node .\tests\audit.js
# Optional: if you have the five original, unrenamed JPEGs:
node .\tests\audit.js .\resources
```

The first command prints source-frame residuals and individual outliers above 8 px. The second also writes five local, ignored proof images to `.checks\reference-*.png`. Substitute your source folder for `.\resources`. Red circles and green courses overlay sheets 1–2, red outlines overlay sheets 3–4, and purple outlines and watercourses overlay the physical map. Compare the **strokes**, not the printed text positions. The image directory is not served or required at runtime.

With the originals, the audit also measures how much of each connected paper region on sheet 4 falls in the corresponding atlas polygon. This complements the opposite-side tests: a larger-than-correct polygon would not fail a paper-coverage check by itself. For a direct check of the disputed southern extents use `?seed=64&n=5&topic=area&mode=map` (Getic plateau) and `?seed=66&n=5&topic=area&mode=map` (Banat mountains).

## Sources and scope

See [the original description](docs/project/01-description.md) and [requirements and verification](docs/project/04-requirements.md). The five supplied JPEGs are review references, not web assets. `public/atlas.js` contains city points, river lines and explicit associations. `public/relief.js` builds adjacent polygons from shared edges. The vector map is a school-scale interpretation, not a survey or navigation product. No photographic source or external tile is fetched. `public/quiz.js` is the deterministic rules module; `public/map.js` renders the SVG and handles hit testing; `public/app.js` connects the UI.