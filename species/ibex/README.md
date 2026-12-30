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
