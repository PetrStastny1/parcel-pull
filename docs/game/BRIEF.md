# Parcel Pull

## Zadání od Petra

> Navrhni logickou hru pro herní portály. Jen navrhni.

## 1. Shrnutí

Klepni na okrajový magnet, posuň všechny krabice v jeho pruhu o jedno pole a doruč každou do doku stejné barvy.

Jádro je pořadí tahů na sdílených trasách. Když krabice opustí desku, uvolní místo za sebou a dok funguje dál jako magnet. Ze snímku nebo animace má být poznat, že jeden magnet táhne dvě krabice a že jiný magnet přesměruje jednu z nich na křížení. Nejbližší hry používají okrajové magnety pro vedení robota bludištěm nebo dávají robotům schopnosti po dosažení doků. Identitu Parcel Pull tvoří pevné okrajové ovladače, jednotný krok o jedno pole a doručení, které uvolní desku. [Průzkum konkurence](RESEARCH.md)

Pro příležitostné hráče hlavolamů, sezení 2–10 minut, jednotlivé desky přibližně 10–90 sekund. Statická hra HTML5 pro CrazyGames nebo Poki, myš, dotyk i klávesnice, anglické a české UI, telefon i počítač, na výšku i na šířku.

## 2. Herní smyčky

- Klepnutí vybere magnet. Během 160 ms se zvýrazní jeho pruh a krabice udělají společný krok. Doručení dostane vlastní zvuk a dok potvrdí splnění.
- Deska začíná s viditelnými krabicemi i všemi ovladači. Hráč hledá pořadí tahů a může se kdykoli vrátit o krok nebo restartovat. Po doručení poslední krabice se nabídne pokračování.
- Kampaň má 100 pevných úrovní. Úrovně 1–40 jsou původní desky, úrovně 41–100 postupně přidávají bednu, přepínací magnet a spínač s bránou podle §3 a §5. Hráč se vrací pro další desku nebo pro 3 hvězdy na rozehrané či již vyřešené desce.

## 3. Pravidla

Mřížka má 3–5 sloupců a 2–4 řádky. Pole je volné, obsazené jednou krabicí nebo zdí. Každá zásilka `A`, `B`, `C` (v záznamu úrovně, hráč vidí jen barvu: cyan, jantarová, magenta) má v jedné úrovni právě 1 krabici a 1 odpovídající dok. Na některých pozicích vně hran stojí okrajové magnety. Dok je magnet v barvě své zásilky. Neutrální magnet má šipku a žádnou cílovou krabici. Magnet může být aktivován libovolně opakovaně.

1. Vyber jeden magnet. Jeho pruh je právě řádek nebo sloupec, který se s ním stýká.
2. Projdi pole pruhu od pole u magnetu k protějšímu okraji. Každou krabici zpracuj jednou. Krabice nejblíž okraji v jeho prvním poli může opustit desku jedině tehdy, když je magnet dokem její zásilky (stejná barva). Krabice na dalších polích se posune o právě 1 pole k magnetu, pokud je cílové pole v okamžiku vyhodnocení volné.
3. Pozdější krabice může vstoupit do pole, které právě uvolnila dřívější krabice. Změny se vykreslí společně. Krabice, která se teprve posunula na kraj, potřebuje k doručení další tah.
4. Jakmile na desce žádná krabice nezbývá, vyhodnoť výhru. Za úspěšný tah, který změní alespoň jednu pozici nebo doručí zásilku, přičti 1 bez ohledu na počet přesunutých krabic.
5. Mezi tahy má hráč neomezené `Undo` a `Restart`. Undo obnoví předchozí pozice i počet tahů. Restart vrátí vstupní stav a vynuluje tahy i historii. 
6. Úroveň nejde prohrát: nemá čas, životy ani limit tahů. Počet tahů rozhoduje jen o hvězdách (§7). Když výhra z nové polohy už dosažitelná není, hra zvýrazní `Undo`; žádné okno se neotevře a nápověda v tomto stavu nic neúčtuje, jen nabídne `Undo`.

| Situace | Výsledek |
|---|---|
| Sousední krabice v řadě, před první volno | Všechny navazující krabice se pohnou o 1 pole. |
| Zeď v pruhu | Krabice přes zeď nepřejde. Každý další úsek pruhu se dál vyhodnotí podle volnosti polí. |
| Jiná krabice v krajním poli doku | Zůstane na desce. Krabice, které za ní nemají volné pole, stojí. |
| Odpovídající krabice v krajním poli | Opustí desku a sousední krabice může ihned obsadit uvolněné pole. |
| Neutrální nebo splněný magnet | Dál posouvá pruh o 1 pole, na kraji z něj žádná další krabice nevypadne. |
| Prázdný pruh nebo všechny krabice blokované | Pulz 100 ms, bez započtení tahu a bez zápisu do historie. |
| Reálný dotyk začne na tlačítku a skončí mimo něj | Žádný tah. |
| Poslední zásilka doručena | Výhra. Postup se uloží před zobrazením výsledku. |

### Nové prvky (úrovně 41–100)

Úrovně 1–40 žádný z těchto prvků nemají a hrají se beze změny. Desky bez nových prvků mají stejná pravidla i klíče stavů jako dřív.

- **Volné pole** je pole bez zdi, bez krabice nebo bedny a bez zavřené brány. Platí pro přitahování i odpuzování.
- **Bedna** (nejvýše 1 na desku) je pohyblivá překážka bez barvy zásilky. Magnet ji v pruhu táhne stejně jako krabici o 1 pole, blokuje ostatní a je jimi blokována. Desku nikdy neopustí, ani v krajním poli doku. Na výhru nemá vliv: výhra nastane, jakmile nezbývá žádná krabice, i když bedna zůstane na desce. Tah, který posune jen bednu, je účinný: počítá se do tahů, zapíše se do historie a přepínacímu magnetu přepne polaritu.
- **Přepínací magnet** (nejvýše 2 na desku, jen neutrální) začíná v režimu přitahování. Po každém účinném tahu tímto magnetem se jeho polarita přepne. Bezvýsledný tah polaritu nemění. Při odpuzování se pruh projde od protějšího okraje směrem k magnetu a každá krabice nebo bedna se posune o 1 pole od magnetu, pokud je cílové pole v okamžiku vyhodnocení volné. Pozdější kus může vstoupit do pole, které uvolnil dřívější. Na protějším okraji nic nevypadne, ani když tam stojí dok stejné barvy. Polarita je součást stavu: Undo ji vrací, Restart vrátí výchozí polaritu všech přepínacích magnetů.
- **Spínač a brána** (nejvýše 1 dvojice). Brána je v daném tahu otevřená, právě když na začátku tahu stojí na spínači krabice nebo bedna. Během tahu se stav brány nemění, ani když kus spínač opustí nebo na něj vstoupí. Zavřená brána blokuje vstup jako zeď. Co v bráně stojí, může odejít vždy, takže krabici v bráně na krajním poli lze doručit i při zavřené bráně. Spínač je běžné pole, na které lze vstoupit. Na začátku nestojí na spínači ani v bráně žádná krabice ani bedna. Zobrazený stav brány je stav platný pro příští tah.

## 4. Ovládání

Myš a dotyk aktivují magnet kliknutím či klepnutím. Pevná šipka každého ovladače ukazuje směr přitažení, barva doku značí přijímanou krabici. Poloha kurzoru ani délka stisku směr nemění. Tab prochází ovladače po obvodu od severní hrany zleva ve směru hodinových ručiček, pak ovládací panel. Enter a mezerník aktivují zaměřené tlačítko. `Z` vrací tah, `R` restartuje, `P` nebo Escape otevře pauzu během hry a Escape zavře dialog podle §10 (dělá totéž co křížek). Horní lišta (§10) je v pořadí Tab za ovládacím panelem. U nápovědy odpovídá pokračování, u čekání na reklamu nemá žádný účinek. Klávesové zkratky platí jen v zaměřené hře, bez opakování při držení klávesy. Fokus má viditelný rámeček.

Dotykové cíle jsou minimálně 44 × 44 CSS px. Během pohybu (160 ms) nebo bezvýsledného pulzu (100 ms) se další vstup k tahu, Undo a Restart zahodí. Po animaci přijme další samostatnou aktivaci i na stejném magnetu. Zrušení dotyku, gesto mimo ovladač a dotek mřížky nemění stav. Dialog, reklama a skrytá karta blokují vstupy do plochy.

## 5. Úrovně a obtížnost

Následující schéma určuje bajtově čitelné zápisy. `grid` čteme shora dolů a zleva doprava, `.` je volno a `#` je zeď. `docks` lze řadit libovolně. Řešič řadí akce podle stran `N,E,S,W`, pak podle stoupajícího indexu. `N` a `S` používají sloupce zleva od 1, `E` a `W` řádky shora od 1. Chybějící symbol je neutrální magnet. V `grid` je `X` bedna, `+` spínač a `G` brána. Přípona `T` u neutrálního magnetu (například `W2T`) značí přepínací magnet.

```json
{
  "type": "object",
  "additionalProperties": false,
  "required": ["grid", "docks"],
  "properties": {
    "grid": {
      "type": "array", "minItems": 2, "maxItems": 4,
      "items": {"type": "string", "pattern": "^[.#ABCX+G]{3,5}$"}
    },
    "docks": {
      "type": "array", "minItems": 1, "maxItems": 10, "uniqueItems": true,
      "items": {"type": "string", "pattern": "^[NESW][1-5]([ABC]|T)?$"}
    }
  }
}
```

Doplňková validace vyžaduje stejně dlouhé řádky, nejvýše 1 magnet na daném okraji pole, platné indexy a ke každému použitému symbolu právě 1 krabici a 1 dok. Alespoň 1 krabice. Nejvýše 1 bedna. Spínač a brána jsou vždy oba, nebo ani jeden, nejvýše 1 dvojice. Nejvýše 2 přepínací magnety a přípona `T` jen u magnetu bez symbolu. Krabice ani bedna nemůže začínat na spínači ani v bráně, protože každé pole zápisu nese jen jeden znak. Pozice magnetu může sousedit i se zdí, pokud lze jeho pruh použít. ID je pozice od 1 v manifestu. Minima a tabulky vzdáleností vytvoří řešič příkazem `npm run generate:tables` (§14).

