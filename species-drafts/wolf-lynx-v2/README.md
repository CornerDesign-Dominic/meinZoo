# Wolf und Eurasischer Luchs – isolierter Grafik-/Spielwertentwurf V2

**Stand 30.12.2026 – Entwurf, nicht freigegeben und nicht in den aktiven Artenbestand übernommen.** Basierend auf empfohlenen Konzepten Wolf Porträt 1/Gehege 3, Luchs Porträt 1/Gehege 2, nicht auf einer weiteren persönlichen Auswahl des Nutzers.

## Inhalt
- `species/wolf`, `species/lynx`: künftige Produktions-Artordner, jeweils 12 transparente 192×192-WebP-Porträts, Wiki-Bild, Habitat 960×640, statische 96×72-Pose, V5-/Wiki-/Habitat-/Animation-Konfiguration. Diese liegen ausschließlich unter `species-drafts/wolf-lynx-v2` im Entwurfsbranch, nicht in der aktiven `species/`.
- `species-drafts/<id>/masters`: sechs transparente 576×432-Ganzkörpermaster pro Art plus sechs 96×72-Standposen. Albino-Regelwerk und echte Alpha-Kanten beachtet.
- `art-sources`: hochauflösende Bildquellen (lokal PNG-Originale; im Branch ggf. WebP-Archivkopien Qualität 95), nicht in der PWA.
- `prepare_assets.py`, `prepare_atlases.py`: ausschließlich technische Isolierung, Alpha-Bereinigung, Größenausrichtung und WebP-Export generierter Originalgrafiken. Keine synthetisch ergänzten oder duplizierten Laufphasen.
- `tests/validate_assets.py`, `tests/validate_configs.mjs`, `tests/motion-runtime/validate.mjs`: Format-/Alpha-, V5-/Graphen- und Laufzeitprüfung.

