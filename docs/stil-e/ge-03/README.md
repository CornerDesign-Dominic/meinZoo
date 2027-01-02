# GE-03 · Biber vor der Animation

Sichtprüfung auf Basis von fd28df6. Die Vorschau verwendet das mobile Zoo-Layout mit der Testfamilie aus GE-01, den korrigierten Bedienelementen aus GE-02 und den separaten Artentwürfen aus GE-03. Die PWA und der aktive Artenbestand bleiben unverändert.

| Familie mit fünf Tieren | Zwei Albinos |
| --- | --- |
| <img src="normal.png" width="390" alt="Biber im Zoo bei 390 × 844"> | <img src="mixed.png" width="390" alt="Weibchen und ein Jungtier in Albinofärbung"> |

[Einzeltier](single.png) · [Alle fünf in Albinofärbung](albino.png) · [Ausgangsbild](../ge-01/5.webp)

![Gesamte Gehegebreite bei unveränderter mobiler Skalierung](wide.png)

<img src="variants.png" width="390" alt="Sechs Standposen und zwölf Porträts">

## Maßstab und Entscheidung

Das Gehegebild ist 686,9 × 457,9 CSS-Pixel groß. Die Kamera zeigt 56,8 % der Breite. Für die Standprobe sind die Tiere auf fünf vorhandenen Knoten platziert, damit alle in der Mitte zu sehen sind. Die Positionen sind für die Aufnahme eingefroren. Besucher, Weg und Karte stammen aus dem bestehenden Spiel.

Bei gleicher Tiefe y = 70 % ergeben sich aus dem sichtbaren Anteil der 192 × 144 großen Sprites diese Maße in CSS-Pixeln. Die Körperlänge enthält die Kelle.

| Form | V216 | GE-03 |
| --- | --- | --- |
| Männchen | 58,2 × 36,9 | 58,2 × 28,9 |
| Weibchen | 57,5 × 36,5 | 57,5 × 25,3 |
| Jungtier | 38,0 × 23,1 | 38,0 × 16,6 |

Die neue Haltung ist flacher. Vor der Serienanimation die Höhe und Rückenlinie beurteilen, insbesondere beim Weibchen und Jungtier. Alle Formen haben denselben Bodenanker bei Pixel 140. Der Unterschied zwischen beiden Fellfarben beträgt maximal einen Quellpixel in der Höhe.

## Reproduktion

Im Projektstamm mit Node und Sharp 0.35.6, Python, Playwright und Chromium ausführen. Für einen eigenen Browserpfad CHROMIUM setzen.

```sh
node scripts/stil-e/ge-03/export.cjs
python3 -B scripts/stil-e/ge-03/check.py /tmp/meinzoo-ge03
npm run species:check
node --test test/beaver* tests/beaver*
```

[Quellbilder und statische Exporte](../../../species-drafts/beaver/ge-03/) liegen getrennt vom Produktionsverzeichnis. Der Export trennt die Figuren an den Alphakonturen. Er registriert die beiden Uferzugänge bei 57 % / 66,8 % und 75 % / 67,1 % und richtet die Glaskante am vorhandenen Ausschnitt aus. Das Gehege hat 960 × 640 Pixel, jedes Porträt 192 × 192 Pixel. Alle Exporte sind verlustfreie WebP-Dateien mit Transparenz.

Chromium mit Touch-Emulation bei 320 × 640, 360 × 800, 390 × 844, 430 × 932 und 844 × 390. Die Prüfung umfasst die Wasser- und Landknoten, den Bodenanker, die unveränderte Gehegegröße und überschneidungsfreie Standposen. Artenprüfung für zehn Arten und 21 bestehende Tests bestanden. Bewegungsabläufe mit den neuen Grafiken, Kontrast aller Bewegungsframes und ein Test auf einem physischen Android-Gerät stehen aus. GE-04 beginnt nach der Sichtfreigabe.