### Prvních 12 úrovní

```json
[
  {"grid": ["A..", "..."], "docks": ["W1A"]},
  {"grid": [".A.", "..."], "docks": ["W1", "S1A"]},
  {"grid": ["...", "...", "BA."], "docks": ["N3A", "E3B", "N2", "E1"]},
  {"grid": ["B.A", "...", "..."], "docks": ["S2A", "E3B", "E1", "E2", "W1"]},
  {"grid": ["....", ".AB.", "...."], "docks": ["N1A", "E1B", "E2", "W1", "W2"]},
  {"grid": ["A...", ".#..", ".B.."], "docks": ["N3A", "E1B", "W3", "N2", "N1"]},
  {"grid": [".A..", ".#..", "....", "...B"], "docks": ["N1A", "W2B", "N4", "E1", "W3", "S3"]},
  {"grid": ["..B#", "A...", "....", "...."], "docks": ["S2A", "E3B", "N1", "E1", "W1", "E4", "W2"]},
  {"grid": ["....", ".#..", ".A.#", "B..."], "docks": ["N1A", "S2B", "E1", "S3", "S1", "E2", "W3"]},
  {"grid": ["A.#.", "...B", ".#..", "..C."], "docks": ["N1A", "N2B", "W1C", "S4", "W4", "E4", "E2"]},
  {"grid": [".#C#.", ".....", "B.A..", "....."], "docks": ["N1A", "W4B", "W1C", "W3", "E3", "S4", "E1", "S3"]},
  {"grid": [".A...", "..C..", "B.#.#", "....."], "docks": ["N3A", "W4B", "N1C", "W2", "E1", "S4", "N2", "S3"]}
]
```

Úroveň 1 doručí zásilku jedním klepnutím. Úroveň 2 učí krok o jedno pole, neutrální magnet a první odbočení. Úroveň 3 přidá druhou barvu a ukáže emergentní společný pohyb dvou krabic i blokování cizího doku. Úrovně 4–5 kombinují křížení a protilehlé magnety. Úroveň 6 přidá zeď. Úrovně 7–9 procvičují pořadí a obcházení překážek. Úroveň 10 přidá třetí barvu. Od úrovně 11 rostou kombinace dosavadních prvků.

| Úrovně | Formát | Minimum tahů od startu | Počet stejně krátkých řešení |
|---|---|---:|---:|
| 1–2 | Výukové, 1 krabice | 2–3 | 1 |
| 3–5 | 2 krabice, bez zdí | 6–8 | 1–5 |
| 6–9 | 2 krabice, 1–2 zdi | 9–11 | 1–8 |
| 10–16 | 3 krabice, 1–2 zdi | 12–16 | 1–16 |
| 17–28 | 3 krabice, 1–3 zdi | 14–19 | 1–24 |
| 29–40 | 3 krabice, 1–3 zdi | 17–24 | 1–32 |

Úrovně 13–40 vzniknou před sestavením a vybrané desky se uloží do manifestu. Generátor začíná samostatně pro fáze 13–16, 17–28 a 29–40 s 32bitovým bezznaménkovým stavem 172721, 172722 a 172723. Při losování provede xorshift32 postupně XOR s posunem vlevo o 13, logickým posunem vpravo o 17 a posunem vlevo o 5. Po každé operaci zachová dolních 32 bitů a pro výběr z rozsahu 0 až `n - 1` vrátí nový stav modulo `n`.

1. V každém pokusu ve fázi 13–16 losuje šířku jako `4 + draw(2)`, v dalších je šířka 5. Výška je vždy 4. Pak losuje počet magnetů `6 + draw(4)` a počet zdí `1 + draw(2)` pro 13–16 nebo `1 + draw(3)` pro ostatní.
2. Sestaví seznam všech pozic magnetů v pořadí stran `N,E,S,W` a rostoucích indexů a seznam polí po řádcích. Samostatně zamíchá nejdříve pozice magnetů, pak pole. Pro oba seznamy použije Fisher–Yates od posledního indexu `i` do 1 a prohodí pozice `i` a `draw(i + 1)`. Z prvního seznamu vezme vylosovaný počet magnetů, první tři přiřadí postupně `A,B,C` a ostatní jsou neutrální. Z druhého seznamu umístí na první tři pozice `A,B,C` a na následující vylosovaný počet zdí.
3. Kandidáta přijme včetně hraničních hodnot tabulky a při alespoň 2 účinných magnetech na startu. Posun alespoň 2 krabic, které obě zůstanou na desce, musí nastat v prvním nejkratším řešení podle pořadí řešiče. Kandidáta s hromadně odstraněnými zdmi přepočítá a vyřadí původní desku, pokud odstranění nezměnilo minimum ani počet nejkratších řešení. Vyřadí duplicity vůči prvním 12 úrovním i přijatým kandidátům napříč fázemi. Ekvivalentní jsou desky, které se i s magnety shodují při otočení, zrcadlení nebo soustavném přejmenování symbolů.
4. Fáze končí po přijetí 100 kandidátů nebo po 50 000 pokusech. Kurátor z nich ručním průchodem vybere postupně 4, 12 a 12 desek, obrátí pozornost na pestrost tras a uloží konkrétní manifest. Pokud je vhodných kandidátů málo, doplní fázi ručně vytvořenými deskami se stejným rozměrem a validačními pravidly. Do hry se ukládá manifest, výběr kurátora ovlivní pouze jeho obsah. Závěrečná fáze navíc zachovává tři původní těžké desky prototypu. Dvě pocházejí z pokračování téhož losovacího proudu za hranicí 50 000 pokusů. Všechny tři splní věcné filtry závěrečné fáze i společnou deduplikaci.

Validátor hledá stavový graf do šířky. Hrana je pouze účinná aktivace magnetu. Počítá nejkratší sledy akcí, včetně odlišných akcí vedoucích do stejného stavu. Cykly a Undo se do počtu neberou. Klient pro každou úroveň při sestavení dostane kompaktní tabulku zbývající vzdálenosti od výhry pro dosažitelné řešitelné stavy. Klíčem jsou sloty polarity, bedny a `A,B,C`, každý s 21 hodnotami. Slot bedny i krabice nese index pole od nuly zvýšený o 1, nebo 0 pro nepřítomnost. Polarita je bitová maska přepínacích magnetů v pořadí řešiče (bit 0 je první z nich), nastavený bit znamená odpuzování. Index stavu je `(((polarita · 21 + bedna + 1) · 21 + A + 1) · 21 + B + 1) · 21 + C + 1` zapsaný v soustavě o základu 36. Deska bez bedny a bez přepínacích magnetů má oba vyšší sloty nulové, takže její klíče jsou stejné jako před zavedením nových prvků. Výherních stavů může být víc, protože se mohou lišit polohou bedny nebo polaritou. Řešič z výherního stavu dál nehledá a počet nejkratších řešení sčítá přes všechny výherní stavy s nejmenším počtem tahů. Hra používá tabulku pro vyhodnocení zaseknutí a pro volbu prvního tahu, který zkracuje vzdálenost o 1.

### Úrovně 41–100

Každá fáze má 12 desek. Výuková deska (kde je) stojí na začátku fáze, ostatní desky jsou seřazené podle neklesajícího minima.

| Úrovně | Nové prvky | Krabice | Filtr minima | Vybraná minima | Nejkratší řešení | Seed |
|---|---|---:|---:|---:|---:|---:|
| 41 | Výuková, bedna | 1 | — | 4 | 1 | ruční |
| 42–52 | Bedna | 2–3 | 14–22 | 15–22 | 1–256 | 410042 |
| 53 | Výuková, přepínací magnet | 2 | — | 4 | 1 | ruční |
| 54–64 | 1–2 přepínací magnety, případně bedna | 2–3 | 16–24 | 17–24 | 1–256 | 410054 |
| 65 | Výuková, spínač a brána | 2 | — | 4 | 1 | ruční |
| 66–76 | Spínač a brána, případně bedna | 2–3 | 16–24 | 17–24 | 1–256 | 410066 |
| 77–88 | Právě dva typy, každá dvojice čtyřikrát | 2–3 | 18–26 | 20–26 | 1–256 | 410077 |
| 89–100 | Bedna, 1–2 přepínací magnety, spínač a brána | 2–3 | 20–28 | 22–27 | 1–256 | 410089 |

Medián minima je 19 pro úrovně 29–40, 23 pro 77–88 a 25,5 pro 89–100. Konkrétní desky, jejich pokusy a velikosti tabulek jsou v [PROTOTYPE](PROTOTYPE.md).

Výukové desky jsou ručně navržené a mají jediné nejkratší řešení. Úroveň 41 (`["AX.", "..."]`, `E1A`, `S3`): první tah `E1A` přitáhne krabici i bednu, bedna zůstane na kraji u doku a nevypadne, takže ji hráč musí odsunout jižním magnetem. Úroveň 53 (`["A...", ".B.."]`, `N2A`, `N1B`, `E1T`): přepínací magnet nejdřív přitáhne A pod její dok, `N2A` doručí A a vytáhne B do horního řádku a přepínací magnet ji teď odpudí o pole pod dok B. Úroveň 65 (`["+AG", ".#B"]`, `N2A`, `E1B`, `N3`, `W1`): na začátku nic nestojí na spínači a deska nemá bednu. Hráč přesune A na spínač, B projde otevřenou branou a A potom odejde ze spínače ke svému doku. Když je brána trvale zavřená, deska nemá řešení.

Generátor úrovní 41–100 používá stejný xorshift32 a Fisher–Yates jako fáze 13–40, pro každou fázi s vlastním seedem z tabulky. Deska je vždy 5 × 4. Jeden pokus losuje v tomto pořadí:

