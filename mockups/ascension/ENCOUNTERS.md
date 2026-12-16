# The Dragon Tower: encounter table

Every Full run is one Ascension: 5 floors of the 100-floor tower (Ascension N = floors 5N−4 to 5N).
- Floor 1: standard
- Floor 2: standard, then an event
- Floor 3: standard
- Floor 4: elite, then an event
- Floor 5: boss

Standard foes are drawn at random from those whose floor range covers the floor, never the same one twice in a run.

**Power** is the share of a 2-player table's life lost against the encounter, from full life with starter decks, in % (a loss counts 100).
- **Built** rows are measured with `node scripts/sim.js --mode battle --games 4 --power`. That is 60 or more battles each, averaged over every run at the same settings, with about ±5 of noise.
- **Planned** rows are the power intended, on the same scale.

The table lives in `public/campaign.js`. This file is generated from it with `node scripts/sim.js --table`, and `node scripts/sim.js --check` confirms that each Ascension has at least 6 standards, exactly 2 elites and exactly 1 boss, and that power rises.

## Power by Ascension

Ascensions 1–6 are built and playable. Ascensions 7–20 are planned; their averages use the intended powers.

| Ascension | floors | playable | standard pool (avg power) | elites (avg) | boss (power) |
|---|---|---|---|---|---|
| 1 | 1–5 | **yes** | rats, slimes, thorns, swarm, spores, bats (1.8) | ratking, warband (8.5) | ooze (8) |
| 2 | 6–10 | **yes** | slimes, thorns, spores, bats, swarm, scrappers, trappers (2.3) | thornmother, riders (20.5) | colossus (18) |
| 3 | 11–15 | **yes** | bats, scrappers, trappers, hexers, wolves, bandits (7.2) | alpha, bcaptain (23.0) | goblinking (24) |
| 4 | 16–20 | **yes** | trappers, hexers, wolves, bandits, kobolds, kcult (11.2) | trapmaster, coven (34.0) | vael (34) |
| 5 | 21–25 | **yes** | bandits, kobolds, kcult, gnolls, sellswords, crossbows (17.5) | packlord, tamer (37.0) | ssarak (46) |
| 6 | 26–30 | **yes** | kobolds, kcult, gnolls, sellswords, crossbows, harpies, spiders (20.0) | mcaptain, hmatriarch (50.5) | marshal (51) |
| 7 | 31–35 | no | crossbows, harpies, orcs, spiders, mimics, orcarchers (24.5) | orcwarlord, spiderqueen (53.0) | ogrechief (56) |
| 8 | 36–40 | no | orcs, spiders, mimics, orcarchers, ghostarmour, ogres, trolls (26.7) | armoury, mauler (56.0) | emptylord (59) |
| 9 | 41–45 | no | mimics, orcarchers, ghostarmour, ogres, trolls, basilisks, skeletons (29.0) | trollelder, bonecolonel (59.0) | twintrolls (62) |
| 10 | 46–50 | no | ogres, trolls, basilisks, skeletons, ghouls, acolytes (32.3) | matron, necrohand (62.0) | deadbasilisk (65) |
| 11 | 51–55 | no | skeletons, ghouls, acolytes, wraiths, plague, gargoyles (36.7) | ghoullord, plaguedoctor (65.0) | azrakel (68) |
| 12 | 56–60 | no | ghouls, acolytes, wraiths, plague, gargoyles, wyverns, thralls (38.6) | wraithlord, sentinel (68.0) | vesselsorrow (71) |
| 13 | 61–65 | no | plague, gargoyles, wyverns, thralls, elementals, seraphs (41.8) | wyvernqueen, thrallmaster (71.0) | morn (74) |
| 14 | 66–70 | no | wyverns, thralls, elementals, seraphs, golems, giants (45.2) | fallenseraph, stormcaller (74.0) | vesselstorms (77) |
| 15 | 71–75 | no | elementals, seraphs, golems, giants, chimeras, drakes (49.0) | foreman, giantchief (77.0) | ozhar (80) |
| 16 | 76–80 | no | golems, giants, chimeras, drakes, zealots, vampires (52.5) | chimeraalpha, prophet (80.0) | vesselflame (83) |
| 17 | 81–85 | no | chimeras, drakes, zealots, vampires, deathknights, voidspawn (56.0) | countess, drakerider (83.0) | velkis (86) |
| 18 | 86–90 | no | drakes, zealots, vampires, deathknights, voidspawn, bonedrakes, necguard (58.4) | dkcommander, voidherald (86.0) | vesselvoid (89) |
| 19 | 91–95 | no | deathknights, voidspawn, bonedrakes, necguard, lichtouched, revenants (62.0) | bonedrake, stairlich (89.0) | lastchampion (92) |
| 20 | 96–100 | no | bonedrakes, necguard, lichtouched, revenants, bonelegion, shadows (64.0) | chosen, bonecolossus (92.0) | nargis (95) |

## Boss ideas

