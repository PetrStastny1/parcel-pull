# Přístav

Snímky: `game|result|shop-phone|desktop.webp`, vedle předlohy `compare.webp`. Zdroj: `index.html?s=game|result|shop`, scény `render/scenes.py` (Blender, Cycles), písma `fonts/`, podklady a prompty `ASSETS.md`.

**Myšlenka.** Slunné ráno na molu. Nad obrazovkou jede nosník přístavního jeřábu a všechno na něm visí: skleněná paluba s hrou na mosazných řetězech, smaltovaná cedule s úrovní, tahy a mincemi, náklad na háku. Tlačítka jsou porcelánové knoflíky v teakové liště. Výhra je doručenka na tyči s poštovní známkou, obchod je otevřený kontejner s policemi a cenovkami. Zeď je přišroubovaný lodní poklop s kolem, magnet mosazný průzor, zásilka je převázaná páskou.

**Síla.** Jedna scéna bez panelů: HUD má v přístavu důvod být. Jedno světlo, jeden materiálový slovník (mosaz, smalt, teak, sklo, papír). Teplé dřevo a krém nechávají modrou, oranžovou a zelenou jen hře. Od předlohy i od Skla se liší na první pohled.

**Riziko.** Hodně teplých detailů po stranách; ve hře musí zůstat klidné (hýbe se jen hák, racek a lesk vody). Modrá zásilka je nejblíž barvě paluby, drží ji bílý symbol a tmavý obrys. Šipka doku je na telefonu drobná. Ověřeno jen 390 × 844 a 1440 × 900; nízké okno na šířku a 360 px ne.

**Cena stavby.** Mockup má pozadí i desku v jednom obrázku; ve hře se rozloží podle `ASSETS.md`, asi 3,2 MB. Ze stejných scén se vyrenderuje přes 50 obrázků (asi 4 hodiny strojového času), dílky kolmým pohledem. Rozhraní se skládá znovu (HUD, výsledek, obchod), ostatní obrazovky ještě nejsou navržené. Pravidla a ukládání se nemění.

**Co změnily skilly**
- `game-ui-ux`: HUD ukotvený k rohům a k desce, stejný princip na telefonu i počítači, stav nikdy jen barvou.
- `create-game-assets`: nejdřív jedna hlavní obrazovka, pak rodina; společné materiály a světlo v jednom souboru, původ a licence všeho zapsané.
- `game-feel`: odměna má vlastní scénu, pohyb v okolí zůstává malý, aby nepřebíjel tah.