1. počet krabic `2 + draw(2)`, počet magnetů `6 + draw(4)` a počet zdí `1 + draw(3)`,
2. sadu nových prvků: ve fázi 77–88 dvojici `draw(3)` z pořadí bedna + přepínací magnet, bedna + brána, přepínací magnet + brána; ve fázích 54–64 a 66–76 přidá bednu, když `draw(2) = 1`; ostatní fáze mají pevnou sadu,
3. s přepínacím magnetem jejich počet `1 + draw(2)`,
4. zamíchání pozic magnetů a pak polí stejně jako ve fázích 13–40.

Na zamíchaná pole umístí postupně krabice `A, B, C`, bednu `X`, spínač `+`, bránu `G` a zdi, pokud je sada obsahuje. Prvním magnetům přiřadí symboly krabic, dalším příponu `T` podle počtu přepínacích magnetů a zbylé jsou neutrální.

Kandidát musí splnit filtry fází 13–40 (alespoň 2 účinné magnety na startu, minimum a počet nejkratších řešení v rozsahu tabulky, společný posun alespoň 2 krabic v prvním nejkratším řešení a vliv zdí). Navíc pro každý typ nového prvku zvlášť platí, že deska s odebraným prvkem má jiné minimum, nebo nemá řešení. Odebraná bedna je volné pole, přepínací magnet se stane obyčejným neutrálním magnetem na stejném místě a spínač i brána se stanou volnými poli. Deska se dvěma přepínacími magnety musí filtr splnit i pro každý z nich samostatně. Tabulka vzdáleností kandidáta má nejvýše 100 kB gzip jako zdrojový JSON i jako soubor, který z něj sestaví Vite (Vite převádí klíče platné jako identifikátory na pojmenované exporty, takže sestavený soubor je větší). Generátor proto tabulku sestaví stejně jako hra a větší kandidát se vyřadí. Velikost se měří jako gzip přes Node `zlib` na výchozí úrovni 6 (`gzipSync`), stejně jako v unit testech a v `tools/performance/measure.mjs`. Výpis `vite build` počítá gzip jinou kompresí a u desek 43, 47, 88 a 92 ukazuje přes 100 kB. Pro rozpočet platí měření přes `zlib`. Duplicity se vyřadí vůči úrovním 1–40, výukovým deskám a všem dříve přijatým kandidátům, se stejnou ekvivalencí při otočení, zrcadlení a přejmenování symbolů. Bedna, spínač, brána i přípona `T` jsou součástí klíče.

Fáze končí po přijetí 100 kandidátů nebo po 200 000 pokusech. Kurátor z kandidátů vybral pro každé cílové minimum kandidáta s nejmenším počtem nejkratších řešení, při shodě dřívější pokus, a střídal sady prvků. Kurátorský výběr je uložený v `tools/solver/campaign.ts` a vypíše ho `node tools/solver/generate-campaign.ts --selection`. Unit test ověří, že každá vybraná deska je přesně deska vylosovaná v uvedeném pokusu své fáze.

[Průchod prototypem a výstup řešiče](PROTOTYPE.md)

## 6. Učení hry

1. Návodné úrovně jsou 1–3, 41, 53 a 65 (`tutorialLevels` v `src/levels/index.ts`). Učí beze slov: magnet, kterým má hráč táhnout, je zvýrazněný i se svým pruhem, dokud tah neudělá, a pak se zvýrazní další magnet nejkratšího řešení.
2. Zvýraznění nebrání jinému tahu. Ve slepé cestě zmizí a místo něj se zvýrazní `Undo`; po vrácení se ukáže znovu.
3. Při tahu k cizímu doku se zobrazí 100ms obrys nesouladu na krabici i doku.
4. Nový prvek má na své první úrovni do prvního tahu akcentový obrys s mezerou od vlastního rámu a tónovanou plochu: úroveň 41 bedna, úroveň 53 přepínací magnet, úroveň 65 spínač i brána. Po návratu na začátek (Undo, Restart) se ukáže znovu.
5. Při omezeném pohybu je zvýraznění statické. Po vstupu myší nebo dotykem nemá první magnet viditelný rámeček fokusu, aby zvýraznění zůstalo hlavní věcí na desce; po vstupu klávesnicí rámeček zůstává. Čtečka obrazovky dostane popis prvků podle §10, ne výukový text.

## 7. Skóre a odměny

Nechť `p` je nejmenší počet účinných tahů z počátečního stavu. Tahy nikdy nedojdou a úroveň nejde prohrát: počet tahů rozhoduje jen o hvězdách. Za výhru s nejvýše `p` tahy jsou 3 hvězdy, s nejvýše `p + 2` tahy 2 hvězdy, jinak 1 hvězda. Undo snižuje počet tahů na obnovenou hodnotu. Nápověda hvězdy nemění. Lepší počet hvězd a nižší počet tahů se uchovají při opakování. Souvislá řada výher odemkne první další nevyhranou úroveň. Mimořádně dostupná přemapovaná deska sama neodemkne sousední zamčenou desku. Hvězdy slouží k vlastnímu zlepšování. Za každé 3 různé dohrané úrovně přibyde 1 bezplatné použití `Hint` do zásoby s kapacitou 3.

**Lehké odměny.** Série výher (`Win streak` / `Série výher`) roste o 1 s každou výhrou, i při opakování dohrané úrovně. Vynuluje ji jen potvrzené `Leave` / `Opustit` rozehrané úrovně (§10) a Nová hra. `Restart` (`Od začátku`), slepá cesta, `Replay`, odchod do menu z desky bez tahu, z výsledku nebo z výběru ani výběr jiné úrovně sérii nemažou, protože návrat na začátek je běžná součást řešení. Každá 10., 20., … poprvé dokončená úroveň otevře truhlu se 100 mincemi (`Coins` / `Mince`). Profil si pamatuje vyplacené truhly (`chestsOpened`, počet desítek), takže po Nové hře se stejná desítka znovu nevyplatí a odpočet k truhle ukazuje až další nevyplacenou. Mince se utrácejí za nápovědu (20 mincí, viz Nápověda v §10) a za vzhledy a přibývají za hvězdy a denní odměnou.

**Mince za hvězdy.** Za každou nově získanou hvězdu přibude 5 mincí (nejvýš 15 za úroveň), připsaných týmž zápisem jako výsledek. Profil si trvale pamatuje nejvyšší počet vyplacených hvězd každé úrovně (`paidStars`), odděleně od výsledků: Nová hra smaže výsledky, ale ne tuto evidenci, takže se stejné hvězdy znovu nevyplatí. Hvězdy z dřívějších verzí uložení se při převodu považují za vyplacené. Opakování vyplatí jen hvězdy nad dosud vyplacenými. Truhla, denní odměna, zásoba nápověd a cena nápovědy 20 mincí platí beze změny a úlohu ani velikost truhly tato změna nerozšiřuje.

**Zdvojení mincí.** Po výhře, která vyplatila mince za hvězdy, jde tato část (ne truhla) jednou za odměňovanou reklamu připsat znovu. Nárok (`doubling`: jedinečné číslo, úroveň a počet mincí) se uloží stejným zápisem jako výsledek, uplatněním se smaže a nese ho profil, takže ani po obnovení stránky, ani ve druhé kartě nejde uplatnit dvakrát. Reklama platí jen za výhru, u které začala: když mezitím nárok nahradí novější výhra, nic nevyplatí a nový nárok nespotřebuje. Zaniká startem další úrovně nebo opakování (uložením nerozehraného pokusu) a Novou hrou. Výhra bez nových hvězd zdvojení nenabízí. Tlačítko ve výsledku (§10) se po nedokončené reklamě u téže výhry už nenabídne.

**Vzhledy.** Katalog je v `src/game/rewards.ts`: dva sloty, `parcel` (zásilky) a `board` (deska), v každém výchozí položka za 0 a dál celkem 7 placených položek za 50, 100, 150, 200, 300, 400 a 500 mincí (`parcel-2` 50, `board-2` 100, `parcel-3` 150, `board-3` 200, `parcel-4` 300, `board-4` 400, `parcel-5` 500; výchozí jsou `parcel-1` a `board-1`). Názvy: zásilky Sklo, Opál, Led, Jantar, Obsidián; deska Čiré sklo, Růženín, Kouřové sklo, Zlatá hrana. Nasazené vzhledy nese kořen stránky v `data-parcel` a `data-board`. Profil nese vlastněné placené položky (`owned`) a vybranou položku každého slotu (`equipped`). Koupě se provede nejvýše jednou a mince neklesnou pod 0, ani když ji dvě karty zadají současně. Nejlevnější nekoupená položka je „další odměna“ pro ukazatel ve výsledku. Neznámé identifikátory se při čtení zahodí a nevlastněná vybraná položka se vrátí na výchozí. Nová hra mince i vzhledy ponechá. Koupě v obchodě (§10) vzhled rovnou nasadí.

**Denní odměna.** Při prvním vstupu do menu v daný kalendářní den (místní datum zařízení) se nad úvodem otevře okno `Daily reward` / `Denní odměna` se sedmi dlaždicemi: den 1 10 mincí, 2 15, 3 20, 4 25, 5 30, 6 40, 7 truhla se 100 mincemi, pak znovu den 1. Úplně první spuštění s čistým profilem okno nenabídne: profil si zapíše den první návštěvy (`firstVisit`) a nový hráč jde po `Play` rovnou do hry. Okno se poprvé ukáže při návštěvě v jiný den a řada začíná dnem 1. Hráč s dřívějším profilem bez vyzvednutí dostane okno hned. Vyzvednutí včera posune řadu o den, vynechaný den vrátí řadu na den 1. Dny před dnešním v řadě mají fajfku, dnešní dlaždice svítí cyan neonem. Primární `Claim` / `Vyzvednout` přičte mince, přehraje zvuk truhly, zavře okno a mince přiletí do ukazatele `Coins` / `Mince` (s omezeným pohybem bez letu). Kde platforma podporuje odměňovanou reklamu, je vedle `Double (ad)` / `Zdvojnásobit (reklama)`: po dokončené reklamě přičte dvojnásobek, jinak okno zůstane s hlášením `Video unavailable` a jde vyzvednout základ. Okno nejde zavřít bez vyzvednutí. Hra otevřená přes půlnoc nabídne odměnu při dalším návratu do menu. Bez možnosti uložení se okno neukazuje. Datum a den řady se ukládají v profilu (`daily`, den první návštěvy `firstVisit`) a Nová hra je nemaže. Datum vyzvednutí v budoucnosti (vrácené hodiny) se bere jako dnešní. Série i mince se ukládají s pokrokem a jsou vidět na úvodní obrazovce a ve výsledku.

