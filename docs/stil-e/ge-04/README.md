# GE-04 · Biber in Bewegung

Grafikzweig auf Basis von 850ff61. Keine Änderungen an Spielständen, Aufgabenbuch, Spielwerten oder PWA-Dateien. Die lokale Vorschau lädt die Entwürfe über Playwright für die regulären Bildpfade. Nur die Testumgebung erhält Zugriff auf die Startpositionen der Simulation.

| Vor dem Einstieg | Flaches Wasser | Tiefes Wasser | Rückkehr |
| --- | --- | --- | --- |
| ![Start](frame-4.png) | ![Einstieg](frame-95.png) | ![Schwimmen](frame-170.png) | ![Ufer](frame-325.png) |

[Einzelansicht im lokalen Checkout](../../../scripts/stil-e/ge-04/inspector.html) · [Quellbilder und Atlanten](../../../species-drafts/beaver/ge-04/)

## Erzeugung und Prüfung

Im Projektstamm mit Node, Sharp 0.35.6, Python, Playwright, Chromium und FFmpeg ausführen. Bei Bedarf CHROMIUM auf die lokale Programmdatei setzen.

```sh
node scripts/stil-e/ge-04/build.cjs
node scripts/stil-e/ge-04/verify.cjs
node scripts/stil-e/ge-04/inspector.cjs /tmp/Biber-Bewegungen.html
python3 -B scripts/stil-e/ge-04/preview-motion.py
python3 -B scripts/stil-e/ge-04/preview-motion.py /tmp/ge4video --movie
npm run species:check
node --test test/beaver* tests/beaver* tests/calm-motion* tests/hd-animals* tests/sprite-visibility* tests/koala-tiger-motion* tests/wolf-lynx-motion* tests/visitor-motion*
```

Der Film zeigt 18 Sekunden im mobilen Layout bei 390 × 844 CSS-Pixeln und 25 Bildern pro Sekunde. Eine kontrollierte Browseruhr taktet die Aufnahme. Für die Vergleichbarkeit geht das Männchen von links ins Wasser, schwimmt über die tiefe Mitte und verlässt rechts den Teich. Die Testwege verwenden die vorhandenen Kanten und die Bewegung des Spiels. Die übrigen Biber laufen, schlafen, nagen und spielen. Tiere können sich beim Kreuzen kurz verdecken. Eine Prüfung auf einem physischen Android-Gerät steht aus.

## Ergebnis

- Je sechs Land- und Wasseratlanten mit 40 unterschiedlichen Bildern in 192 × 144 Pixeln. 768 × 1440 Pixel pro Atlas, WebP mit verlustfreier Kodierung und Alpha. Die zwölf Dateien umfassen rund 2,1 MB. Alle zusammen belegen dekodiert rund 50,6 MiB. Der Test lädt die benötigten Bilder für die Aufnahme vorab.
- Automatisch geprüft wurden die sichtbaren Grenzen aller 480 Felder, identische sichtbare Pixel in Standbild 20 gegenüber GE-03, Richtungshöhen, Fellvergleich und abnehmende Höhe in den Wasserstufen. Der Stand, die Bewegung und der Wechsel zwischen Ruheposen verwenden die vorhandenen Bildindizes. Die beiden erwachsenen Formen teilen sich Richtungszeichnungen mit eigener Größenanpassung. Jungtiere haben eigene Vorlagen.
- Browserläufe mit einem Tier, fünf braunen, fünf Albinos und gemischter Familie. Alle vier Tiefenstufen und beide Zugänge erreicht. Bei reduzierter Bewegung blieben die Figuren nach der Umschaltung über 1,8 Sekunden unverändert. Im flachen und mittleren Wasser verwendet das Spiel je Richtung eine feste Tiefenpose. Erst im Tiefwasser läuft der Schwimmzyklus.
- Artenprüfung für zehn Arten und 39 Bestandstests bestanden. Die Bestandstests prüfen die vorhandene Spiellogik und die Produktionsdaten. Die neuen Grafiken werden separat durch verify.cjs und die Browserläufe geprüft. Die Prüfung deckt keine lückenlose Sichtkontrolle jeder möglichen Überschneidung ab.

Für GE-05 stehen die gemeinsame Landschaft, Besucher, Kasse und Stände sowie Spielrahmen und Symbole aus GE-06 bis GE-09 und GE-11 noch aus.
