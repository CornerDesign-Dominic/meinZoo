# Koala + Amur-Tiger – Produktionsentwurf / nicht aktiv

Dieses Paket setzt die von uns empfohlenen Designrichtungen um (Koala Porträt 3/Gehege 2, Amur-Tiger Porträt 1/Gehege 3). Kein Einbau in den aktiven Artenbestand, kein PWA-Update. Verbindliche Referenz: GRAFIKREGELWERK.md im Hauptprojekt.

## Daten und Assets

Je Art: 12 einzelne Porträts (192×192), ein Gehegemotiv (960×640), sechs Normal-/Albino-Ganzkörpermaster (576×432), Wiki-/Standvorschau, V5-Daten, Habitat-/Animationskonfiguration und CSS. Die Grafiken wurden in ImageGen als neue eigenständige Kunst erzeugt und mit ImageMagick freigestellt, zugeschnitten und verlustfrei als WebP exportiert. Sichtcheck von beiden Fellfarben auf neutralem Hintergrund: Albinos bleiben klar erkennbar, mit taupefarbenen Fellstrukturen, weichen rötlich-rosa Augen, pigmentarmen Nasen. Altersunterschiede der Porträts sind subtil und bedürfen der abschließenden gestalterischen Abnahme.

* species/<id>/ – vorgesehener Inhalt einer Art; erst nach vollständig abgenommenen Animationen und Integrationstests in den aktiven Bestand kopieren.
* masters/<id>/ – sechs hochauflösende Master in gemeinsamem Produktionsrahmen; aus den generierten Kontaktmotiven zugeschnitten und normalisiert, nicht sechs nativ getrennt erzeugte 576×432-PNGs.
* atlases/<id>/ – Bewegungsgrafiken als isolierter Entwurf. Nur vollständig freigegebene, technisch und visuell geprüfte Atlanten dürfen in species/<id>/images/ für den Build übernommen werden.
* asset-manifest.json und verify_assets.py – Dateigrößen, echte Alpha-Kanäle, Bounding-Boxen, SHA-256 und Rasterprüfungen. Kein Ersatz für Sichtprüfung.
* runtime-preview/continuous-climb.patch – ausschließlich opt-in für Koalas. Arten ohne kontinuierliche Kletterlogik unverändert. Koalas klettern langsam über Baumstämme und die schräge Rampe, ohne die Sprunglogik der Steinböcke; eine Kletterkante ist für nur einen aktiven Kletterer reserviert.
* runtime-preview/test-motion.mjs + test-motion.log – isolierter Test mit Original-Runtime und neuen Konfigurationen, pro Art 4 reproduzierbare Seeds und je 1/Maximalbelegung.
* pack_components.py, pack_atlas.py, path_preview.py – technische Konvertierung und Diagnostik.
* source/ – ausgewählte diagnostische Vorschauen; ursprüngliche Sheet-Quellen liegen zusätzlich im lokalen Entwurfsordner, nicht notwendigerweise in Git.

## Status und offene Punkte

V5-Spezifikation: Koala 500 TM, Tiger 700 TM, beide gemäßigt, 1 erwachsenes Männchen/1 Weibchen, Jungtierraten 10%/1 bzw. 5%/2–3. Wirtschaftswerte gemäß Notion-Stand (nicht eigenmächtig korrigiert). Je 5 Ruheplätze entsprechen dem derzeitigen Kapazitätsmodell, Tiger ohne Schwimmwege in der ersten Variante. Zoobesuchermaßstab ist vorläufig und muss mit den finalen Atlas-Silhouetten in realen Viewports verglichen werden.

Die Bewegungssimulation zeigt keine Koala-Sprünge, alle Knoten und fünf Plätze wurden besucht. Die vier Bestandsarten sind in derselben isolierten Testkopie auf Reservierungen, gültige Positionen und Frames regressionsgeprüft. Atlas- und PWA-Sichtprüfung, vollständiger species:check, Markt/Wiki/Kauf/Ausbau/Offline-Regression, physische mobile Ansicht sowie das PNG/WebP-Cache-Verhalten sind offene Integrationsschritte. Das neue Wiki-Schutzstatus-Icon assets/ui-status-en.webp für Amur-Tiger muss vorhanden sein und im SW berücksichtigt werden; nicht durch ein falsches Schutzstatussymbol ersetzen.

## Gehegepfade

Tiger: freie Trockenwege, Wald- und Rückzugsplätze, Schnuppern am Wasserufer und Reiben am Fels; Jungtiere spielen auf sicheren Mittelwegpunkten, nicht im Teich. Koala: horizontale Wege auf freiem Boden und der großen Querbaumverbindung, opt-in kontinuierliche Stamm-/Rampewege, zwei separate Schlafplätze auf Bäumen, ein Ruhepunkt auf dem Querast und zwei Bodenplätze. Gelbe Linien in Pfaddiagnose = normale Wege, blau = langsame Kletterverbindungen, pink = Ruheplatz-Zugang.

## Noch keine Freigabe zur Produktion!

Selbst vollständig technikgeprüfte Assets werden nicht durch diesen Branch aktiv geschaltet; eine separate Integration zentral durch den Projektverantwortlichen ist erforderlich.
