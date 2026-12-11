# Nebeský terminál

Snímky: `game|result|shop-phone|desktop.webp`. Zdroj: `index.html?s=game|result|shop`, rendery `render/` (Blender + mraky ve WebGL), obrázky `img/` (0,5 MB).

**Myšlenka.** Světlý dopravní terminál nad mraky. Deska je tlustá skleněná paluba na tryskách, vznáší se a vrhá stín hluboko na mraky. Doky jsou kulaté přistávací plošiny, doručenou zásilku z plošiny odnese dron. Tahy ukazuje letištní překlápěcí tabule připevněná k desce. Výhra je scéna (tři hvězdy na plošině, dron odlétá) a doručenka místo karty.

**Síla.** Prostředí s obzorem a skutečnou hloubkou, od Skla se pozná na první pohled. Modrá, oranžová a zelená jsou jen na dílcích, docích a dronu. Magnet a dok mají jeden obrázek pro všechny čtyři strany (dnes 16, tady 4). Tabule, plošina a dron nejsou dekorace: počítadlo, cíl a odměna.

**Riziko.** Pozadí je bohatší než dnes; na telefonu je vidět hlavně nahoře a dole. Modrá zásilka je nejblíž barvě desky. Šipka doku je uvnitř plošiny a na malém telefonu drobná. Ověřeno jen 390 × 844 a 1440 × 900; nízké okno a 360 px ne.

**Stavba navíc**
- Obrázky: pozadí na výšku a na šířku (5 světů = 10 obrázků, nebo jedno a posun barvy), deska krájená po polích jako dnes, 15 zásilek, spínač a brána v tomto pohledu (kamera 60° místo 68°), dron ve 3 barvách, plošina, hvězdy, náhledy do obchodu.
- Pohyb: odlet dronu (asi 900 ms, neblokuje další tah), překlopení číslice, houpání desky 2 px (vypne ho Omezit pohyb). Rozhraní: HUD, výsledek a obchod se skládají znovu, pravidla a ukládání se nemění.

**Co změnily skilly**
- `game-ui-ux`: HUD je ukotvený v rozích a u desky, žádný panel; stejný princip na telefonu i počítači; stav nikdy jen barvou (symbol, šipka, fajfka).
- `game-feel`: odměna po stupních: tah překlopí číslici, doručení vyšle dron, jen výhra dostane celou scénu. Žádné otřesy.
- `create-game-assets`: jeden pohled, jedno světlo zleva shora a jedna sada materiálů pro všechno; nejdřív zkušební náhled ve hře, pak celá řada.

**K rozhodnutí:** v obchodě je řada Místo s Nočním skladem. Cena 1000 a názvy desek Azur a Grafit jsou návrh. Vzhled Led v náhledu je ještě ze Skla (kamera 68°).
