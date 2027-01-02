# GE-09 · Spielrahmen

Die Vorschau basiert auf 85f8578 und läuft nur im lokalen Testbrowser. Sie nutzt den Spielstand mit fünf Bibern, dem Getränkewagen, der Löwenkasse und den bisherigen Besucherbewegungen. [Die Vorschau](../../../scripts/stil-e/ge-09/check.py) lädt die GE-02-Palette, die Landschaft aus GE-06 und die Grafiken aus GE-03 bis GE-08. Die neuen Symbole und das dunkle Holz liegen in [art](../../../scripts/stil-e/ge-09/art). Das helle Schild übernimmt die Zeichnung aus GE-02 als skalierbaren Rahmen. Texte und Zahlen erzeugt weiterhin das Spiel.

| Zooweg | Langer Name und Testwerte | Karte und Zurück |
| --- | --- | --- |
| ![Zooweg mit Bibern](zoo-390.png) | ![Siebenstellige Werte bei 320 Pixeln Breite](long-320.png) | ![Vier Navigationstasten](map-390.png) |

## Verhalten

Die Auswahlfläche verwendet ausschließlich das vorhandene aria-current der Navigation. Schild, Aufgabenbuch und Karte haben weder Auswahl- noch Sperrgrafiken. Die drei schwebenden Tasten behalten ihre 56 × 56 Pixel großen Flächen. Das Schild umbricht lange Namen. [fit.js](../../../scripts/stil-e/ge-09/fit.js) passt die Schrift einzelner Zähler bei Bedarf an. Die normale Kopfleiste ist 71 Pixel hoch, die Navigation 57 Pixel zuzüglich sicherer Bildschirmränder. Die Kartenliste und die Inhalte der anderen Unterseiten gehören zu späteren Arbeitsschritten.

## Reproduktion

Vom Projektstamm mit Node, Python, Chromium und Playwright ausführen. Für den Film ist FFmpeg erforderlich. Bei Bedarf CHROMIUM auf die lokale Browserdatei setzen.

```sh
python3 -B scripts/stil-e/ge-09/check.py /tmp/frame
python3 -B scripts/stil-e/ge-09/check.py /tmp/frame --movie
node --test tests/{pages,routes,enclosure-flow,visitor-motion,visitor-route,tutorial}.test.js
```

Der Browser prüft 320 × 640, 360 × 800, 390 × 844, 430 × 932, 844 × 390 und 1280 × 800. Er setzt die langen Beispielwerte nur im DOM ein und kontrolliert die Abmessungen sowie die Bedienung über Touch. Die Aufnahme nutzt die normalen Spielwerte. Die 27 ergänzenden Tests decken Seiten, Navigation, Gehege, Besucherwege und Tutorial ab. Die PWA und echte Spielstände bleiben unverändert.
