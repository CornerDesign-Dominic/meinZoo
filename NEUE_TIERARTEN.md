# Neue Tierarten und Gehege in meinZoo

Für jede Art gibt es einen Ordner unter `species/<id>/`. Die ID ist dauerhaft in Spielständen, Stammbäumen und Cloud-Daten gespeichert. Bestehende IDs beibehalten. Als Vorlage eignet sich [der Wombat](species/wombat).

## 1. Neue Art anlegen

1. Einen Artordner kopieren. Als ID Kleinbuchstaben, Zahlen, Bindestriche und Unterstriche verwenden, mit einem Buchstaben beginnen. Ordnername und `data.json` müssen dieselbe ID haben.
2. Die Dateien in der Tabelle bearbeiten und die Grafiken ersetzen. Den angezeigten Namen kann man unabhängig von der ID ändern.
3. `npm run species` ausführen und die erzeugten Dateien mit einchecken. Der Befehl liest alle Artordner ein, prüft sie und bündelt die Daten für die statische PWA. Die Zahl der JavaScript-Anfragen bleibt bei neuen Arten gleich.
4. `npm test` und `node scripts/test-species-scale.js` ausführen. Der Lasttest verwendet ein temporäres Projekt mit mindestens 128 Arten. Die Testarten sind Kopien, die nie ins Spiel gelangen.

| Datei im Artordner | Inhalt |
| --- | --- |
| `data.json` | Name, Preis, Erlöse, Ansehen, Haltung, Gehege, Zucht, Genanalyse und Gene |
| `wiki.json` | Inhalte des Tabs Wildnis und Angaben zum Artenschutz |
| `habitat.json` | Glasfront, Tiergröße, Wege, Plätze und Spielverhalten |
| `animation.json` | Schrittweite, Posen, Pausen und optionale Varianten für Weibchen und Jungtiere |
| `style.css` | Optionales Feintuning ausschließlich für die jeweilige Art |
| `images/` | WebP-Bilder dieser Art |

### Updates und Klima

`updates` gruppiert Arten redaktionell. Beispielsweise kann eine Art in `["wasser", "sommer-2027"]` stehen. Mehrere Updates dürfen dasselbe Klima ergänzen. Ein Update darf mehrere Klimazonen enthalten. Die Zugehörigkeit schaltet keine Inhalte frei und beeinflusst die Simulation nicht. Das Klima für die Haltung steht in `animal.climate`. Die Übersicht aller Zuordnungen steht in `speciesUpdates` in der generierten Datei `species-data.js`.

`order` legt die technische Reihenfolge fest. Neue Arten hinten ergänzen, da alte Spielstände ohne Art-ID teils anhand der ersten passenden Klimazone zugeordnet werden. Die sichtbaren Listen sind alphabetisch sortiert.

### Einheiten

- `animal.reproduction.gestationDays` zählt reale Trächtigkeitstage des Tiers. Ein Zoojahr dauert im Spiel 24 Stunden. `birthIntervalMonths` zählt die Zoomonate zwischen Geburten einschließlich Tragzeit.
- `animal.adult`, `genetics.senior` und `genetics.mortality` verwenden Zoojahre. Die feste Chance je Versuch steht als Prozentwert in `animal.reproduction.base`. Größenwerte in `growth` sind Zentimeter.
- `animal.price` und `adultReward` sind Tiermünzen, `adultReleasePrice` sind die Auswilderungskosten in Zoogeld. Der Tab Zoo nutzt direkt die Spielwerte.
- Die Gehegegröße ergibt sich aus der Haltungsgruppe und Wurfgröße, mit optionalem `enclosure.max`. Für jeden Platz im Vollausbau muss ein eigener erreichbarer Punkt existieren.

## 2. Grafik, Platzierung und Animation

| WebP-Datei in `images/` | Verwendung |
| --- | --- |
| `habitat.webp` | Zooansicht, Gehege und Standardhintergrund |
| `pose-0.webp` | Wiki, Karte, Verwaltung und Übergangslager |
| `wiki.webp` | Tiervermittlung und Aufzuchtstation |
| `animation.webp`, `albino-animation.webp` | Bewegungen, je ein Atlas pro Fellfarbe |
| `<w oder m>-<juvenile, adult oder senior>[-albino].webp` | Zwölf Einzelporträts |

Die optionale Variante `female: "lioness"` benötigt beispielsweise `lioness-animation.webp` und `lioness-albino-animation.webp`. Die Einstellung `juvenile` funktioniert genauso. Für abweichende Porträthintergründe gibt es `portraitBackground`.

- Die transparente Gehegegrafik im Format 3:2 enthält Glasfront, freie Lauffläche und Hintergrund. Beim Wombat liegen Bau und Eukalyptus hinter der Lauffläche. [`TIERGRAFIKEN.md`](TIERGRAFIKEN.md) erläutert Maßstab und Ebenen.
- Die Glaslinie am Zooweg ausrichten. In `habitat.json` bekommt jeder Aufenthaltsplatz einen Zugang zum Wegenetz.
- Laufbilder und Ruheposen folgen dem Raster in [TIERANIMATIONEN.md](TIERANIMATIONEN.md). Normal- und Albino-Fell verwenden denselben Bodenanker.
- Der Service Worker lädt Artbilder bei Bedarf und speichert sie nach erfolgreichem Abruf. Bei Änderungen der Grafiken wird die Bildversion der betroffenen Art erneuert. Für bisher unbesuchte Arten kann eine Verbindung erforderlich sein.
- Die Dateien `species-data.js`, `wildlife.js`, `habitat-layouts.js`, `image-versions.js`, `species.css` und die Artversion in `sw.js` werden automatisch erstellt. Änderungen nur in den Quelldateien vornehmen.

## 3. Abnahme vor der Veröffentlichung

- Frischen und bestehenden Spielstand prüfen. Art suchen, beide Geschlechter kaufen, Gehege aus dem Übergangslager bauen und das zweite Tier einziehen lassen.
- Zooansicht, Gehegedetail, Karte, Tierverwaltung, Tiertafel, Tierakte, Aufzuchtstation und beide Wiki-Tabs prüfen. Ein Gehege mit voller Belegung und die Einstellung für reduzierte Bewegung testen.
- Ein Zuchtpaar bis zur Geburt mitlaufen lassen. Wurfgröße, Aufzucht, Gen- und Albino-Varianten, Genanalyse sowie die Anzeige der Geburt im Tagebuch kontrollieren.
- Alle neuen Grafiken auf Handy und Desktop laden. Mindestens einen Offline-Neustart nach aktiviertem Service Worker prüfen. Auf derselben Version auch ein bestehendes Gehege öffnen.

