# Dachs (Meles meles) – Integration
Stand 30.12.2026. Aktive Art im PWA-Teststand; kein offizieller Spielrelease.

Verbindliche Spezifikation: https://www.notion.so/4460f5e95a34810f9fb7f6324c8b3882 (V5). Ältere Archivwerte werden nicht übernommen.

- Kauf 32 TM; 1 Männchen, 1–2 Weibchen, 3–5 Plätze; 110 m², Maschendraht, Bau 4.500 ZG, Ausbauten 1.125 und 1.575 ZG.
- 14 % Basis-Zuchtchance pro monatlichem Versuch, 1–2 Jungtiere, 180 Zootage Tragezeit, 12 Zoomonate Abstand ab Empfängnis, erwachsen mit 1,5 Zoojahren.
- 65–85 cm Genmittel, neutrale Länge 75 cm, Senioralter 8–11 Jahre, Sterblichkeitsschwelle 12, Fruchtbarkeitsgene 30–60, Genanalyse 350 ZG.
- Ansehen 15, Futter 6 ZG; Auswilderung Jungtier 6 TM/150 ZG, erwachsen 12 TM/300 ZG, Senior 2 TM/60 ZG.
- Interner Flächenwert pro Grundplatz = 110/3; biologische Metadaten (Lebensdauer und Körperlänge) sind von den spielmechanischen Gen- und Alterswerten getrennt.
- Freigegebene Gehegevariante 3 und Porträts (12) aus dem Dachs-Entwurf; 6 × 40 Frames mit transparentem Hintergrund für Laufen, Ruhen, Schlafen, Schnuppern, Graben, Umschauen und Jungtierbewegung. 16 Knoten, 25 Verbindungen, 5 Ruheplätze, 2 Grabstellen, 1 Schnupperstelle. Kein Schattenfilter am Tiersprite. Maßstab 6,4 % Szenenbreite, mobile Korrektur 1,10; Bezugspunkt erwachsene Besucher wie bei Alpensteinbock.
- Artassets werden erst bei Bedarf geladen und danach offline verfügbar gehalten. Senioren nutzen die geschlechtsspezifischen erwachsenen Bewegungsatlanten; Porträts zeigen das eigene Seniorenalter.

## Technische Prüfung
`npm run species:check`, `node --test tests/badger-integration.test.js test/badger-draft.test.js`, `node scripts/test-badger-simulation.js`. Die Simulation nutzt ausschließlich lokale temporäre Zoos. Visuelle Kontrolle auf einem realen Mobilgerät bleibt offen.

## Tierlexikon: biologische Quellen
- https://www.wildpark-schwarze-berge.de/attraktion/dachs/
- https://www.wildtierportal-bw.de/
- https://www.wildpark-eekholt.de/

## Ergebnis der Integrationstests
- 135 Tests bestanden, 1 übersprungen (lokale suite ohne Firebase-Zugriffstests). In der umfassenden Suite fehlen in dieser Umgebung die Firebase-Admin-Abhängigkeiten; die entsprechenden Callable-Tests sind nicht verifiziert.
- 20 Sieben-Tage-Durchläufe je Szenario, stündliche Versorgung/Auswilderung aller Jungtiere, Fruchtbarkeitsgene 50 %, täglich gespeicherter und neu geladener Zoo.
- Startpaar Dachs (64 TM, 4.500 ZG): im Mittel 7,05 Jungtiere bzw. 42,3 TM; 5–9 Jungtiere (30–54 TM). Höchstens 2 gleichzeitig pro Prüfintervall.
- Vier Arten, je ein Männchen/zwei Weibchen, vollständig ausgebaute Gehege: Dachs 11,25 Jungtiere / 67,5 TM; Alpensteinbock 10,8 / 54 TM; Wombat 9,6 / 96 TM; Braunbär 9,05 / 362 TM. Zusammen im Mittel 40,7 Jungtiere / 579,5 TM; maximal 6 Jungtiere je Stunde beziehungsweise 11 je Tag in einem Durchlauf.
- Keine Überbelegung, kein negativer Kontostand im Test, keine abweichenden Jungtier-Auswilderungsprämien. Das ist eine Testkonfiguration, keine Prognose für alle Spieler. Die bestehende Braunbären-Auswilderungsprämie verdient beim weiteren Balancing besondere Beachtung; keine eigenmächtige Wertänderung.
