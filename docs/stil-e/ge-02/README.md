# GE-02 · Farben und Oberflächen

| Testszene mit fünf Bibern | Bedienzustände |
| --- | --- |
| <img src="scene.png" width="390" alt="Bibergehege mit neuem Schild, Aufgabenbuch und Zoo-Taste"> | <img src="controls-390.png" width="390" alt="Holzschild, Aufgabenbuch und Menüleiste mit acht Farbgruppen"> |

[Schmale Ansicht mit 320 Pixeln](controls-320.png) · [V216](../ge-01/5.webp) · [Zielbild](../Biber-Stil-E.png)

Die Spielaufnahme zeigt die drei Muster im bestehenden Layout. Das Gehege, die Tiere, der übrige Spielrahmen und die Besucher zeigen weiterhin V216. Die PWA lädt keine dieser Vorschauressourcen.

## Ausprobieren

[Die lokale Musterseite](../../../scripts/stil-e/ge-02/index.html) im Checkout direkt im Browser öffnen. Schild und Buch öffnen je einen Beispieldialog. In der Spielansicht führen sie zum Gehege und zum Aufgabenbuch. Die Menüvorschau markiert beim Antippen jeweils nur die aktuelle Seite. Ein Tipp auf ein Farbfeld zeigt Variablenname und Hexwert.

Für die Browserprüfung im Projektstamm mit Node, Python, Playwright und Chromium wie in GE-01 ausführen. Bei Bedarf CHROMIUM auf die Programmdatei setzen.

```sh
python3 -B scripts/stil-e/ge-02/check.py /tmp/meinzoo-ge02
```

Der Test verwendet dieselbe isolierte Familie und Kontoattrappe wie GE-01. Er lädt die neuen Stile und Vektorsymbole nur im lokalen Browser in die laufende Zooansicht. Beschriftung, Positionierung, Navigationsziel und Aufgabenbuchdialog kommen aus dem Spiel.

## Palette

Die Farbreihen stehen in [palette.css](../../../scripts/stil-e/ge-02/palette.css). Die Stufen laufen von dunkel nach hell. Die Tabelle nennt die Ausgangsbereiche im 390 × 844 großen Entwurf. Die Farben stammen aus auf acht Töne reduzierten Bildausschnitten der dreifach aufgelösten Referenz. Aus jedem Ausschnitt wurden passende Materialtöne ausgewählt und ähnliche Helligkeiten zusammengefasst.

| Variable | Verwendung | Messbereich x / y in CSS-Pixeln |
| --- | --- | --- |
| wood | Kontur, Schatten, Kopfleiste, Kantenlicht | 92–147 / 2–56 und 338–363 / 672–698 |
| paper | Schattierung, Schild, Navigation | 193–263 / 794–837 und 150–230 / 85–107 |
| leaf | Äste, Blätter, grüne Akzente | 44–99 / 238–298 |
| water | Tiefe, mittleres Wasser, Oberfläche, Reflexe | 213–370 / 380–466 |
| path | Schatten und Sonnenflecken auf dem Weg | 152–195 / 680–766 |
| skin | Beispiele für Hauttöne, je Figur eine eigene Abstufung wählen | 111–123 / 620–638 und 210–223 / 624–636 |
| fur | Kelle, Schatten, Körper, Lichtkante beim Biber | 301–338 / 483–504 |
| sage | Schrift, Rahmen, Schatten, Auswahlfläche, Licht | 5–27 / 809–834 und dunkles Laub |

Die Komponenten übernehmen die Farben über CSS-Variablen. Für die spätere Produktion die Variablen zentral übernehmen. Nur die Menüleiste hebt die aktuelle Seite mit Salbei, Rahmen und aria-current hervor. Schild und Aufgabenbuch sind einfache Aktionen ohne Auswahlzustand. Keines der drei Elemente hat einen Sperrzustand. Das Schild trägt den dynamischen Namen auf hellem Holz mit feiner Maserung und zwei Beschlägen. Die Schriftfläche bleibt frei von Blattwerk. Beim Aufgabenbuch liegen Buchdeckel, Seiten und Leseband mit mindestens zwei Rastereinheiten Abstand innerhalb der Zeichnung.

## Prüfergebnis

Chromium 158 mit Touch-Emulation bei 320 × 640, 360 × 800, 390 × 844, 430 × 932, 844 × 390 und 1280 × 800. Geprüft wurden Überlappungen, Tastaturfokus, Leertaste, Menüwechsel, Öffnen und Schließen des Aufgabenbuchs und Aufruf des Geheges über das Schild. Das Buch hat eine 56 × 56 CSS-Pixel große Bedienfläche über der Karte. Die Zeichnung liegt vollständig darin. Der geringste gemessene Textkontrast zur Grundfläche betrug 6,21 zu 1. Das Gehege blieb in allen sechs Ansichten gleich groß wie vor dem Einsetzen der Muster, bei 390 × 844 weiterhin 686,9 × 457,9 CSS-Pixel.

Ein physisches Android-Gerät und die installierte PWA sind noch offen. GE-03 übernimmt die Materialfarben für Ufer, Burg, Wasser, Glas und Biber. Die neutralen Körperformen und das Gehege werden vor der Serienanimation gemeinsam begutachtet.
