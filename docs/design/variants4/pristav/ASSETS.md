# Přístav: obrázky do hry

Mockup má scénu v jednom obrázku (`img/`). Pro hru se rozloží takhle; cíl je do 4 MB, odhad 3,2 MB. Formát WebP.

| Soubor | Rozměr px | Alfa | Použití | Odhad kB |
|---|---|---|---|---:|
| bg-wide | 2560 × 1600 | ne | pozadí na šířku: nebe, moře, molo, náklad, nosník; střed klidný | 450 |
| bg-tall | 1290 × 2796 | ne | pozadí na výšku | 350 |
| deck | 1200 × 1200 | ano | skleněná paluba 3 × 3 pole, krájí se po polích pro každou mřížku | 160 |
| deck-rose, deck-smoke, deck-gold | 1200 × 1200 | ano | desky z obchodu | 480 |
| deck-shadow | 600 × 600 | ano | stín paluby na molu | 20 |
| parcel-1..5-a/b/c | 384 × 384 | ano | 15 zásilek (5 vzhledů), i náhledy v obchodě | 270 |
| dock-a/b/c-n/e/s/w | 384 × 384 | ano | doky | 190 |
| magnet, magnet-down, magnet-toggle | 384 × 384 | ano | magnety; šipka je SVG | 50 |
| hatch, crate, gate-open, gate-closed, switch | 384 × 384 | ano | zeď, bedna, brána, spínač | 90 |
| sign-s, sign-m, sign-tag | 600 × 300 | ano | smaltované cedule a cenovka, 9-slice | 90 |
| chain, girder | 64 × 256, 512 × 192 | ano | opakovaný řetěz a nosník | 40 |
| rail-wide, rail-tall, knob, knob-down, knob-off | 1200 × 220, 256 × 256 | ano | teaková lišta a knoflíky | 150 |
| button-green, button-cream (+ down) | 840 × 180 | ano | hlavní tlačítko a reklama za odměnu, 9-slice | 80 |
| sheet | 1200 × 1400 | ano | doručenka, natahuje se svisle | 160 |
| stall-wide, stall-tall | 1800 × 1360, 1140 × 1120 | ano | kontejner obchodu | 420 |
| star, star-empty, coin, chest, chest-open | 512 × 512 | ano | odměny | 110 |
| hook-load, gull, flowers-l, flowers-r | 400–700 | ano | pohyblivé okolí a popředí | 160 |

## Blok stylu (vložit beze změny do každého promptu)

> Stylized high-end 3D render for a casual puzzle game, sunny morning at a Mediterranean cargo pier. Long lens, straight front view, horizon level, verticals vertical. One warm sun from the upper left, soft sky fill, warm rim light from the sea behind on the right, soft contact shadows. Materials: polished brass, cream and navy vitreous enamel with small slotted screws, honey teak planks, white porcelain, pale aqua glass, kraft paper tied with string, natural rope. Clean rounded shapes, fine bevels, crisp tactile detail, no grunge. Palette: sky azure, sea turquoise, cream #F2E6C9, navy #10264F, brass #D9A544, teak #B07A45; containers in muted teal and dusty coral. Saturated blue, orange and green only on game pieces. No text, no letters, no logos, no people.

## Prompty, dávka 1

1. **bg-wide** (2560 × 1600, neprůhledné): `[blok stylu]` Wide harbour view, pier of teak planks in the lower third running to the horizon, rope railing, turquoise sea, white cumulus clouds on a blue sky. A cream riveted crane girder with a navy stripe across the very top edge, two small brass ship lamps under it. Left: stacked muted teal and dusty coral containers, oak barrel with a lantern, life ring, rope coil, navy bollard. Right: distant lighthouse, hazy sailing ship, a stack of stamped kraft parcels. Pink bougainvillea out of focus in the upper right and lower left corner. Keep the middle 60 % empty and calm.
2. **bg-tall** (1290 × 2796, neprůhledné): `[blok stylu]` The same harbour in portrait. Girder in the top 4 %, sky with clouds below it, hazy hill town on the left and lighthouse on the right at 24 % of the height, calm sea in the middle, teak pier from 73 % down, bollard in the lower left and two kraft parcels in the lower right corner. Keep the middle empty.
3. **stall-wide** (1800 × 1360, průhledné): `[blok stylu]` Front view of an open muted teal shipping container used as a shop, doors wide open, interior of teak planks lit by small warm bulbs, two empty teak shelves with a brass edge, steel corner castings.
4. **stall-tall** (1140 × 1120, průhledné): `[blok stylu]` The same container, nearly square, doors cropped, two empty shelves.
5. **sheet** (1200 × 1400, průhledné): `[blok stylu]` A hanging sheet of thick cream paper held by a teak rod with brass caps and two brass clips, airmail stripes in navy and coral along the top and bottom, perforated lower edge, one teal postage stamp with an abstract circle and a round cancel mark in the upper right, the rest empty.
6. **hook-load** (500 × 900, průhledné): `[blok stylu]` Cream crane hook block with steel cables and hook, four rope slings, a teak pallet with three kraft parcels.

## Prompty, dávka 2

1. **deck** (1200 × 1200, průhledné): `[blok stylu]` Square deck of thick pale aqua glass seen straight on, tilted back 17 degrees, 3 × 3 shallow rounded wells, glowing aqua edge, double brass rail around it, steel and brass lifting lug in each corner.
2. **sign-m** (600 × 300, průhledné): `[blok stylu]` Empty cream enamel plate with a navy border, thin navy inner line and a slotted brass screw in each corner.
3. **rail-wide** (1200 × 220, průhledné): `[blok stylu]` Empty teak control rail with rounded brass edge and four brass screws.
4. **knob** (256 × 256, průhledné): `[blok stylu]` Round white porcelain push button in a polished brass ring, straight front view, empty face.
5. **button-green** (840 × 180, průhledné): `[blok stylu]` Wide domed deep green enamel button with a thin navy gap and brass rim, empty.
6. **button-cream** (840 × 180, průhledné): `[blok stylu]` The same button in cream enamel with a navy rim, empty. Pro reklamu za odměnu, nikdy zelené.

Zásilky, doky, magnety, zdi a odměny se negenerují, renderují se z `render/board.py` a `render/harbour.py`, aby seděly na mřížku.

## Původ a licence

- Vlastní modely a rendery: `render/` (Blender `bpy` 5.2).
- Poly Haven, CC0 (polyhaven.com/license): nebe kloofendal_48d_partly_cloudy_puresky (přebarvené), textura raw_plank_wall, modely lifebuoy, wine_barrel_01, Lantern_01, ship_pinnace, treasure_chest. Stažené soubory nejsou v repozitáři; `render/kit.py` je čeká ve složce `SRC`, nebe připravuje `render/sky.py`.
- Písma Paytone One a Nunito, SIL OFL 1.1. Ikony Lucide, ISC.
