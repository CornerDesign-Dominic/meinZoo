# meinZoo

[Textregelwerk für neue und überarbeitete Spielansichten](TEXTREGELWERK.md)

Ein Zoo-Aufbauspiel fürs Handy. Die PWA läuft als statische Website und speichert den Zoo lokal im Browser.

## Lokal starten

`npm start` startet einen lokalen Webserver auf http://localhost:8080. Für die Installation außerhalb von localhost braucht die Website HTTPS. Der erste Firebase-Start erfordert eine Internetverbindung.

## Neue Tierarten

[Neue Tierarten und Gehege](NEUE_TIERARTEN.md) beschreibt den Einbau anhand der Wombats.

## Spielerkonto

Beim Start wartet die App auf Firebase Authentication und öffnet das bestehende Konto oder meldet den Spieler automatisch als Gast an. Im Firebase-Projekt müssen Anonym und E-Mail/Passwort aktiviert sein. Unter **Büro → Spielerkonto** verbindet „Gastzoo verknüpfen“ die bisherige Gast-ID mit E-Mail und Passwort. Die Bestätigungsmail kann erneut angefordert werden.

Die Standardinstanz verwaltet die Anmeldung in ein bestehendes Konto. Die zweite Firebase-Instanz meinZooGuest hält den bisherigen Gastzugang auf diesem Gerät getrennt verfügbar. Ein Kontowechsel lädt die App neu. Eine Gastverknüpfung behält die UID bei. Anmelden in ein vorhandenes Konto führt keine Zoos zusammen. Abmelden kehrt zum bisherigen Gast zurück oder startet einen neuen Gast, wenn der vorige Gast bereits verknüpft wurde.

Bis FB-04 liegen die Spielstände ausschließlich lokal unter einem Schlüssel je Firebase-UID. Der erste authentifizierte Zugang übernimmt einmalig den alten gemeinsamen Spielstand. Der ursprüngliche Speicher bleibt als Sicherung erhalten. Bei einem Fehler beim Laden der Identität erscheint ein neuer Versuch. Gerätewechsel, gelöschter Browserspeicher und verlorene Gastzugänge können derzeit zu einem leeren Zoo führen. Die lokale Trennung ersetzt keine serverseitige Berechtigungsprüfung. Google und Apple sind für später vorgesehen.

## Spielstart

1. Unter **Büro → Tiermarkt** Tiere mit Tiermünzen kaufen. Sie kommen zuerst ins **Übergangslager**.
2. Unter **+ Gehege** die gewünschte Tierart wählen. Du kannst auch vor dem Tierkauf bauen. Das neue Gehege öffnet sich mit drei Plätzen. Beim Bau direkt aus der Tierakte oder dem Lager zieht das gewählte Tier ein.
3. Unter **Tiere → Tier einsetzen → Aus Lager hinzufügen** ein oder mehrere Tiere auswählen und mit **Ins Gehege** bestätigen. **Statistiken** zeigt Besucher und Spenden des Geheges.
4. Unter Haltung in der Tierakte die Haltungsgrenzen prüfen. Die Kapazität lässt sich später ausbauen.

Ein erwachsenes, nicht eng verwandtes Paar reicht für die Zucht. Die männliche Fruchtbarkeit bestimmt die Versuche je Runde, die weibliche Fruchtbarkeit verändert die Artchance relativ um bis zu 25 %. Zuerst werden unterschiedliche geeignete Weibchen berücksichtigt. Nach einem Fehlschlag ist ein weiterer Versuch beim selben Weibchen möglich. Auch im vollen Gehege ist Zucht möglich. Unter Automatik stoppt „Zucht pausieren“ neue Versuche in diesem Gehege. Bestehende Trächtigkeiten laufen weiter.

Zoogeld deckt Bau und Betrieb. Einnahmen und laufende Kosten werden fortlaufend berechnet. Ein angerechneter echter Tag entspricht einem Zoo-Jahr fürs Tieralter. Pro Abwesenheit werden bis zu 24 Stunden nachgeholt. Die Arten haben eigene Lebensspannen und Fortpflanzungsrhythmen.

Das Genlabor im Büro prüft die Albino-Anlage. Onlinehandel, Festpreisangebote, Auktionen und gezielte Verpaarung sind für spätere Versionen vorgesehen.

## Aufgabenbuch und Tutorial