| Ascension | Boss | Idea |
|---|---|---|
| 1 | Mother Ooze | a large slime that spawns Slimelings every round |
| 2 | Iron Colossus | an iron golem with its drones and hammers (it measured weaker than the Goblin King, so it holds Ascension 2) |
| 3 | The Goblin King | King Grizzletooth, his guard and his endless rabble (first meant for Ascension 2) |
| 10 | The Risen Basilisk | a giant basilisk raised from the dead by the Necromancer (floor 50) |
| 11–19 | Azrakel, the Vessel of Sorrow, Morn, the Vessel of Storms, Ozhar, the Vessel of Flame, Velkis, the Vessel of the Void, the Last Champion | champions and vessels of the Nephilim |
| 20 | Nargis the Necromancer | on the crumbled crown (floor 100) |

## Every encounter

| id | name | kind | floors / Ascension | power | built |
|---|---|---|---|---:|---|
| rats | Rat pack | standard | floors 1–5 | 0 | **built** |
| slimes | Slime puddles | standard | floors 1–9 | 0 | **built** |
| thorns | Creeping thorns | standard | floors 1–8 | 2 | **built** |
| swarm | The swarm | standard | floors 1–10 | 4 | **built** |
| spores | Toadstool ring | standard | floors 2–10 | 1 | **built** |
| bats | Cellar bats | standard | floors 3–11 | 4 | **built** |
| scrappers | Scrapper band | standard | floors 5–14 | 3 | **built** |
| trappers | Goblin trappers | standard | floors 7–16 | 2 | **built** |
| wolves | Wolf pack | standard | floors 9–18 | 12 | **built** |
| hexers | Hexers | standard | floors 10–19 | 10 | **built** |
| bandits | Highway bandits | standard | floors 12–21 | 12 | **built** |
| kobolds | Kobold diggers | standard | floors 15–26 | 13 | **built** |
| kcult | Kobold dragon-cult | standard | floors 17–27 | 18 | **built** |
| gnolls | Gnoll hunting party | standard | floors 19–28 | 18 | **built** |
| sellswords | Sellsword company | standard | floors 20–30 | 21 | **built** |
| crossbows | Crossbow line | standard | floors 22–32 | 23 | **built** |
| harpies | Harpy flock | standard | floors 25–35 | 23 | **built** |
| spiders | Cave spiders | standard | floors 28–38 | 24 | planned |
| orcs | Lesser orc raiders | standard | floors 29–40 | 25 | planned |
| mimics | Mimic hoard | standard | floors 30–41 | 26 | planned |
| orcarchers | Orc skirmishers | standard | floors 31–42 | 26 | planned |
| ogres | Ogre brutes | standard | floors 34–46 | 28 | planned |
| ghostarmour | Ghostly armours | standard | floors 35–45 | 28 | planned |
| trolls | Bridge trolls | standard | floors 37–49 | 30 | planned |
| basilisks | Basilisk brood | standard | floors 40–50 | 32 | planned |
| skeletons | Risen bones | standard | floors 41–54 | 33 | planned |
| ghouls | Ghoul pack | standard | floors 44–56 | 35 | planned |
| acolytes | Necromancer's acolytes | standard | floors 45–58 | 36 | planned |
| wraiths | Wraiths of the stair | standard | floors 49–60 | 38 | planned |
| plague | Plague bearers | standard | floors 50–61 | 39 | planned |
| gargoyles | Gargoyle roost | standard | floors 50–62 | 39 | planned |
| wyverns | Wyvern brood | standard | floors 54–66 | 41 | planned |
| thralls | Nephilim thralls | standard | floors 55–68 | 42 | planned |
| elementals | Storm elementals | standard | floors 59–71 | 45 | planned |
| seraphs | Fallen seraphs | standard | floors 60–72 | 45 | planned |
| golems | Tower golems | standard | floors 64–76 | 48 | planned |
| giants | Hill giants | standard | floors 66–79 | 50 | planned |
| chimeras | Chimera pride | standard | floors 70–82 | 52 | planned |
| drakes | Drake flight | standard | floors 73–86 | 54 | planned |
| zealots | Nephilim zealots | standard | floors 74–87 | 55 | planned |
| vampires | Vampire court | standard | floors 77–89 | 56 | planned |
| deathknights | Death knights | standard | floors 80–93 | 59 | planned |
| voidspawn | Void spawn | standard | floors 81–95 | 60 | planned |
| bonedrakes | Bone drakes | standard | floors 85–98 | 62 | planned |
| necguard | Necromancer's honour guard | standard | floors 88–99 | 63 | planned |
| lichtouched | Lich-touched | standard | floors 89–99 | 64 | planned |
| revenants | Revenant host | standard | floors 90–99 | 64 | planned |
| bonelegion | Dragon-bone legion | standard | floors 94–99 | 65 | planned |
| shadows | Shadows of Nargis | standard | floors 95–99 | 66 | planned |
| ratking | Rat King | elite | Ascension 1 | 6 | **built** |
| warband | Warband | elite | Ascension 1 | 11 | **built** |
| thornmother | Thornmother | elite | Ascension 2 | 21 | **built** |
| riders | Wolf riders | elite | Ascension 2 | 20 | **built** |
| alpha | Pack alpha | elite | Ascension 3 | 32 | **built** |
| bcaptain | Bandit captain | elite | Ascension 3 | 14 | **built** |
| trapmaster | Kobold trapmaster | elite | Ascension 4 | 30 | **built** |
| coven | Black coven | elite | Ascension 4 | 38 | **built** |
| packlord | Gnoll packlord | elite | Ascension 5 | 41 | **built** |
| tamer | Drake-tamer | elite | Ascension 5 | 33 | **built** |
| mcaptain | Sellsword captain | elite | Ascension 6 | 50 | **built** |
| hmatriarch | Harpy matriarch | elite | Ascension 6 | 51 | **built** |
| orcwarlord | Orc warlord | elite | Ascension 7 | 53 | planned |
| spiderqueen | Spider queen | elite | Ascension 7 | 53 | planned |
| armoury | Haunted armoury | elite | Ascension 8 | 56 | planned |
| mauler | Ogre mauler | elite | Ascension 8 | 56 | planned |
| trollelder | Troll elder | elite | Ascension 9 | 59 | planned |
| bonecolonel | Bone colonel | elite | Ascension 9 | 59 | planned |
| matron | Basilisk matron | elite | Ascension 10 | 62 | planned |
| necrohand | Necromancer's hand | elite | Ascension 10 | 62 | planned |
| ghoullord | Ghoul lord | elite | Ascension 11 | 65 | planned |
| plaguedoctor | Plague doctor | elite | Ascension 11 | 65 | planned |
| wraithlord | Wraith lord | elite | Ascension 12 | 68 | planned |
| sentinel | Gargoyle sentinel | elite | Ascension 12 | 68 | planned |
| wyvernqueen | Wyvern queen | elite | Ascension 13 | 71 | planned |
| thrallmaster | Thrall-master | elite | Ascension 13 | 71 | planned |
| fallenseraph | Fallen seraph | elite | Ascension 14 | 74 | planned |
| stormcaller | Storm caller | elite | Ascension 14 | 74 | planned |
| foreman | Golem foreman | elite | Ascension 15 | 77 | planned |
| giantchief | Giant chieftain | elite | Ascension 15 | 77 | planned |
| chimeraalpha | Chimera alpha | elite | Ascension 16 | 80 | planned |
| prophet | Zealot prophet | elite | Ascension 16 | 80 | planned |
| countess | Vampire countess | elite | Ascension 17 | 83 | planned |
| drakerider | Drake rider | elite | Ascension 17 | 83 | planned |
| dkcommander | Death knight commander | elite | Ascension 18 | 86 | planned |
| voidherald | Void herald | elite | Ascension 18 | 86 | planned |
| bonedrake | Bone dragon | elite | Ascension 19 | 89 | planned |
| stairlich | Lich of the stair | elite | Ascension 19 | 89 | planned |
| chosen | Necromancer's chosen | elite | Ascension 20 | 92 | planned |
| bonecolossus | Dragon-bone colossus | elite | Ascension 20 | 92 | planned |
| ooze | Mother Ooze | boss | Ascension 1 | 8 | **built** |
| colossus | Iron Colossus | boss | Ascension 2 | 18 | **built** |
| goblinking | The Goblin King | boss | Ascension 3 | 24 | **built** |
| vael | Hexmother Vael | boss | Ascension 4 | 34 | **built** |
| ssarak | Ssarak the Brood-drake | boss | Ascension 5 | 46 | **built** |
| marshal | The Iron Marshal | boss | Ascension 6 | 51 | **built** |
| ogrechief | Ogre chieftain | boss | Ascension 7 | 56 | planned |
| emptylord | The Empty Lord | boss | Ascension 8 | 59 | planned |
| twintrolls | Gravelgut and Grist | boss | Ascension 9 | 62 | planned |
| deadbasilisk | The Risen Basilisk | boss | Ascension 10 | 65 | planned |
| azrakel | Azrakel, Champion of the Nephilim | boss | Ascension 11 | 68 | planned |
| vesselsorrow | The Vessel of Sorrow | boss | Ascension 12 | 71 | planned |
| morn | Morn the Seraph-killer | boss | Ascension 13 | 74 | planned |
| vesselstorms | The Vessel of Storms | boss | Ascension 14 | 77 | planned |
| ozhar | Ozhar, Champion of the Nephilim | boss | Ascension 15 | 80 | planned |
| vesselflame | The Vessel of Flame | boss | Ascension 16 | 83 | planned |
| velkis | Velkis, Champion of the Nephilim | boss | Ascension 17 | 86 | planned |
| vesselvoid | The Vessel of the Void | boss | Ascension 18 | 89 | planned |
| lastchampion | The Last Champion | boss | Ascension 19 | 92 | planned |
| nargis | Nargis the Necromancer | boss | Ascension 20 | 95 | planned |
