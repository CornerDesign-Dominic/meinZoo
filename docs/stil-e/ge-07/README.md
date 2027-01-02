# GE-07 · Besucher und Personal

Isolierte Grafikvorschau auf Basis von 1a09666. Im Testbrowser ersetzt [check.py](../../../scripts/stil-e/ge-07/check.py) die Bildantworten für zehn Besuchervarianten, drei Kassenbilder und sechs Stände. Das Spiel und die produktiven Dateien bleiben unverändert.

| Eingang | Bibergehege | Getränkewagen |
| --- | --- | --- |
| ![Kasse](entry.png) | ![Familie am Zaun](beaver.png) | ![Personal am Wagen](stand.png) |

## Bewegungen

Jede Besuchergrafik hat weiterhin 224 × 320 Pixel. Die ersten drei Reihen enthalten je vier Schritte für den Weg nach rechts, zum Ziel hin und vom Ziel weg. Die letzte Reihe enthält nur die bisherige Rückenansicht für Beobachten und Anstehen. Die übrigen drei Felder bleiben leer. Es gibt keinen zusätzlichen Lauf nach links. Die Kamera lässt sich in beide Richtungen bewegen.

Die Kassiererin hat weiterhin die drei Bilder für Ruhe, Blinzeln und Ticketübergabe. Für die Aufnahme wird der vorhandene CSS-Zyklus mit der Aufnahmezeit synchronisiert. Die sechs Personen an den Essens- und Getränkeständen sind fest in die jeweiligen Standbilder eingebettet. Die Gebäude folgen in GE-08.

## Prüfung

Mit Node, Sharp, Python, Playwright und Chromium im Projektstamm ausführen. Für die Aufnahme ist außerdem FFmpeg erforderlich. Bei Bedarf CHROMIUM auf die lokale Programmdatei setzen.

```sh
node scripts/stil-e/ge-07/check-art.cjs
node --test tests/stand*.test.js tests/tour*.test.js tests/visitor*.test.js
python3 -B scripts/stil-e/ge-07/check.py /tmp/test7
python3 -B scripts/stil-e/ge-07/check.py /tmp/ge7video --movie
```

Alle 19 Dateien behalten ihre Abmessungen. Die sichtbaren Außenmaße einschließlich Fußlinie stimmen in allen 130 belegten Feldern mit dem jeweiligen Ausgangsbild überein (Alpha ab 128). 21 Tests zu Warteschlangen, Besucherwegen, Touren und Ständen bestanden. Die Sichtprüfung in Chromium umfasst 390 × 844, 320 × 640, 360 × 800, 430 × 932, 844 × 390 und 1280 × 800 Pixel. Die Aufnahme zeigt den lokalen Testzoo bei 390 × 844 Pixeln mit 25 Bildern pro Sekunde.

In der Aufnahme waren Gehen, Annähern, Beobachten und Weggehen sichtbar. Anstehen wurde separat am Getränkewagen zu Beginn des gleichen Testspielstands geprüft.