Das Aufgabenbuch öffnest du über das Buchsymbol direkt über der Zoo-Karte. Neue Spieler erhalten eine kurze, kontextbezogene Anleitung in sechs Schritten. Kauf, Gehegebau, ein geeignetes Zuchtpaar und der erste Verkaufsstand werden automatisch erkannt; die Schritte zu Tierakte und Zucht bestätigst du nach dem Aufrufen der passenden Ansicht. Du kannst das Tutorial jederzeit überspringen, im Aufgabenbuch fortsetzen oder unter Büro → Hilfe → Erste Schritte nachlesen. Bestehende Spielstände starten ohne eingeblendete Anleitung.

Die Aufgabengruppen sind für spätere einmalige und wiederkehrende Aufgaben vorbereitet. Zielwerte und Belohnungen werden erst beim Balancing festgelegt. Die Spielfortschrittslogik ist in `tutorial.js` getrennt von der Darstellung; mit `npm test` lassen sich die Tutorialregeln prüfen.

## Zoobetrieb

Ein Zoo-Monat dauert zwei echte Stunden. Eintritt, Essen, Getränke, Merch und tierbezogene Spenden erscheinen als Monatswerte unter **Büro → Zoo verwalten**. Die Werte zeigen die aktuelle erwartete Nachfrage, die automatisch in laufende Einnahmen einfließt. Pro Stand sind bis zu 1.000 Gäste pro Monat abgedeckt. Spenden richten sich nach dem Ansehen der Tiere im Gehege.

Ein Zoo läuft nach dem letzten Besuch bis zu 24 echte Stunden weiter. Danach hält die Winterpause Betrieb und Tieralter an. Beim nächsten Besuch wacht der Zoo auf. **Büro → Einstellungen** enthält die Testaktionen zum Vorspulen um zwei oder 24 Stunden und die Suche nach PWA-Updates.

Jede Tierart bewohnt im Zoo höchstens ein Gehege. Bereits vorhandene Tiere aus einem zweiten Gehege derselben Art werden bei der Spielstandmigration ins Übergangslager verschoben.

## Haltungsgrenzen

Rotfüchse haben 12 Plätze, davon höchstens 1 ausgewachsenes Männchen und 6 ausgewachsene Weibchen. Löwen behalten 9 Plätze. Bei den übrigen Arten entspricht die maximale Kapazität der Summe beider Geschlechtergrenzen und der größten Wurfgröße, begrenzt auf 5 bis 13 Plätze. Jeder Ausbau bringt einen Platz. Der Preis steigt je Stufe um 10 % des Baupreises, auf ganze Zoogeld gerundet.

Je Art gelten getrennte Obergrenzen für ausgewachsene Männchen und Weibchen einschließlich Senioren. Jungtiere brauchen nur einen Platz. Überzählige Tiere gelangen bei Geburt, beim Erwachsenwerden und beim Laden alter Spielstände automatisch ins Übergangslager. Die optionale Einlagerung aller herangewachsenen Jungtiere bleibt verfügbar.

Weitere Ideen stehen im [Backlog](BACKLOG.md).

Tiere können aus dem Gehege oder Übergangslager ausgewildert werden. Nachzucht im Jungtieralter bringt die halbe Belohnung und gekaufte Tiere bringen keine Belohnung. Gekaufte Tiere können weiterhin gegen Erstattung des Kaufpreises zurückgegeben werden.

## Zoo-Ansichten

Unter **Zoo** beginnt der durchgehende Weg an der Kasse. Wische seitlich, um Gehege und Stände zu entdecken, und tippe sie für Details an. Über das Kartensymbol unten rechts springst du direkt zum gewünschten Ort. Gruppen und Reihenfolge am Weg änderst du unter **Büro → Zoo gestalten**. Weitere Plätze schaltest du im Gehegedetail frei.

Nach einem Umbau gehen Gäste in ihrem bisherigen Tempo weiter. Bereits besuchte Ziele und Stationen hinter ihnen entfallen. Vor Verkaufsständen bleibt auf den beiden unteren Spuren Platz zum Vorbeigehen.

Mit `node scripts/visitor-load.mjs` prüfst du unter anderem 100 Gehege mit wiederholten Tierarten und zwölf Umbauten. Für den zusätzlichen Test der Besucherdarstellung mit Playwright nutze `CHROMIUM=/pfad/zu/chromium node scripts/visitor-load.mjs --browser`.

## Vergleichsrechnung

