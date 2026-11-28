# meinZoo

Ein Zoo-Aufbauspiel fürs Handy. Die PWA läuft als statische Website und speichert den Zoo lokal im Browser.

## Lokal starten

`npm start` startet einen lokalen Webserver auf http://localhost:8080. Für Offlinebetrieb und Installation außerhalb von localhost braucht die Website HTTPS.

## Spielstart

1. Unter **Büro → Neues Gehege** Tierart und anfängliche Kapazität wählen. Klima, Zaun und der visuelle Grundriss ergeben sich aus der Tierart.
2. In der **Tiervermittlung** Tiere mit Tiermünzen kaufen. Sie kommen zuerst ins **Übergangslager**.
3. Im **Zoo** das gebaute Gehege öffnen und **Tiere zuweisen** wählen. Pro Gehege ist eine Tierart möglich.
4. Auf ein Tier tippen, um seine Zufriedenheit und die einzelnen Bedürfnisse zu sehen. Gehege lassen sich auch nachträglich anpassen.

Für einen schnellen Einstieg passen die Standardwerte des ersten Geheges zu zwei Rotfüchsen und lassen Platz für ein Jungtier. Die Gehegezufriedenheit ist der Durchschnitt aller Tierwerte. Die Fortpflanzung hängt zusätzlich von Alter, Geschlecht, Gruppengröße und Platz für den Nachwuchs ab.

Zoogeld deckt Bau und Betrieb. Einnahmen und laufende Kosten werden fortlaufend berechnet. Ein angerechneter echter Tag entspricht einem Zoo-Jahr fürs Tieralter. Pro Abwesenheit werden bis zu 24 Stunden nachgeholt. Die Arten haben eigene Lebensspannen und Fortpflanzungsrhythmen.

Die Forschung im Büro enthält Hinweise zur Haltung und Fortpflanzung. Onlinehandel, Festpreisangebote, Auktionen und gezielte Verpaarung sind für spätere Versionen vorgesehen.

## Zoobetrieb

Ein Zoo-Monat dauert zwei echte Stunden. Eintritt, Essen, Getränke, Merch und tierbezogene Spenden erscheinen als Monatswerte unter **Büro → Zoobetrieb**. Die Werte zeigen die aktuelle erwartete Nachfrage, die automatisch in laufende Einnahmen einfließt. Pro Stand sind bis zu 1.000 Gäste pro Monat abgedeckt. Schlechter Zustand senkt die Verkäufe. Gehege und Stände verlieren pro Monat drei Prozentpunkte Zustand. Stände verschleißen zusätzlich mit ihren Verkäufen.

Ein Zoo läuft nach dem letzten Besuch bis zu 24 echte Stunden weiter. Danach hält die Winterpause Betrieb und Tieralter an. Beim nächsten Besuch wacht der Zoo auf. **Büro → Einstellungen** enthält die Testaktionen zum Vorspulen um zwei oder 24 Stunden und die Suche nach PWA-Updates.

Jede Tierart bewohnt im Zoo höchstens ein Gehege. Bereits vorhandene Tiere aus einem zweiten Gehege derselben Art werden bei der Spielstandmigration ins Übergangslager verschoben.

## Zoo-Ansichten

Unter **Zoo** wechseln **Szenen** und **Kompakt** zwischen zwei Ansichten derselben Gebäude. Gehege werden automatisch nach Klima gruppiert, Stände landen im Eingangsbereich. Die Gruppen lassen sich sortieren und in der kompakten Ansicht einklappen. Über **Bereich ändern** kann jedes Gebäude auch einer eigenen Gruppe zugeordnet werden. Der freie Bauplatz führt direkt zum Gehegebau. Mehr Plätze schaltest du im Gehegedetail frei, bei festem Umriss in der Zooansicht.
