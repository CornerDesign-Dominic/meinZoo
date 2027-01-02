# GE-06 · Landschaft und Weg

Isolierte Grafikvorschau auf Basis von 9963e71. Die Kasse, das Standmodell und die Besucher zeigen noch den bisherigen Grafikstand. Die Biber nutzen die Bewegungen aus GE-04. Die PWA lädt keine der Vorschauressourcen.

| Kasse und Gehege | Gehege und Getränkewagen |
| --- | --- |
| <img src="gate.png" width="390" alt="Übergang von der Kasse zum Bibergehege"> | <img src="edge.png" width="390" alt="Übergang vom Bibergehege zum Wagen"> |

[Kasse](entry.png) · [Biber](beaver.png) · [Baufläche](end.png)

## Aufbau

Die [Vorschaustile](../../../scripts/stil-e/ge-06/landscape.css) verwenden den vorhandenen Zooweg. Himmel und ferne Hügel folgen 28 % der Scrollstrecke, der nähere Waldrand 58 %. Die Sandfläche läuft mit dem Boden. Beim Wechsel der Standorte wird keine Ebene neu angesetzt. Niedrige Blumen säumen die unteren Bildschirmecken. Ihre Oberkante liegt bei 87,5 % der Weghöhe. Die fünf Gehspuren liegen bei 15, 32,5, 50, 67,5 und 85 %. Der freie Bauplatz hat eine eigene Lichtung mit Totholz und Felsen.

Die fünf WebP-Grafiken der Szene benötigen zusammen rund 252 KiB. Für Himmel, Wald und Weg berechnet das Exportskript eine zusammenhängende Schnittlinie durch ähnliche Farben im Überlappungsbereich. Das verhindert doppelte Konturen durch Überblendung. Die Quellen mit der Endung -source.webp dienen nur dem Export. Die Bilder für die produktive Integration erst in GE-27 registrieren.

## Prüfung

Im Projektstamm mit Node, Sharp, Python, Playwright und Chromium ausführen. Für die Aufnahme zusätzlich FFmpeg installieren. Bei Bedarf CHROMIUM auf die lokale Programmdatei setzen.

```sh
node scripts/stil-e/ge-06/tile.cjs
python3 -B scripts/stil-e/ge-06/check.py /tmp/landscape
python3 -B scripts/stil-e/ge-06/check.py /tmp/walk6 --movie
node --test tests/visitor-motion.test.js test/beaver* tests/beaver*
npm run species:check
```

- Die gemessenen Farbsprünge an den drei Kachelgrenzen liegen jeweils unter dem 95. Perzentil der Farbsprünge im Bild. Die zweimal nebeneinander angeordneten Ebenen wurden zusätzlich gesichtet.
- Die Maße und Positionen der Standortflächen, des Wegs, der Besucherebene und des Geheges bleiben unverändert. Alle fünf Spuren sind frei. Getestet in Chromium mit 320 × 640, 360 × 800, 390 × 844, 430 × 932, 844 × 390 und 1280 × 800.
- Simulierte Wischgesten in beide Richtungen auf allen fünf Ansichten mit horizontalem Überlauf. Bei 844 × 390 passt die gesamte Teststrecke ins Bild. Die 14 Sekunden lange Kamerafahrt bei 390 × 844 und 25 Bildern pro Sekunde nutzt reproduzierbare Scrollpositionen.
- 26 Bestandstests bestanden, zehn Arten geprüft. Prüfung der installierten Android-PWA steht aus. GE-07 übernimmt Besucher und Personal.
