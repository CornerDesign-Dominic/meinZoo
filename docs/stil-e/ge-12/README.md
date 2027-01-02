# GE-12 · Alpensteinbock

Freigegebene Referenz GE-05, Basis f2d0bcb. Der Grafikzweig lädt die Artentwürfe ausschließlich im lokalen Testbrowser. Das Gehege bleibt bei 105 %, die Anfangskapazität bei drei, der Ausbau bei fünf. Wege, Geschwindigkeiten und Spielregeln bleiben erhalten.

| Einzelbelegung | Bock, Geiß, drei Jungtiere | Sprung |
|---|---|---|
| ![Einzeln](1-einzeln.png) | ![Gruppe](5-gruppe.png) | ![Sprung](5-sprung.png) |

| Obere Kante | Unterstand | Gesamtansicht |
|---|---|---|
| ![Gipfel](5-gipfel.png) | ![Unterstand](5-unterstand.png) | ![Detail](5-detail.png) |

| Tiertafel | Markt | Wiki |
|---|---|---|
| ![Tiere](5-tiere.png) | ![Markt](5-markt.png) | ![Wiki](5-wiki.png) |

## Umsetzung

Die Korrektur ersetzt sämtliche bisherigen Bewegungsbilder des Steinbocks. Die sechs Standfiguren kommen aus bodies.webp. gait.cjs zeichnet die vier Schritte mit versetzten Vorder- und Hinterbeinen direkt auf der Standfigur. Kopf, Rumpf und Hörner behalten dieselben Pixel. Die neuen Vorlagen lie.webp, sleep.webp und leap.webp liefern jeweils sechs freigestellte Posen. build.cjs liest keine älteren Bewegungsatlanten.

Jeder Atlas enthält acht Bilder in zwei Zeilen. Die erste Zeile enthält einen einzigen Gehzyklus bei vier Bildern je Sekunde. Die zweite enthält Stand, waches Liegen, Schlafen und den Sprung. Die Seitenansicht wird horizontal gespiegelt. Eine Pause zeigt durchgehend dieselbe Haltung. Die Jungtiere pausieren anstelle von Spielkreisen und zusätzlichen Hüpfern. Die Simulation nutzt weiter die bisherigen Wege und Geschwindigkeiten. Diese Darstellungsänderung betrifft ausschließlich die Vorschau. Für die spätere Integration gehören compact.css, motion.js und die Zeit- und Pausensteuerung aus scene.py zusammen.

Im Testspielstand läuft der Bock über die drei vorhandenen Sprungkanten zum Aussichtspunkt. Die Gruppe enthält ein Albino-Jungtier. Die Kamera folgt den Felsstufen und schwenkt zum Unterstand. Erst die Detailansicht zeigt die volle Breite. In der Mitte des Zoos sind bei 390 × 844 CSS-Pixeln 54,1 % der 721,3 × 480,8 Pixel großen Fläche sichtbar. [Maße im Browser](masse.json)

## Prüfung

- Alle drei Sprungkanten in beiden Richtungen geprüft, einschließlich festem Start und Landung ohne Versatz. Im Browser wurden die drei Aufwärtssprünge zusätzlich am tatsächlich angezeigten Flugbild erkannt.
- Einzel- und Vollbelegung bei 390 × 844 in Zoo, Gehege, Tierliste, Markt und Wiki. Touch-Prüfung bei 320 × 640, 360 × 800, 390 × 844, 430 × 932, 844 × 390 und 1280 × 800. Wo die Szene breiter als der Bildschirm ist, wurden beide Wischrichtungen geprüft.
- [Kontrast an Wegpunkten](contrast.json) mit durchschnittlich 5–12 % schwacher Kontur, im 90. Perzentil 11–25 %. Der Übergang zum Unterstand ist für braunes Fell die schwächste Stelle, die helle mittlere Felskante teilweise für Albinos. Bei der visuellen Freigabe auf diese Stellen achten.
- 48 verschiedene Bilder geprüft, keine Duplikate. 233 Tests bestanden, drei Firestore-Tests übersprungen. Keine Veröffentlichung.

## Lokal starten

Node mit Sharp und Python mit Playwright und Chromium verwenden. Für die Filmaufnahme wird FFmpeg benötigt. CHROMIUM kann den lokalen Browserpfad angeben.

```sh
d=scripts/stil-e/ge-12
node "$d/build.cjs"
node "$d/verify.cjs"
node "$d/motion-test.mjs"
python -B "$d/scene.py" /tmp/ge12 --play
python -B "$d/scene.py" /tmp/ge12
python -B "$d/scene.py" /tmp/ge12 --touch
DPR=2 python -B "$d/scene.py" /tmp/ge12 --movie
```
