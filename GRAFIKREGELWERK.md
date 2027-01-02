# meinZoo · Grafikregelwerk für das gesamte Spiel

**Version 3.0 · 02.01.2027 · Stil E ist freigegeben**

Die [Biberansicht auf dem Handy](docs/stil-e/Biber-Stil-E.png) ist die verbindliche Bildvorlage. Die [Bärenszene](docs/stil-e/Zoo-Stil-E.png) ergänzt Holz, Stoffe, Licht und Landschaft. Für Größen, Kameraposition und Spielablauf gelten das responsive Layout, die gemessenen Figuren und die technischen Vorgaben aus Abschnitt 6. Die Bären in der Stilskizze sind dafür zu groß.

[Umstellungsplan und Übergabe in Notion](https://app.notion.com/p/4490f5e95a34815babdcef8aeb9d5766) · [Bisherige Gestaltungsrichtlinie](https://www.notion.so/4460f5e95a34817f909ccb05a8fd74d6) · [Spielwerte](https://www.notion.so/4460f5e95a3481a6a66aea1e3594d5e7)

**Einstieg für einen neuen Chat.** Beide Bilder im Repository öffnen und ansehen. Den nächsten freien Auftrag im Umstellungsplan auswählen. Ohne Notion-Zugriff mit dem unten beschriebenen Vergleich GE-01 beginnen, sofern noch keine entsprechende Arbeit vorliegt. Vorher aktuellen Branch, parallele Änderungen und vorhandene Vorschauen prüfen. Die Umstellung startet auf Basis der PWA 216. Der Stil ist entschieden, die technische Umsetzung wird je Paket geprüft.

<img src="docs/stil-e/Biber-Stil-E.png" width="390" alt="Zielbild mit fünf Bibern, zwei Erwachsenen und drei Jungtieren, Gästen und Oberfläche im Hochformat">

Die PNG-Datei zeigt 390 × 844 CSS-Pixel in dreifacher Auflösung. Die Vorlage ist ein statischer Entwurf. Keine Teile des Bildschirms als fertige Spieloberfläche oder Hintergrund ausschneiden. Zahlen, Texte, Personen, Tiere, Schatten, Glas und Schaltflächen bleiben im Spiel einzeln steuerbar. Die Referenzen bleiben im Dokumentationsordner und außerhalb des PWA-Caches.

## 1. Einheitliche Bildsprache

Stil E ersetzt die bisherige malerische Optik in allen Bereichen. Die früheren Dachs- und Steinbockbilder dokumentieren Größen und Anatomie. Für die Gestaltung gelten ab jetzt die beiden Referenzen oben. Technische Formate, freigegebene Gehegegrößen, Bewegungsregeln, Varianten und Spielwerte bleiben erhalten. Bei Widersprüchen mit älteren Grafikhilfen hat dieses Regelwerk Vorrang.

### 1.1 Formen, Farbe und Licht

- **Pixel bei Spielgröße beurteilen.** Deutlich gestufte Silhouetten und zusammenhängende Farbflächen. Auf derselben Tiefenebene sollen Pfosten, Wagen, Fell und Kleidung im selben Raster gezeichnet wirken. Vergleich bei 100 % auf 390 × 844 CSS-Pixeln. Ein hochauflösender Atlas ist das Transportformat. Ein Filter über alten Illustrationen erzeugt diese Bildsprache nicht.
- **Ruhige Farbflächen.** Pro Material mit drei bis fünf gut trennbaren Helligkeitsstufen beginnen. Feinere Akzente gezielt an Augen, Fellkanten, Händen und Materialübergängen setzen. Dunkles, warmes Braun für Figuren und Holz, tiefes Tannengrün für Pflanzen. Keine dicken schwarzen Umrandungen, weichen Sprühkanten, glatten 3D-Glanzlichter oder flächigen Rauschmuster.
- **Gemeinsame Palette.** Honigbraunes Holz, helles Pergament, Salbei und Moos, gedämpftes Ziegelrot, warmes Sandgelb, Türkiswasser und blaugraue Fernen. Gesättigte Akzente sparsam für Tiere, Währungen und wichtige Aktionen. Kasse und Stand nebeneinander prüfen. Eine Markise darf dem Tier nicht die Aufmerksamkeit nehmen. In GE-02 die verwendeten Farbreihen mit ihren Rollen und konkreten Werten dokumentieren und wiederverwenden.
- **Licht von links oben.** Kurze Bodenschatten, helle obere Kanten und vereinzelte Sonnenflecken. Sonnenstrahlen als ruhige Akzente in der Landschaft. Keine eingebrannten Lichtkegel pro wiederholtem Gehege. Entfernte Hügel heller und kontrastärmer staffeln. Der begehbare Vordergrund bleibt ruhig.
- **Tiere.** Artgerechte Silhouette und natürliche Proportionen. Fell in wenigen kantigen Büscheln an Schulter, Wange, Rücken und Schwanz zeichnen. Der Biber braucht eine lesbare flache Kelle, kleine Ohren und eine helle Schnauze. Details an Tiergröße anpassen. Erkennbarkeit durch Farbtrennung und Kontur sichern. Tiere dafür weder vergrößern noch Nachwuchs ausblenden.
- **Menschen.** Erwachsene mit natürlichen, leicht vereinfachten Proportionen wie in der Biberansicht, Kinder kleiner mit eigener Silhouette. Unterschiedliche Hauttöne, Frisuren, Kleidung und Taschen. Gesichter und Hände in wenigen klaren Pixelgruppen. Im Gehen, von hinten am Glas, beim Zeigen, Anstehen und Bedienen dieselbe Figur erkennbar halten.

### 1.2 Zoo, Gebäude und Navigation

- Gerade Seitenansicht mit leicht sichtbarer Bodenfläche. Gehege, Kasse und Wagen stehen auf **einer horizontalen Reihe nebeneinander**. Die Glasscheibe endet am Gehegepfosten. Kein Stand überdeckt Tierfläche oder Gehweg. Himmel, Horizont und Weg laufen beim Wischen durch. Bepflanzung sparsam am Rand, Theke und Bedienpunkte frei.
- Gleiche Holz-, Stein- und Stofffarben an Eingang, Kasse, Getränken und Essen. Unterschiedliche Ausbaustufen an Form, Dach und Ausstattung erkennen. Keine Werbeschilder. Beide Spiegelungen beachten. Die drei aktiven Stufen, Standbreiten und Warteschlangen samt zwei freien Gehspuren bleiben erhalten.
- Oben dunkles Holz mit hellen dynamischen Werten und erkennbaren Symbolen. Hängende helle Gehegeschilder mit dunkler Schrift. Unten warme helle Navigation mit Salbei für die Auswahl. Aufgabenbuch und Karte rechts frei zugänglich. Sichtbare Schrift bleibt echtes, gut lesbares UI mit deutschen Umlauten, Dezimalkomma und ausreichendem Platz für lange Namen.
- Dieselben Holzrahmen, Papierflächen, Symbole, Abstände und Auswahlzustände für Büro, Listen, Tiere, Wiki, Aufgaben, Dialoge und PWA-Systemseiten einsetzen. Bedienelemente in normalem, aktivem, fokussiertem, gesperrtem und gedrücktem Zustand vergleichen. Status braucht zusätzlich ein Symbol oder eine klare Bezeichnung. Bestehende Bedienflächen, zugängliche Namen und Tastaturbedienung erhalten.
- Farben und Texturen zentral pflegen. Neue Tierarten verwenden die vorhandene Artstruktur. Keine artbezogenen Ausnahmen in der allgemeinen Oberfläche und keine großen Referenzbilder als Laufzeitressourcen.

### 1.3 GE-01 · Erster reproduzierbarer Vergleich

1. Einen eigenen Grafikzweig vom aktuellen main aus anlegen. Basis-Commit und bearbeitete Pfade im [Arbeitsplan](https://app.notion.com/p/4490f5e95a34815babdcef8aeb9d5766) eintragen. Im Repository nach einer bestehenden lokalen Vorschau suchen. Bei Bedarf einen getrennten Test unter `scripts/` anlegen. Den Spielstand lokal erzeugen und keine echten Konten verwenden.
2. Vorhandenes Rendering verwenden. Einstieg über `scripts/visitor-load.mjs`, `pixel-zoo.js`, `visitors.js`, `habitat-motion.js`, `animal-animation.js`, `species/beaver/` und `style.css`. Im Beispielzoo das Bibergehege mit einem benachbarten Wagen zeigen. Für den Vergleich die aktualisierte Biber-PNG separat und proportional daneben anzeigen. Die Testvorschau darf keine Produktionsroute ersetzen.
3. Bei 390 × 844 CSS-Pixeln die Mitte des Geheges und den Übergang zum Stand aufnehmen. Richtwerte aus der lokalen Messung von V216 sind ca. 687 × 458 CSS-Pixel für das Gehegebild, ca. 91 px sichtbare Höhe eines Erwachsenen und ca. 58 px Länge eines seitlich laufenden erwachsenen Bibers einschließlich Kelle. Rund 57 % der Gehegebreite sind gleichzeitig sichtbar. Nicht auf eine Bildschirmbreite stauchen. Geräteabhängige Abweichungen protokollieren.
4. Eine Einzelbelegung und die volle Gruppe aus 1 Männchen, 1 Weibchen und 3 Jungtieren bei 5 Plätzen zeigen. Der Startwert bleibt 3. Zusätzlich die Gesamtansicht per horizontalem Scrollen prüfen. Tiere dürfen außerhalb des aktuellen Ausschnitts liegen. Uferzugänge, Schwimmstrecken, freie Wiese, Glas und Platzreservierungen prüfen. Später dieselbe Testszene für den Vergleich nach der Umstellung verwenden.
5. Startbefehl, Ausgangsbilder, Größen, Ladezeit und Bildrate mit Geräteprofil festhalten. Die nächsten Pakete übernehmen diese Szene. GE-01 umfasst Vorschau und Bestandsaufnahme. Neue Serienatlanten folgen erst nach Prüfung der neutralen Figuren.

## 2. Dateiformate und Zielgrößen

| Element | Anzahl pro Art | Produktionsformat | Aktuelle Spielgröße |
| --- | ---: | --- | --- |
| Kopf-/Brustporträt | 12 | hochauflösende Vorlage | WebP RGBA, 192 × 192 px |
| Ganzkörper-Master (neutral stehend) | 6 | mindestens 576 × 432 px (4:3), klare Pixelgruppen und echter Alphakanal | auf gemeinsamen Zellrahmen abgeleitet |
| Einzelne Standpose | 6 | aus Master abgeleitet | WebP RGBA, 192 × 144 px |
| Gehege | 1 | hochauflösend, 3:2 | WebP RGBA, 960 × 640 px |
| Bewegungsatlas | 6 | GE-12 und GE-04c an Land je 8 Bilder, Bestand je 40 | WebP RGBA, 768 × 288 bzw. 768 × 1440 px, je 192 × 144 px pro Feld |
| Spiel-Wiki-Bild | 1 | freigegebenes Motiv | WebP, 192 × 192 px |
| Statische Vorschau-Pose | 1 | neutraler erwachsener Körper | WebP RGBA, 192 × 144 px |

- **HD-Standard seit 31.12.2026:** echte 192 × 144 px pro Frame, vier Spalten mit der für die Art dokumentierten Zahl von Zeilen. Aus hochauflösenden transparenten Originalen exportieren; alte kleine Raster nicht einfach hochskalieren. Fehlende Master werden neu gezeichnet. CSS-Gehegegröße, `residentWidth`, Alters-/Geschlechtsfaktoren und Bodenanker bleiben beim HD-Wechsel unverändert. Kein globaler Schärfefilter.
- Pixelmaße sind die **derzeitigen technischen Zielformate** und müssen beim Export exakt stimmen. Höhere Master-Auflösung ist erwünscht. Ein Raster anderer Zellgröße oder höherer finaler Auflösung ist kein stiller Standardwechsel: erst Renderpipeline, Ladezeit, Cache, mobile Klarheit und Tests prüfen und freigeben lassen.
- Grafiken für Tiere, Porträts und Gehege haben echten Alpha-Kanal; kein eingebrannter Schachbrett-, Grau-, Weiß- oder Farbhintergrund. Bei freigestellten Bildern Verlustfrei-WebP bevorzugen, insbesondere für Bewegungsatlanten. Transparente Ränder müssen bei der tatsächlichen Hintergrundfarbe sauber sein.
- Quellmaster bleiben in einem getrennten Artentwurf erhalten; laufende PWA nutzt nur die finalen benötigten Artassets. Vorschauen mit sechs Motiven sind noch keine Laufatlanten und kein finales Spielasset. Kein unnötiges Duplikat im Produktionsordner.

## 3. Porträts (12)

- Kopf und Brust, leichte Dreiviertelansicht nach rechts, freundlicher natürlicher Ausdruck. Alle zwölf derselben Art besitzen dieselbe Perspektive und vergleichbaren Bildausschnitt.
- Kombination: Geschlecht **m / w** × Lebensphase **juvenile / adult / senior** × Fell **normal / albino**.
- Jungtiere mit runderen Proportionen; Erwachsene klar arttypisch; Senioren mit glaubwürdiger altersbedingter Zeichnung (nicht pauschal grau). Geschlechtsspezifische Anatomie, z. B. Hörner/Geweih, soweit sichtbar.
- Dateinamen unter `species/<id>/images/`: `m-adult.webp`, `m-adult-albino.webp`, `w-juvenile.webp` usw.; alle übrigen Kombinationen entsprechend. Das Spiel wählt Lebensphase und Fell automatisch; keine Sonderlogik pro Art in der Oberfläche.
- Die Porträts werden in Tiermarkt, Tiertafel, Tierakte, Aufzuchtstation, Lager, Bau-/Umzugsauswahl und Wiki geprüft.

## 4. Albino-Regeln (verbindlich)

- **Art-Erkennbarkeit vor maximaler Helligkeit.** Der Albino muss unmittelbar als Albino, nicht lediglich als cremefarbenes Tier erkennbar sein, ohne die arttypische Silhouette zu verlieren.
- Fell heller in natürlichen Elfenbein-/Cremetönen; dunklere warme Beige-/Taupe-/Grautöne für Mitteltöne und Schatten. Kein flächiges Weiß, keine überstrahlten Kanten, keine unsichtbaren Formen.
- Augen sichtbar natürlich rötlich/rosa, nicht braun oder übertrieben leuchtend rot. Nase, Ohrinnenseite und sichtbare pigmentarme Haut dezent rosafarben, sofern arttypisch.
- Normale und Albino-Gegenform haben gleiche Anatomie, Lebensphase, Körpermaßstab, Ausrichtung, Bodenanker und Bewegungsfolge. Strukturen wie Hornrillen und Fellrelief bleiben auch im Albino deutlich.
- Artabhängige Muster müssen biologisch nachvollziehbar sein; eine natürliche weiße Farbmutation nicht automatisch als Albino behandeln.

## 5. Sechs Ganzkörperformen

| Normalfarbe | Albino |
| --- | --- |
| Männchen erwachsen | Männchen erwachsen – Albino |
| Weibchen erwachsen | Weibchen erwachsen – Albino |
| Jungtier | Jungtier – Albino |

- Pro Form zunächst eine neutrale Vierbein-Standpose (bei anderen Körperformen arttypischer Neutralstand), Kopf nach rechts, leicht dreiviertel bis seitlich, Kamera sanft von oben entsprechend Gehegeperspektive.
- Natürliche Geschlechts- und Jungtierproportionen, **keine reine Verkleinerung des erwachsenen Männchens**. Jungtier beider Geschlechter darf dieselbe gemeinsame Körperform verwenden. Senioren nutzen bis auf Weiteres die geschlechtsspezifische erwachsene Körperform; Seniorenporträts bleiben separat.
- Produktionsmaster in gemeinsamem 4:3-Rahmen. Kein Anschnitt, keine Bodenlinie oder Schlagschatten. Die Fuß-/Körperauflage aller Varianten muss auf demselben neutralen Bodenanker liegen.
- Größenunterschiede können im gemeinsamen Atlasrahmen oder durch artspezifische CSS-Skalierungsfaktoren abgebildet werden. **Nicht doppelt anwenden.** Wenn Größen schon in den Zellen eingebaut sind: `femaleScale:1`, `juvenileScale:1`. Bei gleich großen Zellenmotiven explizite Faktoren bestimmen.
- Vorschau immer als Gruppe mit beiden Fellfarben, drei Körperformen und einem erwachsenen Besucher als Referenz prüfen. Schwarze/helle Konturfehler auf hellem und dunklem Gehegehintergrund kontrollieren.

## 6. Größenmaßstab – Besucher als verbindliche Referenz

- Erwachsener Besucher (nicht Kind, Gehegebreite oder transparentes Sprite-Rechteck) ist die gemeinsame Größenreferenz. Miss **sichtbare Alpha-Silhouette** in neutraler seitlicher Pose; Schulterhöhe, Kopf-Rumpf-Länge, Gesamthöhe und bei Hörnern/Geweihen die zusätzliche Höhe separat vergleichen.
- Berücksichtige natürliche Körpergröße, Geschlechtsdimorphismus, Jungtierproportionen und Perspektive. Tiere hinten sind perspektivisch kleiner. Keine anatomische Überhöhung für Lesbarkeit.
- Technisch: `residentWidth` in `species/<id>/habitat.json` ist der Prozentwert der Gehegebildbreite für den vollständigen 192×144-Rahmen; optional `--resident-display-scale` in der Art-CSS für Mobilgeräte. `habitatDepthScale(y) = 0.82 + (y - 48) * 0.0045`. Der sichtbare Teil ist der Anteil des Alpha-Motivs am Rahmen, **nicht** der komplette 192px-Rahmen.
- Berechnung: Rahmenbreite im Zoo = gerenderte Gehegebreite × residentWidth/100 × Perspektivfaktor × Alters-/Geschlechtsfaktor × optionaler Mobilfaktor / optischer Gehegefaktor. In der Detailansicht gilt weiterhin Faktor 1, da sie unabhängig in ihren verfügbaren Bildrahmen eingepasst wird. Sichtbare Länge/Höhe = Rahmenbreite × sichtbare Alpha-Breite/-Höhe der Zelle / 192. Messung bei vergleichbarer Tiefe; aufgerichtete und liegende Posen separat.
- Besucherhöhe im Zoo: CSS `clamp(48px, 11dvh, 120px)` für den ganzen Besucherrahmen; auch hier zählt die sichtbare Silhouette. Keine pauschale Skalierung aller Arten über denselben Prozentwert.
- Verbindliche Referenz aus dem vorhandenen Spiel und genehmigte Modelle:

| Tierart | residentWidth | Zusätzliche Faktoren | Visueller Bezug |
| --- | ---: | --- | --- |
| Alpensteinbock | 16,5 % | Weibchen 0,9; Jungtier 0,8; mobil 1,10 | bei 390 × 844 px Modell: erwachsener Besucher ca. 91 px, Bock inkl. Hörner 76 px, Geiß 59 px, Jungtier 42 px |
| Dachs | 6,4 % | Weibchen/Jungtier im Atlas skaliert (1/1); mobil 1,10 | Klein, bodennah; Modell seitliche sichtbare Körperlänge etwa 39–43 px |
| Wombat (Bestand) | 13,4 % | mobil 1,25; sonst 1,00; Gehegebreite min(90vw,54dvh,500px) | HD-Atlanten; zwei gemeinsame Körperatlanten; Modell 48 × 32 px beim erwachsenen Tier |
| Braunbär | 16,5 % (zuvor 20 %) | Männchen 1,00; Weibchen 0,88; Jungtier 0,64 | 102 × 73 px im Modell |
| Biber | 11 % | Körpergröße im Atlas | 58 × 37 px inkl. sichtbar gezeichnetem Schwanz |
| Wolf | 12,8 % | Körpergröße im Atlas | 61 × 49 px; Albino-Männchen an Normalform angeglichen |
| Eurasischer Luchs | 10,9 % | Körpergröße im Atlas | 45 × 38 px |
| Rothirsch | 22 % | Körpergröße im Atlas | 79 × 90 px inkl. Geweih |
| Koala | 10,5 % | Weibchen 0,86; Jungtier 0,64; mobil 1,10 | 39 × 36 px |
| Amur-Tiger | 22,2 % | Weibchen 0,86; Jungtier 0,62; mobil 1,00 | 104 × 74 px; keine zusätzliche mobile Vergrößerung |

Die genannten Vergleichspixel sind Modelle, keine Messungen an einem physischen Handy. Bei jeder Art tatsächlichen finalen Atlas vermessen und Größe anhand der finalen Alpha-Silhouette justieren. Braunbär-Männchen, Weibchen und Jungtier müssen sowohl im Ganztier- als auch im Detailmaßstab plausibel wirken. Grafikmaßstab verändert **keine** Spielwerte (Körperlängengen, Kauf, Zucht, Wirtschaft).

### 6.1 Größen- und Kontrast-Audit (verbindlich seit V2.1)

- Referenz ist das vollständige **tatsächliche Zoo-Layout**, nicht die Breite eines auf 390 px begrenzten Desktop-Preview-Fensters. Im Modell 390 × 844 CSS-px, ca. 121 px HUD/Navigation, 18 % Weganteil, sichtbarer Erwachsener ca. 91 px. Die reale Gehegebreite hängt von der jeweiligen Art und CSS ab (z. B. Wombat 351 px, die meisten Arten ca. 694 px, Braunbär ca. 771 px). Medienabfragen und Perspektive einrechnen. Die Werte sind Modellwerte, keine Gerätemessung.
- Vergleiche Stand (GE-12 und GE-04c Zelle 4, Bestand Zelle 20), die vier seitlichen Gehframes sowie Ruhestellungen, andere Laufrichtungen und Sonderzustände je Körperform und Fellfarbe. Gleiches Geschlecht/Lebensalter soll nicht allein durch Farbe größer/kleiner erscheinen. Beim Farbvergleich sind seitlicher Stand und durchschnittliche Gehzyklus-Silhouette möglichst innerhalb 5 % Länge/Höhe; abweichende Kopf-, Schwanz- und Gliedmaßenhaltung separat prüfen. Keine pauschale Streckung aller Zellen wegen eines einzelnen abweichenden Blickwinkels. Fußanker und Zellraster müssen gleich bleiben.
- **Kontrast auf echten Wegpunkten prüfen:** nicht nur vor neutralem Hintergrund. Vergleich von sichtbarer innerer Tierkontur und tatsächlichem Gehegehintergrund an Lauf-, Ruhe-, Kletter-, Wasser- und Übergangspunkten. Heuristisch schwache Kontur: Lab-Farbabstand ΔE76 < 20 **und** Helligkeitsdifferenz ΔL* < 12. Pro Art/Fellfarbe Mittel, 90. Perzentil und problematische Einzelposen nennen. Dies ist ein internes Grafik-Screening, keine WCAG-Norm und kein Ersatz für Sichtprüfung.
- Ziel: Reduzierung des schwachen Konturanteils, besonders an den schlechtesten Stellen. Einzelne natürliche Tarnsituationen sind zulässig; keine Vergrößerung ausschließlich für Lesbarkeit, kein künstlicher dicker Rand, keine Leuchtsilhouette, keine globalen CSS-Helligkeits-, Schärfe- oder Schattenfilter. Feine abgestufte Schatten/Highlights und Fellstruktur **in die originalgetreuen HD-Dateien exportieren**; subtile Kontrastkorrektur auf sichtbare RGB-Werte begrenzen, Alpha-Kanal erhalten. Helle Albino-Fellpartien nicht auswaschen, Augen/Hautmerkmale erhalten.
- Reproduzierbar mit `python3 scripts/audit-sprite-visibility.py --output /tmp/visibility.json` (Pillow, NumPy, SciPy optional für lokale QA, nicht im PWA-Runtime-Bundle). Die Skriptmessung verwendet repräsentative Bewegungsframes und originale Gehegedaten, keine künstliche Hintergrundplatte. Technische Farbrevision `scripts/refine-sprite-tones.mjs`: nur auf separatem unverändertem Quellstand anwenden, niemals mehrfach auf bereits korrigierte Ausgabe.

### 6.2 Pflichtprüfung Mobil, Desktop und Detailansicht

1. 390 × 844 px (Smartphone-Referenz), zusätzliche schmale und hohe Viewports, z. B. 360 × 800 und 430 × 932. Querformat ergänzend, Desktop zweitrangig.
2. Zooübersicht mit einem erwachsenen Besucher am Weg, Kind und mindestens einer bereits freigegebenen Art; Gehege-Detailansicht und Tiertafel.
3. Je neutraler Stand, Bewegung, Ruhe; sichtbare Länge/Höhe dokumentieren. Männchen, Weibchen, Jungtier, beide Fellfarben in gleicher Tiefe vergleichen.
4. Transparente Unterkante des Geheges prüfen und **gesamte Szene samt Wegpunkten** ggf. korrigieren, damit Zaun unmittelbar am Gehweg endet. Kein Spalt, kein Sprung der relativen Tierposition.
5. Mobile PWA am echten Gerät nach technischer Prüfung separat sichten. Nicht als bestanden melden, wenn nur Desktop-Browser oder Größenmodell vorliegt.

### 6.3 Freigegebene optische Gehegegrößen (V2.3)

Die Größen wurden im interaktiven Belegungsvergleich festgelegt. 100 % bezeichnet die vorherige artspezifische Zoogehegebreite. Die Bildfläche wird proportional in 3:2 skaliert und am Gehweg verankert; die Umkehrung des Faktors in der Sprite-Breite erhält den bisherigen Besuchermaßstab für jedes Alter, Geschlecht, jede Fellfarbe und Tiefe. Die relative räumliche Verteilung der Wege, Ruheplätze und Aktionspunkte bleibt bestehen. Kein Eingriff in Spielkapazität, Ausbaukosten, Zucht- oder Wirtschaftsparameter.

| Tierart | Freigabe |
| --- | ---: |
| Wombat | 115 % |
| Braunbär | 110 % |
| Alpensteinbock | 105 % |
| Dachs | 85 % |
| Biber | 100 % |
| Rothirsch | 110 % |
| Wolf | 100 % |
| Eurasischer Luchs | 105 % |
| Koala | 90 % |
| Amur-Tiger | 110 % |

Die Faktoren stehen direkt in den Art-CSS-Dateien (`--habitat-scale`). Spiel und Vorschau verwenden dieselben Werte und reziproke Kompensation; die Vorschau startet bei der jeweiligen Freigabe und kann ohne Speicherauswirkung zurückgesetzt werden. Beispiel: Ein 10 % größeres Gehege verwendet für die Tierrahmen 1 / 1,10 des bisherigen relativen Breitenanteils, damit ihre sichtbare absolute Größe gleich bleibt.

## 7. Gehege und Wege

- 960 × 640 px, 3:2, gleiche leicht erhöhte Frontperspektive wie bestehende Gehege. Durchgängige transparente Außenkontur, frontseitige Glasdarstellung vor Tieren (Spielzauntyp separat aus Balancing). Zaunkante geradlinig, am Gehweg ausgerichtet.
- Im Vorder-/Mittelgrund zusammenhängende freie Lauffläche, im Hintergrund artgerechte Strukturen, Bäume, Schutzräume und Deko. Keine sichtbaren Tiere im Gehegemotiv, keine eingebauten Schatten für animierte Tiere. Wasser nur dort, wo zur Art passend; Wasser und Gelände als separate Bewegungszonen planen.
- Zeichnung auf kontrastreichen, lesbaren Bodenflächen; keine stark kleinteilige Wiese als dominierendes Muster. Gehegeperspektive und Bodenanker müssen zusammenpassen.
- `habitat.json`: pro Art verbundene Laufknoten und Kanten in Bildprozent, feste Ruheplätze mindestens entsprechend der maximalen Tierkapazität, Zugänge zu den Ruheplätzen, Spielpunkte für Jungtiere und erlaubte artgerechte Aktionspunkte. Bei Bedarf reservierbare Kletter-/Schwimmwege, keine generische Sprunglogik für Tiere ohne Kletterverhalten.
- Tiere müssen in sämtlichen Zuständen innerhalb der sichtbaren Gehegefläche bleiben, dürfen Glasfront, Felsen, Stämme und Wassergrenzen nicht unplausibel durchlaufen. Z-Reihenfolge folgt Bodentiefe, Glasfront über Tieren. Belegte Ruhe-/Aktionsplätze werden nicht gleichzeitig neu reserviert.
- Optische Gestaltung und Spielgehegegröße/Flächenwert aus Notion getrennt behandeln.

## 8. Bewegungsatlanten

### Stil E ab der Korrektur von GE-12

- Alle sichtbaren Posen aus den neuen Körpervorlagen entwickeln. Vorherige Atlanten dürfen beim Export oder als Ersatz für fehlende Bilder nicht geladen werden. Die Vorschau muss ein fehlendes Bild melden.
- Nur tatsächlich verwendete, unterschiedliche Bilder je Körperform speichern. Keine Kopien für Gegenrichtungen, Wartezeiten oder leere Reserven. Beim Steinbock genügen vier ruhige Schrittbilder und je ein Bild für Stand, waches Liegen, Schlaf und Felssprung. Eine Seitenansicht wird gespiegelt. Kopf, Rumpf und Hörner bleiben beim Gehen stabil. Beim Richtungswechsel bleibt der Maßstab gleich.
- GE-12 verwendet sechs Atlanten mit je 4 × 2 Zellen. Oben liegen die Schritte 0–3, unten Stand 4, Liegen 5, Schlaf 6 und Sprung 7. Absprung und Landung verwenden den Stand. Spielkreise und zusätzliche Hüpfer der Jungtiere entfallen in der Grafikvorschau. Die drei Felssprünge bleiben. Für andere Arten nur nötige eigene Posen ergänzen, etwa beim Schwimmen oder Klettern.
- Beim Biber (GE-04c) sind die Landbilder 0–3 die Schritte, 4 der Stand, 5 das Sitzen einschließlich Nagen und Putzen, 6 das wache Liegen und 7 der Schlaf. Die sechs Wasseratlanten haben je 3 × 2 Zellen (576 × 288 Pixel). Beim Schwimmen ändern sich nur die Wellen in den Bildern 0–3. Treiben nutzt Bild 0 ohne Wechsel. Die Bilder 4 und 5 zeigen flaches und mittleres Wasser. Beim Uferwechsel auch bei gleicher Bildnummer die Spaltenzahl aktualisieren. Keine Spielkreise oder zusätzlichen Perspektiven.
- Vor der Übernahme in die PWA Bildauswahl, CSS-Raster, Bildversionierung und Tests gemeinsam umstellen. Die folgenden alten Indizes gelten nur für unveränderte Arten und die bisherige Produktion.

### Bestehendes Format mit 40 Bildern

- Biber: zusätzlich sechs Schwimmatlanten mit identischem Raster und eigenem Schwimmwegnetz. Koala: sitzende, laufende und kontinuierliche Kletterbewegung, stabile Tiefensortierung. Wombat (Bestand): zwei gemeinsame Atlanten (Normal/Albino), bisherige Geschlechts- und Jungtier-Skalierung bleibt bestehen.

- Vier Spalten, zehn Reihen, Zelle exakt 192 × 144 px (Index nullbasiert). Die Grafik muss den folgenden aktuellen Runtime-Index einhalten. Dateien nicht nur nach Aussehen, sondern nach korrekt zugeordneten Zellen prüfen.
- Reihen 1–5: fünf Laufansichten mit je vier vollständigen zyklischen Schritten. Seitlich/schräg rechts gespiegelt links; Hinter- und Frontalansicht nicht spiegeln. Bei asymmetrischen arttypischen Merkmalen gesonderte Logik/Assets einplanen.

| Reihe | Frame-Indizes | Inhalt |
| ---: | --- | --- |
| 1 | 0–3 | Seite nach rechts |
| 2 | 4–7 | schräg vorne rechts |
| 3 | 8–11 | direkt hinten |
| 4 | 12–15 | schräg hinten rechts |
| 5 | 16–19 | direkt frontal |
| 6 | 20–23 | Neutralstand, Geste, Zwischenpose, Sitzen/Ruhe |
| 7 | 24–27 | Hocke/Übergang, wach liegen, eingerollt, Schlaf |
| 8 | 28–31 | artspezifische Aktion/Spiel, Reserve (keine Schlafatmung), weitere Aktionsframes |
| 9 | 32–35 | ruhige Richtungsposen (schräg vorne, hinten, schräg hinten, frontal) |
| 10 | 36–39 | Umschau-/artabhängige Posen |

- Die genaue Zuordnung von Sonderaktionen muss mit `animal-animation.js` und artbezogenem `actionFrames` übereinstimmen. Dachs z. B. Schnuppern 21/30, Graben 22/28/31/28; nicht jede Art benötigt Graben, Klettern oder Springen. Keine optionalen Spezialframes neu belegen, wenn sie noch von aktivem Standardverhalten genutzt werden.
- Schrittfolge mit glaubwürdigem Abrollen/Umsetzen der Pfoten, Geschwindigkeit und Schrittlänge passend zum Tier (kein Gleiten, Hüpfen ohne Grund, Schritt in Zeitlupe). Tiere starten/stoppen unabhängig. Neutrale Zwischenposen und echte Artenhandlungen: z. B. Schnuppern/Graben, Weiden, Schwimmen, Klettern, Ruhen.
- Alle Frames einer Fellform identischer Maßstab, matte Palette, konsistenter Bodenanker, keine Größen- oder Helligkeitssprünge. Bei Ruhe den Bodenanker und das Bild konstant halten. Normal und Albino synchron; bei gleicher Körperform identische sichtbare Größe.
- Artabhängige Eigenbewegung: Pause auf Weg, reservierter Ruheplatz und eigene spezifische Aktion an geeignetem Punkt. Reduzierte Bewegung respektieren (ruhiger Stand/Liegen/Sitzen).
- Integrierte Animationen heißen `animation.webp`, `albino-animation.webp`, `<id>-w-animation.webp`, `<id>-w-albino-animation.webp`, `<id>-cub-animation.webp`, `<id>-cub-albino-animation.webp`. In `animation.json` entsprechende Präfixe `female`, `juvenile`; `extendedPoses`, `stride`, `pauseChance`, optional `actionFrames` gemäß Runtime.

### 8.1 Ruhige Posen, Ausrichtung und Tiefenstaffelung

- Stil E ab der Biber-Nachprüfung vor GE-05, verbindlich für alle weiteren Tierarten
  - Bei der Bewegung von A nach B etwa vier Schrittbilder je Sekunde wie bei erwachsenen Gästen. Vier Bilder je Richtung. Der Bildtakt ändert weder Weg noch Reisedauer. Blickrichtung und Wasserstand folgen weiter dem Weg.
  - Im Stand, beim Sitzen, Liegen, Schlafen, Fressen, Trinken, Nagen, Putzen oder ruhigen Treiben genau ein Bild pro Haltung vom ersten bis zum letzten Moment. Keine Zwischenbilder beim Wechsel in die Pause oder aus ihr heraus, keine Atmung, keine Schleifen und kein Höhenversatz. Neue Atlanten enthalten keine ungenutzten Zwischenbilder.
  - Pixelraster in der Handyansicht zusammen mit Gästen und Gehege prüfen. Beim Biber ist ein sichtbarer Bildpunkt in der vorderen Ebene etwa 1,1 CSS-Pixel breit (64 × 48 Zeichenraster in einer Zelle mit 192 × 144 Pixeln). Bei anderen Arten das Raster an die tatsächliche Darstellungsgröße anpassen. Körpergröße und Tiefenstaffelung beibehalten.
- Bewegung und Stand über die jeweils verwendeten Richtungsansichten separat bei gleicher Bodentiefe prüfen. Ziel: mediane sichtbare Höhe jeder Vierer-Schrittfolge und Höhe neutraler Richtungsstände jeweils höchstens ±8 % von der seitlichen Referenz; natürliche perspektivische Verkürzung der Breite beibehalten. Gleicher Skalierungsfaktor pro Laufrichtung, keine frameweise Größenpulsation; Pfotenanker unverändert. Abweichende Körperhaltungen (z. B. Liegen) werden nicht künstlich gleich hoch gemacht. Bislang freigegebene Besucher- und Seitenstandgröße bleibt konstant.
- Fellkonturen aus natürlichen Material-/Lichtkanten, nicht durch schwarze oder dicke durchgehende Linien. Kanten und Details ohne Weichzeichner gestalten; normale und Albino-Atlanten bei gleicher Form in gleicher sichtbarer Größe und am gleichen Anker prüfen.
- Baumkletterer: artgerechte Griffposen für steile und schräge Flächen, horizontale Laufpose auf tragfähigem Balken. Sichtbarer Winkel aus der tatsächlichen 3:2-Gehegegeometrie ableiten, Drehung um festen Pfoten-/Körperanker; kein Größenwechsel durch Bildschirmhöhe. Separat stehende Bäume durch glaubwürdige Holzgerüste verbinden statt eines durchgehenden künstlichen lebenden Astes. Lauf-/Kletterwege anhand der fertigen Grafik ausrichten.
- Schwimmer: trockenes Ufer, flaches, mittleres und tiefes Wasser als eigenständige Zonen. Eintritt/Austritt ausschließlich über grafisch abgeglichene Uferkanten, vor Wasserkontakt normales Landbild. Erst hinter der Wasserlinie stufenweise in passende Tiefenbilder übergehen; im tiefen Wasser Schwimmzyklus, beim Treiben feste Pose. Derselbe Tiefenwert steuert Atlas und Frame. Kein Versinken auf trockenem Boden, keine Abkürzungen durch Wasser.
- Prüfsituationen für alle obigen Zustände in der isolierten Grafikvorschau auswählbar. Kapazität, Tiermünzen, Spielwerte und Savegames bleiben bei reinen Grafikänderungen unangetastet. Änderungen an optischen Gehegegrößen nur nach separater Freigabe (siehe 6.3).

## 9. Technische Abnahme und Ablage

- Artverzeichnis: `species/<id>/{data.json,habitat.json,animation.json,wiki.json,style.css,images/}`. Vorübergehende Konzepte/Master und Bewegungsvorschau unter `species-drafts/<id>/` oder einem getrennten Entwurfszweig, nicht im aktiven Artenbestand. Freigegebene Quellen sind Git-Versionen, nicht lose Vorschau-Dateien.
- Quelldaten, abgeleitete Bildformate und generierte Registrierungen getrennt. `npm run species` aktualisiert generierte Kataloge, Layouts, CSS, Bildversionen und Service Worker; danach `npm run species:check`. Neue Bilder korrekt versionieren und bei Bedarf offline cachen. HD-Atlanten erst bei sichtbarem Gehege bzw. Bedarf laden (kein vollständiger Atlas-Precache); Transfergröße und dekodierten Speicherbedarf prüfen.
- Keine Schattenfilter oder Weichzeichner am Tier-Sprite; saubere Alpha-Kanten im Asset selbst. `image-rendering:pixelated` aktueller Spielstandard, Abschlusstest auf kleinen Displays erforderlich. Ein dunkles oder helles Rechteck hinter einem Tier ist ein Fehler, kein zulässiger Schatten.
- Dateiabnahme: alle erwarteten Namen, verlustfreies WebP, exakte HD-Auflösung/RGBA, Atlasraster, die dokumentierte Zahl unterschiedlicher, nichtleerer Bilder je Atlas, freigestellte Kanten, Bodenanker, gleiche Variantenproportionen, kein sichtbarer quadratischer Hintergrund. Dateien in der tatsächlichen PWA-Vorschau kontrollieren.
- Bewegungstest: Einzeltier und voll besetztes Gehege, alle Wegknoten/Verbindungen erreichbar, Platzreservierung, Aktion vollständig, Blickrichtung, Lauf-/Ruhewechsel, keine Glasüberschreitung; mehrere reproduzierbare Durchläufe. Zusätzliche Regressionstests der bestehenden Tierarten.
- Funktionstest: Porträts in Markt/Tiertafel/Wiki, Kauf/Einzug/Ausbau, Alters- und Fellvarianten, Speichern/Laden, Bildversion/Offline-Cache. Grafikwechsel verändert kein Savegame und keine Balancing-Daten.
- Testprotokoll mit tatsächlichem Testumfang und ausstehenden Prüfungen pro Art; Entwurfsbilder allein sind kein Beleg einer erfolgreichen PWA-Integration.

## 10. Freigabe und parallele Arbeit

Für die Umstellung bestehender Grafiken gilt die Reihenfolge im Notion-Plan GE-01 bis GE-30. Die Grundsatzentscheidung für Stil E bleibt bestehen. Für ganz neue Tierarten gilt der folgende Ablauf.

1. V5-Planwerte und Grafikregelwerk lesen; vorhandene Referenzen entsprechend prüfen.
2. Drei Porträtkonzepte, eine Auswahl; 12 finale Porträts mit Albino- und Lebensphasenprüfung.
3. Drei Gehegekonzepte, eine Auswahl; einzelnes finales Gehegebild.
4. Sechs Ganzkörpermaster in gemeinsamer neutraler Pose, Größenvergleich und Freigabe.
5. Sechs Bewegungsatlanten, artspezifisches Wegnetz, simulierte Bewegungen und visuelle Vorschau.
6. Werte/API-Integration, automatisierte Regression, echter Browser und mobile Größenprüfung.
7. Entwicklungszweig zusammenführen und PWA-Teststand nur nach Prüfung/Freigabe aktualisieren; keine offizielle Veröffentlichung ohne gesonderte Anweisung.

Agenten arbeiten in getrennten Verzeichnissen und Branches. Jeder Agent dokumentiert Quelle, Stand (Konzept/ausgewählt/Assets fertig/integriert), Tests, offene Punkte und eventuelle Abweichungen. Notion hält die verbindlichen Spielwerte und die Freigabehistorie; dieses Repository enthält das technische Regelwerk. Keine stillen Änderungen von Live-Stand oder Spielwerten.
