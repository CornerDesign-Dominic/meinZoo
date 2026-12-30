# Dachs – freigegebene Grafik und Bewegungsvorschau
Stand: 30.12.2026. **Entwurf**, nicht in den aktiven Artenkatalog aufgenommen und nicht in die PWA veröffentlicht.

- Gewähltes Porträt: Variante 3 (silbergrau, markante Gesichtszeichnung). 12 transparente WebP-Porträts, je 192 × 192 px; Albinos mit rosa Nase, rötlichen Augen und kontrastreich modelliertem Elfenbeinfell.
- Gehege 3: Mischwald mit Wurzelbau, Totholz und freier Wiese, 960 × 640 px.
- Sechs transparente, verlustfreie WebP-Atlanten, 384 × 720 px, 4 × 10 Felder à 96 × 72 px. Körpermaßstab je Geschlecht/Lebensphase bereits im Atlas abgebildet; daher keine zusätzliche Verkleinerung in animation.json. Normale und Albino-Ausführung besitzen gleiche Zielproportionen. Senioren verwenden den jeweiligen Erwachsenenatlas.
- Zeilen 1–5: vier Schritte pro Richtung (Seite, schräg vorne, hinten, schräg hinten, vorne); 6–10: Stand, Schnuppern, Graben, Ruhen, Schlafen und Umschauen. Fußbodenanker und Alpha-Silhouette pro Bild geprüft. Kein Sprite-Schattenfilter.
- artgerechte Animation: Schnuppern wechselt zwischen Frames 21/30, Graben zwischen 22/28/31/28. Kurzer Beginn/Ende in neutraler Standpose. Grabaktionen dauern 2,8–5,5 s; Tier bleibt an Ort und Stelle ohne sichtbare Verschiebung. Keine Klettersprünge. Jungtiere spielen mit kurzen Laufkreisen.
- 16 verbundene Laufknoten, 25 Verbindungen, 5 reservierbare Ruheplätze (V5-Platzgrenze 3–5), 2 Grabstellen, 1 ausgewiesene Schnupperstelle plus Schnupperpausen auf Wegen. Aktionspunkte sind von Ruheplätzen getrennt; belegter Aktionspunkt wird nicht erneut als solcher verwendet.
- Ausgangsgrößenmodell: 6,4 % Szenenbreite; im 390 × 844 CSS-px Modell sichtbare Länge ca. 39–43 px im Verhältnis zum ca. 92 px großen erwachsenen Besucher. Notion: neutrale Körperlänge 75 cm. Der tatsächliche visuelle Maßstab muss bei der Integration in der mobilen PWA erneut geprüft werden.

## Vorschau und QA
Von der Repository-Wurzel aus per HTTP-Server öffnen: species-drafts/badger/preview.html. Gruppenmodus, Fellvarianten, Einzeltierauswahl, Schnupper-/Grabtest, Pause, Tempo, Wege und mobile Detailansicht mit horizontalem Scrollen. export-preview.js erzeugt zusätzlich eine eigenständige Offline-HTML mit eingebetteten Assets.

- node --test test/badger-draft.test.js (5 Tests, u. a. 16 Durchläufe zu je 20 Minuten Bewegung für fünf Tiere; 240 dekodierte Frames, Alpha und Bodenanker; beide Grabstellen, alle Blickrichtungen, beide Verhaltenszyklen).
- node --test test/ibex-art.test.js tests/species.test.js (13 Regressionstests bestanden).
- Standalone-HTML: funktionaler DOM-Test der Bedienelemente und Aktionsframes bestanden. Realer Browser konnte mangels ausführbarer Chromium-Installation in der Arbeitsumgebung nicht gestartet werden; Sichtprüfung im mobilen Browser/PWA noch offen.

Notion: [Dachs, verbindliche V5-Planwerte](https://www.notion.so/4460f5e95a34810f9fb7f6324c8b3882). Kein Kauf, keine Zuchtwerte, kein Speicherdaten- oder Wirtschaftseingriff. Zur späteren Integration Artordner aus diesem Entwurf aufbauen und die V5-Planwerte umsetzen.
