# Koala + Amur-Tiger – Produktionsentwurf / nicht aktiv

Dieses Paket setzt die von uns empfohlenen Designrichtungen um (Koala Porträt 3/Gehege 2, Amur-Tiger Porträt 1/Gehege 3). Kein Einbau in den aktiven Artenbestand, kein PWA-Update. Verbindliche Referenz: GRAFIKREGELWERK.md im Hauptprojekt.

## Daten und Assets

Je Art: 12 einzelne Porträts (192×192), ein Gehegemotiv (960×640), sechs Normal-/Albino-Ganzkörpermaster (576×432), sechs vollständige Bewegungsatlanten (384×720, je 40 Frames), Wiki-/Standvorschau, V5-Daten, Habitat-/Animationskonfiguration und CSS. Die Grafiken wurden in ImageGen als neue eigenständige Kunst erzeugt und mit ImageMagick freigestellt, zugeschnitten und verlustfrei als WebP exportiert. Sichtcheck von beiden Fellfarben auf neutralem Hintergrund: Albinos bleiben klar erkennbar, mit taupefarbenen Fellstrukturen, weichen rötlich-rosa Augen, pigmentarmen Nasen. Altersunterschiede der Porträts sind subtil und bedürfen der abschließenden gestalterischen Abnahme.

* species/<id>/ – kompletter Artordner im Entwurf. Die Atlas-Dateinamen entsprechen dem aktuellen Build. Erst nach realem Browser-/Mobilgeräte-Sichttest und zentraler Freigabe in aktiven Bestand kopieren.
* masters/<id>/ – sechs hochauflösende Master in gemeinsamem Produktionsrahmen; aus den generierten Kontaktmotiven zugeschnitten und normalisiert, nicht sechs nativ getrennt erzeugte 576×432-PNGs.
* atlases/<id>/ – sechs vollständige isolierte Bewegungsatlanten (identischer Dateiinhalt zu final benannten Atlasdateien im Artordner). 4 Spalten, 10 Reihen, 40 Zellen. Die gemeinsame Normalisierung pro Art hält die sichtbare Normal- und Albino-Standbreite konstant: Koala 49px, Tiger 69px. Proportionsfaktoren für Weibchen/Jungtiere werden nur per Runtime gesetzt.
* aux-assets/ui-status-en.webp – neues bedrohtes Schutzstatus-Icon für den Tiger (64×64), stilistisch an bestehendem amberfarbenem Schutzstatusschild orientiert. Bei zentraler Integration nach assets/ kopieren und den statischen UI-Icon-Cache in sw.js um status-en ergänzen.
* asset-manifest.json und verify_assets.py – Dateigrößen, echte Alpha-Kanäle, Bounding-Boxen, SHA-256 und Rasterprüfungen. Kein Ersatz für Sichtprüfung.
* atlas-source-assessment.json, atlas-pair-test.json und verify_atlas_pairs.py – alle 12 Rohatlanten haben je 40 getrennte Silhouetten ohne Anschnitt; 480 gepackte Frames und 20 untereinander verschiedene Laufphasen pro Form. Zwischen einzelnen optisch entsprechenden Posen verbleiben geringfügige zeichnerische Abweichungen (maximal 4px Breite/4px Höhe bei Koalas, Tiger bis 9px Breite in einer weiblichen Pose/3px Höhe); Neutralstand und Bodenanker einheitlich.
* runtime-preview/continuous-climb.patch – ausschließlich opt-in für Koalas. Arten ohne kontinuierliche Kletterlogik unverändert. Koalas klettern langsam über Baumstämme und die schräge Rampe, ohne die Sprunglogik der Steinböcke; eine Kletterkante ist für nur einen aktiven Kletterer reserviert. Höhe und Perspektivtiefe sind getrennt (keine Schrumpfung entlang des Baumstamms).
* runtime-preview/test-motion.mjs + test-motion.log – isolierter Test mit Original-Runtime und neuen Konfigurationen, pro Art 4 reproduzierbare Seeds und je 1/Maximalbelegung, je 1800 simulierte Sekunden.
* koala-tiger-integration.test.mjs + integration-test.log – 7 erfolgreiche Prüfungen einer isolierten Vollprojektkopie (siehe unten). Zur Wiederholung die Testdatei in tests/ der isolierten Testkopie einfügen.
* pack_components.py, analyze_atlas.py, pack_atlas.py, pack_all_atlases.py, path_preview.py – technische Konvertierung und Diagnostik.
* source/ – ausgewählte diagnostische Vorschauen; ursprüngliche Sheet-Quellen liegen zusätzlich im lokalen Entwurfsordner, nicht notwendigerweise in Git.
* preview.html – separate animierte Größen- und Habitatvorschau; für Browser-/PWA-Sichtprüfung aus dem Draft-Deployment unter species-drafts/koala-tiger-v2/preview.html aufrufen. Tierart, Fellform und Stand/Bewegung wählbar.

