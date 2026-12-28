# meinZoo

Ein Zoo-Aufbauspiel fürs Handy. Die PWA läuft als statische Website und speichert den Zoo lokal im Browser.

## Lokal starten

`npm start` startet einen lokalen Webserver auf http://localhost:8080. Für Offlinebetrieb und Installation außerhalb von localhost braucht die Website HTTPS.

## Neue Tierarten

[Neue Tierarten und Gehege](NEUE_TIERARTEN.md) beschreibt den Einbau anhand der Wombats.

## Spielerkonto

Unter **Büro → Spielerkonto** sind Registrierung, Anmeldung, E-Mail-Bestätigung und Passwort-Reset über Firebase Authentication erreichbar. Der Zoo wird in dieser Ausbaustufe auf dem Gerät gespeichert.

Bei der späteren Cloud-Anbindung gehört der Zoo zur Firebase-Konto-ID (`uid`). Für iOS und Android dieselbe Firebase-Produktionsumgebung verwenden. Google oder Apple aus einer bestehenden Sitzung heraus mit dem Konto verknüpfen, damit die `uid` und der zugehörige Zoo erhalten bleiben.

## Spielstart

1. Unter **Büro → Tiere kaufen** Tiere mit Tiermünzen kaufen. Sie kommen zuerst ins **Übergangslager**.
2. Im Zoo **+ Gehege** antippen und ein Tier aus dem Übergangslager auswählen, für dessen Art es noch kein Gehege gibt. Die Anzahl der Plätze festlegen und bauen. Das ausgewählte Tier zieht direkt in sein Gehege ein.
3. Weitere Tiere derselben Art ziehen über das **Übergangslager** oder über **Tiere einziehen lassen** im Gehegedetail ein.
4. Auf ein Tier tippen, um seine Zufriedenheit und ihre Einflussfaktoren zu sehen. Die Kapazität lässt sich später ausbauen.

Für einen schnellen Einstieg passen die Standardwerte des ersten Geheges zu zwei Rotfüchsen und lassen Platz für ein Jungtier. Die Gehegezufriedenheit ist der Durchschnitt aller Tierwerte. Neue Zuchtversuche brauchen mindestens 55 % durchschnittliche Zufriedenheit sowie ein erwachsenes Zuchtpaar und Platz für Nachwuchs oder die automatische Einlagerung.

Zoogeld deckt Bau und Betrieb. Einnahmen und laufende Kosten werden fortlaufend berechnet. Ein angerechneter echter Tag entspricht einem Zoo-Jahr fürs Tieralter. Pro Abwesenheit werden bis zu 24 Stunden nachgeholt. Die Arten haben eigene Lebensspannen und Fortpflanzungsrhythmen.

Die Forschung im Büro enthält Hinweise zur Haltung und Fortpflanzung. Onlinehandel, Festpreisangebote, Auktionen und gezielte Verpaarung sind für spätere Versionen vorgesehen.

## Aufgabenbuch und Tutorial

Das Aufgabenbuch öffnest du über das Buchsymbol direkt über der Zoo-Karte. Neue Spieler erhalten eine kurze, kontextbezogene Anleitung in sechs Schritten. Kauf, Gehegebau, Einzug und Gastronomie werden automatisch erkannt; die Erklärungen zu Zufriedenheit und Zucht bestätigst du nach dem Aufrufen der passenden Ansicht. Du kannst das Tutorial jederzeit überspringen, im Aufgabenbuch fortsetzen oder unter Büro → FAQ → Erste Schritte nachlesen. Bestehende Spielstände starten ohne eingeblendete Anleitung.

Die Aufgabengruppen sind für spätere einmalige und wiederkehrende Aufgaben vorbereitet. Zielwerte und Belohnungen werden erst beim Balancing festgelegt. Die Spielfortschrittslogik ist in `tutorial.js` getrennt von der Darstellung; mit `npm test` lassen sich die Tutorialregeln prüfen.

## Zoobetrieb

Ein Zoo-Monat dauert zwei echte Stunden. Eintritt, Essen, Getränke, Merch und tierbezogene Spenden erscheinen als Monatswerte unter **Büro → Zoo verwalten**. Die Werte zeigen die aktuelle erwartete Nachfrage, die automatisch in laufende Einnahmen einfließt. Pro Stand sind bis zu 1.000 Gäste pro Monat abgedeckt. Schlechter Zustand senkt die Verkäufe. Gehege und Stände verlieren pro Monat drei Prozentpunkte Zustand. Stände verschleißen zusätzlich mit ihren Verkäufen.

Ein Zoo läuft nach dem letzten Besuch bis zu 24 echte Stunden weiter. Danach hält die Winterpause Betrieb und Tieralter an. Beim nächsten Besuch wacht der Zoo auf. **Büro → Einstellungen** enthält die Testaktionen zum Vorspulen um zwei oder 24 Stunden und die Suche nach PWA-Updates.

Jede Tierart bewohnt im Zoo höchstens ein Gehege. Bereits vorhandene Tiere aus einem zweiten Gehege derselben Art werden bei der Spielstandmigration ins Übergangslager verschoben.

## Zufriedenheit im Gehege

Das Tier-Wiki zeigt je Art die empfohlene Gruppenzusammensetzung und die Wurfgröße. Jungtiere zählen zur Belegung und Gruppengröße. Für das Geschlechterverhältnis zählen erwachsene Tiere. Eine Reparatur verbessert den Gehegezustand sofort.

Jeder Prozentpunkt über 100 % Belegung zieht einen Punkt von der Zufriedenheit ab. Nach dem Einsetzen fällt ein Eingewöhnungsabzug von zehn Punkten an, der über zwei echte Stunden auf null sinkt. Die Zufriedenheit wirkt sich auf die Spenden aus. Der Gehegezustand fließt dabei über die Zufriedenheit ein.

Tiere können aus dem Gehege oder Übergangslager ausgewildert werden. Nachzucht im Jungtieralter bringt die halbe Belohnung und gekaufte Tiere bringen keine Belohnung. Gekaufte Tiere können weiterhin gegen Erstattung des Kaufpreises zurückgegeben werden.

## Zoo-Ansichten

Unter **Zoo** beginnt der durchgehende Weg an der Kasse. Wische seitlich, um Gehege und Stände zu entdecken, und tippe sie für Details an. Über das Kartensymbol unten rechts springst du direkt zum gewünschten Ort. Gruppen und Reihenfolge am Weg änderst du unter **Büro → Zoo-Aufbau**. Weitere Plätze schaltest du im Gehegedetail frei.