`node scripts/release-balance.js` simuliert den Zehnerplan aus Notion unabhängig vom aktiven Katalog. Je Szenario starten 10.000 Zoos mit unverwandten erwachsenen Zuchttieren. Feste Besetzung, ein Versuchstermin pro Monat, keine Alterung der Eltern. Die 70/30-Erlöse sind erwartete Bruttowerte je Geburtstag ohne Wartezeit, Platz- oder Budgetgrenzen. Spalte 12 ist der feste Planwert, 11 und 13 sind die historischen V3-Grenzen.

Die globalen Werte stehen in `balance.js` und `species-rules.js`, die Artwerte in `species/<id>/data.json`. Nach Änderungen `npm run species` ausführen. Mit `npm test` die Logik prüfen. `npm run compare` gibt sieben reproduzierbare JSON-Zeilen für zwei Spieltage aus. Mit `npm run compare -- 5` sind fünf Tage möglich. Alle Werte sind Summen für den gewählten Zeitraum, Lager und Aufzucht sind Endbestände.

Nur das Testmodell wiederholt Tierarten ab fünf Gehegen. Es beginnt mit zehn Aufzuchtplätzen, voll ausgebauten Gehegen, erwachsenen Gründertieren, einem Getränkeverkauf bzw. ab drei Gehegen allen drei Verkaufsarten und ausreichendem Guthaben. Es kauft keine Gebäude während der Messung. Die Zucht folgt den aktuell implementierten Regeln. Der Testspieler versucht stündlich, sieben von zehn Nachkommen jung und die übrigen nach dem Heranwachsen auszuwildern. Die Aufzucht ist durch die tatsächlich verfügbaren Plätze begrenzt. Auswilderungen, Einnahmen und Kosten werden mit dem Kontostand abgeglichen. Die Zielmargen sind keine Eingabe. Die Vergleichszoos behalten ihre Verkaufsstellen auf Stufe 1. Der Wert operating enthält alle laufenden Kosten inklusive Futter und Wareneinsatz.

## Besucher und Eintritt

Die Zahl oben zählt die Eintritte seit Monatsbeginn. Antippen zeigt zusätzlich die aktuell anwesenden Gäste, die bisherigen Eintrittseinnahmen und die Prognose für einen vollen Monat bei aktuellem Bestand. Ein Zoo-Monat dauert zwei Stunden. Familien betreten den Zoo gemeinsam, jedes Mitglied zahlt einmal. Beim Monatswechsel bleiben laufende Besuche erhalten.

Ältere Spielstände behalten ihre Plätze. Wer noch keine Gehege oder Stände und genau das alte Startguthaben von 2.400 Zoogeld hat, erhält beim Umstieg einmalig das neue Startguthaben von 8.000 Zoogeld.

## Spenden und Verkaufsstellen

Unter **Gehege → Verwaltung** stehen die Besucherzahlen und Spenden des laufenden Monats. Gruppen halten gemeinsam an, jedes Mitglied hat eigene Spenden- und Kaufentscheidungen. Die Auswahl der Spendenziele erfolgt vor dem Rundgang unabhängig von der Position. Erst am Gehege wird ein ausgestelltes Tier nach Ansehen gewichtet ausgewählt.

Unter **Büro → Verkaufsstände bauen** gibt es je Kategorie einen Standort. Ausbau ist dort und direkt am Stand möglich. Die fünf Stufen benötigen 0, 50, 150, 400 und 1.000 Ansehen. Die Ausbaupreise entsprechen dem 2-, 4-, 8- und 16-Fachen des Kaufpreises der ersten Stufe. Personalkosten pro Monat und Standort liegen bei 0, 25, 65, 125 und 230 Zoogeld. Die Standflächen belegen auf dem Handy im Hochformat je nach Stufe 30, 40, 50, 60 oder 70 Prozent der Breite inklusive Abstand. Für breite oder niedrige Bildschirme gilt eine Obergrenze.

Eine Person je Gruppe kauft für 2,5 bis 3,5 Sekunden ein. Die Wartezeit kommt hinzu. Ab Stufe 4 bedient ein zweiter Verkäufer an derselben Theke. Die Gruppe wählt die kürzere Schlange und bei gleicher Länge den früher freien Platz. Beide Ausgaben teilen die bisherige Warenkapazität. Die Abrechnung von Umsatz und Wareneinsatz läuft weiter im bisherigen Takt je Artikel und kann nach der sichtbaren Ausgabe erfolgen. Beim Wechsel von Version 214 laufen angefangene Bestellungen mit ihrer bereits zugesagten Dauer zu Ende.

