# Obrázky hry

Hotové soubory jsou v `docs/design/assets/game/`, vývojář je zkopíruje do `public/img/`. Vyrobil je Blender ze skriptů v `docs/design/prototype/render/`, žádný není z generátoru obrázků. Vše je WebP, jednotka `s` je strana pole v px (celé číslo).

## Soubory

| Soubor | Px | Velikost na obrazovce | Kotvení |
|---|---|---|---|
| `bg-1` … `bg-5` | 1600 × 1000 | celé okno na šířku, `cover`, na střed | sklad, svět 1–5: ráno, poledne, západ, soumrak, mráz |
| `bg-1-tall` … `bg-5-tall` | 900 × 1667 | celé okno na výšku, `cover`, na střed | totéž pro `@media (orientation: portrait)` |
| `board-1` … `board-4` | 808 × 808 | rám kolem desky, viz níže | levý horní roh `1,52 s` vlevo nahoře od prvního pole |
| `parcel-{1–5}-{a,b,c}` | 518 × 518 | `1,8 s` | obrázek začíná `0,40 s` vlevo a `0,34 s` nad levým horním rohem pole |
| `crate`, `wall`, `switch`, `gate-open`, `gate-closed` | 518 × 518 | `1,8 s` | stejně |
| `dock-{a,b,c}-{n,e,s,w}` | 396 × 396 | `1,5 s` | střed obrázku ve středu lůžka posunutém o `0,04 s` k desce |
| `holder-{n,e,s,w}`, `holder-{n,e,s,w}-down` | 396 × 396 | `1,5 s` | střed obrázku ve středu lůžka, `-down` je stisknutý magnet |
| `star` | 640 × 640 | podle obrazovky | střed |
| `star-empty` | 320 × 320 | stejně jako `star` | střed |
| `chest`, `chest-open` | 640 × 640 | podle obrazovky | střed, obě sedí na sebe |
| `shop-parcel-1` … `5`, `shop-board-1` … `4` | 240 × 240 | do 80 × 80 px | střed |

Písmena: `a` kruh, `b` trojúhelník, `c` kosočtverec. Strany: `n` nahoře, `e` vpravo, `s` dole, `w` vlevo, vždy podle obrazovky. Na telefonu se překlápí mřížka, ne obrázky.
Symboly dílků a doků jsou v obrázku. Šipku magnetu, šipku doku a přepínač kreslí hra (SVG).
**Lůžko** je místo doku nebo magnetu v rámu: jeho střed leží `0,36 s` za hranou krajního pole, v ose řádku nebo sloupce.

## Deska

Jeden obrázek pro všechny rozměry mřížky, obě orientace a všechny světy. Je průhledný, pozadí světa jím prosvítá. Rám, jamky, bílá hrana i stín jsou v něm, hra nekreslí pod poli nic dalšího.

```css
.board-glass {                       /* první dítě desky, jejíž 0,0 je levý horní roh prvního pole */
  position: absolute; box-sizing: content-box;
  left: calc(var(--s) * -1.52); top: calc(var(--s) * -1.52);
  width: calc(var(--s) * var(--cols)); height: calc(var(--s) * var(--rows));
  border: calc(var(--s) * 1.52) solid transparent;
  border-image: var(--img-board) 304 fill / calc(var(--s) * 1.52) round;
  pointer-events: none;
}
.board-glass::before {               /* odlesk přes celou desku: linear-gradient(150deg, #ffffff6b, #ffffff2e 45%, #ffffff57) */
  content: ""; position: absolute; inset: calc(var(--s) * -0.72);
  border-radius: calc(var(--s) * 0.5); background: var(--board-sheen);
}
```

`round` opakuje střední díl po celých polích, proto musí být `s` celé číslo. `1,52 s` je rám `0,72 s` a `0,8 s` místa na stín; stín smí přesáhnout okno. Pod rámem je vidět přední hrana skla a patky, `0,38 s`; ty se do okna vejít musí. Ověřeno v Chromium a WebKitu při DPR 1, 1,25 a 3: spoje nejsou vidět.

## Tlačítka na okraji

Magnet je vystouplá bílá klávesa v kovovém rámu s azurovou lištou. Doky stisknutou podobu nemají, stačí jim `transform`.

| Stav | Magnet | Dok |
|---|---|---|
| klid | `holder-*`, střed šipky nebo přepínače `0,10 s` nad středem lůžka | `dock-*` |
| hover (jen myš) | `filter: brightness(1.06)` | totéž |
| stisk | `holder-*-down`, šipka klesne o `0,05 s` (střed `0,05 s` nad středem lůžka) | `transform: translateY(0.03 s) scale(.97)` |
| po puštění | zpět na klid do 120 ms | totéž |

Oba obrázky magnetu musí být načtené předem, jinak stisk problikne.

## Vrstvy na desce, zdola nahoru

