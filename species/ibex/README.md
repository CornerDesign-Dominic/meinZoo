# Alpensteinbock – Integration (V5)
Quelle der Spielwerte: [Alpensteinbock in Notion](https://www.notion.so/4460f5e95a3481289780da266ed83412), [Artenübersicht V5](https://www.notion.so/4460f5e95a3481a6a66aea1e3594d5e7).
Alle Preise, Tiermünzen, Gruppenlimits, Zucht- und Genwerte entsprechen der V5. Legacy-Feld `animal.area` ist aus 120 m² / 3 Startplätzen abgeleitet; `animal.lifespan` ist eine biologische Metadaten-Spanne, die tatsächliche Sterblichkeit und Seniorengrenze steuert `genetics`. Keine Änderung an der allgemeinen Wirtschaft und der Zuchtformel.

Gehege 3, 12 freigegebene Porträts, je 40 Frames in sechs Atlanten. Das Tierlexikon nutzt das freigegebene männliche Erwachsenenporträt; `wiki.webp` wiederverwendet exakt dieselbe Datei. Senioren haben separate Porträts, im Gehege nutzen sie die Erwachsenenatlanten. Fakten für den Wildnis-Tab abgeglichen mit den Tierprofilen des Tierparks Stadt Haag, des Naturschutz-Tierparks Görlitz, von ARTIS und des Zoo Bratislava. Die Wildniswerte sind keine Spielwerte.

## Prüfungen
- `npm run species` – registriert die Art inklusive Wiki, Gehege, Animation und Bildversionen.
- `node --test tests/ibex-integration.test.js test/ibex-art.test.js` – Kauf, Ausbau, Haltung, Genetik, Geburt, Auswilderung, Überlauf, Speicherung, 12 Porträts, 6 Atlanten, Gehegewege, DOM-Bindung und Offline-Artcache.
- `node scripts/test-species-scale.js` – 128 Arten, 128 Gehege, 256 Tiere.
- `node scripts/test-ibex-simulation.js` – 20 unabhängige siebentägige Simulationen mit einer voll besetzten Gruppe, sofortiger Auswilderung aller Jungtiere. Nur lokale Testdaten.
- Keine Änderung am Live-Zweig. Noch ausstehend: reale mobile PWA-Sichtkontrolle und Firebase-Testlauf mit installierten Dependencies/Emulatoren.

## PWA-Sichtfeedback · 30.12.2026
- Gehege auf dem Zooweg: 11 Pixel transparenten unteren Rand (960 × 640) per gemeinsamer Szenenverschiebung ausgleichen; keine Änderung der Bilddatei oder Laufkoordinaten.
- Lauftempo 7,4–11 statt 5–8,6 Szenenprozent/s und kürzere Schrittfolge. Klettersprünge 0,52–0,95 s inkl. Abstoß/Landung; während des Abstoßes und der Landung bleibt das Tier am jeweiligen Felsabsatz stehen. Jungtier-Pounce 0,64 s.
- Erste zwei Ruheplätze auf der Vorderwiese im Stehen, geänderte Ruheposition an der Hütte. Erwachsene im Gehege breiter, eigenes Jungtieratlas größer eingeblendet. Dezente Kontur und Kontrast für Normalfell und Albinos separat; keine Änderung der Portraits.
- Weitere automatisierte Prüfungen zu Dauer, Flugphasen, Koordinaten und Sichtbarkeit. Wombat/Braunbär behalten Layout, Tempo und Darstellung.

## Grafikbereinigung · 30.12.2026
PWA-Sichtfeedback: beim Bewegen war ein dunkles Rechteck erkennbar, die Tiere wirkten weich. Die Ursache war Restalpha bis 42/255 außerhalb der echten Silhouette, besonders beim normalen Bock, verstärkt durch CSS-Drop-Shadow. Alle 6 Atlanten verlustfrei neu gespeichert: Alpha-Schwarzpunkt je nach Ursprungsgrafik 17 %, 11 % oder 3 %, Weißpunkt 97 %, behutsame separate Tonwertkorrektur und Schärfung der RGB-Kanäle. Kein eingeblendeter CSS-Filter mehr. Alle 240 Frames behalten 96 × 72 Pixel und die ursprünglichen Posen. QA mit ImageMagick prüft jedes Frame auf freies Umfeld der Silhouette (höchstens zwei isolierte Randpixel außerhalb des 2-Pixel-Umfelds). Bilddateien sind durch die neue Art-Bildversion cache-invalidiert. Lauf-/Klettertempo, Gehege und Portraits unverändert.

## Größenkorrektur · 30.12.2026
Erwachsene Besucher als verbindliche Maßstabsreferenz. Sichtbare Alpha-Silhouetten unter Berücksichtigung von Hornhöhe, Körperlänge und Perspektive vergleichen, nicht das Sprite-Rechteck. Basisbreite 19,7 → 16,5 % (−16,24 %); erwachsene und ältere Weibchen zusätzlich Faktor 0,9; Jungtierfaktor 0,8 und mobile Darstellung 1,10 unverändert. Normale und Albino-Sprites jeweils identisch skaliert. Modell bei 390 × 844 CSS-Pixeln: Besucher ca. 92 px, Bock 76 px (inkl. Hörner), Geiß 59 px, Jungtier 42 px auf der Vorderwiese. Keine Änderung an Bilddateien, Körperlängenwerten, Tempo oder Gehegewegen.
