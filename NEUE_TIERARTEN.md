# Neue Tierarten und Gehege in MeinZoo

Die Wombats sind das vollständige Beispiel. Jede Art hat einen dauerhaften technischen Schlüssel, hier `wombat`. Der Schlüssel steckt in Spielständen und Dateinamen.

## 1. Spielwerte und Wiki

- Die Art in [`game.js`](game.js) unter `species` eintragen. Dazu gehören deutscher und wissenschaftlicher Name, Klima, Futter, Kaufpreis, Lebensdauer, Körperlänge, Erwachsenenalter, Ansehen und die Werte fürs Auswildern.
- `adultGroup` enthält je Geschlecht die Basis für die Startkapazität und als zweiten Wert die verbindliche Obergrenze einschließlich Senioren. Nachwuchs setzt ein erwachsenes Paar im selben Gehege voraus. Zuchtchance, Versuche pro Monat, Tragzeit, Geburtenabstand und Wurfgröße stehen in `reproduction`. Für die Forschung zusätzlich Preis und Dauer in `researchProjects` eintragen.
- Das Gehege unter `enclosurePlans` mit Fläche, Zaun, Baukosten, Ausbaukosten und Mindest- sowie Höchstkapazität hinterlegen. Beim Wombat sind es 140 m² und drei bis vier Plätze. Ein neues Klima braucht außerdem ein Icon und einen Eintrag in der Zoo-Gruppierung.
- Der Wiki-Tab **Zoo** liest die Werte aus der Spielmechanik. Der Tab **Wildnis** liest Tierdaten, Fortpflanzung, Familie und Artenschutz aus [`wildlife.js`](wildlife.js). Unter „Wildnis“ stehen die tatsächlichen Eigenschaften der Art. Der Nacktnasenwombat ist dort als überwiegend nachtaktiver Einzelgänger mit einem Jungtier pro Wurf beschrieben.

## 2. Grafik, Platzierung und Animation

| Datei | Verwendung |
| --- | --- |
| `assets/pixel-<art>-habitat.webp` | Zooansicht, Gehegedetail und Hintergrund der Tierakte |
| `assets/pixel-<art>-pose-0.webp` | Art-Symbol in Artenliste, Zoo-Karte, Verwaltung und Übergangslager |
| `assets/<art>-wiki.webp` | Tiervermittlung und Artauswahl in der Aufzuchtstation |
| `assets/pixel-<art>-animation.webp` und `-albino-animation.webp` | Bewegte Tiere im Gehege |
| `assets/portraits/<art>-<w\|m>-<juvenile\|adult\|senior>[-albino].webp` | Zwölf Einzelporträts für Tiertafel, Tierakte, Verwaltung, Aufzuchtstation, Übergangslager und Auswahldialoge |

- Die transparente Gehegegrafik im Format 3:2 enthält Glasfront, freie Lauffläche und Hintergrund. Beim Wombat liegen Bau und Eukalyptus hinter der Lauffläche. [`TIERGRAFIKEN.md`](TIERGRAFIKEN.md) erläutert Maßstab und Ebenen.
- In [`habitat-layouts.js`](habitat-layouts.js) die Glaslinie, Tiergröße, Wegpunkte, erlaubten Verbindungen und festen Aufenthaltsplätze anhand des fertigen Bildes setzen. Jeder Vollausbau-Platz braucht einen separaten Aufenthaltsplatz mit Zuweg. Beim Wombat gibt es vier Plätze und freie Wegpunkte für kurze Sprünge der Jungtiere.
- In [`style.css`](style.css) die Breite am Zooweg prüfen. Das Braunbärengehege orientiert sich am Maßstab des Löwengeheges. Die sichtbare Unterkante der Glasfront dient als Referenz für den Anschluss an die Wegkante. Die Wasserstelle sitzt hinter der Lauffläche.
- Schrittweite in [`animal-animation.js`](animal-animation.js) hinterlegen. Laufbilder und Ruheposen folgen dem Raster in [`TIERANIMATIONEN.md`](TIERANIMATIONEN.md). Ein gemeinsamer Bodenanker hält Normal- und Albino-Fell bei Bewegung und Übergängen deckungsgleich.
- Die artspezifischen Grafiken müssen über die vorhandenen Namenskonventionen auffindbar sein. In [`pixel-zoo.js`](pixel-zoo.js) prüfen, welche Gehegegrafik die Tierakte als Hintergrund verwendet. Die individuellen Porträts werden dort automatisch nach Geschlecht, Alter und Albino-Merkmal ausgewählt.
- Die Art in `animalKinds` in [`sw.js`](sw.js) eintragen und die Cache-Version erhöhen. Der Service Worker lädt die oben aufgeführten Standarddateien für den Offlinebetrieb. Zusätzliche Varianten gesondert eintragen.

## 3. Abnahme vor der Veröffentlichung

- Frischen und bestehenden Spielstand prüfen. Art suchen, beide Geschlechter kaufen, Gehege aus dem Übergangslager bauen und das zweite Tier einziehen lassen.
- Zooansicht, Gehegedetail, Karte, Tierverwaltung, Tiertafel, Tierakte, Aufzuchtstation und beide Wiki-Tabs prüfen. Ein Gehege mit voller Belegung und die Einstellung für reduzierte Bewegung testen.
- Ein Zuchtpaar bis zur Geburt mitlaufen lassen. Wurfgröße, Aufzucht, Gen- und Albino-Varianten, Forschung sowie die Anzeige der Geburt im Tagebuch kontrollieren.
- Alle neuen Grafiken auf Handy und Desktop laden. Mindestens einen Offline-Neustart nach aktiviertem Service Worker prüfen. Auf derselben Version auch ein bestehendes Gehege öffnen.
