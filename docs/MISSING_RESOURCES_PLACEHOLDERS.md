# Missing Visual Resources & Auto-Wired Placeholder Ledger

All placeholder slots below are **already wired into the UI with clean vector/gradient fallbacks**. Drop the matching file into `resources/` and Mazzaroth will display it automatically on refresh (no code edits required).

---

## 1. Orion — 6 Biblical Hero Class Sprites (`256×256` PNG, transparent background)

Directory: `resources/orion/classes/`
Auto-loaded in `ui/src/components/HabiticaRpgBoard.tsx` (`BIBLICAL_CLASSES[].spritePath`), falling back to a 2-letter monogram crest if absent:

| Class | Exact Path | Recommended Motif |
| --- | --- | --- |
| **Prophet** | `resources/orion/classes/prophet.png` | Scroll of prophecy, mantle & starry staff (Elijah / Daniel) |
| **Crusader** | `resources/orion/classes/crusader.png` | Shield of Faith, breastplate & watchman torch (Ephesians 6 / Joshua) |
| **Samaritan** | `resources/orion/classes/samaritan.png` | Olive-oil flask, Balm of Gilead pouch & healer satchel (Luke 10) |
| **Berean Scribe** | `resources/orion/classes/berean.png` | Open Scripture codex, oil lamp & reed stylus (Acts 17:11 / Ezra) |
| **Shepherd** | `resources/orion/classes/shepherd.png` | Shepherd crook, sling with 5 smooth stones & harp (David) |
| **Pathfinder** | `resources/orion/classes/pathfinder.png` | Brass compass, knotted rope & mountain banner (Caleb) |

### Optional Future Orion Stables & Boss Art (`128×128` or `256×256` PNG)
If you design creature/boss art later, place them under `resources/orion/pets/`, `resources/orion/mounts/`, and `resources/orion/bosses/`:
- **8 Sanctuary Eggs / Pets**: `dove.png`, `lamb.png`, `lion_cub.png`, `eagle.png`, `ibex.png`, `owl.png`, `olive_foal.png`, `camel.png`
- **5 Hatching Elixirs**: `starlight.png`, `golden_manna.png`, `cedar_forest.png`, `sapphire_river.png`, `sinai_ember.png`
- **8 Quest Bosses**: `q1_fog_of_sloth.png`, `q2_giant_of_elah.png`, `q3_walls_of_jericho.png`, `q4_furnace_of_babylon.png`, `q5_tempest_of_galilee.png`, `q6_lions_den.png`, `q7_leviathan_of_doubt.png`, `q8_crown_of_patmos.png`

---

## 2. Terra (`Orbis`) — 10-Journey Story Trail Landmark Photos (`≤800×450` JPEG, `≤120 KB`)

Directory: `resources/landmarks/`
Auto-loaded in `ui/src/workspaces/MapsWorkspace.tsx` (`/resources/landmarks/${slug}.jpg`) with Ken Burns pan-zoom inside the Story Player card (falls back to tactical radar gradient when missing):

- **1. Ministry of Jesus (`jesus_ministry` — 12 stops)**:
  `bethlehem_nativity.jpg`, `nazareth_ridge.jpg`, `bethabara_jordan_river.jpg`, `judean_wilderness.jpg`, `cana_of_galilee.jpg`, `capernaum_north_shore.jpg`, `sea_of_galilee_bethsaida.jpg`, `caesarea_philippi_hermon.jpg`, `sychar_jacob_s_well_samaria.jpg`, `jericho_oasis.jpg`, `bethany_mount_of_olives.jpg`, `jerusalem_temple_mount.jpg`
- **2. The Exodus Route (`exodus_route` — 11 stops)**:
  `goshen_rameses.jpg`, `succoth_wadi_tumilat.jpg`, `red_sea_crossing_bitter_lakes.jpg`, `marah_bitter_waters.jpg`, `elim_oasis_12_springs.jpg`, `rephidim_wadi_feiran.jpg`, `mount_sinai_horeb.jpg`, `kadesh_barnea.jpg`, `ezion_geber_gulf_of_aqaba.jpg`, `mount_nebo_plains_of_moab.jpg`, `gilgal_ancient_jericho.jpg`
