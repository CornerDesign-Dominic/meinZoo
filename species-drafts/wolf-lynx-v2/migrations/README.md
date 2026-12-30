# Gemeinsamer Release-10-Katalog: Testmigration und Kombinationsprüfung

**Entwurf — nicht auf main/dev angewandt. Keine Live-/PWA-Freigabe.**

## Wann anwenden?
Erst in die zentrale Integrationsarbeitskopie, wenn alle sechs Artordner (Biber, Rothirsch, Wolf, Luchs, Koala, Amur-Tiger) für den gemeinsamen 10-Arten-Stand vorgesehen sind. Die vorhandenen vier Arten und die Erstattungs-/Ausmusterungslogik bleiben erhalten.

Die drei alten Registry-Assertions prüfen ausdrücklich die freigegebene Liste. Diese Prüfungen werden **nicht** dynamisch aus der Ist-Registry abgeleitet oder gelockert. Erwartet werden exakt zehn Arten:

| Art-ID | order |
|---|---:|
| wombat | 2 |
| bear | 3 |
| ibex | 4 |
| badger | 5 |
| beaver | 6 |
| deer | 7 |
| wolf | 8 |
| lynx | 9 |
| koala | 10 |
| tiger | 11 |

Die Zuordnungen stammen aus den vier bestehenden und sechs Draft-`data.json`-Artordnern. Alle zehn gehören zu `speciesUpdates.basis`. Die Tests für Ausschluss von Rotfuchs/Löwe/Erdmännchen, fehlende Kaufmöglichkeit, alte Saves und einmalige Rückerstattungen bleiben vollständig unverändert.

## Patch
`release-10-species-tests.patch` aktualisiert:
- `tests/badger-integration.test.js`: exakt zehn IDs, alphabetisch.
- `tests/ibex-integration.test.js`: exakt zehn IDs in Registry-Reihenfolge.
- `tests/species-retirement.test.js`: exakt zehn IDs über sämtliche Kataloge, Bild-Registrierung, Wiki, Markt, Routen und Actions; Titel entsprechend.
- `tests/holding.test.js`: ausschließlich Test-Guthaben. Altes pauschales Budget 1000 TM reicht für ein Amur-Tiger-Paar (2×700 TM) nicht aus. Teststart erhält deshalb `Math.max(1000, sexes.length * species[kind].price)`. Alle tatsächlichen Kaufpreise, Spielökonomie, Zucht- und Kapazitätsregeln sowie Gruppen-Assertions bleiben unverändert.

Im Wurzelverzeichnis der zentralen **Test-/Integrationskopie**:

```sh
git apply --check /PFAD/release-10-species-tests.patch
git apply /PFAD/release-10-species-tests.patch
npm run species
npm run species:check
npm test
```

Der Patch ist gegen die vier Arten des bisherigen Stands erstellt, `git apply --check` erfolgreich geprüft und nur in einer isolierten Zehn-Arten-Arbeitskopie angewandt.

## Exakter kombinierter Teststand
Getrennte Kopie des Projekts, keine Veröffentlichung:
1. Vier bestehende Arten, alle sechs neuen Draft-Artordner in lokaler Kopie unter `species/`.
2. Obigen Testmigration-Patch anwenden.
3. Koala-Entwurf: `runtime-preview/continuous-climb.patch` mittels `git apply --check` und `git apply` anwenden; betrifft `animal-animation.js`, `habitat-motion.js`, `pixel-zoo.js`. Opt-in nur für Koala, kein pauschaler Ersatz der Runtime.
4. Tiger-Entwurf: `aux-assets/ui-status-en.webp` nach `assets/ui-status-en.webp` kopieren. In `sw.js` in der statischen Iconliste zusätzlich `status-en` aufnehmen.
5. Tests ergänzen:
   - Biber/Rothirsch: `tests/beaver-deer-integration.test.js`, `test/beaver-deer-motion.test.js`.
   - Koala/Tiger: `koala-tiger-integration.test.mjs` nach `tests/`; `runtime-preview/test-motion.mjs` als `tests/koala-tiger-motion.test.mjs`, nur Imports auf `../habitat-layouts.js`, `../habitat-motion.js`, `../animal-animation.js` umstellen, damit die **gemeinsame** echte Runtime getestet wird.
   - Wolf/Luchs: `tests/wolf-lynx-integration.test.js`; `tests/motion-runtime/validate.mjs` als `tests/wolf-lynx-motion.test.mjs`, ebenfalls nur die drei Imports auf `../` umstellen (fertige Kopie im Ordner migrations/).
