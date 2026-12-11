# Ranní směna

Snímky: `game|result|shop-desktop|phone.webp`, srovnání s předlohou `compare.webp`. Zdroj `index.html?s=game|result|shop`, rendery `render/`.

**Myšlenka.** Třídírna za zlatého rána. Deska není položená na obrázku: je to sklo v rámu třídicího stroje, který stojí na podlaze haly. Stroj je celé rozhraní. Tahy jsou mosazné počitadlo s válečky, úroveň a mince závěsné štítky, tlačítka klávesy na pultu. Výhra připne na sklo doručenku s razítkem, obchod z rámu udělá vitrínu.

**Síla.** Jedna scéna a jedno světlo na všech šesti obrazovkách. Teplá hala proti modrému sklu drží oko na desce. Vlastní jazyk (mosaz, smalt, papír), předloze se podobá úrovní, ne vzhledem.

**Riziko.** Bohaté okolí: na malém telefonu je hlídat, aby detail nerušil. Zlatá je v rámu i v odměnách. Číslice jsou šablonové písmo, drobné texty proto jiným řezem. Ověřeno jen 390 × 844 a 1440 × 900; nízké okno 821 × 462 ne.

**Cena stavby.** Scéna se musí rozřezat na obrázky (`ASSETS.md`, asi 3,4 MB) a HUD, výsledek a obchod složit znovu. Pravidla a ukládání se nemění. Nové animace: otočení válečku, stisk klávesy, přicvaknutí doručenky.

**Co změnily skilly**
- `game-ui-ux`: HUD ukotvený v rozích a na stroji, hlavní akce vždy na pultu dole, cíle 44 px a víc, stav nikdy jen barvou (symbol, šipka, fajfka).
- `game-feel`: odměna po stupních: váleček za tah, lišta u doku za doručení, celá scéna jen za výhru. Bez otřesů.
- `create-game-assets`: jedno světlo, jedna sada materiálů a jeden blok stylu pro všechno, zdroje s licencí.

**Otevřené drobnosti na snímcích:** šipka doku na telefonu sahá těsně k rámu; názvy vzhledů nejsou přesně pod cenovkami; mince nesedí (účet 60, postup k Opálu 35/50).
