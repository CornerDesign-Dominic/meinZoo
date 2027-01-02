# GE-11 · Symbole und Tierstatus

Die isolierte Vorschau basiert auf bedea7e. Im [Bestand](Bestand.md) stehen alle 68 UI-WebP-Dateien und die zwei neuen Geschlechtssymbole mit Verwendung und Messwerten. 48 WebP-Motive wurden neu gezeichnet, zwölf Symbole stammen aus GE-09. Die übrigen acht Dateien betreffen Flächen, Rahmen und den zurückgestellten Souvenirstand. Die zwei Geschlechtssymbole verwenden ein festes 16er-Raster. Die Beschriftungen im Spiel bleiben erhalten.

## Handyansichten

| Tiertafel | Tiertafel mit Senior | Gehege |
| --- | --- | --- |
| ![Trächtigkeit, Gene und Albino](tafel.png) | ![Senior und Erholung](senior.png) | ![Gehege und Statistik](gehege.png) |

| Trächtig | Erholung | Zuchtbereit |
| --- | --- | --- |
| ![Mira ist trächtig](traechtig.png) | ![Mira erholt sich](erholung.png) | ![Mira ist zuchtbereit](bereit.png) |

[Büro](buero.png) · [Bauen](bauen.png) · [Tiermarkt](markt.png) · [Artenschutz](artenschutz.png)

Die Beispielstände zeigen dieselbe Biberfamilie in drei unabhängigen Situationen. Der Film wechselt zwischen diesen Testständen. Auf der Tiertafel steht bei Trächtigkeit oder Erholung eine Restzeit. Zuchtbereitschaft erscheint nur in den Details. Der Herbstbaum markiert Senioren, der grüne Baum Erwachsene und der Keimling Jungtiere. Tierporträts und Spielmechaniken sind unverändert.

## Prüfung

Die zehn Ansichten wurden in Chromium bei 320 × 640, 360 × 800, 390 × 844, 430 × 932, 844 × 390 und 1280 × 800 CSS-Pixeln aufgerufen. Geprüft wurden das Laden der Bilder, Statuszuordnung, Überläufe, Porträtbeschriftung und die zugänglichen Namen der Kaufaktionen ohne Käufe. 43 ergänzende Tests bestanden. Reproduktion im Projektstamm mit Node, Playwright und Chromium, für die Aufnahme zusätzlich FFmpeg. CHROMIUM kann auf die lokale Browserdatei gesetzt werden.

```sh
python3 -B scripts/stil-e/ge-11/check.py /tmp/symbols
python3 -B scripts/stil-e/ge-11/check.py /tmp/film11 --movie
node scripts/stil-e/ge-11/gallery.mjs /tmp/symbols /tmp/Zoo-Symbole.html
node scripts/stil-e/ge-11/inventory.mjs /tmp/symbols /tmp/Bestand.md
node --test tests/{albino-breeding,growth-appeal,holding,pages,routes,species,enclosure-flow,enclosure-display-size,stand-art}.test.js
```