Bei alten Mehrfachständen bleibt die erste gebaute Verkaufsstelle erhalten. Gespeicherte Design-IDs bleiben erhalten und wählen jetzt die normale oder gespiegelte Grafik der aktuellen Ausbaustufe. Zusätzliche Standorte werden einmalig erstattet. Ohne gespeicherten Bauwert zählt vor ZG-02 der historische Preis von 450, 550 oder 700 Zoogeld und ab ZG-02 der Kaufpreis der ersten Stufe. Der Zeitpunkt einzelner Käufe ist in älteren Spielständen nicht gespeichert.

**Büro → Finanzen** zeigt tatsächlich gebuchte Beträge und eine getrennte Prognose. Offene Betriebskosten werden bei leerer Kasse mit den nächsten Einnahmen verrechnet. Die Buchung erfolgt intern mit voller Genauigkeit. Anzeigen runden auf zwei Nachkommastellen.

## Körpergröße und Ansehen

Die Endlänge wird beim Erwachsenwerden oder beim Kauf eines erwachsenen Tiers einmal in Millimetern gespeichert. Bereits ausgewachsene Tiere aus älteren Spielständen behalten ihre bisher berechnete Länge. Jungtiere erhalten noch keinen Längenrekord. Die artabhängigen Parameter stehen in `growth` in der jeweiligen `data.json`. Die mittlere Länge der Normalverteilung steigt linear mit dem Größengen. Ab der Schwelle halbiert sich die verbleibende Wahrscheinlichkeit je Halbierungsdistanz. Es gibt keine feste Maximallänge.

Bei 25 % Charisma und neutraler Größe gilt das Basisansehen. Charisma und Körpergröße ändern es jeweils um −5 bis +15 %. Jungtiere haben einen neutralen Größenbeitrag. Erst nach Addition beider Änderungen erhalten Albinos den Faktor 1,5. Die Anzeige rundet auf eine Nachkommastelle. Besucherzahlen, Spenden und Freischaltungen verwenden den genaueren Wert. Ältere Wirtschaftsberichte beruhen auf der vorherigen Formel.

## Zucht, Aufzucht und Auswilderung

Jedes der vier Gene wird unabhängig um den gerundeten Elternmittelwert gezogen. Bis einschließlich 24, 39, 49, 59 und 69 Punkten sind maximal +20, +16, +14, +12 bzw. +9 Punkte möglich. Ab 70 bleibt die bisherige Staffel bestehen. Verbesserungen ab 80, 90 und 95 % erhalten vor der Normierung das Gewicht 0,85, 0,65 und 0,40. Bei Mittelwert 100 bleiben 5 % Chance auf 100 pro Gen. Albinos verwenden dieselbe Verteilung.

| Art | Max. ♂ / ♀ | Kauf TM | Nachzucht TM jung / erwachsen / Senior |
|---|---|---:|---|
| Rotfuchs | 1 / 6 | 24 | 3 / 6 / 1 |
| Wombat | 1 / 2 | 40 | 10 / 20 / 4 |
| Löwe | 1 / 4 | 160 | 9 / 18 / 3 |
| Braunbär | 1 / 2 | 270 | 40 / 80 / 16 |

Käufe im Offline-Markt sind bestätigte Nichtträger. Bei zwei Nichtträgern beträgt die Trägerchance 5 % je Jungtier. Ein Nichtträger schließt sichtbare Albinos im Wurf aus. Zwei Träger haben 10 %, Träger mit Albino 20 % und zwei Albinos 30 % Chance je Jungtier. Die Genanalyse im Genlabor oder Tierakte zeigt den Befund einmalig gegen Zoogeld. Eindeutige Befunde sind kostenlos.

Beim Laden älterer Spielstände bleiben bekannte Befunde erhalten. Das vierte Gen erhält bei fehlendem Wert 50 %. Das Seniorenalter folgt der Lebensdauerveranlagung. Nach der artspezifischen Altersgrenze steigt das Sterberisiko fortlaufend. Im Übergangslager ruht die Alterung.

Das Genlabor kostet einmalig 100.000 Zoogeld. Die Basis pro Versuch steht in animal.reproduction.base. Die Fruchtbarkeit bestimmt beim Männchen die Versuche und beim Weibchen den Faktor 0,75 bis 1,25. Ein Neubau der Aufzuchtstation kostet 5.000 Zoogeld inklusive eines Platzes. Neun weitere Plätze sind einzeln kaufbar. Spielstände von vor der Umstellung behalten ihre fünf Plätze. Laufende Trächtigkeiten behalten ihren Termin und die bisherige Wurfspanne.

