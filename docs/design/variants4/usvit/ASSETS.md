# Ranní směna: obrázky

Všechny obrázky jsou vlastní rendery z Blenderu (`render/kit.py`, `render/scene.py`, `render/tone.py`, `render/bars.py`; listy z Poly Haven se čekají ve složce `ph/` vedle `render/`). Nic placeného.

| Co | Zdroj | Licence |
|---|---|---|
| Listy: `pachira_aquatica_01`, `calathea_orbifolia_01` | polyhaven.com | CC0 |
| Písmo Saira Stencil One (čísla, nápisy), Saira 600/700 (texty), s češtinou | balíčky `@fontsource` | SIL OFL 1.1, `fonts/*-LICENSE.txt` |
| Ikony | Lucide | ISC |

## Rozklad pro hru (odhad, cíl do 4 MB celkem)

V návrhu je celá obrazovka jeden obrázek. Ve hře se rozloží takto, aby šly desky různě velké a dílky se hýbaly:

| Soubor | Rozměr px | Alfa | Kde | Odhad |
|---|---|---|---|---|
| `hall-wide`, `hall-tall` | 1920×1200, 1080×2000 | ne | pozadí bez stroje, 5 světů jako jiné denní světlo | 10 × 160 kB |
| `frame-wide`, `frame-tall` | 1800×1500, 900×1100 | ano | rám stroje, devět řezů: rohy mosaz, hrany hliník | 2 × 160 kB |
| `glass` | 900×900 | ano | skleněná deska, řezy po polích, 4 vzhledy | 4 × 60 kB |
| `machine-legs`, `belt-left`, `belt-right` | 1400×500, 2 × 700×500 | ano | nohy a pásy pod rámem (pásy jen desktop) | 180 kB |
| `console` + `key-round`, `key-gold`, `key-cream` | 1200×260, 3 × 320×200 | ano | pult, klávesy ve stavech klid a stisk | 130 kB |
| `tally-wide`, `tally-tall`, `drum` | 560×800, 900×420, 180×300 | ano | počitadlo, otočný válec | 130 kB |
| `sign`, `coin`, `star`, `star-empty` | 520×200, 3 × 256×256 | ano | závěsné štítky, odměny | 70 kB |
| `robot` | 800×700 | ano | ruka s balíkem | 80 kB |
| `parcel-<1–5>-<a–c>` | 15 × 302×302 | ano | dílky, 5 vzhledů | 15 × 22 kB |
| `wall`, `crate`, `switch`, `gate-open`, `gate-closed` | 5 × 302×302 | ano | prvky desky | 70 kB |
| `key-<n,e,s,w>`, `toggle-<…>`, `dock-<a–c>-<n,e,s,w>` | 20 × 252×252 | ano | magnety a doky | 20 × 14 kB |
| `waybill`, `cabinet` | 1100×800, 1300×1100 | ano | doručenka, vitrína obchodu | 160 kB |
| `leaves-left`, `leaves-right` | 2 × 600×500 | ano | popředí | 80 kB |

Součet je zhruba 3,4 MB, první načtení (jeden svět, jedna orientace, jeden vzhled) asi 1 MB.

## Blok stylu (vkládá se beze změny do každého promptu)

> Semi-realistic glossy 3D render for a casual puzzle game. A bright glass-roofed parcel sorting hall on a golden early morning. Warm low sun from behind on the right, soft skylight key from the upper left, gentle bounce from below. Materials: brushed aluminium, polished brass, deep teal enamel, cream enamel, thick aqua-blue glass, kraft cardboard. Small rivets, slotted screws, amber light strips. Rounded, chunky, friendly shapes with rolled edges. Saturated but natural colours, crisp focus, light bloom on highlights. No text, no letters, no logos, no people, no watermark.

## Prompty

Dávka 1 (pozadí a stroj):
1. **hall-wide** – [blok stylu] Empty interior, one-point perspective with the vanishing point right of centre, teal steel arches and a glass vault, sky from golden horizon to blue, a great arched window far behind, conveyor belts with cardboard parcels and racks along both sides, two small cream robot arms far away, polished stone floor with sun streaks and roof shadows. The centre is calm, it will be covered. 1920×1200, opaque.
2. **hall-tall** – [blok stylu] The same hall seen straight on, the arched window with the sun at the top centre, brass pendant lamps, floor at the bottom tenth. The middle is calm. 1080×2000, opaque.
3. **frame-wide** – [blok stylu] Front view of an empty rounded rectangular machine frame, brushed aluminium sides with rivets, polished brass corner plates with slotted screws, thin brass lip and an amber light line inside, frame depth visible at the bottom edge. Opening fully transparent. 1800×1500, transparent.
4. **tally-wide** – [blok stylu] Front view of an upright brass and teal enamel counter box, two blank cream number wheels behind a brass window, three round brass sockets in a row, a blank cream plate below, two brass brackets and a hose on the right. 560×800, transparent.
5. **robot** – [blok stylu] Cream enamel industrial robot arm with brass joints and navy bands reaching in from the right edge, two-finger brass gripper holding a kraft parcel with a postage stamp, a postmark ring and a blank label. 800×700, transparent.
6. **leaves-left** – [blok stylu] Lush green leaves growing in from the lower left corner, slightly out of focus, backlit. 600×500, transparent.

Dávka 2 (ovládání a odměny):
1. **console** – [blok stylu] Front view of a wide low control panel, teal enamel inset, brass rim, brushed aluminium body, empty surface. 1200×260, transparent.
2. **key-round** – [blok stylu] One round domed cream enamel push button in a polished brass bezel, blank. 320×320, transparent.
3. **key-gold** – [blok stylu] One wide pill-shaped glossy golden push button in a brass bezel, blank. 640×220, transparent.
4. **dock-a-n** – [blok stylu] Top-down square brushed aluminium bracket with a brass edge and a glowing cobalt-blue glass window at its lower side showing a raised white circle, dark chevron pointing up above it. 252×252, transparent. Další: oranžová s trojúhelníkem, zelená s kosočtvercem, čtyři směry.
5. **parcel-1-a** – [blok stylu] Top-down glossy cobalt-blue glass cube with rounded edges, inset top face and a raised white circle, south side visible, soft blue light spilling under it. 302×302, transparent. Další: oranžová s trojúhelníkem, zelená s kosočtvercem.
6. **waybill** – [blok stylu] Blank cream paper delivery note with a perforated top and bottom edge, held by two brass clips, very slightly rotated. 1100×800, transparent.

Dávka 3 (pozadí světů 2–5, vždy `hall-wide` i `hall-tall`, stejný záběr jako dávka 1, jen jiné světlo; lze i přebarvit jeden render):
1. **hall-2 poledne** – [blok stylu, místo rána jasné poledne] The same hall, clear blue sky, white sunlight from high above, short crisp shadows.
2. **hall-3 západ** – [blok stylu, místo rána západ slunce] The same hall, coral and lilac sky, low orange sun, long shadows across the floor.
3. **hall-4 soumrak** – [blok stylu, místo rána světlý soumrak] The same hall, light periwinkle sky, brass lamps glowing warm, still bright and readable.
4. **hall-5 mráz** – [blok stylu, místo rána zimní ráno] The same hall, pale icy sky, frost on the glass edges, cool white light, a hint of snow outside.
