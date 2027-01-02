# GE-10 · Gemeinsame Bedienelemente

Die [gemeinsamen Stile](../../../scripts/stil-e/ge-10/controls.css) werden in der lokalen Vorschau nach dem Spielrahmen von GE-09 geladen. Basis ist decb134. Es gibt keine Änderungen am Spielstandformat, am Preisverhalten oder an Aufgaben und Belohnungen. Die PWA lädt die Vorschau nicht.

| Tierliste | Register | Automatik |
| --- | --- | --- |
| ![Liste](liste.png) | ![Wiki](wiki.png) | ![Automatik](automatik.png) |

| Dialog | Checkboxen | Preisregler |
| --- | --- | --- |
| ![Information](info.png) | ![Auswahl](auswahl.png) | ![Getränkewagen](preise.png) |

Die Aufnahmen stammen aus dem Spiel im lokalen Testbrowser bei 390 × 844 Pixeln. Der Film wechselt zwischen den geprüften Ansichten. Die Auswahl ist unterstrichen, Tastaturfokus erhält eine eigene Kontur, deaktivierte Aktionen haben eine gestrichelte Umrandung. Schalter zeigen An oder Aus und wechseln die Position. Die vorhandenen Plus- und Minustasten behalten ihre 44 Pixel großen Touchflächen.

## Separate Bedienprobe

Die eigenständige HTML-Datei nutzt dieselben Stile und Beispieldaten. Sie dient zum Testen von Auswahlfeldern, Fortschrittsanzeige, Bestätigung, Abbruch, Fokus und Fehlermeldungen. Die Werte der Bedienprobe sind lokal und werden nicht gespeichert. Der Bereich Verkauf demonstriert die Tasten mit Beispielgrenzen. Im Spiel gelten unverändert die Produktregeln. Die Aufgabenzahlen sind fiktiv.

## Reproduktion

Im Projektstamm mit Node, Python, Chromium und Playwright ausführen. Für die Aufnahme wird zusätzlich FFmpeg benötigt. Bei Bedarf CHROMIUM auf die lokale Browserdatei setzen.

```sh
python3 -B scripts/stil-e/ge-10/check.py /tmp/controls
python3 -B scripts/stil-e/ge-10/check.py /tmp/controls --movie
node scripts/stil-e/ge-10/build.mjs /tmp/controls.html
python3 -B scripts/stil-e/ge-10/demo-check.py /tmp/controls.html
node --test tests/{pages,routes,enclosure-flow,stand-service,stand-art,tutorial,holding,trading}.test.js
```

Der Spieltest nutzt 320 × 640, 360 × 800, 390 × 844, 430 × 932, 844 × 390 und 1280 × 800 Pixel. Er prüft Register, Dialog, Schalter, Checkbox und Preisänderung per Touch sowie horizontale Überläufe der Seiten. Die Bedienprobe wird in drei Hochformaten geprüft. 40 ergänzende Tests decken unter anderem Navigation, Gehege, Tierlager, Tutorial und Verkauf ab.
