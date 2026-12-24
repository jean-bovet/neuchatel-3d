# Progress

Written by a script on 24 December 2026 from the street checklist, the GitHub issues, What's new and the performance budgets. Do not edit it by hand: change the source, then run `npm run progress`.

| | |
| --- | --- |
| Streets, places and areas checked | **213 of 330** in the model · ██████░░░░ 65% |
| Issues | **18 open**, 55 closed |
| Improvements shipped | **38** on the What's new page |

## Open work

### Every box ticked, waiting for review or landing (1)

| Issue | Steps done | Who | Last change |
| --- | --- | --- | --- |
| [#30](https://github.com/jean-bovet/neuchatel-3d/issues/30) Landmark scalability P1 · Measure navigation and memory on repeat journeys | 5 of 5 | open to anyone | 17 December 2026 |

### Under way (8)

| Issue | Steps done | Who | Last change |
| --- | --- | --- | --- |
| [#13](https://github.com/jean-bovet/neuchatel-3d/issues/13) Performance and memory: regression gates first, then quick fixes | 19 of 22 | open to anyone | 19 December 2026 |
| [#35](https://github.com/jean-bovet/neuchatel-3d/issues/35) Use swisstopo LiDAR (swissSURFACE3D) to place and size trees | 6 of 7 | open to anyone | 20 December 2026 |
| [#48](https://github.com/jean-bovet/neuchatel-3d/issues/48) Replace aerial ground details with reusable greenery and path surfaces | 5 of 6 | open to anyone | 20 December 2026 |
| [#68](https://github.com/jean-bovet/neuchatel-3d/issues/68) Add a “Go to my location” option to the 3D viewer | 4 of 5 | open to anyone | 22 December 2026 |
| [#57](https://github.com/jean-bovet/neuchatel-3d/issues/57) Add optional moving passenger trains on the Neuchâtel railway | 3 of 4 | open to anyone | 21 December 2026 |
| [#70](https://github.com/jean-bovet/neuchatel-3d/issues/70) Audit Neuchâtel streets and fix the La Boine railway underpass | 5 of 7 | open to anyone | 24 December 2026 |
| [#37](https://github.com/jean-bovet/neuchatel-3d/issues/37) Reduce memory: second copies, uncompressed imagery, per-frame geometry | 5 of 7 | open to anyone | 20 December 2026 |
| [#69](https://github.com/jean-bovet/neuchatel-3d/issues/69) Phone gestures are too sensitive for precise camera movement 🐞 | 2 of 3 | open to anyone | 22 December 2026 |

### Not started (9)

| Issue | Steps done | Who | Last change |
| --- | --- | --- | --- |
| [#73](https://github.com/jean-bovet/neuchatel-3d/issues/73) Add a progress page generated from the project's records | 0 of 4 | open to anyone | 24 December 2026 |
| [#71](https://github.com/jean-bovet/neuchatel-3d/issues/71) Review the streets in the centre of Neuchâtel | 0 of 5 | @noambovet | 24 December 2026 |
| [#50](https://github.com/jean-bovet/neuchatel-3d/issues/50) Movement test: "Test stopped" message blames the window for any failure 🐞 | 0 of 5 | open to anyone | 20 December 2026 |
| [#42](https://github.com/jean-bovet/neuchatel-3d/issues/42) Phone: the first picture can take 14–22 s, spent in the first draw 🐞 | 0 of 5 | open to anyone | 20 December 2026 |
| [#34](https://github.com/jean-bovet/neuchatel-3d/issues/34) Landmark scalability P5 · Track performance and optimise measured bottlenecks | 0 of 5 | open to anyone | 17 December 2026 |
| [#33](https://github.com/jean-bovet/neuchatel-3d/issues/33) Landmark scalability P4 · Expand proven landmark loading across the city | 0 of 4 | open to anyone | 17 December 2026 |
| [#32](https://github.com/jean-bovet/neuchatel-3d/issues/32) Landmark scalability P3 · Select landmark detail by visible screen size | 0 of 4 | open to anyone | 18 December 2026 |
| [#31](https://github.com/jean-bovet/neuchatel-3d/issues/31) Landmark scalability P2 · Pilot progressive loading for one landmark cluster | 0 of 5 | open to anyone | 17 December 2026 |
| [#4](https://github.com/jean-bovet/neuchatel-3d/issues/4) Reconstruct the city's growth over time (research: historical sources) | 0 of 5 | open to anyone | 19 December 2026 |

🐞 marks a bug.

## Streets

From the [street checklist](notes/street-checklist.md), which also lists every name still open.

| Locality | Checked | Still to review | Not in the model | Progress |
| --- | ---: | ---: | ---: | --- |
| Neuchâtel | 182 | 92 | 16 | ███████░░░ 66% |
| Peseux | 29 | 3 | 17 | █████████░ 91% |
| Corcelles NE | 0 | 4 | 44 | ░░░░░░░░░░ 0% |
| Cormondrèche | 0 | 2 | 17 | ░░░░░░░░░░ 0% |
| Chaumont | 1 | 4 | 12 | ██░░░░░░░░ 20% |
| Valangin | 1 | 12 | 4 | █░░░░░░░░░ 8% |
| Hauterive NE | 0 | 0 | 1 | ░░░░░░░░░░ 0% |
| Montmollin | 0 | 0 | 1 | ░░░░░░░░░░ 0% |
| **All** | 213 | 117 | 112 | ██████░░░░ 65% |

“Not in the model” means the viewer has no road of that name: the street lies outside the model or its name needs checking. The progress bar leaves those out.

<details>
<summary>Started, not finished (48)</summary>

- **Avenue de la Gare** (Neuchâtel): Checked the crossing and uphill bend. Review side streets at the station.
- **Avenue des Alpes** (Neuchâtel): Followed the survey west of the centre. The last 130 m towards it are up to 2.1 m off.
- **Avenue du Premier-Mars** (Neuchâtel): Checked the central crossing and median. Verify the outer junctions.
- **Chemin de Bel-Air** (Neuchâtel): Levelled the bend and the lower lane. The footpath is up to 3.5 m off. Levelling the path brought no visible gain.
- **Chemin de Chantemerle** (Corcelles NE): No street of this name lies here on the map. The one near Bellevaux is levelled.
- **Chemin de la Caille** (Neuchâtel): Separated upper road from Rue de Grise-Pierre. The upper bend and the stretch beside the railway follow the survey. Where the tracks are 5 m away, 30 m of its lower edge are still cut.
- **Chemin des Grands Ras** (Valangin): Followed the survey where it exists. The northwest end still tilts.
- **Chemin des Grands-Pins** (Neuchâtel): Supported the two carriageways. Check the four pedestrian and step links.
- **Chemin des Jardinets** (Peseux): The lane is within 0.5 m of the survey. Buildings still stand over the pavement.
- **Chemin des Pavés** (Neuchâtel): Improved the steep approach. Review the remaining cross slope.
- **Chemin des Perrolets-St-Jean** (Neuchâtel): Cleared both mapped Perrolets-Saint-Jean stretches. Check the long bank. Mapped as Chemin des Perrolets-Saint-Jean.
- **Chemin des Vignes** (Corcelles NE): No street of this name lies here on the map. The one at the eastern edge is up to 0.6 m off.
- **Chemin du Bois-du-Foux** (Neuchâtel): Mapped as Chemin du Bois-de-Foux.
- **Chemin du Châble** (Neuchâtel): Followed the survey on most of it. 60 m are still more than 0.5 m off, up to 4.3 m.
- **Chemin du Coq** (Neuchâtel): Uncovered the track. The last metres at the model edge still tilt; two sections are outside it.
- **Chemin du Réservoir** (Chaumont): No street of this name lies here on the map. The one near Peseux is uncovered.
- **Escalier du Soleil** (Neuchâtel): Uncovered the steps. The landing between the flights is still ragged after two more attempts.
- **Escalier du Suchiez** (Neuchâtel): Measured, not changed: up to 1.7 m off. Levelling the steps brought no visible gain.
- **Grand'Rue** (Cormondrèche): No street of this name lies here on the map. The one near Corcelles follows the survey.
- **Grand-Rue** (Neuchâtel): Mapped in the centre as Grand Rue.
- **Passage Marval** (Neuchâtel): Check the covered gallery against building openings before editing.
- **Passage des Arbalétriers** (Neuchâtel): Mapped in the centre as Passages des Arbalétriers.
- **Passage des Deurres** (Peseux): Followed the survey on most of it. 24 m are still more than 0.5 m off, up to 3.1 m.
- **Passage des Gerles** (Neuchâtel): Followed the survey on most of it. 14 m are still more than 0.5 m off, up to 0.7 m.
- **Passage du Temple** (Neuchâtel): Measured, not changed: up to 0.7 m off.
- **Quai Philippe-Godet** (Neuchâtel): Checked the lane by the tracks. Follow the waterfront to the far junction.
- **Quai Philippe-Suchard** (Neuchâtel): Followed the survey on most of it. 34 m are still more than 0.5 m off, up to 1.1 m.
- **Quai Robert-Comtesse** (Neuchâtel): Followed the survey on the eastern street. Check the section entering the centre.
- **Route des Gouttes-d'Or** (Neuchâtel): Improved two sections named Route des Gouttes d'Or. Check remaining intrusions. Mapped as Route des Gouttes d'Or.
- **Route des Longschamps** (Neuchâtel): Followed the survey at the west end. The part along the model edge is up to 1.4 m off.
- **Rue Arnold-Guyot** (Neuchâtel): Improved the slope below the houses. Check the bend.
- **Rue Caselle** (Neuchâtel): Followed the survey. The footpath below shows broken paving.
- **Rue Charles-Knapp** (Neuchâtel): Connected the lane to Pertuis-du-Sault. Check the upper bank.
- **Rue de l'Eglise** (Neuchâtel): Mapped as Rue de l'Église, just east of the centre.
- **Rue de l'Evole** (Neuchâtel): Followed the survey on most of it. 18 m are still more than 0.5 m off, up to 0.9 m.
- **Rue de la Chapelle** (Corcelles NE): No street of this name lies here on the map. The mapped one, 1.7 km away, is fine.
- **Rue de la Main** (Neuchâtel): Supported the approach from Évole. Recheck the tree cover.
- **Rue des Messeillers** (Neuchâtel): Followed the survey on most of it. 16 m are still more than 0.5 m off, up to 0.7 m.
- **Rue des Usines** (Neuchâtel): Followed the survey on the street and back lanes. A short footway at the passage is 0.9 m off.
- **Rue du Château** (Cormondrèche): No way of this name lies in Cormondrèche on the map.
- **Rue du Pommier** (Neuchâtel): Improved both stretches. Check the narrow lane near the church.
- **Rue du Roc** (Neuchâtel): Cleared the asphalt. Check the high wall beside the street.
- **Ruelle Bellevaux** (Neuchâtel): Check the sharp change in grade at the bend.
- **Ruelle Bonhomme** (Neuchâtel): Followed the survey on the lower part. The path is still broken beside Rue de Maillefer, and up to 5.3 m off above it.
- **Ruelle du Fornel** (Neuchâtel): Four edge samples barely intersect the ground by the junction.
- **Espace Tilo-Frey** (Neuchâtel): Followed the survey on most of it. 32 m are still more than 0.5 m off, up to 0.9 m.
- **Place Numa-Droz** (Neuchâtel): Checked the main junction from above. Verify the turning lanes.
- **Place du Tertre** (Neuchâtel): Lane connects. A building above the bend lacks ground support.

</details>

## Recently shipped

- **24 December 2026**: Hillside streets, Houses on their slopes, Pierre-à-Bot farm and meadows, Maladière entrances.
- **23 December 2026**: Streets of La Boine, Streets and bridges.
- **22 December 2026**: Hôtel Palafitte, Piscines du Nid-du-Crô, Port du Nid-du-Crô, La Maladière, Jeunes-Rives, Quai Ostervald, Passerelle de l’Utopie, Place des Halles cafés, Rue du Coq-d’Inde, Littorail · Port-de-Serrières.
- **21 December 2026**: Littorail · Évole, Live streets, Paddle steamer, Chaumont funicular, Musée d’ethnographie, Centre Dürrenmatt, Jardin botanique, Station entrance, Passenger trains.

The full list is on the site's What's new page (38 improvements since 16 December 2026).

### Issues closed lately

- 24 December 2026: [#72](https://github.com/jean-bovet/neuchatel-3d/issues/72) Prepare the project for several contributors
- 23 December 2026: [#67](https://github.com/jean-bovet/neuchatel-3d/issues/67) Add a What's new page listing city improvements by date
- 22 December 2026: [#66](https://github.com/jean-bovet/neuchatel-3d/issues/66) Refine the eastern waterfront and document cross-provider orchestration
- 22 December 2026: [#56](https://github.com/jean-bovet/neuchatel-3d/issues/56) Write a contributor guide: what can be added to the city, how, and what to measure
- 22 December 2026: [#65](https://github.com/jean-bovet/neuchatel-3d/issues/65) Refine the waterfront from photographs and improve progressive loading
- 22 December 2026: [#64](https://github.com/jean-bovet/neuchatel-3d/issues/64) Improve the Serrières tram approaches and old town at street level
- 22 December 2026: [#63](https://github.com/jean-bovet/neuchatel-3d/issues/63) Use Live activity as the single switch for automatic city animation
- 22 December 2026: [#62](https://github.com/jean-bovet/neuchatel-3d/issues/62) Extend Littorail from Évole through Champ-Bougin to Port-de-Serrières

## Performance budgets

| Budget | Now | Limit | Used |
| --- | ---: | ---: | --- |
| Built file `data/geography.json` | 3.2 MB | 3.2 MB | ██████████ 99% |
| Desktop, lake view: triangles | 12,345,000 | 12,368,364 | ██████████ 100% |
| Phone, lake view: triangles | 4,675,000 | 4,743,923 | ██████████ 99% |
| Phone, lake view: geometry memory | 210.5 MB | 210.5 MB | ██████████ 100% |
| Phone, panorama view: geometry memory | 210.5 MB | 210.5 MB | ██████████ 100% |

“Now” is the value recorded in `perf-budgets.json` at the last accepted measurement.