Unter **Gehege → Automatik** lassen sich Auswilderungen bei Geburt und bei Eintritt ins Seniorenalter getrennt aktivieren. Beide starten ausgeschaltet. Die Werte werden erst mit „Auswilderung speichern“ übernommen. Jungtiere ab dem jeweiligen Gendurchschnitt bleiben im Zoo. Voreingestellt sind 50 % und der Schutz aller Albinos. Bei Senioren ist ein erwachsener, passender und mit dem verbleibenden Bestand nicht verwandter Nachfolger voreingestellt. Er zieht direkt ein. Bestehende Senioren werden beim Einschalten nicht rückwirkend ausgewildert.

Die globale Reserve beträgt anfangs 1.000 Zoogeld. Manuelle Käufe und manuelles Auswildern bleiben frei. Bei fehlendem Geld warten Jungtiere im Lager und Senioren im Gehege. Fehlende Nachfolger und laufende Trächtigkeiten blockieren die automatische Seniorenauswilderung ebenfalls. Offene Vorgänge sind im Übergangslager, in den Finanzen und im jeweiligen Gehege sichtbar. Ein neuer Versuch erfolgt nur nach Antippen und prüft Bestand, Regeln, Preis und Reserve erneut. Stornieren behält das Tier. Ein Umzug hebt die Vormerkung auf.

## FB-01 · Identitäten und Firestore-Modell

Die App speichert weiterhin lokal. Pro Zoo, Gehege, Tier und Verkaufsstelle gibt es zusätzlich zu den lokalen Nummern eine beständige globale ID. Tierarten verwenden die festen IDs der Artordner. Das Herkunftsfeld breederZooId bleibt bei einem Besitzerwechsel unverändert. Offline-Käufe haben keinen Spieler als Züchter. parentIds enthält Mutter und Vater in dieser Reihenfolge. Unvollständige Altstammbäume haben bei Bedarf eine unbekannte Generation.

Der Serververtrag in server/firestore-model.js ist für vertrauenswürdige Serveraktionen vorgesehen. Er enthält keine Zugangsdaten. Die mitgelieferten Firestore-Regeln sperren direkte Clientzugriffe. Regeln und Indizes vor Bereitstellung im Emulator und gegen die bestehende Projektkonfiguration prüfen. Admin-Zugriffe müssen selbst die UID, Eigentümerschaft und Revision prüfen.

| Dokumentpfad | Zweck |
|---|---|
| players/{uid} | Verweis auf den Zoo |
| zoos/{zooId} | Eigentümer, Revision, Spielzeit, Konten, Reserve, Ansehen |
| zoos/{zooId}/enclosures/{id} | Gruppengrenzen über Art, Belegung, Darstellung, Ansehen, nächstes bekanntes Ereignis |
| zoos/{zooId}/buildings/{id} | Verkaufsstellen |
| zoos/{zooId}/records/{kind} | Rekorde pro Art |
| zoos/{zooId}/missions/book | Tutorial und Aufgabenfortschritt |
| animals/{id} | Einzelakte oder reduziertes Archiv unter derselben ID |
| zoos/{zooId}/inventory/{id}, achievements/{id}, simulation/{id} | Reservierte Pfade für spätere Ausbaustufen |
| market/{id}, transactions/{id} | Reservierte Pfade für Angebote und eindeutige Buchungen |

Die Übersicht benötigt je ein Dokument pro geladenem Gehege sowie die Zoo-Basisdaten. Tierdetails nur über animalDetail aus dem serverseitigen Tierzustand ausgeben. Keine verdeckten Trägerdaten, vollständigen Trächtigkeiten oder internen Tierdokumente an Clients senden. Bei Abgängen collectArchives vor der Aktion registrieren und im finally-Block abmelden. Kein dauerhaftes Archiv in der lokalen App.

initialDocuments dient der einmaligen Projektion der Kernobjekte für FB-04 und ist kein vollständiges Spielstandbackup. Laufende Besucher, Tagebuch, Platzierung und Berichte bleiben bis zur Cloud-Übernahme lokal. lastSimulatedAt beim Import durch validierte Serverzeit ersetzen. Bei laufenden Aktionen betroffene Tierakten, alte und neue Gehegeübersicht sowie Zooänderungen in derselben Transaktion sichern. Keine regelmäßigen Komplettuploads. Bei mehr als einem Schreibpaket neue Version erst nach vollständiger Übernahme freigeben.

Mit node scripts/profile-cloud.js die JSON-Größen und lokalen Projektionszeiten messen. Das ist kein Netzwerktest. Die Testdaten enthalten wiederholte Tierarten und keine realen Konten.

