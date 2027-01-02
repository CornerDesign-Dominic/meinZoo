# GE-01 · Biber im Handyvergleich

V216 auf Basis von `2768ca4`, 390 × 844 CSS-Pixel. Links läuft das Spiel mit fünf Bibern. Rechts steht der freigegebene Entwurf. Die Kamera zeigt in beiden Fällen nur einen Teil des Geheges.

| V216 · Browseraufnahme | Stil E · statische Vorlage |
| --- | --- |
| <img src="5.webp" width="390" alt="Bibergehege mit Familie am Glas"> | <img src="../Biber-Stil-E.png" width="390" alt="Zielbild mit Holzleiste, Salbei und Türkiswasser"> |

| Belegung | Mitte | Übergang zum Getränkewagen | Gesamte Breite |
| --- | --- | --- | --- |
| Männchen, 3 Plätze | [Einzeltier](1.webp) | [Stand](1-stand.webp) | [Panorama](1-wide.webp) |
| Männchen, Weibchen, 3 Jungtiere, 5 Plätze | [Familie](5.webp) | [Stand](5-stand.webp) | [Panorama](5-wide.webp) |

![Fünf Biber auf der vollständigen Gehegebreite](5-wide.webp)

## Erneut aufnehmen

Im Projektstamm mit Node 24, Python 3.12, Playwright für Python, Chromium und ImageMagick 6 mit WebP-Unterstützung ausführen. Für einen eigenen Chromium-Pfad die Umgebungsvariable CHROMIUM setzen.

```sh
python3 scripts/stil-e/preview.py /tmp/meinzoo-ge01
node --test test/beaver* tests/beaver*
npm run species:check
```

Die lokale Datei `/tmp/meinzoo-ge01/index.html` zeigt den jeweiligen Zweig neben der Vorlage. Diese V216-Aufnahmen bleiben für spätere Vergleiche erhalten. Für jeden Lauf einen eigenen Ausgabeordner verwenden.

Die Vorschau lädt index.html, app.js, die regulären Styles, Tiere und Besucher aus dem Checkout in frischen Browserkontexten. Nur die Kontoanbindung wird im Browser durch einen flüchtigen Speicher ersetzt. Externe Anfragen und Service Worker sind blockiert. Der Test erzeugt die Familie über die Besuchersimulation mit festem Zufallsstart. Die Positionen variieren mit der Laufzeit. Für die Vollansicht werden zwei horizontale Ausschnitte bei angehaltener Animation ohne feste Wegschaltflächen zusammengefügt. Am Himmel kann an der Schnittstelle bei x = 390 die feststehende Hintergrundebene versetzt erscheinen. Für Übergänge die einzelnen Standaufnahmen heranziehen.

## Messung

Chromium 158.0.8127.0, headless, mobile Touch-Emulation, DPR 1. Gehegebild 686,9 × 457,9 px, davon 56,8 % gleichzeitig sichtbar. Ein Durchlauf je Belegung, lokale Dateien ohne Netz und Anmeldung. Bis zum ersten Messframe nach Laden der Schriften, Besucher und Gehegebilder vergingen 1.067 ms einzeln und 685 ms voll. Über die folgenden 120 Browserframes wurden 59,5 bzw. 60,0 fps gemessen. Die Werte hängen vom Testrechner ab. Ein Test der installierten Android-PWA steht aus.

| Sichtbare Silhouette in CSS-Pixeln | Stand | Seitengang, Länge | Schlaf |
| --- | --- | --- | --- |
| Männchen | 58,2 × 36,9 | 59,3–60,0 | 59,7 × 30,0 |
| Weibchen | 57,5 × 36,5 | 56,8–57,5 | 55,3 × 29,7 |
| Jungtier | 38,0 × 23,1 | 38,3 | 38,7 × 18,4 |

[Messdaten und Bildpfade](measurements.json) enthalten die sichtbaren Alpha-Grenzen bei y = 70 % für die Frames 0–3, 20 und 27. Besucher in Frame 0 sind 90,5–91,7 px hoch, das Kind in Gold 66,1 px. Die 58 px aus dem Richtwert entsprechen hier dem Stand. Die Laufpose ist geringfügig länger. Maßstab unverändert lassen.

## Vorgaben für die Zeichnung

- In `species/beaver/images/` liefert habitat.webp die Landschaft und die vordere Glasschicht ab y = 83,5 %. Normalfelle verwenden animation.webp, beaver-w-animation.webp und beaver-cub-animation.webp sowie die jeweiligen swim-animation.webp-Dateien. Der Wagen nutzt assets/stand-drinks-2.webp.
- Prozentwerte aus `species/beaver/habitat.json` beibehalten. Trockene Zugänge bei (57, 69) und (75, 70), Wasserlinie bei (57, 66,8) und (75, 67,1), flache Tore bei y = 64. West und Süd liegen auf Tiefe 2, Mitte, Ost und Tiefwasser auf Tiefe 3. Freie Wiese vor dem Teich und alle fünf Ruheplätze erhalten.
- 21 Tests bestanden, darunter je 16 Läufe für Bewegung und Schwimmen mit fünf Bibern, Reservierungen, Landzugänge und Wassergrenzen. Artenprüfung für zehn Arten bestanden. Die neue Grafik ist noch nicht integriert.
- GE-02 übernimmt diese Szene für Farbproben, Schild, Symbol und Schaltfläche. Die Vorlage dient als optische Referenz. Texte, Figuren und Glas bleiben getrennt.
