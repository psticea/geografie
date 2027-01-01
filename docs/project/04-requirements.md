# Requirements

## AC1: Explore and understand Romania

| ID | Requirement | Added | State | Completed |
|---|---|---|---|---|
| R1.1 | In Explore, selecting any city, river or relief area displays its Romanian name. | 2027-01-01 | verified | 2027-01-01 |
| R1.2 | Selecting a riverside city in Explore highlights and names the river it lies on. For example, selecting Arad highlights the Mureș and displays its name. | 2027-01-01 | verified | 2027-01-01 |
| R1.3 | Selecting a river in Explore highlights its course on the map. | 2027-01-01 | verified | 2027-01-01 |
| R1.4 | Selecting a relief unit or subunit in Explore highlights its full extent on the map. | 2027-01-01 | verified at school-map scale | 2027-01-01 |
| R1.5 | Include all and only the distinct subject-sheet names in quiz targets, choices and map hits. Keep extra local landmarks in Explore and city feedback. | 2027-01-01 | verified | 2027-01-01 |
| R1.6 | Show cities and rivers together by default. Toggle each layer independently, retaining visible boundaries, river paths and point symbols. | 2027-01-01 | verified | 2027-01-01 |
| R1.7 | Compare every placement, course, city association and boundary with the subject sheets and physical map; resolve discrepancies at school-map scale. | 2027-01-01 | verified for subject-sheet inventory | 2027-01-01 |

**Verification.** `tests/atlas.test.js` compares quiz eligibility to the transcribed subject sheets (37 river names on 1, Șieu and 77 settlements on 2, 34 relief labels on 4). `tests/quiz.test.js` checks all 149 in generated practice. `tests/phone.spec.js` taps each of the 168 Explore features on a single-layer map and compares the selected line or polygon with its entire visible geometry. With combined layers, select Arad–Mureș, Iași–Bahlui, București–Dâmbovița and Timișoara–Bega. Compare Lugoj–Timiș, the two Târnave, Mediaș/Dumbrăveni, Brăila/Galați, and Chilia/Sulina/Sfântu Gheorghe.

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

**Verification.** For each of Orașe, Râuri and Relief, play both Pe hartă and Nume. Give one right and one wrong response, then tap again without advancing; compare feedback, highlighted shape and score. `phone.spec.js` exercises all six combinations; `quiz.test.js` checks duplicate attempts and the explicit advance step.

## AC3: Choose a practice session

| ID | Requirement | Added | State | Completed |
|---|---|---|---|---|
| R3.1 | Offer 5, 10 and 20 questions, show current question and completed count, and finish only after the last answer and advance. | 2027-01-01 | verified | 2027-01-01 |
| R3.2 | Use one exam map throughout the round: 1–6 city dots, 7–12 river arrows, 13–20 shaded areas. Keep marker numbering separate from question order. | 2027-01-01 | verified | 2027-01-01 |
| R3.3 | Show the final correct count and every mistake with both names and a map. A perfect attempt has no mistakes to review. | 2027-01-01 | verified | 2027-01-01 |

**Verification.** Play `?seed=32&n=20&mode=both`, check the 20 markers against example (3), miss every third question and verify 14/20 and six map reviews. Repeat with 10 questions (7/10) and a perfect short round (5/5). Browser checks walk every mistake and compare the recorded wrong name and the correct target.

## AC4: Replay and share quizzes

| ID | Requirement | Added | State | Completed |
|---|---|---|---|---|
| R4.1 | Replaying or copying a link preserves the question sequence, direction, marker assignment and choice order for the same app version. | 2027-01-01 | verified | 2027-01-01 |
| R4.2 | Start a new attempt at question one with zero score. A link contains only seed, length, topic and response mode. | 2027-01-01 | verified | 2027-01-01 |

**Verification.** Use Copiază linkul at the end, open the clipboard URL in a fresh browser context and compare each prompt and choice in order. Inspect the query and fragment for prior answers and results. The replay and clipboard tests cover generation, isolation and removal of unrelated URL fields.

## AC5: Study quickly and comfortably on a phone

| ID | Requirement | Added | State | Completed |
|---|---|---|---|---|
| R5.1 | Open directly in Explore with Quiz in primary navigation. Keep sound and help in Meniu. | 2027-01-01 | verified | 2027-01-01 |
| R5.2 | Support zoom, drag, reset and nearby selection, plus an alphabetical Explore index. Never require typing, confirmation or a timer to answer. | 2027-01-01 | verified | 2027-01-01 |
| R5.3 | Distinguish points, strokes and bounded areas. Mark selections with rings, thick outlines or hatching and distinguish feedback by text and symbols. | 2027-01-01 | verified | 2027-01-01 |

**Verification.** In the phone checks, inspect home, menu, zoom controls, longest choices, progress and feedback at 320, 375 and 430 CSS pixels. Pinch around Mediaș and Dumbrăveni, tap off centre, restore the full map, select a branch from Index and rotate. Compare an incorrect × with a correct ✓ without relying on colour.

`npm.cmd run test:browser -- --grep "crowded map"` exercises 320×568, 375×667 and 430×932. In `?seed=33&n=5&topic=city&mode=map` touch 3 px left and 1 px above Brăila. A genuinely ambiguous tap magnifies without giving the answer or recording a guess. Seed 0 checks the Mediaș/Dumbrăveni midpoint and separated error symbols. Zoom and select Dej, then select Brațul Sfântu Gheorghe in Index and zoom twice. The active marker and label must remain inside the frame. In `?seed=59&n=5&topic=area&mode=name`, choose the wrong long name; both names and the entire next button must be reachable without scrolling the feedback.

`npm.cmd run test:browser -- --grep "border and|exam review"` exercises relief seeds 64 and 66, narrow units, Prahova without Dâmbu as a distractor, long-label fallback to the panel and Făurei vs marker 5 in exam seed 8. The pure tests also probe all 34 units at eight 5 px offsets across three widths. Of 816 samples, 812 select directly and 4 magnify without scoring. No incorrect area is submitted. Browser measurements wait for visible, non-empty SVG geometry after initial layout.

## Non-functional

| ID | Requirement | Target | Added | State | Completed |
|---|---|---|---|---|---|
| N1 | Local reproducibility | Run `npm.cmd ci`, `npm.cmd test`, `npm.cmd run test:browser` and `npm.cmd start` as documented in README. | 2027-01-01 | verified | 2027-01-01 |
| N2 | Mobile layout | No horizontal overflow on tested screens; controls at least 44 CSS pixels high, with zoom and proximity targeting for drawn features. | 2027-01-01 | verified | 2027-01-01 |

Verified means exercised on the local build, not approved by a geography teacher. Phone evidence uses browser touch emulation, not a physical-device or classroom study.
