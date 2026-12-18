# Poki: návrh odpovědí do formuláře / form answers draft

Návrh. Nic není odesláno. Před odesláním potvrdí Petr (viz otázky na konci).
Draft only. Nothing has been submitted.

## Název hry / Game title

Parcel Pull

## Tým / Team description

**EN:** Solo developer Petr Šťastný from the Czech Republic. I design and build small, polished logic games for the web, using AI coding assistants under my direction.

**CS:** Samostatný vývojář Petr Šťastný z České republiky. Navrhuji a stavím malé, dotažené logické hry pro web; při programování používám AI asistenty pod svým vedením.

## Krátký popis / Short description

**EN:** Tap the magnets around the board to pull every parcel into the dock of its colour. One tap, one step: find the right order.

**CS:** Klepej na magnety kolem desky a dostaň každou zásilku do doku její barvy. Jedno klepnutí, jeden krok: najdi správné pořadí.

## Popis hry / Game description

**EN:**
Parcel Pull is a calm logic puzzle set in a glass sorting hall. Magnets stand around the edges of the board. Tap one and every parcel in its row or column moves one cell towards it. When a parcel reaches the dock of its own colour, it is delivered. Parcels share lanes, so the order of your taps is the whole puzzle: one pull can move two parcels at once, another can set one up for the turn into its dock.

- 100 hand-checked levels, each solved by a solver; every level has a shortest route for three stars
- New pieces along the way: a crate that blocks lanes, a toggle magnet that pushes and pulls, a switch that opens a gate
- No timer and no way to lose: unlimited Undo and Restart
- Earn coins for stars, open chests and unlock new parcel and board looks
- Works on phone, tablet and desktop, in portrait and landscape; English and Czech

**CS:**
Parcel Pull je klidná logická hra ve skleněné třídírně. Kolem desky stojí magnety. Klepni na jeden a každá zásilka v jeho řádku nebo sloupci se posune o jedno pole k němu. Když zásilka dojede do doku své barvy, je doručená. Zásilky sdílejí trasy, takže celý hlavolam je v pořadí klepnutí: jeden tah posune dvě zásilky naráz, jiný připraví zásilku na odbočku do doku.

- 100 úrovní ověřených řešičem; každá má nejkratší cestu za tři hvězdy
- Postupně přibývá bedna, která blokuje dráhu, přepínací magnet, který přitahuje i odpuzuje, a spínač, který otevírá bránu
- Bez časomíry a bez prohry: neomezené Zpět o tah a Od začátku
- Mince za hvězdy, truhly a nové vzhledy zásilek a desky
- Telefon, tablet i počítač, na výšku i na šířku; angličtina a čeština

## Ovládání / Controls

**EN:** Mouse or touch: tap a magnet to pull its row or column one cell. Keyboard: Tab to choose a magnet, Enter or Space to pull, Z to undo, R to restart, P or Esc to pause.

**CS:** Myš nebo dotyk: klepnutím na magnet posuneš jeho řádek nebo sloupec o jedno pole. Klávesnice: Tab vybere magnet, Enter nebo mezerník táhne, Z vrátí tah, R začne znovu, P nebo Esc pozastaví.

## Kategorie / Genre

Puzzle, Logic

## Vydáno jinde? / Released on other platforms?

**EN:** No. The game is not released on any web portal or store. A test build is self-hosted on GitHub Pages (github.io) only for testing. It was submitted to CrazyGames for review twice in December 2026 and was not accepted, so it was never published there.

**CS:** Ne. Hra není vydaná na žádném webovém portálu ani v obchodě. Testovací verze běží jen na GitHub Pages pro testování. V prosinci 2026 byla dvakrát poslaná ke schválení na CrazyGames a nebyla přijata, takže tam nikdy nevyšla.

> Poznámka pro Petra: poslední věta je pravdivá informace navíc. Pokud ji formulář nevyžaduje, můžeš ji vynechat; nesmí se ale tvrdit opak. Před vydáním na Poki stáhni GitHub Pages z veřejného přístupu, pokud to Poki bude chtít (webová exkluzivita).

## Použití AI / AI usage disclosure

**EN:** All images (parcels, magnets, board, sorting hall backgrounds, stars, chest) were modelled and rendered in Blender from scripts; no image generator was used. The background music was made with Suno (paid plan). Sound effects are synthesised in code. The code was written with AI coding assistants (Claude Code, Codex) under my direction and tested by playing. I can share the tools, process and prompts on request.

**CS:** Všechny obrázky (zásilky, magnety, deska, pozadí třídírny, hvězdy, truhla) jsou vymodelované a vyrenderované v Blenderu ze skriptů, žádný generátor obrázků. Hudba je ze Suno (placený plán). Zvukové efekty skládá kód. Kód psali AI asistenti (Claude Code, Codex) pod mým vedením a byl otestovaný hraním. Nástroje, postup a prompty doložím na vyžádání.

## Monetizace / Monetisation

Poki SDK only: `commercialBreak` between levels (on Next level), optional `rewardedBreak` for a hint or for doubling the coins of a win. One soft currency (coins), no in-app purchases.

## Soubory / Files

- `screenshots/01-desktop-gameplay-1920x1080.png`, `02-phone-gameplay-1170x2532.png`, `03-desktop-level-complete-1920x1080.png`
- `thumbnail-1024.png` (and `thumbnail-628.png`), no text
- `animated-thumbnail-1080.mp4` (1080 × 1080, 50 fps, 5.5 s, muted)
- build: `npm run build:poki`, upload the contents of `dist/poki/` (index.html in the root)

## Otázky pro Petra před odesláním

1. Máš už přístup do Poki for Developers (10. 12. 2026 předběžný přístup nedostal)? Bez něj se nedá nahrát.
2. Souhlasíš s odesláním právě tohoto buildu (commit v PR) a s textem výše, včetně zmínky o CrazyGames?
3. Hudba ze Suno: platí placený plán i pro komerční použití této skladby (generovaná v době předplatného)?
4. Webová exkluzivita: hru pak už nedávat na CrazyGames ani jiné portály a GitHub Pages držet jen jako test (případně skrýt).