## Werte
Verbindliche Notion V5-Spezifikationen, im aktuellen Stand ausgelesen:
- [Wolf](https://www.notion.so/4460f5e95a3481839581f18ec001e82e): 120 TM, 1M/1W, 8% Zuchtchance, 2–3 Jungtiere, 63 Tage Tragezeit, 12 Monate Wurfintervall; 240 m²/15.000 ZG/Stahlzaun; 32 Attraktivität, 14 Futter, 40 TM Erwachsenenauswilderung.
- [Eurasischer Luchs](https://www.notion.so/4460f5e95a34818cb025f5ad6c9dd85c): 180 TM, 1M/1W, 11%, 1–2 Jungtiere, 70 Tage Tragezeit, 14 Monate Wurfintervall; 210 m²/18.000 ZG/Stahlzaun; 39 Attraktivität, 16 Futter, 54 TM Erwachsenenauswilderung.
- Je Kapazität 3–5, Gehegeflächen und visueller Maßstab voneinander unabhängig. Spielwerte und biologischer Wiki-Text getrennt.
- Biologische Wiki-Quellen: Wolf: [NRW-Wolf](https://nrw-wolf.de/steckbrief-der-europaeische-grauwolf/), [Wildtierportal BW](https://www.wildtierportal-bw.de/de/frontend/product/detail?productId=73), [WWF](https://www.wwf.de/fileadmin/fm-wwf/Publikationen-PDF/Wolf-Unterrichtsmaterial.pdf). Luchs: [Tiergarten Nürnberg](https://tiergarten.nuernberg.de/entdecken/tiere-a-z/tier/eurasischer-luchs), [World Land Trust](https://www.worldlandtrust.org/species/eurasian-lynx/), [IUCN Cat Specialist Group](https://www.catsg.org/living-species-eurasianlynx).

## Bewegungen und Teststand
- Wolf: 18 Knoten, 26 Verbindungen, 5 Ruheplätze, Schnuppern und Trinken, Jungtier-Kreisplay, keine künstlichen Sprünge.
- Luchs: 20 Knoten, 27 Verbindungen einschließlich 3 Kletterkanten, 5 Ruheplätze, Schnuppern, Putzen, Jungtier-Kreisplay und Pounce.
- Je 540.000 Agenten-Ticks in einer isolierten Kopie der tatsächlichen Motion-Runtime (5 deterministische RNG-Samen, Einzel- und Fünfergruppe): keine Nichtzahlen, keine Glasüberschreitung, keine doppelt reservierten Ruheplätze; alle Ruhe-/Aktionsarten erreicht. Dies ist ein Logiktest, kein visuelles/PWA-Attest.
- 54 Basisdateien (27 pro Art inklusive Masters/Standposen) erfolgreich auf exakte Pixelgröße, echte Alpha-Transparenz, transparente Ecken, gleichen Bodenanker und Albino-Gegenform geprüft.
- **Alle 12 Bewegungsatlanten (480 genuine Frames) sind exportiert**: 6 je Art, 40 getrennte Posen je Atlas, 384×720 RGBA, Zellen 96×72. Sämtliche 66 Dateien inkl. aller Atlanten bestehen die Format-/Alpha-/Zellgrenzenprüfung; 12 Atlas-Kompositionen auf Grünhintergrund visuell gesichtet (Richtung, Aktion, Transparenz). Die endgültige PWA-/Geräte-/Größenprüfung steht aus. Manifest enthält sichtbare Alpha-Neutralmaße pro Variante. Kleine natürliche Proportionsunterschiede zwischen generierten Fellvarianten bleiben bestehen; bitte im Browser prüfen.
- `python tests/validate_assets.py --complete` muss vor einer Freigabe erfolgreich laufen. `node tests/validate_configs.mjs` validiert ausschließlich das Metadaten-/Graphschema (fehlende Atlas-Namen werden nur im Speicher als Testmarker behandelt, niemals als Datei geschrieben). `node tests/motion-runtime/validate.mjs` prüft die tatsächliche Bewegung.
- Mobil-/Desktop-Browser, live dargestellte Größe und Kontrast gegen Besucher sowie tatsächliche PWA-/Offline-Test noch ausstehend. Lokaler Chromium-Start schlug wegen fehlendem ausführbarem Browser fehl und wird nicht als Erfolg gewertet. **Eigenständige Vorschau:** `species-drafts/wolf-lynx-v2/preview/index.html` verwendet dieselben echten CSS- und Motion-Module sowie die Original-Besucheratlasbilder, 6 Varianten im Stand/Ruhevergleich, 5 in Bewegung gemäß realer Kapazität, optional Wegnetz. Kein Login/Spielstand/Deploy. JS syntaktisch geprüft; der zentrale Desktop-Cloudbrowser bestätigte nach dem Atlas-URL-Fix zu Commit 233be682c92f0a4f4ed181d9aa9b2097b8859cd6 reales Rendering aller sechs Wolf- und Luchsvarianten und die Luchsbewegung. Die tatsächliche mobile PWA/Handyansicht wurde nicht geprüft.

## Integrationssperre
Vor zentraler Freigabe müssen je Art 6 korrekt zugeordnete 40-Frame-Atlanten vorhanden sein, final in der tatsächlichen PWA visuell gesichtet, der Maßstab gegen Besucher sowie die alpha-freigestellten Kanten geprüft und sämtliche betroffenen Spielregressionen bestanden sein. Erst danach Entwurfsordner als `species/<id>` kopieren, `npm run species` und `npm run species:check` ausführen. Kein Merge auf main/dev, kein Deploy aus diesem Branch.

### Kontrollierte Integration in einer getrennten Testkopie
- Tatsächliche 6 Arten generiert: `npm run species` und `npm run species:check` jeweils erfolgreich.
- `node --test tests/species.test.js`: 4/4 Tests bestanden (Registry, Bild-URLs, Speichern/Laden, Compiler und Service Worker).
- `tests/wolf-lynx-integration.test.js` in die Testkopie unter `tests/` kopiert und ausgeführt: 8/8 bestanden. Exakte V5-Werte, Kauf/Einzug, Ausbau, Maximalgruppen, Futter, Freilassung, Schwangerschaft/Dauer/Wurf/Recovery, 24 Porträtkombinationen, 12 Atlanten, Wiki und 42 Bildassets im simulierten Offline-Cache.
- Gesamte Regression `npm test`: 164 Tests, 155 bestanden, 3 übersprungen, 6 fehlgeschlagen. Drei fehlgeschlagene Tests vergleichen die Registry mit einer fest eingetragenen Liste von nur vier Arten (`tests/badger-integration.test.js`, `tests/ibex-integration.test.js`, `tests/species-retirement.test.js`). Bei einer späteren bewussten Integration diese Erwartungen aktualisieren. Drei weitere Tests für Access/App-Check/Deletion benötigen lokal nicht installierte Firebase-Abhängigkeiten; Server-Tests müssen im regulären Projektumfeld wiederholt werden. Die Artentests selbst sind grün. Keine vollständige Regression oder reale PWA-Abnahme behauptet.

### Gemeinsame Testmigration
Die getestete Patch-/Migrationsanleitung für den finalen Zehn-Arten-Katalog liegt unter `migrations/`. In einer separaten Kopie mit allen zehn Artordnern, Koala-Kletter-Opt-in und allen neuen Tests: 183 erfolgreiche Tests, 0 Fehlschläge nach Ausschluss genau dreier lokal nicht ausführbarer Firebase-Abhängigkeitstests; 3 vorhandene Emulator-Skips. Biber-Schwimm-Patch bleibt offen und muss mit der Koala-Runtime kombiniert und erneut geprüft werden. Keine Freigabe auf main/dev/PWA.