## 8. Pocit ze hry

| Událost | Animace | Zvuk | Vibrace |
|---|---|---|---|
| Účinný tah | Pulz celého pruhu a současný posun 200 ms: krabice se v jízdě protáhne ve směru pohybu, při dojezdu se smáčkne a jednou poskočí | Tlumený mechanický tik (nižší cvak s náznakem dorazu) | Žádná |
| Doručení | Krabice zajede do ústí doku a zmenší se do něj, dok se rozzáří a vylétne z něj 10 jisker v barvě zásilky | Měkký „thunk“ zapadnutí magnetu při dojezdu | 15 ms |
| Blokovaný tah | Obrys pruhu 100 ms a zatřesení magnetem 240 ms | Tupý nízký náraz jako tlumený doraz | 8 – 40 – 8 ms |
| Undo | Inverzní přesun 120 ms ease-out | Krátké syknutí pneumatiky | Žádná |
| Výhra | Po dojezdu přejede přes desku světelný záblesk (750 ms, vstupy včetně `Home` jsou bez účinku), pak se objeví výsledek a hvězdy dopadnou jedna po druhé; truhla má vlastní kartu po hvězdách | Zapnutí linky (relé a nabíhající bzukot), každá hvězda malý thunk, otevřená truhla odemčení zámku | 15 – 60 – 15 ms |

S nastavením omezeného pohybu se změny zobrazí ihned, zvýraznění zůstane statické nejvýše 120 ms. Bez pružení, jisker, zatřesení a záblesku, hvězdy a truhla jsou ve výsledku hned. Žádné blikání v rychlých sekvencích.

## 9. Vizuální styl

Industriální neonová třídírna. Hra je vždy tmavá: zčernalá ocel, cyan `#2EE6FF` a jantar `#FFB627` jako akcenty a neonový glow. Text má proti své ploše kontrast alespoň 4,5:1 (nejnižší je sekundární text na skle panelu přes nejsvětlejší místo kulisy, 6,8:1), obrys fokusu je bílý.

**Kulisy.** `bg-l.webp` (1536 × 1024) pro okna s poměrem stran alespoň 1,2, jinak `bg-p.webp` (1024 × 1536). Kulisa vyplní okno jako cover, vystředěná, ale nikdy tak, aby se ořízl její neonový rám (vnější hrana na šířku x 25–75 %, y 14–86 %, na výšku x 12–88 %, y 22–70 %). Na šířku do poměru 1,78 (16:9 včetně 1366 × 768) jde ořez jen nahoře a dole (při 16:9 asi 8 % z každé strany), užší okna ořežou boky. Širší okna (ultrawide) ukážou kulisu ve velikosti pro 1,78 a boky vyplní rozmazané a ztmavené pokračování téže kulisy. Na výšku se kulisa ořezává jen do stran, protože pás pod panelem nese ovládání. Na velmi vysokých telefonech, kde by ořez do stran sáhl na rám (např. 390 × 844), se kulisa zastaví na rámu a nahoře a dole zůstane úzký rozmazaný pás. Na téměř čtvercových oknech na výšku má kulisa výšku okna a boky jsou rozmazané. Úvodní karta i deska se středí na střed panelu v obrázku, ne na střed okna. Prázdný tmavý panel s cyan rámečkem (uvnitř rámečku na šířku x 24,9–75,1 %, ale deska nesmí přes vnější hranu rámu, takže počítá s x 25–75 %; y 19,4–80,6 %; na výšku x 12,4–87,5 %, y 23,6–69,3 %) nese mřížku s magnety, která je v něm vystředěná a zabírá ho co nejvíc (buňka nejvýše 192 px, tedy velikost zdrojových obrázků dílků, aby malé desky na velkých oknech vyplnily rám, ale dílky nebyly obří). Na šířku stojí název, úroveň, tahy a tlačítka ve sloupci v klidné levé části (x 3–23 % kulisy, šířka 168–300 px), na výšku je název nahoře a tahy s tlačítky v dolním pásu pod panelem. Když by buňka v panelu klesla pod 44 px, deska zůstane na 44 px a smí přesáhnout rámeček panelu, nikdy ale pod ovládání. Rozvržení počítá `src/ui/scene.ts`.

**Kusy.** Kreslené shora, z `PIECES.png` rozřezané podle průhlednosti na 12 obrázků WebP (`src/assets/pieces/`, skript `tools/assets/cut_pieces.py`): krabice s páskou modrou (zásilka cyan), jantarovou a purpurovou, bedna, zeď, spínač, magnety cyan, jantarový a purpurový (doky), bílý neutrální magnet, brána zavřená a otevřená. Barvy zásilek `#1FCBD5`, `#FFAD1F` a `#D634D8` slouží záři doku při doručení a jiskrám.

- Krabici a dok spojuje barva a symbol. Neonové barvy zásilek: cyan `#2EE6FF`, jantarová `#FFB627`, magenta `#F04DFF`. Krabice má místo světlého štítku z obrázku svítící panel v neonové barvě zásilky a kolem sebe záři v téže barvě. Dok má záři, chevron a cívku v barvě zásilky, kterou přijímá. Neutrální magnet zůstává bílý bez barevné záře; bedna, zeď, spínač a brána se nemění. Čtečka obrazovky jmenuje u zásilky barvu a symbol (`Blue circle parcel`, `Modrá zásilka s kruhem`) a u doku symbol (`Circle dock`, `Dok s kruhem`). Rozlišitelnost: CIEDE2000 mezi neonovými barvami i barvami obrázků zásilek nejméně 44,8 (práh 20), proti bílé neutrálního magnetu nejméně 25,5, proti šedé magnetu, průměru kulisy a ploše desky nejméně 32. Cyan a jantar mají stejný odstín jako neonové trubky kulisy (ΔE do 5), kusy ale leží na tmavé ploše desky. Ve stupních šedi se cyan a jantar rozliší hůř; rozlišují je symboly (rozhodnutí Petra 10. 12. 2026).
- Magnet má na obrázku čelo nahoře. Otáčí se podle hrany čelem do mřížky (spodní hrana 0°, horní 180°, levá 90°, pravá −90°). Magnet stojí na vnějších 70 % svého pole, zbylý pruh u mřížky patří chevronu. Splněný dok trvale svítí.
- Každý magnet i dok má v mezeře mezi sebou a deskou neonový dvojitý chevron (»), ne přes sprite. Ukazuje, kam magnet posouvá krabice, tedy k magnetu. Je to tenká čára s jemnou září v barvě cívky: neutrální magnet bílá, dok barva své zásilky. Měří asi 60 × 28 % buňky, nejméně 27 × 14 px. Světlo jím pomalu běží k magnetu (cyklus 1,5 s) a při tahu magnetem krátce silněji blikne; při omezeném pohybu svítí staticky a nebliká.
- **Přepínací magnet** je bílý magnet v kruhovém prstenci se stejným chevronem. Chevron ukazuje aktuální režim: při přitahování k magnetu v cyan, při odpuzování do desky neutrálně bílý, aby se nepletl s jantarovým dokem. Přitahování má plný cyan prstenec, odpuzování čárkovaný jantarový, takže režim rozliší i hráč, který nevnímá barvu ani směr chevronu.
- **Volná pole** jsou tmavá kovová podlaha s jemným vzorem a zkosením, spáry tvoří tmavé lože desky mezi poli. Zeď, spínač a brána jsou obrázky na poli, brána přepíná mezi zavřeným a otevřeným obrázkem. Bedna se pohybuje stejnou animací jako krabice a při omezeném pohybu se přesune hned.
- Výukové a nápovědní zvýraznění zůstávají obrysy: cyan pro výuku, jantar pro nápovědu a pro `Undo` ve slepé cestě.

**UI.** Hlavička, ovládací panel, karta úvodní obrazovky a dialogy jsou tmavé sklo s ocelovým lemem a jemnou cyan září. Běžná tlačítka jsou ocelová s cyan září při najetí, primární tlačítko svítí cyan s tmavým textem. Štítek úrovně je jantarový. Název hry svítí jako neon.

Minimum herní plochy je 320 × 480 CSS px na výšku a 568 × 320 na šířku při 100% zvětšení. Mřížka včetně obou stran s magnety je nejvýše 7 × 6 buněk po 44 px při minimální velikosti. Na výšku je ovládací lišta pod mřížkou, na šířku vlevo od ní. Dialogy mají vlastní svislý posuv podle potřeby.

```text
  Level 04                     Pause
         [↓]  .
   [→]   [B] [ ] [A]   [←]
         [ ] [ ] [ ]   [←]
         [ ] [ ] [ ]   [◭←]
             [↑○]
  Undo  Restart  Hint   Moves 0 ★★★
```

Náčrt schematicky ukazuje hrany, neutrální ovladače a doky; písmena v náčrtu jsou jen zápis, hráč vidí barvu. Přesné polohy určuje záznam úrovně.

## 10. Obrazovky a stavy

