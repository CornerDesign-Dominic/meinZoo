# Biber + Rothirsch – isolierter Produktionsentwurf V2

**Nicht aktiviert. Keine Freigabe und kein Produktiv-PWA-Update.** Die Artordner liegen unter `species-drafts/beaver-deer-v2/species/` und werden vom Art-Builder deshalb nicht eingelesen. Basis: aktiver Release-Stand Commit dc223fc6172ca51494cb8a19b68a02ab3229ac1c. Mit `preview.html` kann der echte Pixelrenderer nebst Tierbewegung und demselben Besucher-Atlas ohne Anmeldung und Save getestet werden. Die Vorschau zeigt normal/Albino separat, jeweils Männchen, Weibchen, Jungtier.

## Stand
| Art | Porträts | Gehege | Master/Stand | Animation | V5 | Freigabe |
|---|---:|---|---:|---:|---|---|
| Biber (`beaver`) | 12 | 960×640, transparent | 6 / 6 | 6×40 Frames | 80 TM, 14 %, 1–2 Jungtiere | Automatisiert geprüft; Browser und Schwimmen offen |
| Rothirsch (`deer`) | 12 | 960×640, transparent | 6 / 6 | 6×40 Frames | 100 TM, 15 %, 1 Jungtier | Automatisiert geprüft; echter Browser offen |

Gestaltungsentscheidung: Biber Porträt 3/Gehege 3; Rothirsch die korrigiert voll sichtbaren Geweihe und Variante-2-Gehege: Waldwiese plus Heuraufe. Albinos rosige Augen und Nase mit warmem Fellschatten statt Überbelichtung. 192×192 RGBA-Porträts, 576×432 RGBA-Master, 96×72 Standpose, 384×720 RGBA-Atlas bei vier Spalten/zehn Zeilen und durchgehend 40 unabhängigen Framegrafiken. Alle neuen Bildinhalte stammen aus ImageGen; Alpha-Komponenten technisch extrahiert und auf feste Maße komponiert. Bei den adulten Hirschporträts war das naive Zellenraster zu knapp, die vollständigen Geweihe wurden aus dem vorhandenen Original ohne künstliche Ergänzung extrahiert. Beim Albino-Hirschkalb wurde Quellmatte mit niedrigem Alpha technisch entfernt.

## Größenmaßstab
Einheitliche residentWidth ohne mobile Sondervergrößerung. Im Atlas enthaltene Größenrelationen: `femaleScale=1`, `juvenileScale=1`. Messung sichtbarer Alpha-Silhouetten der 4 seitlichen Gehbilder (96×72), nicht Rahmen.

| Art | M normal | W normal | Jungtier normal | M Albino | residentWidth |
|---|---:|---:|---:|---:|---:|
| Biber | 81,25×43,75 px | 77,50×39,50 px | 51,75×27,75 px | 78,75×42,00 px | 11 % |
| Rothirsch | 55,25×58,00 px | 46,75×46,25 px | 31,25×31,50 px | 56,25×56,50 px | 22 % |

Biber Gesamtlänge inkl. Schwanz relativ zum sichtbaren Erwachsenenbesucher in 390×844-Viewport-Modell 59,9:91,9 px (65 %), sichtbare Höhe 32,3:91,9 px. Rothirsch Gesamthöhe inkl. Geweih 85,6:91,9 px (93 %). Die komplette Wasserfläche bleibt für Landbewegungen gesperrt. Kein vorgetäuschtes Schwimmen: eigene Schwimmposen, Wasserpfade und sichere Übergänge sind offen; Biber bleibt daher **nicht gameplay-freigegeben**. Biber nagen und putzen sich an getrennten Handlungspunkten, Rothirsche grasen an Wiese/Futterraufe. Geländetiefe und Geschwindigkeiten individuell. Bodenplatten bis zum Gehweg über gemeinsames Verschieben des vollständigen Geheges ausgerichtet.

## Prüfungen
- `npm run species` und `npm run species:check` in isolierter Arbeitskopie mit beiden Artordnern: sechs registrierte Arten, Erfolg.
- 16 gezielte Node-Tests: Notion V5/Preise/Zucht/Gruppengrenzen/Kapazität/Autosave-Laden/Auswilderung/PWA-Cache-Pfade, alle 12 Porträts/6 Atlanten je Art, 16 Seeds × fünf Tiere × 20 Minuten Bewegungsprüfung je Art. Alle bestanden.
- `python qa_asset.py` dekodiert 480 einzelne Frames beider Arten, QA: alle 480 eigenständig, Formatauflösung/Alpha/Grundanker/Größenverhältnisse bestanden. `art-qa.json` enthält konkrete Messwerte.
- Browserprüfung: lokal installierter Chromium-Starter hatte kein Chromium-Binary. Deshalb echte visuelle Mobile-/Desktop-Prüfung mit isolierter Vercel-Preview, nicht als bestanden behauptet. Keine echte Offline-Installation getestet; PWA Cache-API wurde in einem Mock geprüft.

## Integration, nur nach Freigabe
1. Von diesem Draft-Verzeichnis die geprüften Artordner einzeln nach `species/beaver` bzw. `species/deer` kopieren. Master-Dateien separat unter `species-drafts` belassen.
2. `tests/beaver-deer-integration.test.js` nach `tests/` und `test/beaver-deer-motion.test.js` nach `test/` kopieren; bestehende Tests, die eine fest codierte Artenliste erwarten, auf die aktiv freigegebenen Arten anpassen. Kein pauschales Überschreiben des Shared-Renderer.
3. `npm run species` erzeugt Registry, Bild-Hashes, CSS, Layout und Cache-Version; vollständige Tests erneut ausführen und PWA-/Browser-Smoke-Test. Keine Veröffentlichung ohne zentrale Zustimmung.

Wiki-Quellen: Nationalpark Donau-Auen (Biber und Rothirsch), Mammal Society (Eurasian beaver), Muséum national d'Histoire naturelle (Red deer), NatureScot. Werte aus Notion V5.
