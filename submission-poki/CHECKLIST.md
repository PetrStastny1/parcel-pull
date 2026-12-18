# Poki: požadavky a důkazy

Stav 18. 12. 2026, větev `release/poki`. Zdroj požadavků: `$AGENT_KIT/docs/hry/PORTALY-POZADAVKY.md` (čísla řádků v závorce) a developers.poki.com (game-thumbnail, your-game-page, content-player-safety, staženo 17. 12. 2026). Ověřeno na buildu `npm run build:poki` s náhradním Poki SDK, které zaznamenává volání (skutečné SDK z game-cdn.poki.com z tohoto prostředí nejde stáhnout). Poki Inspector **neověřen**.

| Požadavek | Stav | Důkaz |
|---|---|---|
| Úvodní stažení < 8 MB (4) | splněno | Do první hratelné desky 0,76 MB, po první úrovni 1,0 MB (Playwright, součet těl odpovědí). Celý build 9,8 MB / 174 souborů, úrovně a hudba se načítají postupně. |
| Žádné externí požadavky kromě SDK (9) | splněno | Jediný požadavek mimo build: `game-cdn.poki.com/scripts/v2/poki-sdk.js`. Písmo systémové, bez CDN. Poki build už neobsahuje adresu SDK CrazyGames (`src/platform/index.ts`). |
| localStorage v try/catch, anonymní režim (15) | splněno | `src/game/storage.ts` (každý přístup v try/catch); e2e „reaches the title with Play and a notice when the progress cannot be saved“. |
| Žádný debug kód (16) | splněno | Žádné `console.log`/`debugger` v `src`; testovací háčky `__parcelTestPlatform` a `__parcelNoDailyReward` jen ve vývojovém buildu (`import.meta.env.DEV`); `sounds.html` se do buildu nedostane. |
| Bez posouvání nadřazené stránky (17) | splněno (nové) | `src/main.ts`: kolečko, tažení prstem a klávesy mezerník/šipky/PageUp/PageDown se mimo posuvné seznamy a ovládací prvky zastaví; `overscroll-behavior: none`. Test ve stránce s iframe 800×450: po kolečku a klávesách `scrollY` hostitele = 0. |
| Desktop + mobil + tablet, na výšku (18, 19) | splněno | Snímky 1366×768, 1920×1080, 390×844; e2e rozložení 360×740 až 1440×900 včetně 568×320 a 844×390. Na výšku se deska překlopí. |
| Klávesnice na desktopu, pauza Esc/P (27, 28) | splněno | Tab/Enter/mezerník, Z, R, P/Esc (BRIEF §4, e2e `game-controls`). |
| SDK: init, gameLoadingFinished (A4) | splněno | Záznam náhradního SDK: `init → gameLoadingFinished` po zobrazení první desky. Čekání na SDK zvýšeno na 6 s (CrazyGames dál 1,8 s), zablokovaný skript hru pustí hned. |
| gameplayStart až při prvním vstupu, Stop při pauze/výhře, nikdy dvakrát (39) | splněno | `… gameLoadingFinished | gameplayStart (po 1. klepnutí) | gameplayStop (výhra) | commercialBreak | adStarted | adEnd | gameplayStart | … gameplayStop (pauza)`. |
| commercialBreak jen mezi úrovněmi (41) | splněno | Jen na „Next level“ (`nextLevel()` v `src/main.ts`), ne v menu ani v obchodě; po zhlédnuté odměňované reklamě se vynechá. |
| Ztlumení zvuku během reklamy (35) | splněno | Zvuk se ztlumí při `onStarted` a obnoví po konci (`playAd`). |
| rewardedBreak: tlačítko ne zelené, ikona videa, „pokračovat“ stejně velké nebo větší, odměna jen po dokončení (43) | splněno | `screenshots` výsledku v Poki režimu: zelené je „Next level“ (větší), „Double coins +15“ je bílé s ikonou klapky; odměna až po `completed`, při neúspěchu „Video unavailable“. Hint a zdvojení nikdy nejsou podmínkou postupu. |
| AdBlock: žádné hlášky, hra jde dál (45) | splněno | Zablokovaný skript → lokální adaptér bez reklam a bez nabídek videa. |
| Bez druhé měny a nákupů (46) | splněno | Jediná měna mince; nápovědy ze zásoby nejsou měna; žádné IAP. |
| Obsah pro všechny (49) | splněno | Abstraktní hlavolam bez násilí. |
| Originální název a obsah (52) | splněno | Vlastní mechanika, vlastní obrázky z Blenderu. Konkurence viz `docs/game/RESEARCH.md`. |
| AI: doložit nástroje, žádné vodoznaky (53) | připraveno | `FORM.md` (Suno hudba, AI asistenti kódu, obrázky z Blenderu). Vodoznaky ani text promptů ve hře nejsou. |
| Bez odchozích odkazů a splash screenu (56, 63) | splněno | Žádné `<a href>`; nový hráč je po načtení rovnou v úrovni 1. |
| Ukládání postupu (60) | splněno | localStorage, při nedostupnosti hláška „Progress won't save“. |
| Onboarding obrazem, první úrovně nejdou prohrát (64) | splněno | Ruka a zvýrazněný magnet v úrovních 1–3, prohrát nejde nikdy. Krátké texty v úrovních 1–5 zůstaly. |
| Jasné barvy, šťáva u každého vstupu (68) | zlepšeno | Kouřová deska pod skleněnými poli, lehký kouř na kulise ve hře, pruh magnetu v barvě magnetu, jiskry v barvě zásilky při doručení (ne při výhře, tam je záblesk). |
| Rozlišení jen barvou (Petr) | splněno (nové) | Symboly odstraněny z 15 zásilek, 12 doků, 5 ikon obchodu (`tools/assets/remove_symbols.py`), z cílů v HUD a z popisků pro čtečku. |
| Statická miniatura ≥ 628×628, čtverec, bez textu, ne #83FFE7 (73) | splněno | `thumbnail-1024.png`, `thumbnail-628.png`: výřez skutečné desky (úroveň 12) bez HUD; srovnání `thumbnail-vs-game.jpg`. |
| Animovaná miniatura: 1:1, ≥1080, ≥50 fps, 4–6 s, mp4, bez zvuku (74) | splněno | `animated-thumbnail-1080.mp4`: 1080×1080, 50 fps, 5,5 s, H.264, bez zvukové stopy, 1,2 MB; zpomaleně nahraná skutečná hra, přepočtená na reálnou rychlost. |
| Snímky PNG/JPEG/WebP ≤ 5 MiB | splněno | 3 PNG 1,6–1,9 MB ze skutečného buildu. |
| Webová exkluzivita (11) | k potvrzení Petrem | Hra nevyšla na žádném portálu (CrazyGames ji dvakrát nepřijal); běží jen testovací GitHub Pages. |
| Přístup do Poki for Developers (poznámka k přístupu) | **neověřeno, blokuje odeslání** | 10. 12. 2026 Petr předběžný přístup nedostal. |
| Poki Inspector | neověřeno | Vyžaduje nahrání do Poki; náhradní SDK ověřuje jen pořadí volání. |
| Hratelné do 20 s, bez chyb v konzoli | splněno | Načtení do desky asi 1 s lokálně, konzole bez chyb (kromě zablokovaných adres v testu). |
| Plynulost na Chromebooku 4 GB | neověřeno | Kouř na kulise je plochá vrstva bez rozostření; na skutečném slabém zařízení nezměřeno. |