## FB-03 · Serverseitige Spielaktionen

Mit Node 24 lokal prüfen über `node --test` und `node scripts/profile-server.js`. Der SQLite-Adapter dient lokalen Tests. Der Betriebsmodus wird in FB-04 festgelegt.

server/index.js verbindet `firebaseEndpoint` mit Firebase Functions und Firestore. Die UID stammt ausschließlich aus dem geprüften request.auth der Callable Function. Im Beispiel für request.data die tatsächliche Zoo-ID und aktuelle Revision (Startwert 0) einsetzen.

```json
{"requestId":"buy-123","zooId":"z_123","revision":0,"action":"buy","args":{"kind":"fox","sex":"w"}}
```

Der Server bestimmt Preis und Zeit. Für die Rückkehr dient die Aktion resume mit leeren args. Nach maximal 24 Stunden pausiert die Simulation für die restliche Abwesenheit. Auch bei einer durch Spielregeln abgelehnten Aktion (accepted=false) bleiben nachgeholte Ereignisse bestehen und die Revision steigt.

Bei unklarer Verbindung dieselbe Anfrage unverändert wiederholen. Dieselbe ID mit anderen Daten ergibt already-exists. Bei aborted den Stand neu laden. Ältere Antworten dürfen keinen neueren Kontostand überschreiben.

Der Adapter store.transact(uid,requestId,execute) prüft zuerst den gespeicherten Beleg. Für neue Aktionen lädt er einen isolierten Zoo und speichert Änderungen, Revision, Archiv und Beleg atomar. Bei technischen Fehlern alle Änderungen verwerfen.

## FB-04 · Firestore und Gerätewechsel

Der Entwicklungszweig enthält beide Betriebsarten. Mit `cloudEnabled = false` bleibt die veröffentlichte App lokal, bis die Firebase-Umgebung eingerichtet ist. Nach Bereitstellung der Regeln, Indexe und der beiden Funktionen `openZoo` und `zooAction` in europe-west3 den Schalter in firebase-config.js aktivieren und bei einer Änderung die Cache-Version in sw.js erhöhen. Ein Cloud-Fehler startet keinen leeren lokalen Zoo. Für den Produktivbetrieb sind FB-05 und der Verbindungstest aus FB-06 noch offen.

### Tests

Mit Node 22.13+ oder 24 und `npm ci` die Abhängigkeiten installieren. Den Firestore-Emulator nur auf localhost starten. Bei Port 8080 läuft die komplette Testsuite mit `FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 node --test`. Ohne Emulator wird die Firestore-Integration übersprungen. Die Tests verwenden das Projekt demo-meinzoo und zufällige Kontokennungen.

### Erstübernahme

1. Der Browser fragt zuerst nach dem vorhandenen Cloud-Zoo der angemeldeten UID. Dieser hat immer Vorrang. Ein neues Konto ohne lokalen Stand erhält einen serverseitig erzeugten Zoo.
2. Für den Import eines vorhandenen Entwicklungszoos den lokalen JSON-Spielstand aus dem UID-spezifischen Speicher prüfen. Nur die geprüfte Fassung freigeben. Als Administrator im Dokument `imports/{uid}` das Feld `sha256` mit dem SHA-256-Hexwert der kompakten JSON-Zeichenfolge (UTF-8, ohne abschließenden Zeilenumbruch) setzen. Den Wert aus einer geprüften Datei so berechnen, dass die Reihenfolge der Schlüssel erhalten bleibt.

```sh
node -e "const data=JSON.parse(require('node:fs').readFileSync(process.argv[1],'utf8'));console.log(require('node:crypto').createHash('sha256').update(JSON.stringify(data)).digest('hex'))" zoo.json
```

3. Beim Start prüft der Server UID, Version 3 und Freigabe. Die Transaktion übernimmt den Zoo, setzt Serverzeit und Revision 0 und entfernt die Freigabe. Bereits belegte globale IDs brechen die Übernahme ab. Ohne Freigabe bleibt der lokale Stand erhalten. Den alten lokalen Stand nach erfolgreicher Übernahme nicht als aktuellen Stand verwenden. Neue Geräte benötigen dasselbe verknüpfte Firebase-Konto.

### Daten und Aufwand

