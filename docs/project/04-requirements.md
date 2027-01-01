# Requirements

## AC1: Explore and understand Romania

| ID | Requirement | Added | State | Completed |
|---|---|---|---|---|
| R1.1 | In Explore, selecting any city, river or relief area displays its Romanian name. | 2027-01-01 | verified | 2027-01-01 |
| R1.2 | Selecting a riverside city in Explore names its river. For example, selecting Arad displays Mureș. Extra emphasis on that river is optional. | 2027-01-01 | verified | 2027-01-01 |
| R1.3 | Selecting a river in Explore highlights its course on the map. | 2027-01-01 | verified | 2027-01-01 |
| R1.4 | Selecting a relief unit or subunit in Explore highlights its full extent on the map. | 2027-01-01 | verified at school-map scale | 2027-01-01 |
| R1.5 | All and only the distinct subject-sheet features are eligible as quiz targets, choices and accepted map answers. Extra local waterways may be named in Explore and city feedback. Before a city answer they remain unlabelled, non-interactive landmarks. | 2027-01-01 | verified | 2027-01-01 |
| R1.6 | Students can study cities, rivers and relief independently or together. With Orașe on, switching Râuri off turns off direct river selection but keeps the river lines visible as landmarks. With both off, students can study relief alone. | 2027-01-01 | verified | 2027-01-01 |
| R1.7 | Compare every placement, course, city association and boundary with the subject sheets and physical map; resolve discrepancies at school-map scale. | 2027-01-01 | verified for subject-sheet inventory | 2027-01-01 |
| R1.8 | Whenever any city marker is visible, draw the full mapped river network beneath the markers from the first frame. Keep all courses in the viewport legible and aligned with the cities through selection, zoom, pan and reset. Use geographically sourced courses, not decorative lines or connections inferred from the nearest city. | 2027-01-01 | verified at school-map scale | 2027-01-01 |
| R1.9 | Keep the same network in city quiz setup, both question directions, the numbered exam, feedback, results and mistake review wherever cities appear. Before a city answer, leave the rivers unlabelled and do not single out the target’s river. Background lines must not intercept city answers. | 2027-01-01 | verified | 2027-01-01 |
| R1.10 | Show what to touch on opening. From a city, show its associated water and provide a nearby destination without entering settings. Explain in Straturi and on the map screen why all 57 rivers remain landmarks when only direct river selection is off. | 2027-01-01 | browser checks passed; first-use review pending | |

**Verification.** `tests/atlas.test.js` compares quiz eligibility to the transcribed subject sheets (37 river names on 1, Șieu and 77 settlements on 2, 34 relief labels on 4). `tests/quiz.test.js` checks all 149 in generated practice. `tests/phone.spec.js` taps each of the 168 Explore features on a single-layer map and compares the selected line or polygon with its entire visible geometry. With combined layers, select Arad–Mureș, Iași–Bahlui, București–Dâmbovița and Timișoara–Bega. Compare Lugoj–Timiș, the two Târnave, Mediaș/Dumbrăveni, Brăila/Galați, and Chilia/Sulina/Sfântu Gheorghe.

**City map verification (R1.6, R1.8–R1.9).** Turn off Râuri and Relief, then enable Orașe. Compare the visible network with the river reference at full extent, not just near a selected city. Select Arad and confirm that the Mureș, Olt, Siret and Danube branches all remain visible. Zoom, pan and reset, then toggle Râuri while keeping Orașe on. Repeat the visual check in a city-only quiz in both directions and in a 20-question exam, before answering, after a mistake and during review. A city-only question must still accept a tap on a riverside city without revealing the answer in advance.

**Reference decisions.** The supplied `WhatsApp Image 2026-12-31 at 09.34.40` JPEGs have different scales and projections. Sheet (1) sets the local plotting frame. Sheet (2) supplies towns; (4) supplies named relief divisions, taking precedence over extra internal lines in (1). The unnumbered physical map informs elevation bands, the Carpathian arc and drainage. Sheet (3) supplies the marker grammar and an independent check on shaded areas, not a fixed list of questions. The 72 linked towns have explicit associations, never a name guessed from the closest line. Of 57 waterways, 38 are named on the subject maps; the other 19, including Bahlui, are schematic local landmarks. They never appear in river questions or intercept a quiz tap.

**Geographic audit.** Run `node .\tests\audit.js` for residuals or pass the original JPEG directory to render the five overlays described in README. `tests/reference.js` stores observations in JPEG pixels, not generated from app data. `tests/register.js` fits independent horizontal and vertical scales and translations from corresponding border turns for each sheet. No quiz anchors, towns or interior probes enter the fit. These are school-map tolerances in sheet (1) pixels, not survey accuracy. At the full 320 px layout, 15 sheet pixels occupy about four screen pixels.

