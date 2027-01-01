# Three town plans between 1826 and 1872

The History timeline had no plan between the [Ostervald survey](time-shore.md#two-map-readings) of 1838–45 and the [Siegfried sheet](time-streets.md) of 1885. Three plans fill that gap. They are reproduced in Patrice Allanfranchini, *Neuchâtel 1642–1942. Trois siècles d'iconographie*, p. 8 and pp. 10–11. The book is under copyright. This note takes facts, dates and positions from it. No photograph, scan, crop or tracing of it is in the project, and the comparison pictures are the model's own renders.

Positions are in metres east and south of the [local origin](sources.md) as (x, z). Along the port they use the [quay frame](time-shore.md) as (u, v): u along the quay, v toward the lake.

## The plans

| Plan | What the sheet and the caption say | Holder | Coverage | Online copy |
|---|---|---|---|---|
| **1826** · Ch. Renard and J. Colin, *Plan de la ville de Neuchâtel* | Dated 1826 on the sheet. Original watercolour, scale bar in feet. | Musée d'art et d'histoire de Neuchâtel (MahN) | Écluse and Évole to just east of Le Crêt, the slope to about the Terreaux and the Faubourg | None found |
| **1861** · L. Mayor-Déglon, *Plan topographique, statistique & historique de la Ville de Neuchâtel* | "Dressé d'après les documents les plus récents en avril 1861, par Ls Mayor-Déglon ingénieur." Lithograph by F. Gendre, published by H.-E. Henriod. A compilation, not a survey: date of state April 1861. Carries a key, a list of public buildings, statistics, altitudes, a dated "Légende historique" and an inset. | Private collection | Les Parcs and the Évole to the Maladière, north to about the later Rue de la Côte | None found |
| **1869–72** · R. Offenhäuser, *Plan de la ville et du territoire de Neuchâtel* | "D'après le plan cadastral levé de 1869 à 1872." A line below reads "Complété jusqu'en mai 18.. et publié avec l'autorisation de l'État et de la Municipalité"; the year is not legible on the reproduction. Survey 1869–72, publication later. Buildings in red, projected works in pale tints. | Not stated in the caption read | Serrières to La Coudre, the whole commune | None found |

The search for online copies covered Wikimedia Commons (no file under either author's name or among the town plans in its Neuchâtel map categories), the MahN collection site, e-rara, e-manuscripta, the National Library catalogue and the cantonal press archive. Several of these refused automated reading, so "none found" is a failed search, not a proven absence. Three leads were not verified: a press notice of 8 June 1861 for a town plan "à l'échelle du 2500e, lithographié en quatre teintes"; a City account for 2011 listing a donated Mayor-Déglon plan of 1861; and a citation of Offenhäuser's cadastral plan as held by the canton's land registry. Nothing from the canton's geoportal was used.

## How the plans were placed

Each plan was read from one photograph of the printed page. A least-squares affine fit ties page pixels to model metres through fixed points: centres of surveyed buildings that stand on the plan, or road junctions where no such building was available. The model's streets, its shore at the plan's year and its dated roofs were then drawn over the photograph, outside the project.

| Plan | Fixed points | Scale of the photograph | Fit | Expected error |
|---|---|---|---|---|
| 1826 | Hôtel de Ville, Hôtel DuPeyrou, centre of the Crêt knoll taken as (885, −465) | 0.52 m per pixel | Three points, so no residual | 10–15 m |
| 1861 | Collège latin, Hôtel Bellevue, Hôtel de Ville, north side of the Terreaux, Hôtel DuPeyrou | 0.74 m per pixel | RMS 1.0 m, plan turned 23.5° | A few metres in the centre, about 15 m at the Maladière |
| 1869–72, centre sheet | Hôtel DuPeyrou, Collège de la Promenade, Collège latin, Hôtel Bellevue, north side of the Terreaux | 0.53 m per pixel | RMS 4.2 m, turned 25.7° | About 12 m on the northern slope, 15–20 m at the Maladière |
| 1869–72, west sheet | Railway over Poudrières (−982, 82), Maillefer at Poudrières (−1493, 212), Maillefer at Tivoli (−1565, 680) | 0.54 m per pixel | Three points, curled page | 20–40 m: enough to recognise a road, not to place it |

The Serrières sheet and the eastern sheet of the 1869–72 plan were not placed. Because of these errors the plans date things; they do not move them. No geometry resting on a measured source was shifted.

## Comparison with the model

| Place | What the plans show | Model before | Result |
|---|---|---|---|
| Rue du Seyon and the diversion | 1826: the Seyon open through the town. 1861 and 1869–72: the street in place, the river entering the tunnel at the Écluse, outfall at the Évole. | Diversion 1843 | Agrees |
| Railway | 1861 and 1869–72: two western approaches and the station. | 1859–60 | Agrees |
| Station tracks | A station with several tracks and sheds on both later plans; the fan of sidings is clear only in 1869–72. | Fifteen strands from 1901 | **Corrected** to 1872 |
| Port basin | North corners near (u, v) = (150, 21) and (298, 22) in 1861, (141, 21) and (299, 21) in 1869–72. | (149, 20) and (297, 20) | Agrees within error |
| Port moles | Both later plans close the mouth with a west stub (u 150–198) and an east hook (u 259–326) at v 150–160, and a landing on the west wall. Pier tip at v 144–160. | Mouth open, pier tip at v 175–180 | Open point: the shore model only adds land, and these works were later removed |
| Bathing pier | 1826: a thin pier at u 280–286 from the bank to v 61; no broad projection and no spur. | A broad projection from 1824–25 | **Corrected**: thin pier 1824–25, broad projection 1832–38, spur 1838–39 |
| Behind the spur | 1861: water. 1869–72: a rectangular platform, u 345–460 and v 21–85, carrying the Collège de la Promenade (1868). | Water until 1876–82 | **Corrected**: dry 1864–66 |
| Shore east of the pier | Plans: bank at v 79–87 for u 333–455. | From Ostervald: v 115–140 | Open point, 35–40 m apart; Ostervald is the measured source and stays |
| Jardin anglais and Le Crêt | Shore within 15–26 m of the model on both later plans. Promenade rows already reach Le Crêt in 1826, with a round point. | From Ostervald; last promenade extension 1830 (INSA) | Not moved; the promenade date is an open point |
| Beaux-Arts quarter | A project only, in pale tint, on the 1869–72 plan; absent in 1861. | Fill 1876–82 | Agrees |
| Bassin and the bay, 1826 | Bassin a closed rectangle near u 18–88, v 55–95; bay shore about 25 m north of the model; shore south of the Bassin near v 125. | Open slot to v 185; shore at v 175–185 | Left to the [1776 stage](history-1776-shore.md) work |
| Place du Port, Rue du Musée, north quay | Drawn in 1861. | 1885 | **Corrected** to 1861 |
| Boine, Comba-Borel, Petit-Catéchisme | Drawn in 1861. | 1885 and 1905 | **Corrected** to 1861 |
| Clos-Brochet, Vieux-Châtel, lower Gibraltar | Drawn in 1861. | 1885 | **Corrected** to 1861 |
| Maladière road | 1861: on about today's line past two gasholders. | Temporary bend until 1885 and 1901 | **Corrected**: today's line from 1861 |
| Rue de la Côte | Absent in 1861, drawn in 1869–72. | 1885 | **Corrected** to 1872 |
| Cassarde, Plan, Pavés, Rocher, lower Pertuis-du-Sault, Maujobia | Drawn in 1869–72. | 1885–1901 | **Corrected** to 1872 |
| Parcs to Vauseyon, Saint-Nicolas, Poudrières, Trois-Portes, Main, Port-Roulant, east Tivoli | Drawn in 1869–72 (west sheet, road recognised only). | 1885–1901 | **Corrected** to 1872 |
| Collège de la Promenade | Absent in 1861, built in 1869–72. | 1868 | Agrees |
| Hôtel Bellevue | Present in 1861. | 1861 | Agrees |
| Built blocks | Many roofs the model completes after 1872 stand on built plots of the 1869–72 plan along the faubourgs, the Terreaux and the Sablons. | First period spread over 1850–1918 | Open point: needs a flat, sharper copy and roof-by-roof matching |

Streets seen on a plan and left as they were, because the plan was unclear or the fit too loose there: Fontaine-André, the upper Rue du Rocher and Rue du Plan, the upper Pertuis-du-Sault and Gibraltar, Ruelle Vaucher, Ruelle du Port, Draizes, Vauseyon, Mille-Boilles, Tunnels, Charmettes, the west end of the Côte, Charles-Knapp and Matile. Streets of the old town visible in 1826 keep their dates until the 1776 work settles them.

## Corrections made

- **Streets.** 23 ways open in 1861 and 43 in 1872 instead of 1885–1905 ([street dates](../src/history/streets/early.ts)). A plan gives "no later than", so these stay in the [amber class](history-road-evidence.md). Petit-Catéchisme moves from the 1905 given by the Baedeker comparison to 1861.
- **Temporary links.** The early bend of the Maladière road ends in 1861. The stand-ins for east Tivoli and Pertuis-du-Sault start in 1872 ([links](../src/history/streets/links.ts)).
- **Railway.** The 15 station strands open in 1872; the Bern line approach stays at 1901.
- **Shore.** The bathing pier, the broad projection, the spur and the ground of the Collège de la Promenade are re-dated as in the table ([shore](../src/history/shore/coast.ts)). Widths and the pace of each fill are estimates.

## The 1861 historical legend

Not transcribed. On the photograph of p. 8 the legend's letters are about 3 pixels high and cannot be read. The same holds for the statistics, the altitudes, the list of public buildings and the scale. Close-up photographs of these blocks are needed; until then no date from the legend is used.

## Open points

- The legend and tables of the 1861 plan, and the completion year printed on the 1869–72 plan.
- Holder and online copy of each plan.
- The moles closing the port mouth from about 1861, and the pier tip 20 m short of the model's.
- The 35–40 m difference east of the pier between these plans and Ostervald.
- The Bassin, the bay and the Seyon delta in 1826 against the 1776 stage.
- Dates of built blocks from the 1869–72 plan.
- The eastern and Serrières sheets of the 1869–72 plan.

Run `node --experimental-strip-types --test tests/unit/time-streets*.test.mjs tests/unit/time-shore.test.mjs` with Node 22.