| Stav | Obsah a přechody |
|---|---|
| Načítání | Úvodní obrazovka s logem, scénou a pokrokem, místo tlačítek text průběhu přípravy. Po připravení úrovně 1 a načtení pokroku zobrazí první vstup nebo menu při návratu. |
| Úvodní obrazovka | Samostatná obrazovka přes celé okno, deska ani dialog pod ní nejsou vidět. Velký název hry jako logo, nad ním malá dekorativní scéna: dok-magnet ve smyčce přitáhne krabici po pruhu do doku. Při omezeném pohybu zůstane scéna statická. Pod logem čtyři ukazatele: počet dokončených úrovní z celkového počtu, součet nejlepších hvězd z maxima kampaně, aktuální série výher a mince, pod popisky `Completed levels` / `Dokončené úrovně`, `Earned stars` / `Získané hvězdy`, `Win streak` / `Série výher` a `Coins` / `Mince`, i při nulovém postupu. Dlaždice mincí je tlačítko do obchodu. Obsah stojí na tmavé skleněné kartě nad kulisou třídírny. Pod nimi velké primární tlačítko a pod ním vedle sebe `Settings`, `Levels` a `Shop`. Nová hra je v Nastavení. V rohu okna je ikona reproduktoru `Sound` / `Zvuk` ve stejném stylu jako horní lišta ve hře (vpravo nahoře, na šířku při malé výšce vlevo nahoře nad logem, aby nezakryla pokrok). Klepnutí ztlumí nebo zapne hudbu i zvuky najednou a stav se uloží; při načítání je skrytá. Při nedostupném úložišti zobrazí `Progress won't save`. Na výšku je vše v jednom sloupci, na šířku při malé výšce je logo se scénou vlevo a pokrok s tlačítky vpravo. Bez posuvu při 320 × 480 i 568 × 320. |
| První vstup | Úvodní obrazovka s primárním tlačítkem `Play`. Play odhalí desku 1 i výukový pulz. |
| Menu při návratu | Úvodní obrazovka s primárním tlačítkem `Continue`, pokud existuje uložený pokus nebo výsledek. `Continue` otevře rozehraný nedohraný pokus s aspoň jedním tahem, jinak první nedohranou úroveň, po všech výhrách výběr úrovní. Číslo úrovně na tlačítku i pozadí úvodu patří úrovni, která se otevře. Výběr úrovní a nastavení se otevřou jako dialog nad úvodní obrazovkou a po zavření vrátí fokus na tlačítko, které je otevřelo. |
| Výběr úrovní | Seznam 1–100 ve čtyřech sloupcích se získanými hvězdami, zamčené úrovně místo hvězd ukazují ikonu zámku. Seznam se posouvá uvnitř dialogu, záhlaví s křížkem a akce zůstávají viditelné i při 320 × 480 a 568 × 320. Při otevření se posune na první nedohranou odemčenou úroveň, dá jí fokus a odliší ji plnou akcentovou plochou (přístupně `aria-current`). Rámeček má jen fokus klávesnice. Po dohrání všech úrovní dostane fokus úroveň 1. Aktivace dostupné úrovně otevře její rozehraný stav, pokud je právě ona uložená, jinak začne od začátku. Výběr jiné úrovně nahradí aktuální rozehraný stav. `Back` obnoví výchozí obrazovku. |
| Hra | Horní lišta vpravo nahoře: ikony `Home` / `Domů`, `Sound` / `Zvuk`, `Settings` / `Nastavení` a `Pause` / `Pauza`, každá 44 × 44 CSS px, neonová linka v cyan na tmavém skle, název jako přístupný popis a tooltip. Na šířku stojí v pravém horním rohu okna; kdyby zasáhla do desky (malá okna jako 568 × 320), postaví se svisle podél pravého okraje. Na výšku sdílí horní řádek se štítkem úrovně (název hry je jen na úvodní obrazovce). Zvuk přepíná zvuk hned, ikona reproduktoru ukazuje stav (přeškrtnutý při vypnutí, `aria-pressed`). Nastavení pozastaví hru jako pauza a zavření ji vrátí do stejného stavu a fokus na ozubené kolo. Domů viz Potvrzení odchodu. Levý panel (na výšku spodní pruh) ukazuje počet tahů, hvězdy, které by teď výhra dala (do minima 3, do minima + 2 dvě, jinak jedna), zbývající zásilky a tlačítka `Undo` (`Zpět o tah`), `Restart` (`Od začátku`) a `Hint` (`Nápověda`) jako ikona s popiskem (na šířku ikona vedle popisku pod sebou, na výšku ikona nad popiskem vedle sebe). Pravidlo `objective` se ukazuje jen v úrovních 1–5, a to na šířku při výšce okna aspoň 700 px; na výšku a v nízkém okně se nevejde. V nízkém okně na šířku (do 420 px) stojí tři akce ve dvou sloupcích s ikonou nad popiskem. Undo beze změny historie je neaktivní. Hint od úrovně 4 otevře dialog, pokud má hráč bezplatné použití možnost požádat o odměňovanou reklamu nebo mince na nápovědu, a ve slepé cestě je aktivní vždy. |
| Pauza | Otevře ji ikona `Pause`, klávesa `P` nebo Escape. `Resume`, `Levels`, `Settings`, `Menu`. Návrat z nastavení otevře stejnou pauzu. Ztráta viditelnosti během aktivní hry dokončí již vyhodnocený tah bez přehrání zbytku animace a uloží stav. Pokud vznikla výhra, vrátí se přímo výsledek, jinak hra přejde do pauzy. |
| Výhra | Hvězdy, výsledný počet tahů, série výher (`Win streak: N` / `Série výher: N`), mince za nové hvězdy (`+N coins` / `+N mincí`), otevřená truhla (`Chest opened: +100 coins` / `Truhla otevřena: +100 mincí`), jinak počet úrovní do další truhly (`Levels to the next chest: N` / `Do další truhly zbývá úrovní: N`), ukazatel k nejlevnějšímu nekoupenému vzhledu (`Next look` / `Další vzhled`, zůstatek z ceny; otevře obchod), hlavní `Next`, `Replay`, `Levels`. Když další úroveň není otevřená a kampaň není hotová, je hlavní `Levels` a vedle `Replay` je `Home`. Když výhra dala mince a je dostupná odměňovaná reklama, také vedlejší `Double: +N coins` / `Zdvojnásobit: +N mincí` s ikonou videa. Po dokončené reklamě ho nahradí `Doubled: +N coins` / `Zdvojeno: +N mincí`, po nedokončené `Video unavailable` a nic se nepřipíše. Po dokončení celé kampaně zobrazí závěrečný souhrn. |
| Závěrečný souhrn | Po dokončení kampaně zobrazí součet nejlepších hvězd ze všech desek, `Replay` a `Levels`. |
| Slepá cesta | Žádné okno nevznikne a hra běží dál. Tlačítko `Undo` (`Zpět o tah`) dostane atribut `data-suggested` a stavové hlášení pro čtečku řekne `Dead end. Undo the last move.` / `Slepá cesta. Vrať poslední tah.`. `Restart`, `Undo` i `Levels` fungují jako jindy, `Hint` nic neúčtuje, nespustí reklamu ani neotevře okno, jen se jím zachvěje `Undo`. Událost `level_blocked` se zaznamená jen při vstupu do slepé cesty, ne při dalších tazích v ní. Při obnovení uložené slepé cesty se značka ukáže znovu. |
| Nastavení | Otevře se z úvodní obrazovky, z pauzy a z horní lišty ve hře. Přepínače `Music` / `Hudba` a `Sounds` / `Zvuky` (každý zvlášť, uložené v `localStorage`), na dotykových zařízeních s vibracemi přepínač `Vibration` / `Vibrace` (krátké zavibrování při doručení, neplatném tahu a výhře, ne při běžném tahu ani při omezeném pohybu; na iOS a počítači se nezobrazí), volba jazyka `Language` / `Jazyk` s volbami `English` a `Čeština`, tlačítko `Close` / `Zavřít` a `Menu`. Přepínače vypadají jako posuvné spínače (vypnuto ocelová dráha, zapnuto cyan). Volba jazyka se projeví okamžitě i v otevřeném nastavení a zachová herní stav. Otevření ve hře hru pozastaví, zavření vrátí stejnou desku, tahy a historii. Omezený pohyb se řídí nastavením zařízení. |
| Potvrzení odchodu | `Home` ve hře (během jízdy a záblesku výhry bez účinku) a `Menu` v pauze, nastavení nebo výběru otevřeném ze hry se na desce s aspoň 1 tahem (a nedohrané) nejdřív zeptají: `Leave the level?` / `Opustit úroveň?`, `Your progress in it will be lost.` / `Postup v ní se ztratí.`, tlačítka `Leave` / `Opustit` a primární `Stay` / `Zůstat` s výchozím fokusem. Zůstat, křížek, Escape i klepnutí mimo okno vrátí předchozí obrazovku beze změny (ve hře fokus na `Home`). Opustit zahodí rozehraný pokus (`Continue` pak úroveň začne znovu, výsledky a hvězdy zůstanou), vynuluje sérii výher (na rozdíl od Restartu) a otevře úvodní obrazovku. Na desce bez tahu, z výsledku, ze závěrečného souhrnu a z výběru otevřeného z úvodu jde Domů/Menu hned a pokrok zachová. |
| Nová hra | `New game…` / `Nová hra…` v Nastavení otevře potvrzení `Really start over?` / `Opravdu začít znovu?`, `Your progress will be erased (levels, stars, streak).` / `Smaže se postup (úrovně, hvězdy, série).`, tlačítka `Start over` / `Začít znovu` a primární `Cancel` / `Zrušit` s výchozím fokusem. Zrušit, křížek, Escape a klepnutí mimo okno vrátí Nastavení beze změny s fokusem na `New game…`. Začít znovu smaže výsledky všech úrovní, hvězdy, sérii výher a rozehraný pokus; mince, zásoba nápověd, denní řada, vyplacené truhly a nastavení (hudba, zvuky, vibrace, jazyk) zůstanou. Pak se spustí úroveň 1. Deska rozehraná ve druhé kartě před Novou hrou už se neuloží ani nevyplatí a při dalším tahu vrátí hráče na úvod. |
| Obchod | Otevře ho dlaždice mincí na úvodu a ukazatel ve výsledku. Zůstatek mincí a dvě skupiny vzhledů: `Parcels` / `Zásilky` (5) a `Board` / `Deska` (4). Každý vzhled ukazuje stav: nasazeno, vlastníš (klepnutí nasadí), cena (klepnutí koupí a nasadí), nebo cena a kolik mincí chybí (neaktivní). `Close`, křížek a Escape vrátí na úvod nebo do výsledku. Reklamu obchod nenabízí. |
| Nápověda | Nabídne `Use hint` při volné zásobě a `Watch ad for hint` při dostupné nabídce, stav mincí `Coins: N` / `Mince: N` a `Hint for 20 coins` / `Nápověda za 20 mincí` (primární jen bez volné zásoby, při méně než 20 mincích neaktivní), bez zásoby a s méně než 20 mincemi hlavní `Resume`, nejméně tak velké jako nabídka videa, i po neúspěšném videu; tlačítko Nápověda ve hře je aktivní, když je dostupná aspoň jedna z voleb; křížek a Escape odpovídají `Resume`. Volba úspěšné nápovědy zavře dialog a ukáže správný magnet. |
| Reklama čeká | Stav bez tahů a dalšího spuštění reklamy. Ukončení průběžné reklamy nebo chyba spustí požadovanou následující úroveň. |
| Reklama nedostupná | Při neúspěchu odměňované reklamy text `Video unavailable` v dialogu Hint, dostupné `Resume` a případná bezplatná nápověda. |

