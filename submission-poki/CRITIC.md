# Kontrola před odesláním na Poki (game-critic, 18. 12. 2026)

Subagenta v tomto běhu nešlo spustit. Obě kontroly proběhly jako oddělené průchody podle `claude/agents/game-critic.md`, bez úprav kódu během kontroly. Hráno na Poki buildu s náhradním SDK: 1366×768 a 1920×1080 myší, 390×844 dotykem, úrovně 1–12.

## 1. průchod, „hratelná verze“ (main 932d1f6, před úpravami)

Verdikt: **Jádro funguje, ale je slabé.** Úrovně 1–3 jsou výuka na 1–6 klepnutí; od úrovně 5 se často klepe opakovaně na stejný magnet (krok o jedno pole je Petrovo rozhodnutí).
Nálezy: blocker symboly na krabicích (Petr chce jen barvu); blocker chybějící podklady pro Poki a obaly, které neodpovídají hře; major vybledlá deska a slabé zvýraznění pruhu; major doručení bez okamžiku odměny; major posouvání hostitelské stránky; major 1,8 s na SDK může Poki připravit o události načtení a hraní. Vše kromě jádra je v PR #32 opravené.

## 2. průchod, „kontrola před odesláním“ (release/poki ca861b5)

## Nálezy

- **[blocker]** Přístup: Petr 10. 12. 2026 nedostal přístup do Poki for Developers. Bez něj nejde nahrát build ani spustit playtest. Oprava: ověřit přístup, jinak čekat.
- **[major] jádro hry.** Tah posune zásilku jen o jedno pole, takže od úrovně 5 hráč klepe třikrát až pětkrát za sebou na tentýž magnet (úroveň 5: `E1B` čtyřikrát, snímek `r-L5`). Poki u logických her hodnotí první dojem a hloubku a v player fit testu měří jen dobu hraní (zdravé jsou 3+ min). Dřívější nezávislá recenze ze 17. 12. a CrazyGames (dvakrát „kvalita“) ukazují stejným směrem. Kosmetika to nevyřeší. Krok o jedno pole je Petrovo rozhodnutí, proto to neměním.
- **[minor]** Reklama `commercialBreak` se žádá na každém „Next level“, i po 10 s hry. Frekvenci řídí Poki, ale první přestávku jde odložit až za úroveň 3.
- **[minor]** Na 1366×768 a 1920×1080 se horní magnety velkých desek skoro dotýkají horního okraje okna (asi 6–10 px).
- **[minor]** V úrovních 1–5 zůstávají krátké texty nahoře („Tap the magnet…“). Ruka a zvýraznění stačí; text Poki toleruje.

Co je v pořádku: technika podle `CHECKLIST.md` (0,76 MB do hry, jediný externí požadavek je SDK, správné pořadí událostí SDK, bez chyb v konzoli, bez posouvání stránky), jednotný čistý vzhled Sklo, jen barvy bez symbolů, čitelná deska, odměna po každé úrovni. Miniatura, animovaná miniatura a snímky jsou ze stejného buildu a odpovídají hře (`thumbnail-vs-game.jpg`): stejné barvy, stejné dílky a stejná deska, na miniatuře žádný text.

Šance na úspěch: **střední.** Projít obsahovou kontrolou a technikou by hra měla. Riziko je v metrikách player fit testu kvůli jádru. Srovnání: na Poki mezi populárními logickými hrami vedou hry s velkou odezvou na jeden tah (Blocky Blast Puzzle, Goods Master). Parcel Pull je pomalejší a klidnější.

## Verdikt

**NEODESÍLAT** (zatím). Bez přístupu na Poki odeslat nejde, a zbývá major v jádru hry, které je Petrovo rozhodnutí. Pokud Petr riziko jádra přijme, má smysl hru po získání přístupu poslat do Poki playtestu (10 nahrávek skutečných hráčů, test před player fit testem) jako nejlevnější ověření jádra. Podklady a build jsou na to připravené.