## Technische Tests

- Koala/Tiger jeweils 6 vollständige Atlanten: 240 Zellen je Art, jede sichtbar, Alpha frei, richtige Auflösung, gemeinsamer Bodenanker, fünf Laufrichtungen.
- Bewegungsprotokoll: Koala 28/28, Tiger 20/20 Weg-/Ruhepunkte besucht. Koala 57.026 Kletter-Zeitschritte, maximale Sprunghöhe 0; alle Reservierungen gültig. Tiger keine Kletterkante, Ruhe, Schnuppern, Reiben und Jungtierspiel aktiv. Regression der vier Bestandsarten derselben Runtime in insgesamt 48 Durchläufen.
- Isolierte Vollprojektkopie mit den vier bestehenden und zwei neuen Arten: npm run species erfolgreich (6 Arten), npm run species:check erfolgreich (6 Arten). 7/7 neue Integrationstests: V5-Daten, Kauf/Einzug/Ausbau/Gruppenlimit, Geburt + Release-TM, Save/Laden, alle Markt/Wiki/Albino-Assets, Offline-Cache einschließlich neuem Schutzstatus-Icon. Bestehende Tests mit fest codierter Vier-Arten-Liste müssen bei zentraler Integration an neue Liste angepasst und das komplette Suite erneut ausgeführt werden.
- Lokaler Chromium-Start funktioniert nicht (Binary fehlt). Die reale browserbasierte Sichtprüfung und physische mobile Ansicht bleiben offen. KEINE Aussage über erfolgreiche Browser-/PWA-Sichtprüfung.

## Werte und Größenmodell

V5-Spezifikation: Koala 500 TM, Tiger 700 TM, beide gemäßigt, 1 erwachsenes Männchen/1 Weibchen, Jungtierraten 10%/1 bzw. 5%/2–3. Wirtschaftswerte gemäß Notion-Stand (nicht eigenmächtig korrigiert). Je 5 Ruheplätze entsprechen dem derzeitigen Kapazitätsmodell, Tiger ohne Schwimmwege in der ersten Variante. Zoobesuchermaßstab ist vorläufig: Koala residentWidth 10,5%, Tiger 22,2%, gegenüber Besucher und bekannten Spezies anhand der sichtbaren 49-/69-Pixel-Alpha-Silhouetten geschätzt. Erst nach Browser-/Gerätesichtprüfung freigeben.

## Gehegepfade

Tiger: freie Trockenwege, Wald- und Rückzugsplätze, Schnuppern am Wasserufer und Reiben am Fels; Jungtiere spielen auf sicheren Mittelwegpunkten, nicht im Teich. Koala: horizontale Wege auf freiem Boden und der großen Querbaumverbindung, opt-in kontinuierliche Stamm-/Rampewege, zwei separate Schlafplätze auf Bäumen, ein Ruhepunkt auf dem Querast und zwei Bodenplätze. Gelbe Linien in Pfaddiagnose = normale Wege, blau = langsame Kletterverbindungen, pink = Ruheplatz-Zugang.

## Noch keine Freigabe zur Produktion!

Selbst vollständig technikgeprüfte Assets werden nicht durch diesen Branch aktiv geschaltet; eine separate Integration zentral durch den Projektverantwortlichen ist erforderlich.
