# GE-08 · Kassen und Verkaufsstände

Die isolierte Vorschau baut auf f770452 auf. Die drei Eingänge nutzen weiter die Kassiererin aus GE-07. Das Personal in den sechs Standmotiven ist mit den Ständen neu gezeichnet und bleibt statisch. Die vorhandenen Design-IDs, Spiegelungen und Standbreiten gelten weiterhin. Die Grafiken ersetzen ausschließlich Bildantworten im lokalen Testbrowser.

## Handyansichten bei 390 × 844 Pixeln

| Löwe | Fuchs | Erdmännchen |
| --- | --- | --- |
| ![Löwe](lion.webp) | ![Fuchs](fox.webp) | ![Erdmännchen](meerkat.webp) |

| Stufe 1 | Stufe 2 | Stufe 3 |
| --- | --- | --- |
| ![Getränke](drinks-1.webp) | ![Getränke](drinks-2.webp) | ![Getränke](drinks-3.webp) |
| [Gespiegelt](drinks-1-mirror.webp) | [Gespiegelt](drinks-2-mirror.webp) | [Gespiegelt](drinks-3-mirror.webp) |
| ![Essen](food-1.webp) | ![Essen](food-2.webp) | ![Essen](food-3.webp) |
| [Gespiegelt](food-1-mirror.webp) | [Gespiegelt](food-2-mirror.webp) | [Gespiegelt](food-3-mirror.webp) |

## Prüfung

30 Browserdurchläufe in Chromium bei 320 × 640, 390 × 844, 430 × 932, 844 × 390 und 1280 × 800 Pixeln. Geprüft wurden beide Ausrichtungen, Anschluss an den Weg, Standbreite, Trennung vom Bibergehege, geladene Bauvorschauen, die drei Wartepositionen am Bedienpunkt und zwei freie Gehspuren. 21 Tests für Stände, Touren und Besucher bestanden. In der Galerie sind alle 15 Ansichten einzeln wählbar. Im Film sind die neun ungespiegelten Motive als getrennte Spielszenen zu sehen. Der Spielrahmen folgt in GE-09.

Im Projektstamm mit Node, Python, Chromium und Playwright ausführen. Für die Videoausgabe wird zusätzlich FFmpeg benötigt. Bei Bedarf CHROMIUM auf den lokalen Browser setzen.

```sh
node --test tests/stand*.test.js tests/tour*.test.js tests/visitor*.test.js
python3 -B scripts/stil-e/ge-08/check.py /tmp/stands
node scripts/stil-e/ge-08/gallery.mjs /tmp/stands /tmp/Zoo-Kassen-und-Staende.html
python3 -B scripts/stil-e/ge-08/check.py /tmp/film --movie
```
