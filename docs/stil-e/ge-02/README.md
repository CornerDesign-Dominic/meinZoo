# GE-02 · Farben und Oberflächen

| Testszene mit fünf Bibern | Bedienzustände |
| --- | --- |
| <img src="scene.png" width="390" alt="Bibergehege mit neuem Schild, Aufgabenbuch und Zoo-Taste"> | <img src="controls-390.png" width="390" alt="Normale, ausgewählte und gesperrte Steuerelemente mit acht Farbgruppen"> |

[Schmale Ansicht mit 320 Pixeln](controls-320.png) · [V216](../ge-01/5.webp) · [Zielbild](../Biber-Stil-E.png)

Die Spielaufnahme zeigt die drei Muster im bestehenden Layout. Das Gehege, die Tiere, der übrige Spielrahmen und die Besucher zeigen weiterhin V216. Die PWA lädt keine dieser Vorschauressourcen.

## Ausprobieren

[Die lokale Musterseite](../../../scripts/stil-e/ge-02/index.html) im Checkout direkt im Browser öffnen. Auf das Buch oder die Zoo-Taste tippen, um die Auswahl der Zeile zu wechseln. Die letzte Zeile bleibt gesperrt. Ein Tipp auf ein Farbfeld zeigt Variablenname und Hexwert.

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
| paper | Schattierung, gesperrte Fläche, Schild, Navigation | 193–263 / 794–837 und 150–230 / 85–107 |
| leaf | Äste, Blätter, grüne Akzente | 44–99 / 238–298 |
| water | Tiefe, mittleres Wasser, Oberfläche, Reflexe | 213–370 / 380–466 |
| path | Schatten und Sonnenflecken auf dem Weg | 152–195 / 680–766 |
| skin | Beispiele für Hauttöne, je Figur eine eigene Abstufung wählen | 111–123 / 620–638 und 210–223 / 624–636 |
| fur | Kelle, Schatten, Körper, Lichtkante beim Biber | 301–338 / 483–504 |
| sage | Schrift, Rahmen, Schatten, Auswahlfläche, Licht | 5–27 / 809–834 und dunkles Laub |

Die Komponenten übernehmen die Farben über CSS-Variablen. Für die spätere Produktion die Variablen zentral übernehmen. Das Häkchen markiert die Auswahl, ein Schloss die Sperre. Die gesperrten Tasten verwenden disabled, die Auswahl im Muster aria-pressed und die echte Navigation weiterhin aria-current. Der Fokus hat eine türkise Kontur. Bei Druck wandert der Schatten nach innen.

## Prüfergebnis

Chromium 158 mit Touch-Emulation bei 320 × 640, 360 × 800, 390 × 844, 430 × 932, 844 × 390 und 1280 × 800. Geprüft wurden Überlappungen, Tastaturfokus, Leertaste, Tippen, Sperre und Öffnen des Aufgabenbuchs. Die beiden Muster-Tasten haben jeweils mindestens 44 × 44 CSS-Pixel Bedienfläche. Der geringste gemessene Textkontrast zur Grundfläche betrug 6,14 zu 1. Das Gehege blieb in allen sechs Ansichten gleich groß wie vor dem Einsetzen der Muster, bei 390 × 844 weiterhin 686,9 × 457,9 CSS-Pixel.

Ein physisches Android-Gerät und die installierte PWA sind noch offen. GE-03 übernimmt die Materialfarben für Ufer, Burg, Wasser, Glas und Biber. Die neutralen Körperformen und das Gehege werden vor der Serienanimation gemeinsam begutachtet.