- **3. Paul’s Third Missionary Journey (`paul_third` — 13 stops)**:
  `antioch_syria.jpg`, `tarsus_cilician_gates.jpg`, `iconium_galatia.jpg`, `ephesus_asia.jpg`, `troas_aegean_port.jpg`, `philippi_via_egnatia.jpg`, `thessalonica.jpg`, `corinth_achaia.jpg`, `troas_return_voyage.jpg`, `miletus.jpg`, `rhodes_patara.jpg`, `tyre_caesarea_maritima.jpg`, `jerusalem.jpg`
- **4. Abraham’s Call (`abraham_call` — 8 stops)**:
  `ur_of_the_chaldees.jpg`, `babylon_euphrates_corridor.jpg`, `haran_upper_mesopotamia.jpg`, `damascus_oasis.jpg`, `shechem_oak_of_moreh.jpg`, `bethel_ai_ridge.jpg`, `hebron_oaks_of_mamre.jpg`, `beersheba_well_of_the_oath.jpg`
- **5. Elijah’s Flight (`elijah_flight` — 5 stops)**:
  `mount_carmel.jpg`, `jezreel_valley.jpg`, `beersheba.jpg`, `mount_horeb_sinai.jpg`, `wilderness_of_damascus.jpg`
- **6. David’s Wilderness Exile (`david_exile` — 6 stops)**:
  `bethlehem_hills.jpg`, `nob_priest_city.jpg`, `cave_of_adullam.jpg`, `en_gedi_cliffs.jpg`, `ziklag_negev.jpg`, `hebron.jpg`
- **7. Nehemiah’s Jerusalem Wall Survey (`nehemiah_wall` — 5 stops)**:
  `susa_persian_palace.jpg`, `valley_gate.jpg`, `dung_gate.jpg`, `water_gate.jpg`, `temple_mount.jpg`
- **8. Seven Churches of Revelation (`seven_churches` — 8 stops)**:
  `island_of_patmos.jpg`, `ephesus.jpg`, `smyrna.jpg`, `pergamum.jpg`, `thyatira.jpg`, `sardis.jpg`, `philadelphia.jpg`, `laodicea.jpg`
- **9. Reformation & Advent Heritage (`reformation_heritage` — 4 stops)**:
  `wittenberg.jpg`, `worms.jpg`, `geneva.jpg`, `battle_creek.jpg`

---

## 3. Academy (`JYM / Tiro`) — Fieldcraft & Medical Diagrams (`1:1` JPEG, EN + `_jp`)

Directory: `resources/educational/`
The 9 knot & hitch diagrams (`bowline`, `clove_hitch`, `figure_8`, `granny`, `overhand`, `square`, `square_vs_granny`, `timber_hitch`, `two_half_hitches` + `_jp.jpeg`) are already connected and live.
Five non-knot module diagrams currently show a clean dashed blueprint slot until their `1:1` JPEGs are added (auto-switches to `_jp.jpeg` when UI language is `JA`):

| Course Module | English File | Japanese File |
| --- | --- | --- |
| **Companion Navigation (`m2-2`)** | `resources/educational/topo_contour_saddle_ridge.jpeg` | `resources/educational/topo_contour_saddle_ridge_jp.jpeg` |
| **Explorer Campcraft (`m3-1`)** | `resources/educational/teepee_vs_logcabin_lay.jpeg` | `resources/educational/teepee_vs_logcabin_lay_jp.jpeg` |
| **Ranger Pioneering (`m4-1`)** | `resources/educational/square_lashing_frapping.jpeg` | `resources/educational/square_lashing_frapping_jp.jpeg` |
| **Voyager First Aid (`m5-1`)** | `resources/educational/patient_assessment_flowchart.jpeg` | `resources/educational/patient_assessment_flowchart_jp.jpeg` |
| **Guide Expedition (`m6-1`)** | `resources/educational/expedition_risk_matrix.jpeg` | `resources/educational/expedition_risk_matrix_jp.jpeg` |

---

## 4. Terra (`Silvae`) — 12 Species Without Open-Licensed Research-Grade Photos

Directory: `resources/terra-silvae/images/<species-id>/1.jpg`
Out of 305 species in `resources/terra-silvae/plants.json`, 293 have verified local photos (`846` JPEGs). Re-running `documentation/data/tools/terra_silvae_fetch.py` or dropping a `≤1100px` JPEG for the 12 zero-photo species automatically fills their atlas cards.
