# GE-04 · Nachprüfung vor GE-05

Die Vorschau verwendet die Spielansicht mit dem Bibergehege aus GE-03, den Bewegungsbildern aus GE-04 und der Oberfläche bis GE-11. Sie lädt die Änderung nur im lokalen Testbrowser. Die Live-Version und andere Arten bleiben unverändert.

## Pixelraster

Bei 390 × 844 CSS-Pixeln sind die fünf vollständigen Bildzellen der Startszene 70,3 bis 72,8 CSS-Pixel breit. Der sichtbare Körper ist kleiner. Ein Quellpixel der 192er-Zelle entsprach nur rund 0,37 CSS-Pixeln. Das neue Zeichenraster von 64 × 48 ergibt rund 1,1 CSS-Pixel je Bildpunkt. Alle Körperformen haben dasselbe Raster. Das gröbere 48er-Raster ließ beim Jungtier zu wenig Platz für die Augen und die Schnauze. Die 192 × 144 großen Zellen, die Tiefenstaffelung und die Größenfaktoren bleiben erhalten.

Die zwölf verlustfreien Atlanten enthalten je 40 unterschiedliche Bilder, einschließlich Reserven. Der Test prüft Bodenanker, Grenzen, Größenabweichung beim Richtungswechsel, Eintauchtiefen und Größenvergleich mit Albinos. Der Sichtbarkeitstest auf Wegpunkten ergab im Mittel 3–5 % schwache Kontur und im 90. Perzentil 12–19 %. Am ehesten verlieren die Biber am östlichen und westlichen Wassereinstieg Kontrast. [Messwerte je Variante](contrast.json)

## Bewegung

Die bisherigen vier Laufbilder wechselten abhängig von der Strecke. Bei sechs Wegeinheiten pro Sekunde an Land und sieben im Wasser waren es über zehn Sekunden 63 bzw. 65 Wechsel. Die neue Vorschau zeigt in beiden Fällen 40. Erwachsene Gäste zeigen vier Bilder in 0,92 bis 1,12 Sekunden. Wenden und Wechsel der Wassertiefe sind eigene Zustände. Die Wege, der Ablauf der Simulation und die Geschwindigkeit bleiben gleich.

Jede Pause hat vom ersten bis zum letzten Bild eine feste Pose. Die Tests prüfen fünf Blickrichtungen und sieben Haltungen einschließlich Treiben im Wasser. Der Browser vergleicht während derselben Pause Bildnummer, Position, Abmessungen, Transformation und Hintergrundposition. Einzeltier, volle Normal-, Albino- und Mischgruppe, alle vier Wasserstufen und reduzierte Bewegung wurden geprüft.

## Reproduktion ab Repository-Wurzel

```sh
dir=scripts/stil-e/ge-04b
node "$dir/build.cjs"
node "$dir/verify.cjs"
node "$dir/test.mjs"
python -B "$dir/check.py" /tmp/biber
DPR=3 python -B "$dir/check.py" /tmp/biber --still --old
DPR=3 python -B "$dir/check.py" /tmp/biber --still
DPR=2 python -B "$dir/check.py" /tmp/biber --movie
```

Benötigt werden Sharp, Playwright mit Chromium und für den Film FFmpeg. Optional gibt CHROMIUM den Pfad zur Browserdatei an. Für die spätere Integration die Bildauswahl aus motion.js und die Zeitmessung aus check.py zusammen übernehmen. Die Zeit läuft nur beim Zurücklegen einer Strecke.