Die Transaktion prüft den Beleg unter transactions und den Spielerzeiger mit Revision und Prüfsummen. Der private Simulationsstand ist in komprimierte Abschnitte für Kern, Tiere, Besucher und Tagebuch unter zoos/{id}/simulation aufgeteilt. Die einzelnen Blöcke sind maximal 512.000 Bytes groß. Die Funktion vergleicht die Projektionen vor und nach einer Aktion im Speicher. Nur geänderte Blöcke, Tierakten, Übersichten und weitere geänderte Dokumente werden zusammen mit Spielerzeiger und Beleg geschrieben. Wenn eine Transaktion die Firestore-Grenzen überschreitet, scheitert sie vollständig.

Der Client zeigt die Besucher und laufende Wirtschaft zwischen Serverantworten als Vorschau. Bei Aktionen, Rückkehr und alle zwei aktiven Minuten wird der Zustand abgeglichen. Größere Antworten ab 32 KiB enthalten die komprimierte Spielansicht. Die App braucht dafür DecompressionStream. Die Ansicht umfasst noch alle aktiven Tiere. Kosten und Datenvolumen einschließlich der gespeicherten Belege in FB-08 messen. Eine Aufbewahrungsfrist für Belege ist noch festzulegen.

## FB-05 · Zugriffsschutz

Direkte Firestore-Zugriffe bleiben für alle Clients gesperrt. Die Funktionen openZoo und zooAction verlangen Firebase Auth und einen von Firebase geprüften App-Check-Nachweis für die Web-App aus firebase-config.js. Die Zugriffskontrolle für den Zoo erfolgt zusätzlich mit der authentifizierten UID. Die Serverantwort führt die zulässigen Tierfelder einzeln auf. Verdeckte Trägermerkmale, Wurfdetails und die genetischen Daten des gespeicherten Vatertiers bleiben auf dem Server. Die lokale Entwicklungsvariante bietet keinen Schutz vor Änderungen am eigenen Gerätespeicher.

### Vor Aktivierung der Cloud

- Die Web-App in Firebase App Check für reCAPTCHA Enterprise registrieren und die vorgesehenen Spiel-Domains beim Anbieter hinterlegen. In firebase-config.js ausschließlich den öffentlichen Websiteschlüssel als appCheckSiteKey eintragen. Im Cloud-Modus verhindert ein leerer Schlüssel den Start.
- Beide Funktionen sowie firestore.rules und Indexe im Zielprojekt bereitstellen. Die Prüfung gilt für beide Funktionen direkt im Code. Bei Änderungen des Modus die Cache-Version erhöhen.
- Auf der zugelassenen Domain Gast und verknüpftes Konto mit echten Nachweisen testen. Fehlende Nachweise und abweichende App-IDs müssen abgewiesen werden. Für den Test keine Debug-Tokens in der App hinterlegen.
- Den Testlauf aus FB-04 mit lokalem Emulator verwenden. tests/access.test.js lädt die Regeln ausschließlich in das Emulatorprojekt demo-zoo-rules. Die Tests simulieren die App-Check-Kontexte der Funktionen. Sie prüfen keine Live-Registrierung.

## FB-06 · Verbindungsabbrüche im Cloud-Modus

Eine modale Übersicht sperrt bei Verbindungsverlust das Spiel. Sie zeigt die vom Server bestätigten Währungen, Tier- und Gehegezahl sowie den Zeitpunkt. Diese Daten werden pro UID getrennt gespeichert. Die Übersicht enthält weder Tierakten noch eine Warteschlange und wird nie als Spielstand hochgeladen. Bei fehlendem Speicher steht sie nur für die laufende Sitzung zur Verfügung.

Bei Rückkehr ins Netz liest der Client die aktuelle Zoo-ID und Revision und fordert eine neue Serveransicht mit resume an. Eine schon erfolgte Buchung ist dort enthalten. Spät eintreffende Befehle mit der alten Revision werden abgelehnt. Ein unmittelbarer technischer Wiederholungsversuch verwendet dieselbe Anfrage-ID. Die Wiederverbindung selbst löst keinen Kauf erneut aus. Die Spielansicht öffnet nach dem Abgleich die Zooübersicht. Offene Eingaben werden verworfen.

Die PWA kann die Übersicht auch beim Offline-Start anzeigen, wenn die App und die öffentlichen Firebase-Anmeldemodule zuvor gespeichert wurden und die lokale Sitzung das Konto eindeutig zuordnet. Andernfalls bleibt das Spiel bis zur Anmeldung gesperrt. Beim ersten Online-Start nach dem Verbindungsabbruch wird der aktuelle Spielstand erneut vom Server geladen.

