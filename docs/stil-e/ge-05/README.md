# GE-05 · Spielbare Referenzszene

Lokaler Testspielstand auf dem Grafikzweig. Das Spiel lädt die Entwürfe GE-03, GE-04c und GE-06 bis GE-11 im Browser. Es gibt keine Anmeldung, keine Verbindung zum Spielserver und keine Speicherung nach Schließen des Fensters.

## Bedienung

Ab Repository-Wurzel mit Node, Python, Playwright und Chromium starten. Für den Film wird zusätzlich FFmpeg benötigt. CHROMIUM kann auf eine lokale Browserdatei zeigen.

```sh
scene=scripts/stil-e/ge-05/scene.py
python -B "$scene" /tmp/ge05 --play
python -B "$scene" /tmp/ge05
python -B "$scene" /tmp/ge05 --touch
DPR=2 python -B "$scene" /tmp/ge05 --movie
node scripts/stil-e/ge-04c/build.cjs
node scripts/stil-e/ge-04c/verify.cjs
DPR=2 python -B "$scene" /tmp/ge05 --beavers --movie
```

Der erste Befehl öffnet die bedienbare Referenz auf einem Rechner mit grafischer Oberfläche. Seitlich über den Weg ziehen, das Schild Biber antippen, Tiere öffnen und über Zoo zurückkehren. Die weiteren Befehle erzeugen Einzelbilder, prüfen Touch-Eingaben und zeichnen eine Kamerafahrt im realen Spiel auf. Die Aufnahme setzt den Bildausschnitt für reproduzierbare Schwenks programmgesteuert. Die Touch-Prüfung sendet separat Fingerbewegungen in beide Richtungen.

## Vergleich mit der [Bildvorlage](../Biber-Stil-E.png)

| Einzelbelegung | Zwei Erwachsene und drei Jungtiere | Schwimmen |
|---|---|---|
| ![Einzeln](einzeln.png) | ![Gruppe](gruppe.png) | ![Wasser](wasser.png) |

| Eingang | Getränkewagen Stufe 2 | Gehegedetail | Tierliste unten |
|---|---|---|---|
| ![Kasse](kasse.png) | ![Wagen](wagen.png) | ![Detail](detail.png) | ![Tiere](tiere.png) |

- Bei 390 × 844 CSS-Pixeln misst das Gehege 686,9 × 457,9 Pixel. Im Zoo sind 56,8 % gleichzeitig sichtbar. Das Detail zeigt die gesamte Breite. Die seitlichen Laufbilder des Männchens sind bei 70 % Tiefe 58,6 Pixel lang. Die Erwachsenen auf dem Weg sind etwa 91 Pixel hoch, das Kind 66. [Messwerte](masse.json)
- Gegenüber dem statischen Motiv ändern sich Positionen, Blickrichtungen, Besuchergruppen, Spendenanzeigen und Kontostände mit der Simulation. Tiere können sich beim Kreuzen kurz verdecken oder den Ausschnitt verlassen. Die fünf Plätze gelten nur für die volle Testgruppe. Startkapazität und Wege bleiben unverändert.
- Die Biber verwenden das gröbere Raster aus GE-04c. Vier Lauf- bzw. Schwimmbilder pro Sekunde, feste Posen während der Pausen. Keine neue Bewegung. Der Film führt vom Gehege zum Wagen, über die gesamte Gehegebreite zur Kasse und zurück zum Gehegeschild, zur Tierliste und zur Zooansicht.
- Geprüft in Chromium mit emuliertem Touch bei 320 × 640, 360 × 800, 390 × 844, 430 × 932, 844 × 390 und 1280 × 800. Wo die Szene breiter ist als das Fenster, wurden beide Wischrichtungen und die Bewegung der Hintergrundebenen geprüft. Bei 844 × 390 passt die Szene ins Fenster. Die Navigation durch das Gehege und die Tierliste wurde bei 390 × 844 geprüft.


## Biber nach der Steinbock-Korrektur

Der letzte Befehl zeigt die Biber mit einem Albino-Jungtier, den Uferwechsel und das gesamte Gehege. Die Ansicht nutzt die Standfiguren aus GE-03 und die neuen Vorlagen für Sitzen, Liegen und Schlaf in GE-04c. Sie lädt keine älteren Bewegungsatlanten. Die kurzen Schritte bewegen nur die Pfoten. Die Jungtiere pausieren anstelle der Spielkreise.

| Schwimmen | Ufer |
|---|---|
| ![Schwimmen](schwimmen.png) | ![Ufer](ufer.png) |

Sechs Körperformen mit je acht Land- und sechs Wasserbildern ergeben 84 unterschiedliche Bilder. Die Prüfung vergleicht die sichtbaren Pixel nach Entfernen unsichtbarer Farbwerte. Kopf und Rücken bleiben bei allen vier Schritten und allen vier Schwimmbildern stabil. Beim Schwimmen wandern nur die kleinen Wellen. Beim Treiben ruht das Bild vollständig. Die Zwischenstufen am Ufer sind feste Haltungen.

Für die Integration in die PWA die drei Wasserspalten und vier Landspalten gemeinsam mit der Bildauswahl in motion.js, compact.css und der Zeitmessung und Pausensteuerung aus scene.py berücksichtigen. Die CSS-Position muss auch dann aktualisiert werden, wenn beim Atlaswechsel die Bildnummer gleich bleibt. Die Vorschau prüft die tatsächliche Bilddatei, Spalte und Reihe bei allen vier Wasserstufen.

[Kontrastprüfung](contrast.json) an den Wegpunkten mit der jeweils vorgesehenen Wassertiefe. Der Anteil schwacher Kontur liegt je Variante im Mittel bei 0–1 %, im 90. Perzentil bei 2–5 %. Die schwächste Stelle für Albinos ist der rechte Wasserzugang.
