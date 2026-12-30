# Biber – opt-in Schwimmkandidat (NICHT gameplay-freigegeben)

Neue sechs eigenständige 384×720-RGBA-WebP-Atlanten (je 4×10 = 40 Frames, insgesamt 240), passende Formen und beide Fellfarben. ImageGen: nur oberhalb der Wasserlinie sichtbarer Kopf/Rücken, verdeckte Füße/Schwanz; keine Landlaufbilder auf dem Wasser und kein gemaltes Wasser, keine Ersatzframes. Separate Uferübergangsreihen: nach Silhouettenhöhe geordnet, beim Verlassen des Wassers umgekehrte Reihenfolge. Tatsächliche 40 unterschiedliche Bilder pro Blatt technisch validiert. Alpha-Silhouette sitzt auf Grundlinie 69 als Wasseranker; CSS-Größen der normalen Art unverändert.

## Opt-in Patch
- `integration.patch`: Änderungen ausschließlich an vier Laufzeit-/Builder-Dateien; basiert auf dc223fc6172ca51494cb8a19b68a02ab3229ac1c. Die gleichlautenden Kandidatenquellen liegen unter `runtime/`, **nicht** aktiv.
- `species/beaver/habitat.json` und `animation.json`: ersetzt erst nach Freigabe den Landentwurf. Sieben echte Wasser-Wegpunkte, zwei flache Uferzugänge, explizite Schwimmkanten, 5,7–8,0 Tempo, Art-spezifische Schwimmausflüge und Abkühlzeit. Landrouten und Ruheplätze nutzen Wasser nicht als Abkürzung.
- `species/beaver/images/`: sechs eigene Schwimmatlanten zusätzlich zu bisherigen Landatlanten. Renderer schaltet erst bei `position.swim` um; Wasserzustände enter/swim/float/exit. Bestehende Arten ohne optionales `swimming`-Feld verwenden weiterhin unverändert die normale Landroutine.
- `test/beaver-swim.test.js`: 5 Node-Tests (validierter Graph, 16 Seeds × 5 Tiere × 20 Minuten, alle Varianten/Atlas-URLs, Builder-Fehler, Nicht-Biber-Regression). Erfolgreich: 1.251 Ein- und 1.242 Ausstiege insgesamt, beide Zugänge, nie Landlauf auf Wasser, alle Zustände beobachtet. 9 Ausstiege noch laufend am Ende der Simulationsfenster. `npm run species` und `npm run species:check` erfolgreich in isolierter Kopie mit 6 Arten.
- `swim-art-qa.json`: Maße, Anzahl Deckpixel und eindeutige Frame-Hashes. Keine echten Browser-Screenshots oder visueller QA der Wasserübergänge in diesem Turn. Abnahme und weitere Feinkorrekturen am Tempo, Uferübergang und gewässerbezogenen Kontrast stehen aus. Die aktive Vorschau `../preview.html` bleibt absichtlich im alten Landstand.

## Nach Freigabe
1. Patch gegen aktuellen Hauptstand prüfen/mergen, keine vollständigen Shared-Dateien unbesehen überschreiben.
2. Geprüfte Biber-Landart integrieren, aktualisierte Habitat-/Animation-JSONs und sechs zusätzliche Atlanten übernehmen. Vorab im gemeinsamen Draft Preview echte Browser-Schwimmprüfung (Desktop und Mobile) durchführen.
3. Neue Schwimmtests kopieren; bisherigen Land-only-Biber-Wegtest aktualisieren, denn echte Wasserwege sind nun opt-in erlaubt. PWA-Service-Worker-Cache der neuen Atlanten prüfen. Gesamttest und Browser-Abnahme, erst dann PWA-Update.

Keine Änderungen an Notion, main/dev oder aktiver PWA. Rothirsch wurde in diesem Schritt nicht geändert.