Für die Abnahme den Kauf nach dem Speichern auf dem Server und vor der Antwort unterbrechen. Die Übersicht muss zuerst den früheren Stand zeigen und nach dem Abgleich genau ein gekauftes Tier. Zusätzlich Offline-Neustart, Kontowechsel, verspätete Befehle und parallele Geräte prüfen.

## FB-07 · Konto und Zoo löschen

In Büro → Spielerkonto können Gäste und registrierte Spieler die Löschung öffnen und abbrechen. Die Bestätigung erfordert die Eingabe LÖSCHEN. Bei einem verknüpften Konto wird zusätzlich das Passwort über Firebase Auth erneut geprüft. Erst „Weiter zum Spiel“ startet im selben Tab nach der Bestätigung wieder eine Spielsitzung.

Im lokalen Modus löscht das Firebase-SDK das aktuelle Anmeldekonto. Der Client entfernt den eigenen lokalen Spielstand, die Übersicht und zugeordnete alte Speicherstände. Lokale Kopien auf anderen Geräten können nicht aus der Ferne entfernt werden. Ein separates Gastkonto bleibt erhalten.

### Cloud-Ablauf

- deletePlayer prüft Auth, App Check, die erwartete UID und bei Passwortkonten eine höchstens fünf Minuten alte Anmeldung. Die UID im Token bestimmt das Ziel. Der Auftrag setzt die Sperre am Spieler und entfernt die Importfreigabe in einer Transaktion. Die App bestätigt den Auftrag und meldet das Konto ab.
- erasePlayer verarbeitet neue Dokumente unter deletions mit Wiederholungen. Tierakten und Belege werden in Paketen zu höchstens 150 Dokumenten verarbeitet. Anschließend werden Zoo und Unterkollektionen, Auth-Konto, Spielerzeiger und Auftrag entfernt. Die Prüfung beim Anlegen eines Zoos verhindert die Wiederanlage durch ein altes Token. onAccountRemoved stößt den Ablauf bei direkter Auth-Löschung an.
- lineage enthält nur Tierart, Generation und abgeleitete Elternkennungen. Die Kennungen werden für die Verknüpfung deterministisch abgeleitet und sind als pseudonyme Tierkennungen zu behandeln. Die Zuordnung zu Konto und Zoo entfällt. Bei Tieren anderer Besitzer wird nur der Verweis auf den gelöschten Zoo entfernt. Vor Einführung des Handels auch die zukünftigen Marktbelege und Kopien in fremden Spielständen berücksichtigen.
- Vor der Cloud-Freigabe den Index für transactions.command.zooId, Regeln, alle Funktionen einschließlich des Auth-Triggers und die Berechtigungen für Firestore und Auth bereitstellen. Auf liegengebliebene Aufträge achten. Nach ausgeschöpften automatischen Wiederholungen kann finishDeletion mit der bestehenden Auftrags-ID durch den Betreiber wiederaufgenommen werden. Aufbewahrung von Protokollen und Backups im Zielprojekt separat prüfen.

### Tests

Für den vollständigen Lauf beide Emulatoren auf localhost starten und im Projektverzeichnis ausführen.

```sh
FIRESTORE_EMULATOR_HOST=127.0.0.1:8899 FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099 GCLOUD_PROJECT=demo-meinzoo node --test
```

Der Integrationstest verwendet ausschließlich Emulator-Konten. Die Testaufrufe lösen die Verarbeitung gezielt aus. Die Ereigniszustellung durch Firebase muss bei der Live-Einrichtung mit einem separaten Testkonto geprüft werden.

### App Check · 24 Stunden bei der Web-Registrierung

Beim Cloud-Start in Firebase App Check für die Web-App reCAPTCHA Enterprise registrieren, den öffentlichen Websiteschlüssel in firebase-config.js eintragen und die Token-Laufzeit auf 24 Stunden setzen. Für eine bereits registrierte Web-App kann der Betreiber die Einstellung mit Application Default Credentials prüfen und gezielt ändern.

```sh
node scripts/app-check-ttl.js
node scripts/app-check-ttl.js --apply
```

Der zweite Aufruf ändert ausschließlich tokenTtl auf 86400 Sekunden und liest die Einstellung zur Kontrolle zurück. Bei fehlender Registrierung oder abweichendem Schlüssel wird nicht geschrieben. Ein längeres Gültigkeitsfenster erhöht bei einem entwendeten Token die mögliche Missbrauchsdauer. Der Client fordert Tokens bei Bedarf an. Die Gültigkeit wird ausschließlich vom Anbieter bestimmt.