| Independent check | Pass condition | Measured on this build |
|---|---|---|
| 77 town centres on (2) | All within 15 px after registration | Median 5.0, max 13.5 px |
| 41 pairs within 65 px on registered (2) | Preserve axis order for offsets over 5 px and distance ratio 0.70–1.32 | All 41 pass |
| 300 channel samples across all 37 names on (1), including parallel arms | Distance to the matching line ≤8 px | Median 0.8, max 7.3 px |
| Șieu, named on (2) | 10 registered points within 15 px | Median 4.3, max 6.5 px |
| All 34 units on (4) | 111 interior probes, 106 border probes within 15 px, and one inside/outside pair per unit | All interiors and 68/68 flank probes pass; border median 1.5, max 13.2 px |
| 56 joins with sheet (1) rivers | Compare the original dot with the sampled river before snapping: ≤24 px; use the city sheet's own water stroke where the Buzău editions diverge | Cross-sheet median 6.4, max 30.1 px. Same-sheet check below. |

**Targeted checks.** Follow the western Danube channel past Brăila, then the Siret mouth, Galați and Prut mouth before the delta forks. Compare the distinct upper Moldova and Suceava courses. Check Făurei east and slightly south of Buzău on its right bank ([geographic reference](https://romaniadategeografice.net/unitati-admin-teritoriale/orase/orase-f/faurei/)). Check Petroșani in the upper Jiu valley, the two Târnave and the separation between Miercurea Ciuc and Sfântu Gheorghe. On (4), Caracal lies in the Oltenia plain west of the Olt. The unlabelled strip east of exam region 15 contains Bistrița, not part of Câmpia Transilvaniei; Podișul Târnavelor does not extend into Banat. Compare region 16 with the northern edge of Câmpia Crișurilor.

**Făurei discrepancy.** The registered town centre and the (1) river sample are 30.1 px apart, so this reach cannot be resolved from the two scales alone. The independent (2) measurement uses the original blue course next to the hollow Făurei dot at (1183,758), not the road or rail line. The centre is 8.5 **sheet 2** pixels from the blue stroke (Buzău: 0.0), under the 10 px symbol tolerance. The geographic reference above places Făurei on the right bank. The atlas keeps Făurei east and slightly south of Buzău. The raw discrepancy remains visible in the audit.

**Relief extent.** All 34 regions were retraced from enlarged quadrants of (4) with shared edges. Endpoints meet the (1) frame; the Craiova contact follows the physical and exam maps. Verify the Podișul Getic spur at sheet (4) points (430,424) and (455,447), and the southern Munții Banatului extent at atlas (200,585), (215,590), (235,610). The former false seam at sheet (4) (152,427) is an interior probe, not a border. Both banks of the narrow Banat hills strip form one polygon around Poiana Ruscă. The Buzău–Siret plain stops below the Moldavian Subcarpathians and the coastal lagoon is outside the delta.

**Full-sheet check.** With the original JPEGs the audit flood-fills four-connected light paper pixels on (4) before drawing any paths. It uses source interior probes to identify components over 200 pixels, rejecting the background and shared assignments. Of 251,350 such pixels, 243,557 (96.9%) land inside their corresponding polygons. Podișul Getic: 99.1%; Munții Banatului: 94.8%; Dealurile Banatului: 99.5%. The lowest coverage, Câmpia Olteniei (85.1%), reflects the offset southern outline where the (1) contour and Danube floodplain differ from (4). The metric measures coverage, not precision: the paired exclusion probes test overreach. Survey-level correspondence and the full courses of supplementary, unlabelled streams are outside this school-map check.

Historical labels use modern Romanian: Gheorghe Gheorghiu-Dej → Onești, Sînnicolau Mare → Sânnicolau Mare, Tîrgu → Târgu, Rîmnicu Vîlcea → Râmnicu Vâlcea, Cîmpulung → Câmpulung, Sfîntu → Sfântu, Bîrlad → Bârlad, Tîrnava → Târnava. The app expands abbreviations, uses Romanian rather than English river names, and keeps alternative names such as Câmpia Moldovei (Câmpia Jijiei) together. Repeated labels on a single river count once. Baziaș is retained as a mapped settlement.

## AC2: Practise in both directions

| ID | Requirement | Added | State | Completed |
|---|---|---|---|---|
| R2.1 | Given a name, accept one tap on a city dot, river course or relief polygon without displaying geographical names on the map. | 2027-01-01 | verified | 2027-01-01 |
| R2.2 | Given a marked feature, offer four distinct Romanian names of that type, exactly one correct. | 2027-01-01 | verified | 2027-01-01 |
| R2.3 | Show success or mistake, correct name and location immediately. Keep the result and score fixed until the student advances. | 2027-01-01 | verified | 2027-01-01 |
| R2.4 | In short river naming questions, distinguish the marked course by strong contrast, thickness and a dashed centre, retaining a ring at its anchor. Never mark a course before a river search answer or change the exam arrow grammar. | 2027-01-01 | browser examples verified; independent review pending | |

**River marking.** At 393 × 852 use `?seed=9&topic=river&mode=name` for Trotuș, then seeds 1 (Bega), 22 (Suceava) and 19 (Timiș). The 6.5 px target stroke contrasts 7.36:1 with its white casing and dashed centre. Other courses are 2.4 px. Compare `?seed=7&topic=river&mode=map`: no selected course, locator, reference town or caption is allowed until the student responds.

**Verification.** For each of Orașe, Râuri and Relief, play both **Găsesc locul pe hartă** (map) and **Aleg numele din listă** (name). Give one right and one wrong response, then tap again without advancing; compare feedback, highlighted shape and score. `phone.spec.js` exercises all six combinations; `quiz.test.js` checks duplicate attempts and the explicit advance step.

## AC3: Choose a practice session

| ID | Requirement | Added | State | Completed |
|---|---|---|---|---|
| R3.1 | Offer 5, 10 and 20 questions, show current question and completed count, and finish only after the last answer and advance. | 2027-01-01 | verified | 2027-01-01 |
| R3.2 | Use one exam map throughout the round: 1–6 city dots, 7–12 river arrows, 13–20 shaded areas. Keep marker numbering separate from question order. | 2027-01-01 | verified | 2027-01-01 |
| R3.3 | Show the final correct count and every mistake with both names and a map. A perfect attempt has no mistakes to review. | 2027-01-01 | verified | 2027-01-01 |
| R3.4 | Default to mixed subjects. Select randomly for every new round, including within optional short-round topic filters. Maintain the exam distribution. Never adapt questions or difficulty to mistakes, scores or ability; no escalation, streaks, rewards or timers. | 2027-01-01 | verified across seeds | 2027-01-01 |

**Randomness.** `tests/quiz.test.js` compares all-right and all-wrong routes with link replay for 32 seeds per short length and topic, checking identical targets, directions and choices within a seed, different target sequences across seeds and the selected topic pool. The 200-seed exam check covers 6/6/8, marker spacing, scoring and variation. Fresh sampling is not a promise that individual places never recur.

**Verification.** Play `?seed=32&n=20&mode=both`, check the 20 markers against example (3), miss every third question and verify 14/20 and six map reviews. Repeat with 10 questions (7/10) and a perfect short round (5/5). Browser checks walk every mistake and compare the recorded wrong name and the correct target.

**Keyboard order.** In `?seed=32&n=20&mode=map`, Tab to the map and press ArrowRight once for the first question in each category, twice for its second, and so on. Press Enter to submit and again to advance. This visits every printed marker exactly once, 1–20. For this seed the sequence scores 0/20, not 20/20: keyboard traversal and the SVG reading order no longer follow the answer key.

**Badge bounds.** At 320×568 open `?seed=504&n=20&mode=both`. Check the complete Turnu Măgurele badge 2 and its numeral against the lower edge, then zoom and reset. Repeat with seeds 108 and 601. The tests include crowded placements such as seed 841. Fixed area badges stay on their anchors; when the normal offset cannot fit, a longer pointer connects the number to its dot or river.

## AC4: Replay and share quizzes

| ID | Requirement | Added | State | Completed |
|---|---|---|---|---|
| R4.1 | Replaying or copying a link preserves the question sequence, direction, marker assignment and choice order for the same app version. | 2027-01-01 | verified | 2027-01-01 |
| R4.2 | Start a new attempt at question one with zero score. A link contains only seed, length, topic and response mode. | 2027-01-01 | verified | 2027-01-01 |

**Verification.** Use Copiază linkul at the end, open the clipboard URL in a fresh browser context and compare each prompt and choice in order. Inspect the query and fragment for prior answers and results. The replay and clipboard tests cover generation, isolation and removal of unrelated URL fields.

## AC5: Mobile usability

| ID | Requirement | Added | State | Completed |
|---|---|---|---|---|
| R5.1 | Open directly in Explore with Quiz in primary navigation. Keep sound and help in Meniu. | 2027-01-01 | verified | 2027-01-01 |
| R5.2 | Support zoom, drag, reset and nearby selection, plus an alphabetical Explore index. Never require typing, confirmation or a timer to answer. | 2027-01-01 | verified | 2027-01-01 |
| R5.3 | Distinguish points, strokes and bounded areas. Mark selections with rings, thick outlines or hatching and distinguish feedback by text and symbols. | 2027-01-01 | verified | 2027-01-01 |
| R5.4 | Check small and large phones (320 × 568 to 430 × 932), rotation, desktop, keyboard and 200% text. Keep 44 × 44 CSS px controls, legible names, visible focus and no horizontal page scrolling. Require R6.8 contrast, with zoom and proximity targeting for map geometry. | 2027-01-01 | browser and sampled contrast checks; physical devices and screen reader pending | |
| R5.5 | At default text size keep the Explore tools on one row and discovery actions above the fold on opening and across all 77 cities. Exercise 360 × 640, 360 × 780, 375 × 667, 375 × 812, 384 × 832 and 393 × 852, including Hunedoara, Dej, Orșova and Pitești. Reflow rather than clipping enlarged text. | 2027-01-01 | verified in browser | 2027-01-01 |

**Verification.** In the phone checks, inspect home, menu, zoom controls, longest choices, progress and feedback at 320, 375 and 430 CSS pixels. Pinch around Mediaș and Dumbrăveni, tap off centre, restore the full map, select a branch from Index and rotate. Compare an incorrect × with a correct ✓ without relying on colour.

`npm.cmd run test:browser -- --grep "crowded map"` exercises 320×568, 375×667 and 430×932. In `?seed=33&n=5&topic=city&mode=map` touch 3 px left and 1 px above Brăila. A genuinely ambiguous tap magnifies without giving the answer or recording a guess. Seed 0 checks the Mediaș/Dumbrăveni midpoint and separated error symbols. Select Dej at regional scale, then select Brațul Sfântu Gheorghe in Index, reset and zoom twice. The active marker and label must remain inside the frame. In `?seed=59&n=5&topic=area&mode=name`, choose the wrong long name; both names and the entire next button must be reachable without scrolling the feedback.

`npm.cmd run test:browser -- --grep "border and|exam review"` exercises relief seeds 64 and 66, narrow units, Prahova without Dâmbu as a distractor, long-label fallback to the panel and Făurei vs marker 5 in exam seed 8. The pure tests also probe all 34 units at eight 5 px offsets across three widths. Of 816 samples, 812 select directly and 4 magnify without scoring. No incorrect area is submitted. Browser measurements wait for visible, non-empty SVG geometry after initial layout.

## AC6: Study with a clear, modern map

**Visual direction.** Borrow the clear hierarchy, confident sans-serif type, light surfaces and disciplined spacing of the supplied Cal.com reference. Keep Geografie’s own identity: the distinctive detail is how a city connects to its river. Do not reproduce Cal.com branding, marketing layouts or components. A different font and rounder corners alone do not satisfy AC6.

| ID | Requirement | Added | State | Completed |
|---|---|---|---|---|
| R6.1 | Portrait Explore opens at regional scale. At 393 × 852, at least 60% of the screen height must show unobstructed interactive geography on opening and when inspecting a city. Do not count blank padding or controls. Compare screenshots and measurements. Keep the place and river visible together without scrolling, put layers behind Straturi and avoid repeated headings. One tap restores the full country at ≥90% of phone width. | 2027-01-01 | browser geometry verified; independent visual review pending | |
| R6.2 | Use a contemporary sans-serif with distinct roles for the question or place name, supporting text and controls. At default phone size, use at least 18 CSS px for the question and selected name, 16 px for instructions and answers, and 14 px for controls and secondary text. Use size and spacing before adding bold weight. Romanian ă, â, î, ș and ț must render clearly, including capitals. | 2027-01-01 | verified | 2027-01-01 |
| R6.3 | Use a white or near-white interface with dark text. Reserve strong colour for geographic meaning, selection and feedback. The selected city stands out against a legible river network. Terrain, grid lines and boundaries recede without disappearing. Keep labels clear of correct points, river strokes and the whole highlighted relief footprint in feedback and recap. Omit a comparison label rather than cover the target. | 2027-01-01 | browser geometry checked; independent visual review pending | |
| R6.4 | Group related controls through alignment and spacing. Use consistent outer margins, smaller gaps within groups than between groups, and no nested frames around the map, toolbar or answer panel. Treat zoom controls as one tool group. Avoid a separate outlined tile for every action. | 2027-01-01 | implemented, visual review pending | |
| R6.5 | Make the single active mode (Explorează or Quiz) visually distinct from independently switchable layers. Use the map’s own point, line and area symbols for Orașe, Râuri and Relief. An off layer still looks available, not crossed out or disabled. Keep touch areas at least 44 × 44 CSS px even when the icons are smaller. | 2027-01-01 | implemented, visual review pending | |
| R6.6 | Give each step one clear priority: start the configured quiz, answer on the map or choose a name, advance after feedback, then review mistakes or retry. Use at most one high-emphasis action button per view. Before answering, give all choices equal weight and keep progress, score and sharing secondary. | 2027-01-01 | implemented, visual review pending | |
| R6.7 | Keep the map frame the same size and in the same place when feedback appears. Adjust the view inside it only as specified in R7.6. At default text size, show the outcome, correct name, highlighted location and next action together without a covering dialog or forced scroll. Long names wrap without clipping, shrinking or moving a different action under the tapping finger. Any motion respects reduced-motion preferences. | 2027-01-01 | verified in browser, including repeated activation | 2027-01-01 |
| R6.8 | Apply the same type hierarchy, spacing, icons and action styles to Index, Meniu, results and mistake review. Provide visible pressed, selected and keyboard-focus states. Text contrast is at least 4.5:1 (3:1 for large text); essential control boundaries, state indicators and map symbols reach 3:1 against adjacent colours. | 2027-01-01 | implemented, sampled contrast and keyboard checks | |

**Verification.** Review the rendered app, not just the stylesheet. Compare before-and-after screenshots at 320×568, 375×667 and 430×932 CSS px, then check a 1280×800 desktop layout. Measure the map, type, tap areas and contrast; check for overlap and horizontal overflow. At 200% text size, allow vertical scrolling but keep every name and action readable and reachable.

- **Explore:** Inspect Arad–Mureș with all layers on, switch Relief off and back on, then select Brațul Sfântu Gheorghe in Index. Check that the active mode, visible layers and selected feature are distinguishable in greyscale.
- **Quiz:** Compare setup, both answer modes, correct and incorrect feedback, a perfect result and mistake review. Use `?seed=59&n=5&topic=area&mode=name` for long names and `?seed=32&n=20&mode=both` for a crowded exam map. Check the transition from answer to feedback on the same phone.
- **First impression:** Show a reviewer unfamiliar with the design each of three phone screenshots for five seconds, without coaching. In Explore they should identify the selected city and river; in Quiz, what to do and where to answer; after a mistake, the correct answer and how to continue. Record any confusion against the relevant requirement. Passing layout checks alone is not visual approval.

## AC7: Make the most of the phone screen

| ID | Requirement | Added | State | Completed |
|---|---|---|---|---|
| R7.1 | In portrait 5- and 10-question quizzes keep the whole north–south extent visible without stretching the map. In map searches reclaim space otherwise used for four choices, enlarging the actual geography instead of padding it. For naming, prefer 130–140% of full fit when space allows. Reduce zoom for short screens or when a marked feature needs more context. | 2027-01-01 | verified in browser | 2027-01-01 |
| R7.2 | In short quizzes, start **Găsesc locul pe hartă** questions from the same centred view for a given screen and layout, regardless of the hidden target. Never pan towards it, point to it or indicate that it is off-screen. In **Aleg numele din listă**, show the entire marked feature and its marker clear of controls, shifting sideways or zooming out as needed. | 2027-01-01 | verified in browser | 2027-01-01 |
| R7.3 | Make cropped edges apparent. Allow sideways dragging and provide a visible, one-tap **Harta întreagă** action. Every question must also be answerable without dragging. Panning, pinching, resetting or resolving an ambiguous tap must never submit an answer or change the score. | 2027-01-01 | verified in browser | 2027-01-01 |
| R7.4 | Open portrait Explore closer as in R6.1, not at country scale. On desktop and landscape, start at full fit. Retain pinch, drag, one-tap country view, nearby selection and Index. Do not carry a quiz crop into Explore or a shared link. The 57 courses stay aligned beneath cities at every scale (R1.6, R1.8–R1.9). | 2027-01-01 | verified in browser | 2027-01-01 |
| R7.5 | Open the exam with all 20 numbered markers visible on one map. Keep their assignments fixed. Let students zoom and pan without resetting on every question. If a new question asks for the name of an off-screen marker, bring it into view. Never do this for a location the student must find. | 2027-01-01 | verified in browser | 2027-01-01 |
| R7.6 | Keep the student’s view during feedback unless the correct location is hidden or indistinguishable from a wrong tap. In that case, immediately adjust the view just enough to reveal the correct location and, for a wrong tap, show both locations clearly. For a wrong name choice, show the marked location and name the student’s choice in text. Apply the same rule in mistake review. | 2027-01-01 | verified in browser | 2027-01-01 |
| R7.7 | On short screens, remove secondary clutter and reduce the preferred zoom before compromising the question, choices, feedback or controls. Preserve R6.2 and R6.5. At 200% text, allow vertical page scrolling without trapping it in the map. Never require horizontal page scrolling. Do not force the portrait crop on desktop or landscape. | 2027-01-01 | verified in browser | 2027-01-01 |

**Scale and navigation.** Full fit means the largest undistorted scale that shows the whole national outline in the available map frame. Measure visible width against the outline, not the surrounding margins. The scale and width ranges are design targets, not pass/fail thresholds. Overlapping west, centre and east views are optional; they must not replace free panning or choose a view based on a hidden answer.

**Verification.** Check 320×568, 375×667, 430×932 and 1280×800 CSS px at default and 200% text. Record the opening scale, visible width and any reason for falling back. Check both short lengths and rotate a phone. Fail if navigation scores a guess, an action is unreachable or enlargement cuts off the north or south on opening.

- **Opposite edges:** Compare `?seed=17&n=5&topic=city&mode=map` (Sânnicolau Mare) with `?seed=7&n=5&topic=city&mode=map` (Sulina). The initial geography must match. Drag across a dot, reach both edges, check river alignment and restore the whole map in one tap. Repeat without dragging. With `mode=name`, each marked city must already be visible. Check the long course of Dunărea with `?seed=42&n=5&topic=river&mode=name`.
- **Correction:** Pan away from the correct city and tap a distant wrong city. Both locations must appear without moving the map frame. Repeat with two already distinguishable locations in view; the view must stay still. Check mistake review too.
- **Exam:** Open `?seed=32&n=20&mode=both`. Count 6 dots, 6 arrows and 8 shaded areas. Zoom and advance through both directions. Check the marker numbers, absence of location hints and one-tap return to all 20.

**Browser observations.** At 393 × 852 touch in Edge, the previous 281 px Explore frame (33%) contained a 250 px high outline. Both opening and inspecting Sibiu now give the map 610 px (71.6%) starting at y=52, with the outline spanning 604 px vertically and extending past both sides. The one-tap reset shows ~91% of phone width. Desktop and landscape start at reset scale. The exam still starts at full fit. Short quiz search views are independent of the target; naming reserves space for four choices and may fall back to reset scale.

**Land and control measurement.** Sampling every CSS row at 4 px intervals across the SVG, 604 rows (70.9%) contained visible land hit-testable through the map, on opening and with Sibiu selected. Empty rows and controls did not count. The Explore opening was 2.42× reset scale.

**Short-search measurement.** At 393 × 852 the former 389 px map frame now measures 514 px for city and river searches (480 px outline) or 498 px for relief (465 px outline). For seed 17, the visible outline width and scale were 86% at 1.28× on 320 × 568, 74% at 1.48× on 375 × 667, 57% at 1.92× on 393 × 852 and 54% at 2.03× on 430 × 932. At 844 × 390 and 1280 × 800 it opened at 1×. Compare Sânnicolau Mare and Timișoara (city seeds 17 and 26) with Sulina (7). The locator shows the current window only, never the answer.

**Regression checks.** At 320×568 set `:root { font-size:200% }` and verify the computed root size is 32 px. In `?seed=6&n=5&topic=area&mode=name`, focus the last choice and press Enter each time. The final focused **Vezi rezultatul** must be visible. At 375×667 choose the first option throughout `?seed=7&n=20&mode=name`. At the Târgoviște mistake, tap **Înainte** twice 200 ms apart. Review must remain open at 6/20, not restart. The browser tests also exercise the change from city to river in seeds 3 and 32.

**Advancing (R6.7).** At 375×667, answer Onești correctly in `?seed=3&n=5&topic=all&mode=both`. Tap **Următoarea** twice in the same spot 150–200 ms apart. Question 2 must stay unanswered, with one response and one point. Repeat for single topics, mixed 10-question sessions and the exam. At 1280×800 double-click **Vezi rezultatul** after a perfect round: the 5/5 result must remain visible. The next layout can reuse the old coordinates, so an immediate repeat within 16 CSS px of the advance tap is ignored for 350 ms. Keyboard input and taps elsewhere remain available immediately.

**Starting and retrying.** The same protection applies to **Începe testul** and **Repetă testul**. Repeat either tap 120–200 ms later. The first question, initial camera, zero completed answers and empty hint must remain unchanged. Tests cover all response modes, both short lengths, exam rounds, phones and desktop.

**Visible answers.** In `?seed=42&n=5&topic=river&mode=map` at 375×667, zoom twice, pan southwest, then tap the Danube at atlas (158,582). The view must stay fixed, with the locator on the selected reach. Check `?seed=64&n=5&topic=area&mode=map` at (578,564) too. At 320×568, answer the first **Găsesc locul pe hartă** city question incorrectly in seeds 6, 17 and 34. The full local-stream disclosure must remain visible below the unchanged map frame.

## AC8: Communicate with less

| ID | Requirement | Added | State | Completed |
|---|---|---|---|---|
| R8.1 | State the task once in natural Romanian. Prefer “Găsește Brașov” and “Ce oraș este?” over a longer prompt plus a repeated tap instruction. Keep the type where needed: “Găsește orașul Buzău” and “Găsește râul Buzău”. Identify the relevant exam marker when asking for its name, e.g. “Ce râu indică săgeata 8?”. | 2027-01-01 | verified in browser | 2027-01-01 |
| R8.2 | Show compact progress such as “3 / 10”, with the spoken equivalent “Întrebarea 3 din 10”. Keep question position, completed count, score and exam marker number distinguishable. Retain the labelled final score. | 2027-01-01 | accessibility tree and isolated synthesis checked, screen reader pending | |
| R8.3 | Move general instructions to **Meniu → Ajutor**. Keep brief contextual help when a tap did not register and clear it after zoom or pan. Keep warnings before losing progress and disclosures about schematic streams. Keep **Copiază linkul** in Meniu during play and directly available on results. Opening help or copying a link must preserve the question, map view, answers and score. | 2027-01-01 | verified in browser | 2027-01-01 |
| R8.4 | Keep feedback visible until the student advances. Pair a symbol with text: “✓ Corect! Brașov” or “× Ai ales Sibiu. Răspuns corect: Brașov.” Show the correct location and a labelled **Următoarea** or **Vezi rezultatul** action immediately. Never require opening a menu to answer or continue. | 2027-01-01 | verified in browser | 2027-01-01 |
| R8.5 | Shorten surrounding copy, never geographic names. Preserve Romanian diacritics, wrapping, visible focus and control states. Give icons descriptive Romanian names, include visible control text in accessible names and announce feedback once. No label may reveal an unanswered question’s solution. | 2027-01-01 | native live events checked, screen reader pending | |

**Verification.** Use the R7 screen and text-size checks. Play each topic in both directions and inspect the accessibility tree and spoken output. A student should be able to identify the task, correction and next action without opening help. Fail if the prompt is ambiguous, a name is truncated, a score looks like progress, or feedback depends on colour alone.

- Compare `?seed=47&n=5&topic=city&mode=map` and `?seed=7&n=5&topic=river&mode=map`. Both start with Buzău; the prompts must distinguish city from river. Check long choices and a wrong answer with `?seed=59&n=5&topic=area&mode=name`.
- Open help and copy a link mid-quiz, then resume. Compare the view, question and score. Copy again from results. Both links must start the same fresh round under R4.1–R4.2, without sharing the previous view or answers.

**Historical accessibility evidence (before the regional Explore update).** In isolated headless Edge, a test reader captured Windows accessibility events through two complete 320×568 rounds at 200% text. In seed 6 relief naming, keyboard focus moved to the visible next action after each answer. In seed 59, each answer was tapped twice 150 ms apart, then repeated at the same coordinates. All ten answers across both rounds generated one live status change apiece; the repeats generated no additional feedback. The accessibility tree distinguished “Întrebarea 2 din 5” from one completed answer. The result announcement includes the first mistake for review. Muted Romanian speech was synthesized locally from the native event sequence using Microsoft Andrei. This checks the browser’s output and local synthesis, not how NVDA or Narrator schedules, interrupts or speaks announcements. Native events and synthesis have not been rechecked for the new copy.

## AC9: Purposeful zoom

| ID | Requirement | Added | State | Completed |
|---|---|---|---|---|
| R9.1 | Limit button zoom to country, region and local detail. Keep continuous pinch and pan, a visible locator in Explore and one-tap full view. Question framing and automatic ambiguity assistance must not add button steps or score guesses. | 2027-01-01 | verified in browser | 2027-01-01 |
| R9.2 | At 393 × 852, select Deva and Hunedoara separately at local detail. Reach Sânnicolau Mare and Sulina by dragging and recover the whole outline in one tap. | 2027-01-01 | verified in browser | 2027-01-01 |
| R9.3 | If panning takes a selected city out of view, replace its nearby links with a labelled return action. Confirm that returning restores the city and its nearby links without changing layers. | 2027-01-01 | verified in browser | 2027-01-01 |

**Verification.** Run `npm.cmd run test:browser -- --grep "map-first|full-width reset|pinch|short portrait"`. Compare the locator with the visible country slice while panning. From country, two + taps reach the limit; from opening portrait Explore only one is needed. Check that keyboard focus and touch can still select the intended dot.

## AC10: Effortless quiz flow

| ID | Requirement | Added | State | Completed |
|---|---|---|---|---|
| R10.1 | Start default mixed practice in at most two taps from Explore: Quiz → Începe testul. Explain finding a location, choosing a name and alternating in Romanian. No extra steps, forced waits or repeated instructions. | 2027-01-01 | browser path verified; readability review pending | |
| R10.2 | Keep corrections available until explicit advance. A repeated answer or advance tap at the same location must not submit the following question. Check both directions, keyboard and fresh starts as well as replay. | 2027-01-01 | verified in browser | 2027-01-01 |
| R10.3 | Use equally legible, unlabelled river strokes before an answer. Resolve taps where channels meet by magnifying without scoring; a clear nearby tap on a reach should select it. Check Someșul Mic at Dej, the Sulina fork, Suceava–Siret and Jijia–Prut. | 2027-01-01 | verified in browser | 2027-01-01 |

**Verification.** Follow the two-tap path with **Toate** and **Ambele variante, pe rând**. Pause on each type of correction, then advance. Use the repeated activation checks under AC7; verify a new and a repeated round both start at question one with zero responses.

## AC11: Engagement through learning

| ID | Requirement | Added | State | Completed |
|---|---|---|---|---|
| R11.1 | For each of 149 eligible targets, show a short, geographically accurate clue after a mistake and in review. Use a nearby place, watercourse, boundary or direction rather than repeating the name. Never show this clue before answering. | 2027-01-01 | coverage and examples checked; teacher review pending | |
| R11.2 | Offer map-based mistake review after an imperfect round and landmark recap after a perfect one. Both lead to fresh random questions with one tap. Keep explicit replay and shared links reproducible (R4.1–R4.2). | 2027-01-01 | verified in browser | 2027-01-01 |
| R11.3 | Each independent reviewer must explore, finish a quiz on a 393 × 852 touch viewport before code inspection and try a second round. Require specific observations on modernity, clarity, flow, usefulness and enjoyment; a cramped or forgettable experience fails regardless of automated results. Distinguish these impressions from student evidence. | 2027-01-01 | independent review pending; no student study | |
| R11.4 | In short rounds show a named comparison town on the map after the answer, when visible and clear of the whole correction. Show the positive relationship (Lugoj on Timiș, not Timișoara). Never reveal it beforehand or obscure exam markers. Mixed results show correct counts per topic without adapting subsequent draws. | 2027-01-01 | browser examples checked; independent review pending | |
| R11.5 | During short relief feedback and recap, trace rivers named as landmarks using the mapped courses. Give these courses visual priority over other waterways, label at most three comparison features and retain the full clue if a caption cannot fit. Do not add these hints to an unanswered question. | 2027-01-01 | browser geometry and examples checked; teacher review pending | |

**Relief and correction checks.** On a 393 × 852 touch viewport open `?seed=12&n=5&topic=area&mode=map` and tap (135,302). The Drobeta-Turnu Severin label must clear the entire Podișul Mehedinți hatch, with Motru as a water landmark. Repeat in naming mode and review. Inspect seeds 21 (Subcarpații Getici), 57 (Podișul Someșan), 5 (Siret, Moldova and Trotuș), 53 (Jiu and Olt) and 1 (Someș and Mureș). The two `all 34 relief` tests use ten-question seeds 0, 1, 2, 3, 35 and 37 per direction, checking every correction and recap against the whole polygon bounding box plus 2 px clearance. Twenty-five relief clues have explicit waterway associations. With a comparison town present the full 57-course network remains underneath; otherwise only the contextual rivers are added.

**Comparison checks.** Use `?seed=6&topic=area&mode=map` (Grupa Bucegi and Brașov), `?seed=70&topic=city&mode=map` (Cernavodă and Constanța, use the east arrow) and `?seed=4&topic=river&mode=map` (Târnava Mare and Sighișoara). A dark label and dashed leader distinguish the comparison from the correct place. Do not move the camera just to add a label. Text remains available if the comparison is outside the current view. Check “Pe Dunăre” in all 11 Danube town clues and “la nord-est de Carei” for Satu Mare. Keep the atlas label “Dunărea”.

**Verification.** Compare Deva on the Mureș north of Hunedoara, the middle Sulina arm between Chilia and Sfântu Gheorghe, and Parâng between the Jiu and Olt valleys. In `?seed=4&n=5&topic=all&mode=both`, miss the first three answers for city, relief and river corrections. Repeat perfectly. Check **Test nou, la întâmplare** starts a fresh seed with the same settings; **Repetă testul** retains the original seed.

## Non-functional

| ID | Requirement | Target | Added | State | Completed |
|---|---|---|---|---|---|
| N1 | Local reproducibility | Run `npm.cmd ci`, `npm.cmd test`, `npm.cmd run test:browser` and `npm.cmd start` as documented in README. | 2027-01-01 | verified | 2027-01-01 |
| N2 | Mobile layout | No horizontal page overflow; panning stays inside the map. Controls are at least 44 × 44 CSS px, with zoom and proximity targeting for drawn features. | 2027-01-01 | verified in browser | 2027-01-01 |

Verified means exercised on the local build, not approved by a geography teacher. Phone evidence uses Edge touch emulation, not a physical-device or classroom study. The visual first-impression exercise and listening with a screen reader remain separate checks. Sampled contrast against the six terrain fills was at least 3.61:1 for rivers and 3.22:1 for boundaries; secondary text against white measured 7.12:1.

**Round 3 verification, before independent review.** Node 26.13.1: 19 unit/reference tests passed. Playwright 1.66.1 with Edge 159.0.4402.78: 64 browser tests passed. The 393 × 852 captures used touch and 3× device scale. Default-size Explore checks cover opening, Deva and all 77 city panels at eight sizes (616 inspections). The 430 px enlarged-text check passed five times alongside another browser run. The 320 × 568 keyboard round still reaches the final action. The toolbar stayed in view at six landscape sizes from 568 × 320 through 932 × 430.

The 393 × 852 relief geometry audit measured 240 feedback and recap states across both answer directions, covering all 34 targets in each combination. Zero callout rectangles overlapped target bounds. Minimum clearance was 4.26 CSS px. In the seed 12 reproduction, neither Drobeta-Turnu Severin nor Motru covered the highlighted area. For Subcarpații Moldovei, all three courses appeared in each direction. The Trotuș label was omitted in the tighter map-search correction, not in naming or recap. The full clue remained available.

Earlier checks confirmed that a fresh city-only round retained its filter and direction and that the original relief sheet reproduced 243,557 of 251,350 matching pixels. Neither the atlas nor the quiz generator changed. These are implementation checks, not student or reviewer judgments.