Výhra, závěrečný souhrn, výběr úrovní, nastavení, pauza, nápověda a potvrzení odchodu mají viditelný křížek (ikona) vpravo nahoře s dotykovým cílem nejméně 44 × 44 CSS px a lokalizovaným přístupným názvem `Close` / `Zavřít`. Výběr úrovní a nastavení otevřené z jiného okna (pauza, výsledek, chyba načtení) mají navíc vlevo nahoře šipku `Back` / `Zpět` na to okno; otevřené z úvodu nebo ze hry mají jen křížek, který tam vrací. Křížek zůstává dostupný i při posuvu dialogu. Tlačítko `Menu` v pauze, výsledku, souhrnu, výběru a nastavení otevře úvodní obrazovku; na rozehrané desce s aspoň 1 tahem přes Potvrzení odchodu, jinak hned a se zachovaným pokrokem, také při nedostupném lokálním úložišti. Fokus přejde na hlavní akci `Play` nebo `Continue`.

Escape a klepnutí na pozadí dialogu odpovídají křížku, pokud lze zavřít okno bez ztráty rozehrané hry. Z pauzy a nápovědy pokračují na stejné desce, z potvrzení odchodu znamenají Zůstat, z výběru a nastavení obnoví výchozí obrazovku (úvod, hru nebo okno, odkud se otevřely) a její fokus a z výhry či závěrečného souhrnu otevřou menu. Zavření ani Menu nevyžaduje reklamu. Klepnutí uvnitř dialogu a dotyk, který začne uvnitř a skončí vně, okno nezavírají.

Po závěru hry se přesun fokusu řídí primární akcí aktuálního stavu. Po opuštění dialogu se fokus vrací na vyvolávající ovladač, pokud je stále dostupný. Textový stav mřížky, účinek tahu a zbývající zásilky jsou dostupné čtečce obrazovky.

Čtečka obrazovky dostane nové prvky z §3 v en i cs se stejnými klíči. Popis desky uvede kromě zdí polohu spínače a brány (`Switch at column 1, row 1.` / `Spínač ve sloupci 1 a řádku 1.`, `Gate at …` / `Brána ve …`). Stavové hlášení po každém tahu, Undo a Restartu obsahuje polohu bedny (`Crate, column 2, row 1` / `Bedna, sloupec 2, řádek 1`) a stav brány pro příští tah (`Gate is open` / `Brána je otevřená`, `Gate is closed` / `Brána je zavřená`). Hlášení účinku tahu zmíní posun bedny (`Crate moved` / `Bedna se posunula`) a změnu brány (`Gate opened` / `Brána se otevřela`, `Gate closed` / `Brána se zavřela`). Přístupný název přepínacího magnetu uvádí aktuální polaritu (`Toggle magnet, right edge, position 1, pulling` / `Přepínací magnet, pravý okraj, pozice 1, přitahuje`, při odpuzování `pushing` / `odpuzuje`).

## 11. Zvuk

Hudba je nahrávka ze Suno v `public/audio/`, převedená skriptem `tools/audio/encode.sh` do Ogg Opus a M4A (AAC) mono. Prohlížeč dostane Ogg, když umí Opus, jinak M4A (Safari). Nic se nestahuje před prvním klepnutím nebo stiskem klávesy: první vstup vytvoří Web Audio a teprve pak začne stahovat hudbu, takže start hry se nezdrží. Zvukové efekty nemají soubory, Web Audio je skládá na místě (`src/game/audio.ts`).

- Hudba: `menu-loop` hraje ve smyčce na úvodní obrazovce, `gameplay-loop` ve hře (včetně pauzy a výsledků), bez prolínání. 64 kb/s mono, hlasitost 0,45 pod hlavní větví.
- Zvuky jsou tlumené industriální a nerušivé, výrazná je jen hudba. Všechny efekty hrají o 8 dB tišeji (0,4) a přes low-pass 2,5 kHz, bez fanfár a cinkání. Tah: nižší cvak relé s náznakem dorazu (30 ms). Doručení: měkký „thunk“ zapadnutí magnetu při dojezdu po 120 ms (130 ms). Neplatný tah: tupý nízký náraz (90 ms). Undo: krátké syknutí pneumatiky (90 ms). Výhra: zapnutí linky, cvak relé a nabíhající bzukot 100 a 150 Hz (500 ms). Každá získaná hvězda: cvak a malé dosednutí (0,4 s a pak po 0,26 s). Truhla: odemčení zámku, dvě západky a dosednutí víka s krátkým dozvukem (400 ms). Denní odměna: pneumatický výdej, puf vzduchu a cvaknutí (asi 160 ms). Přepnutí: kolébkový spínač, dva tiché cvaky po 40 ms. Tlačítka rozhraní: tlumený sinus 600 Hz (30 ms; klepnutí na magnet ne). Pohybové zvuky (tah, neplatný tah, Undo) jsou o dalších 6 dB tišší a další tah, neplatný tah nebo Undo utne všechny zvuky předchozího tahu včetně doručení. Výběr Petra ze zvukovky `sounds.html` (jen vývojový server).
- Hlavní větev 0,8, pokud je zapnutá hudba nebo zvuky, jinak 0. Přepínač `Music` / `Hudba` a `Sounds` / `Zvuky` v nastavení vypínají každý svou větev. Ikona `Sound` v horní liště je rychlé ztlumení: je zapnutá, když hraje aspoň jedno, a klepnutí vypne obojí, nebo obojí zapne.
- Během přehrávání reklamy (od jejího skutečného začátku, samotná žádost zvuk nechá), skryté karty a ztlumení portálem je hlavní větev 0 a hudba stojí, poté se vrátí nastavení hráče.

## 12. Portál a monetizace