6. `npm run species`, `npm run species:check`, vollständige Tests. Nicht Build-Outputs eines Drafts über die gemeinsame, generierte Registry kopieren.

### Resultate der isolierten Prüfung
- Katalog-Compiler und Hash-/Cache-Generierung: je **10 Arten geprüft**, Exit 0.
- Erste gezielte Prüfung der aktualisierten Katalog-/Altarttests: **36/36**.
- Nach Kletterpatch und allen neuen Tests: gezielte **35/35**, inklusive Bewegungsregression mit fünf Tieren, Jungtieraktionen, kontinuierlicher Koala-Kletterbewegung, Tiefe/Platzreservierung, weiterhin Sprunglogik für Luchs/Steinbock und trockene Biberwege.
- Ungekürztes `npm test`: 189 Tests; **183 bestanden**, 3 bekannte Firebase-Importfehler (`ERR_MODULE_NOT_FOUND`, kein lokales `firebase-admin`), 3 bereits bestehende Emulator-Skips.
- Wiederholung mit ausschließlich diesen drei Firebase-Abhängigkeitstests ausgenommen: **186 Tests, 183 bestanden, 0 fehlgeschlagen, 3 bestehende Emulator-Skips.** Die Datei `tests/app-check.test.js` wurde für diesen einen isolierten Lauf temporär außerhalb des Testordners abgelegt und danach wiederhergestellt. Zwei weitere Tests einzeln mit `--test-skip-pattern` ausgeklammert:

```sh
node --test --test-skip-pattern='both callable handlers require verified account and correct App Check context|deletion rejects missing app evidence and unauthenticated callers'
```

Kein Spieltest wurde als Ersatz ausgenommen. Bei der zentralen Release-Abnahme sind auch die Firebase-/Emulatortests im regulären Projektumfeld auszuführen.

### Noch ausstehend: Biber-Schwimmen und finale Browser-/Geräteabnahme
- Biber-Stand der Kombinationsprüfung: Landwege **mit ausdrücklichem Wasserbereich-Ausschluss**. Schwimm-Assets/Wege/Runtime sind separat in Entwicklung, **nicht** als bestanden gewertet. Schwimm-Patch kann dieselben Renderer-/Motion-Dateien wie Koala berühren: beim späteren Anwenden `git apply --check`; Konflikte ausdrücklich lösen, keine pauschalen Dateiersetzungen. Opt-in-Klettern, Schwimmen, bestehende Kletter-/Sprung-/Ruhelogik und Landweg-/Ufergrenzen danach erneut in kombinierter Runtime testen.
- Wolf-/Luchs-Entwurf: über zentralen Desktop-Cloudbrowser reales Rendering nach Atlas-URL-Korrektur bestätigt: je sechs Körperformen sichtbar, Luchsbewegung beobachtet, Besucher im selben Rendering. Keine Prüfung auf physischem Handy, kein installierter PWA-/Live-Spielstand-Test. Vor Freigabe mobil (kleine Viewports/echte Geräte), Kontrast, Skalierung, Ruhe-/Aktionswege, Offline-Installation und Cache prüfen.
- Finale Artfreigabe bleibt ausdrücklich bei der zentralen Projektbearbeitung. Keine main/dev- oder PWA-Aktualisierung durch diesen Entwurfsbranch.