| z | Vrstva |
|---|---|
| 0 | deska |
| 2 | spínač, otevřená brána |
| 3 | světelný pruh dráhy |
| 4 | stopa za jedoucím dílkem |
| 5 | tečky dráhy, nad nimi zavřená brána (pod doky, ať v krajním poli nezakryje symbol doku) |
| 6 | doky a magnety |
| 10 + řádek × 10 | zeď |
| 11 + řádek × 10 | zásilka, bedna (při jízdě podle cílového řádku) |

Řádek je počítaný na obrazovce shora od nuly. Nižší řádek překrývá vyšší, protože dílky mají výšku.

## Jedna mapa cest

Cesty k obrázkům smí být jen tady. Druhý celý vzhled (Noční sklad) bude druhá mapa stejného tvaru, nic jiného se kvůli němu nemění.

```ts
const at = (file: string) => `img/${file}.webp`

export const glassLook = {
  background: (world: 1 | 2 | 3 | 4 | 5, portrait: boolean) => at(`bg-${world}${portrait ? '-tall' : ''}`),
  board: (skin: 1 | 2 | 3 | 4) => at(`board-${skin}`),
  parcel: (skin: 1 | 2 | 3 | 4 | 5, kind: 'a' | 'b' | 'c') => at(`parcel-${skin}-${kind}`),
  dock: (kind: 'a' | 'b' | 'c', side: 'n' | 'e' | 's' | 'w') => at(`dock-${kind}-${side}`),
  magnet: (side: 'n' | 'e' | 's' | 'w', down: boolean) => at(`holder-${side}${down ? '-down' : ''}`),
  crate: at('crate'), wall: at('wall'), switch: at('switch'),
  gate: (open: boolean) => at(open ? 'gate-open' : 'gate-closed'),
  star: (won: boolean) => at(won ? 'star' : 'star-empty'),
  chest: (open: boolean) => at(open ? 'chest-open' : 'chest'),
  shop: (item: 'parcel-1' | 'parcel-2' | 'parcel-3' | 'parcel-4' | 'parcel-5' | 'board-1' | 'board-2' | 'board-3' | 'board-4') => at(`shop-${item}`),
}
```

Vzhledy: zásilky 1 Sklo, 2 Opál, 3 Led, 4 Jantar, 5 Obsidián; deska 1 Čiré sklo, 2 Růženín, 3 Kouřové sklo, 4 Zlatá hrana. Doky zůstávají v základních barvách u všech vzhledů, ať se podle nich hráč vždycky orientuje.

## Kdy co načíst

1. **Před první úrovní:** pozadí světa, nasazená deska, tři nasazené zásilky, `holder-*` i s `-down`, `wall`, a doky, které úroveň má.
2. **Hned potom na pozadí:** zbylé doky, `crate`, `switch`, `gate-*`, `star`, `star-empty`.
3. **Až při otevření:** `shop-*` v obchodě, `chest*` u truhly a denní odměny, jiný vzhled při nasazení, pozadí dalšího světa při jeho první úrovni.

Krok 1 je asi 270 kB, kroky 1 a 2 dohromady asi 500 kB, celá složka 1,5 MB.

## Obaly a ikona

V `docs/design/covers/`, do buildu jde jen ikona.

| Soubor | Px | Kam |
|---|---|---|
| `crazygames-1920x1080.png`, `crazygames-800x1200.png`, `crazygames-800x800.png` | podle názvu | CrazyGames, s názvem hry, levý horní roh volný |
| `poki-1024.png` | 1024 × 1024 | Poki, bez textu, bez rámečku |
| `icon-512.png` | 512 × 512 | ikona hry, `apple-touch-icon` |
| `favicon.svg` | – | `<link rel="icon">` |

Název je písmem Rubik 850 (OFL) zapečený do obrázku, písmo se nepřibaluje.

## Výroba

Vše ve složce `docs/design/prototype/render/`, v prostředí s `pip install bpy pillow numpy`:

1. `hall.py <dir> wide-1 tall-1` sklad, potom `haze.py <dir> wide-<svět> bg-<svět>.webp` a `tall-<svět>` (světlo světa, opar, klidný střed; jeden render stačí všem světům)
2. `render.py <dir>` dílky, doky, magnety a desky; `skins.py <dir>` zásilky z obchodu, hvězdy, truhla
3. deska: `finish.py <dir> <vzhled>` (kouřové sklo se dělá z čiré desky), `node bake.mjs <dir> <vzhled>`, `slice.py <dir>/baked-<vzhled>.png board-N.webp`
4. `pack.py <dir> ../../assets/game` zmenší soubory (vyhladí šum ve stínech), spouští se jednou a na obrázcích v plné kvalitě
5. `previews.py <dir>` náhledy do obchodu (z obrázků v plné kvalitě, před krokem 4), `FONT=… covers.py <dir> wide tall square poki icon` obaly