- Průběžná reklama pouze při stisku `Next` na výhře, nejvýše 1 požadavek na jeden přechod. Před prvním hraním a při opakování úrovní se nevyžaduje. Skutečnou frekvenci určuje SDK bez vlastního časovače. CrazyGames v dokumentaci uvádí nejvýše 1 midroll za 3 minuty. Poki vyhodnocuje frekvenci sám. [CrazyGames pravidla reklam](https://docs.crazygames.com/requirements/ads/), [Poki požadavky](https://developers.poki.com/guide/requirements-quality)
- `Hint` od úrovně 4 otevře přerušené hraní a zvýrazní 1 magnet, který leží na nejkratší trase. Zvýraznění skončí dalším účinným tahem. Nabídka s ikonou videa a stejně velkým tlačítkem jako Resume je k dispozici od úrovně 6 jen v dialogu, pokud adaptér pro danou platformu a režim podporuje žádost o odměňované video. Dostupnost konkrétního videa potvrdí až výsledek SDK. Bezplatné použití stojí 1 získanou nápovědu. Nejvýše 1 použitá nápověda pro dané ID úrovně za relaci (jedno načtení stránky), Restart ani Replay limit neodstraní. Odměňované video na nápovědu jde žádat nejvýše jednou za 60 s (čas dodává volající, logika je v `src/game/rewards.ts`; po uplynutí se tlačítko i otevřené okno nápovědy samy obnoví), nápověda za mince a ze zásoby pauzu nemá. Ve slepé cestě nápověda nic neúčtuje a reklamu nespustí, jen nabídne `Undo`. Přerušení, chyba a zrušení reklamy nápovědu neposkytnou. Při výběru bezplatné nápovědy je dostupné také pokračování bez nápovědy. Po přehrání SDK potvrzené odměny se nápověda připraví ihned a zvýraznění začne při návratu do aktivní hry.
- Reklama za odměnu je jen na nápovědu a na zdvojení mincí za hvězdy (§7), vždy dobrovolná a vedle obyčejné možnosti. Nabídka „+5 tahů“ neexistuje, protože tahy nedojdou. Jedna dokončená reklama dá jednu odměnu, zrušení nebo chyba nic nepřipíše. Přeskočení úrovně hra nenabízí.
- Načítání mapuj na CrazyGames `loadingStart()` při zahájení a `loadingStop()` při zobrazení první připravené desky. Poki použije `gameLoadingFinished()` při zobrazení první připravené desky. Gameplay start signalizuje vstup po výběru `Play` či úrovně nebo návrat z pauzy. Novému hráči se po načtení otevře úroveň 1 sama, start proto odejde až s prvním dotykem nebo klávesou (i stisknutou během načítání); když tento vstup otevře pauzu, nápovědu nebo úvod, start neodejde. Stop signalizuje výhru, pauzu, odchod z úrovně nebo otevření nabídky nápovědy. Slepá cesta gameplay nezastaví. Události start a stop se párují a neduplikují. Pouhá změna fokusu okna SDK událost nevyvolá. Přechod hry do skutečné pauzy při skrytí karty vyvolá stop jen z aktivního hraní. Přechod do další úrovně jde po výhře přes stop, `Next`, volání reklamy a start. Během reklamy se další události hry do SDK neposílají. Resume z Hint obnoví hraní a vyšle start, stejně jako bezprostřední návrat po úspěšné nápovědě. Pokud je karta skrytá, přechod po průběžné reklamě nebo po úspěšné odměně skončí v pauze a start vyšle až viditelné Resume. Po úspěšné odměně se do té doby drží zvýraznění v paměti. Neúspěšná odměňovaná reklama ponechá dialog Hint otevřený bez události start a ukáže obecný text `Video unavailable`. [Poki SDK](https://developers.poki.com/guide/sdk-overview), [CrazyGames herní události](https://docs.crazygames.com/sdk/game/)
- Pokrok je lokální a verzovaný (klíč `parcel-pull.save`, verze 5). Ukládá se nejvyšší dostupná úroveň, dokončení a nejlepší tahy a hvězdy každé úrovně, série výher a mince, poloha a historie tahů 1 rozehrané desky (na deskách s bednou včetně její polohy a na deskách s přepínacími magnety včetně polarity; `level`, `positions`, `history`, `won`, bez limitu délky), mince, evidence vyplacených hvězd, vlastněné a vybrané vzhledy, nárok na zdvojení, zásoba nápověd a zvuk. Zápis nastane po tahu, Undo, restartu, výhře, změně zásoby a nastavení. Pokud lokální uložení není dostupné, hra pokračuje v paměti a při vstupu zobrazí `Progress won't save`. Neplatný formát se ignoruje, vstup je čistý. Rozehraný pokus je neplatný také tehdy, když bedna stojí mimo desku, na zdi nebo na krabici, polarita není celé číslo od 0 do `2^n − 1` pro `n` přepínacích magnetů, nebo stav nese bednu či polaritu na desce, která je nemá. Kontrola při startu potřebuje jen manifest a minima, tabulku vzdáleností nenačítá. Starší pole uloženého pokusu (limit a bonus) se ignorují. Při úspěšném načtení zaseknuté desky se obnoví značka u Undo. Uložení pod stejným původem v prohlížeči se zachová i po obnově stránky. Starý klíč `parcel-pull.progress` (verze 1 a 2 ze sestavení s 40 úrovněmi, které při zápisu zahazuje úrovně 41+) se čte jen jednorázově, když nový klíč chybí. Nová verze ho nikdy nezapisuje ani nemaže a poškozený nový klíč se z něj znovu nepřevádí. Zvuk, vibrace a jazyk zůstávají v `parcel-pull.progress.sound`, `.vibration` a `.language`. Známé omezení: výhry 1–40 získané ve staré kartě po převodu se do nové verze nepřenesou. Převod uloženého prototypu zachová identity výsledků, rozehraný pokus zahodí. Původní úrovně 13–15 se přemapují na 40, 39 a 38. Zásoba se při převodu přizná jednorázově po jedné nápovědě za každé tři různé platné výhry, nejvýše tři. Profil verze 5 má vlastní klíč `parcel-pull.save`, protože starší sestavení jinou verzi ve svém klíči vyhodnotí jako prázdný postup a přepíše ho. Když nový klíč chybí, jednorázově se naimportuje verze 4 z `parcel-pull.profile` (bez ztráty, jen bez rozehraného pokusu), jinak verze 3 z `parcel-pull.campaign` (sestavení se 100 úrovněmi před třídírnou), jinak verze 1 a 2 z `parcel-pull.progress`, a hned se zapíše. U verzí 1 až 3 výsledky, nápovědy a nastavení zůstanou, mince se jednorázově připíšou za každou již dokončenou desítku úrovní (100 za desítku) a série začíná na 0. Starší klíče nová verze nikdy nezapisuje ani nemaže a poškozený nový klíč z nich znovu neimportuje. Poškozená série nebo mince se opraví na 0, resp. na mince za dokončené desítky, ostatní pokrok zůstane. Verze 5 převádí z verzí 1 až 4: hvězdy a dokončené úrovně (každá hvězda se bere jako vyplacená), mince, truhly, denní řadu, první návštěvu, zásobu nápověd, sérii a nastavení zůstanou, rozehraný pokus z verze nižší než 5 se jednou zahodí. Výsledek s méně tahy, než je nové minimum desky, se nezahodí: tahy se dorovnají na minimum a hvězdy zůstanou; počet tahů, který není kladné celé číslo, výsledek zneplatní. Rozehraná i vyhraná hra se obnoví na každé úrovni, kterou dovolí otevřít výběr (odemčená nebo dohraná). Neznámé vzhledy se při čtení zahodí a nevlastněný vybraný se vrátí na výchozí. Známé omezení: výhry získané po importu ve starší kartě se do nové verze nepřenesou. [Kontrakt migrace](../plan/API.md)
- Na CrazyGames se profil i předvolby (zvuk, hudba, vibrace, jazyk) ukládají do datového modulu SDK (`SDK.data`, stejné klíče jako v localStorage), takže se přihlášenému hráči synchronizují mezi zařízeními. Když je modul prázdný, jednou se do něj zkopírují existující klíče z localStorage. Když modul hlásí `dataModuleDisabled` (při odeslání hry nebyla zvolena možnost Progress Save), hra dál používá localStorage. Poki a samostatná verze ukládají do localStorage. [CrazyGames data module](https://docs.crazygames.com/sdk/data/)
- Lokální adaptér bez SDK hlásí odměňovaná videa jako nedostupná a pokračuje přes průběžné reklamy okamžitě. Při testu se dá vyměnit za řízený adaptér pro úspěch, zrušení a chybu. Adaptér CrazyGames Basic Launch deaktivuje oba typy požadavků na reklamu a skryje nabídku videa. Při stavbě ověřit aktuální dokumentaci obou portálů. Distribuce na obou závisí na podmínkách přijetí a zvolené spolupráci. [CrazyGames video SDK](https://docs.crazygames.com/sdk/video-ads/), [Poki modely spolupráce](https://developers.poki.com/guide/revenue-deal-types)

## 13. Měření

Interní události `level_start`, `level_win`, `level_blocked`, `level_exit`, `hint_use`, `ad_request`, `ad_outcome`. U úrovně ukládat ID a počet tahů, u výhry délku aktivního hraní v ms, u nápovědy zdroj a u reklamy umístění a výsledek. Odpovědi: dokončení úrovní 1, 5 a 10, pokračování po výhře, úroveň a okamžik nejčastějšího odchodu, použití nápověd. Použít dostupná měření příslušného portálu a u reklam jeho automatické metriky. Lokální test může události zachytit v paměti. Žádné identifikátory osob ani další analytické služby. [Měření Poki](https://developers.poki.com/guide/game-events)

## 14. Technické zadání

TypeScript + Vite, statický HTML5 build. Herní pravidla čistě v `src/game/logic`. Vykreslování v `src/game/render` přes DOM a CSS, aby ovladače byly nativní tlačítka a hra měla pružný layout. Obrazovky v `src/ui`, úrovně v `src/levels`, platformy v `src/platform`, řešič a generátor v `tools`. Hra za běhu načítá pouze vlastní soubory a povolené volání SDK. Skripty `lint`, `typecheck`, `test`, `build` a `test:e2e`.

Všechny texty herního UI jsou v `src/i18n` ve slovnících `en` a `cs` se stejnými klíči. Patří sem popisky obrazovek a ovladačů, stavová a chybová hlášení, texty s počty a texty pro čtečky obrazovky. Formulace a skloňování počtů se řídí zvoleným jazykem. Atribut `lang` na elementu `html` odpovídá aktuálnímu jazyku od první obrazovky a aktualizuje se při přepnutí.

Při načtení má přednost ruční volba uložená v lokálním nastavení. Pokud chybí, hra použije první podporovaný jazyk z `navigator.languages` v pořadí preferencí. Z regionálních variant použije základní jazyk, například `cs-CZ` jako `cs` a `en-GB` jako `en`. Pokud seznam preferencí chybí nebo je prázdný, použije `navigator.language`. Bez podporované preference se hra zobrazí anglicky. Ruční volba se ukládá stejným způsobem jako zvuk podle §12 a při nedostupném úložišti platí po dobu aktuálního načtení stránky.

Celý první download nejvýše 500 kB komprimovaně bez SDK, zobrazení prvního ovladatelného stavu do 2 s při 5 Mb/s, RTT 100 ms a 4× CPU zpomalení Chrome. Animace cílí na 60 snímků za sekundu. Při měření 10 po sobě spuštěných tahů v Chrome se 4× zpomalením musí mít alespoň 95 % snímků animace interval do 17 ms; žádný dlouhý úkol přes 50 ms při tahu. Tabulka dosažitelnosti se načte před aktivací desky.

Každá deska má vlastní tabulku vzdáleností `src/levels/distances/<id>.json` a minima všech desek jsou v `src/levels/minimums.json`. Oba výstupy vytvoří řešič příkazem `npm run generate:tables` z manifestu `src/levels/boards.json`. Hra tabulku načte dynamickým importem při otevření desky a Vite z každé tabulky udělá samostatný soubor, takže první stažení obsahuje jen tabulku otevřené desky. Rychlé načtení ponechá dosavadní obrazovku. Pokud trvá déle než 200 ms, zobrazí se dialog `Loading level…` / `Načítáme úroveň…` bez akcí. Do načtení deska nepřijme tah, Undo, Restart, nápovědu ani kontrolu zablokování a nevyšle gameplayStart. Selhání načtení tabulky nebo obrázku, který deska potřebuje (pozadí ne), nebo načítání delší než 10 s, zobrazí dialog `Level didn't load` / `Úroveň se nenačetla` s akcemi `Retry` / `Zkusit znovu` a `Levels` / `Úrovně`. Escape ho nezavře. Tabulka, která dorazí až po vypršení limitu, se zahodí: deska se neaktivuje a nic se neuloží. Retry po síťovém selhání (přerušené spojení, chyba serveru) pošle nový požadavek (ověřeno v Chromiu a WebKitu). Když požadavek doběhne s poškozeným obsahem a modul nejde zpracovat, prohlížeč si chybu modulu pamatuje a Retry nový požadavek nepošle. Pomůže obnovení stránky. Když původní požadavek po limitu dál visí, Chromium při Retry čeká na tentýž požadavek: deska se načte, pokud doběhne během tohoto pokusu, jinak po dalších 10 s přijde stejná chyba. Když prohlížeč požadavek ukončí, pokus skončí chybou a další Retry pošle nový požadavek. Do té doby pomůže obnovení stránky. Postup ani rozehraný pokus se nezapíše, dokud se tabulka nenačte, a chyba se předá prohlížeči přes `reportError`. Každá tabulka má nejvýše 100 kB komprimovaně. Unit test hlídá zdrojové soubory, `tools/performance/measure.mjs` sestavené soubory. Automatický test `tools/performance/budget.test.ts` v `npm test` sestaví produkční build přes Vite API do dočasného adresáře a sečte gzip (úroveň 6) souborů prvního stažení bez SDK: `index.html`, vstupní JS s jeho statickými importy, CSS a tabulku úrovně 1. Selže nad 500 kB nebo když první stažení obsahuje jinou tabulku než tabulku úrovně 1. Měření `node tools/performance/measure.mjs [id]` na produkčním buildu změří první stažení až do ovladatelné úrovně 1 včetně její tabulky, čas do tohoto stavu a prvních `min(10, minimum)` tahů nejkratšího řešení desky `id` (výchozí 12), takže kratší deska, například úroveň 1, se změří na celé řešení.

## 15. Akceptační kritéria

1. Unit testy pokrývají všechny logické okrajové případy v §3, výhru, počítání tahu, Undo, Restart, hodnocení a detekci nedosažitelného cíle.
2. Všech 100 finálních desek projde řešičem a splní limity fáze. Generátor použije stejný seed dvakrát a vrátí stejný proud kandidátů.
3. Playwright dokončí úroveň 1 na desktopu a ve viewportech 320 × 480 a 568 × 320. Samostatně ověří klávesnicí její dokončení, čitelné zaměření, 44px cíle, žádný posuv celé herní plochy, potlačení druhého vstupu během animace a ukončení dotyku mimo ovladač bez aktivace.
4. Playwright v úrovni 5 ověří tah, doručení a slepou cestu po `N4B` (bez okna, `Undo` označené `data-suggested`) a její návrat přes Undo. Dokončení a hvězdy zůstanou po obnovení stránky, poslední rozpracovaná deska obnoví pozice i Undo.
5. Testovací adaptér ověří průběžnou reklamu jen po Next, deaktivaci reklamních žádostí v Basic Launch, návrat do pauzy po reklamě při skryté kartě, párování lifecycle událostí, zablokování vstupů, ztlumení během přehrávání, chybu a návrat, přesně jednu odměnu při dokončení a žádnou při chybě či zrušení. Bez SDK jsou všechny desky dostupné dosažením výhry a bezplatná nápověda funguje.
6. Pokryté stavy ze §10 zahrnují první spuštění, dokončení poslední úrovně, ztrátu viditelnosti během hry a verzi s úložištěm blokovaným prohlížečem. Hra projde rozpočtem stažení, startu a animace z §14.
7. Playwright v čistých relacích ověří češtinu pro `cs-CZ`, angličtinu pro `en-GB`, první podporovanou volbu v pořadí preferencí a angličtinu pro seznam obsahující pouze nepodporované jazyky. Ověří text první obrazovky a atribut `lang`.
8. Playwright otevře nastavení z menu i z pauzy, přepne mezi angličtinou a češtinou a ověří okamžitou změnu textů a atributu `lang`. Z pauzy se vrátí na stejnou desku se stejnými pozicemi krabic, počtem tahů a historií Undo. Po obnovení stránky má uložená volba přednost před jazykem prohlížeče. Při blokovaném úložišti přepnutí funguje do obnovení stránky.
9. Oba slovníky mají shodné klíče a vyplněné překlady. V obou jazycích se ověří texty a přístupné názvy ve stavech z §10, včetně hlášení o slepé cestě, nedostupném videu a nedostupném uložení. Texty se vejdou do rozvržení při minimálních rozměrech z §9.

10. Playwright ověří ve výhře, závěrečném souhrnu, výběru, nastavení a pauze přístupný křížek nejméně 44 × 44 CSS px a akci Menu, v obou jazycích a při 320 × 480 i 568 × 320. Ověří shodu křížku, Escape a klepnutí mimo dialog, dostupnost křížku po posuvu dlouhého výběru, zachování tahu a Undo po Menu a Pokračovat i s blokovaným úložištěm a návrat z výhry či souhrnu bez reklamního požadavku. Na úvodní obrazovce ověří počet dokončených úrovní a hvězd na začátku, po první výhře a po dokončení kampaně.
11. Playwright ověří úvodní obrazovku v obou jazycích při 320 × 480 i 568 × 320: logo, scénu a pokrok celé v obraze, skrytou desku, pořadí a velikost akcí `Play`, `Levels`, `Settings` s cíli nejméně 44 × 44 CSS px a žádný posuv. S uloženým postupem ověří `Continue` a součty, dále návrat fokusu z nastavení a výběru, změnu jazyka nad úvodní obrazovkou a návrat z pauzy přes `Menu`. Ověří nekonečnou smyčku scény a její vypnutí při omezeném pohybu.
12. Tahy nemají limit: unit testy ověří běh bez limitu, uložení verze 5 s migrací z každé verze, mince za nové hvězdy s trvalou evidencí, jednorázové zdvojení, koupi nejvýše jednou a zůstatek nikdy pod 0. Playwright ověří slepou cestu bez okna a bez reklamy, dostupnost Undo a Restartu v ní a že Restart sérii nemaže.

13. Bedna, přepínací magnet v obou polaritách, spínač a brána otevřená i zavřená vypadají podle §9. Playwright ověří polohu bedny a její animaci 200 ms při tahu a 120 ms při Undo jako u krabic, okamžitý přesun při omezeném pohybu, kruhový tvar přepínacího magnetu, šipku a polaritu po účinném tahu, Undo i Restartu, stav brány po tahu, Undo a Restartu a odlišné vzory zdi, bedny, brány, spínače a volného pole. Schválené snímky jsou v `docs/design/approved/`.
14. Playwright ověří v en i cs popis spínače a brány, polohu bedny a stav brány ve stavovém hlášení, hlášení posunu bedny, otevření i zavření brány a polaritu v přístupném názvu přepínacího magnetu.
15. Playwright projde návodné úrovně 1–5, 21, 41 a 61 jen podle zvýrazněných magnetů na plný počet hvězd. Ověří zvýraznění nového prvku na úrovních 21, 41 a 61 do prvního tahu, jeho návrat po Undo, statickou podobu při omezeném pohybu a zmizení návodu ve slepé cestě.
16. Výběr úrovní ukáže 1–100 s hvězdami a zámky a jde posouvat s dostupným křížkem při 320 × 480 i 568 × 320. Úvodní obrazovka ukazuje maximum 100 úrovní a 300 hvězd, závěrečný souhrn přijde až po úrovni 100 a `recordCompletion` počítá podíl ze 100. Hráč s výhrami 1–40 uloženými před aktualizací má odemčenou úroveň 41 a `Continue` ho na ni pošle.
17. Rozehraný pokus na desce s bednou a přepínacím magnetem obnoví po obnovení stránky polohy, polaritu (i viditelně) a historii Undo. Nápověda a slepá cesta fungují na deskách s bednou, přepínacím magnetem i spínačem s bránou. Desky s novými prvky se vejdou do 320 × 480 i 568 × 320 v obou jazycích bez posuvu a s cíli 44 × 44 px. Playwright projde řešení všech 100 desek.
18. `node tools/performance/measure.mjs` bere za dokončený tah i pohyb bedny a na produkčním buildu projde pro výchozí desku i desku 100 s největší tabulkou.
19. Playwright ověří koupi a nasazení vzhledu i po obnovení stránky, ukazatel k dalšímu vzhledu ve výsledku, zdvojení mincí po dokončené, nedokončené a opožděné reklamě, nápovědu za mince, za video, při nedostatku mincí a ve slepé cestě a ukazatel hvězd ve hře.

## 16. Mimo rozsah první verze

Backend, účty, žebříčky, platby, denní úlohy, editor, fyzika, multiplayer, reklama během tahu a bannery uvnitř plochy.

## 17. Rizika a otevřené body

- **K potvrzení Petrem před zveřejněním:** finální název a pořadí cílových portálů podle podmínek přijetí. Pro návrh používáme pracovní název Parcel Pull.
- Magnetické tahy v pruhu mají blízké předchůdce. V testu ověřit, že hráči samostatně popíšou, že uvolněním jednoho doku připravují cestu další krabici.
- Obtížnost má růst díky přesměrování a uvolňování cesty. Delší nejkratší řešení samo o sobě obtížnost nezaručuje.
- Později zvážit načítání tabulek přes `fetch` s `AbortController`, aby Retry po vypršení limitu zrušil visící požadavek a poslal nový i v Chromiu.
- Ověřeno na 12 deskách počítáním tahů, 40 desek je rozsah první verze. Skutečná délka sezení, použitelnost a zájem o nápovědu jsou hypotézy.

## 18. Test s lidmi (dělá Petr)

Po vzniku hratelného prototypu dát prvních 12 desek 20 příležitostným hráčům, z toho alespoň 10 na telefonu. Zadání zní pouze `Try this game`. Sledovat dokončení úrovní 1 a 5, zda po prvním vítězství sami stisknou Next, dobu aktivního hraní a zda ji dobrovolně pošlou dál. Měření má pro každého limit 10 minut. Při úrovni 3 zaznamenat, kolik hráčů bez vysvětlení předvídá hromadný krok a účinek uvolnění pruhu. Spočítat také dokončení úrovně 10, medián doby hraní a spontánní sdílení. Jde o malé měření pro volbu směru, ne o odhad retence na portálech.

- Pokračovat k 40 deskám, když alespoň 16 z 20 dokončí úroveň 1 do 45 s, alespoň 12 z 20 samo otevře úroveň 2 a alespoň 8 z 20 dokončí úroveň 5.
- Upravit názornost pruhů, doků a výuky, pokud některá hranice nevyjde, a znovu ověřit s čerstvou skupinou.
- Odložit rozšiřování na 40 desek, pokud po úpravě stále pokračuje méně než 8 z 20 hráčů po první výhře nebo úroveň 5 dokončí méně než 5 z 20.
