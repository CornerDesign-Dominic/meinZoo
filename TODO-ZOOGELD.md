# MeinZoo – Umsetzung Zoogeld und Zucht

Stand 29.12.2026 · Arbeitsliste für die Vorschau. Nach jedem Paket Tests und Ergebnis im zugehörigen Commit festhalten. Erst nach Prüfung abhaken. Tiermünzen separat behandeln.

## Bereits in der Vorschau

- [x] Aufgabenbuch, Tutorial und FAQ. Reguläre Aufgaben und Belohnungen bleiben offen.
- [x] Haltungsgrenzen, Verwandtschaftsprüfung und Schalter „Zucht pausieren“. Zufriedenheit und manuelle Reparaturen entfernt.
- [x] Drei Startplätze, Ausbau bis fünf bis dreizehn Plätze je Art.

## ZG-01 · Rechenmodell und Vergleichstests

- [x] Preise, Raten und Zeitwerte zentral verwalten. Ein Zoo-Monat dauert zwei Stunden. Bruchteile von Zoogeld ohne Rundungsverluste verbuchen.
- [x] Sieben Vergleichszoos mit 1, 3, 5, 10, 20, 50 und 100 belegten Gehegen und 2, 9, 15, 40, 80, 200 und 400 Elterntieren reproduzierbar simulieren. Wiederholte Arten nur im Testmodell.
- [x] Jeweils ohne, mit halber und mit voller Forschung testen. Umsatz, Kosten, Geburten, Auswilderungen, Lagerbestand und Restgewinn aus tatsächlichen Vorgängen berechnen. Keine Zielmarge als Gewinn einsetzen.

## ZG-02 · Besucher, Eintritt und Gehegebau

- [x] Nur ausgestellte Tiere liefern Ansehen. Auch gespeichertes Auswilderungsansehen aus der Berechnung nehmen. Ohne Tiere keine Besucher und keine Grundkosten.
- [x] Monatliche Nachfrage auf ganze Besucher runden. Formel 720 + 26 × √Ansehen. Eintritt 1 + 0,25 × (belegte Gehege − 1). Kontrollfall bei 12 Ansehen und einem Gehege ergibt 810 Eintritte und 810 Zoogeld bei konstantem Bestand.
- [x] Jede Figur einzeln zählen, auch Familienmitglieder. Eintritt einmal beim Betreten buchen. Besucher über den Monat verteilen. Tatsächliche Eintritte, anwesende Gäste und Prognose getrennt anzeigen.
- [x] Startkapital, Bau- und Ausbaupreise zusammen ändern. Alle drei Startarten mit erstem Automaten durchspielen. Vorhandene Plätze erhalten.

Geprüft mit 19 automatisierten Tests und 21 reproduzierbaren Vergleichsläufen. Besucherfenster bei 320, 390 und 1280 Pixeln mit Platzhaltergrafiken getestet.

## ZG-03 · Spenden und sichtbare Besucheraktionen

- [x] Haltechance je belegtem Gehege aus 10 % + 20 % × Gehegeansehen / durchschnittliches Gehegeansehen berechnen, begrenzt auf 15–90 %. Leere Gehege und Nullwerte abfangen.
- [x] Spendenmöglichkeiten vor dem Rundgang ermitteln. Höchstens zwei zufällig auswählen, erst beim Halt auszahlen. Reihenfolge der Gehege im Test umkehren und auf Benachteiligung prüfen.
- [x] Empfängertier nach Ansehen gewichten. Betrag je nach Tieransehen relativ zum Durchschnitt aller ausgestellten Tiere auslosen. 10 % und 15 % Spendenchance je Halt vergleichen.
- [x] Münze mit +Betrag über dem Spender anzeigen. Einnahmen an Kasse und Ständen bei Bedarf bündeln. Pro Gehege Passanten, Stopps, Spender, Durchschnitt und Summe anzeigen.

Test mit 45.009 individuellen Stopps in beiden Laufrichtungen. Bei 10 % gab es 4.442 Spenden, bei 15 % waren es 6.596. Die Vorschau startet mit 10 %.

## ZG-04 · Verkaufsstände und Betriebskosten

- [x] Je eine Verkaufsstelle für Getränke, Essen und Souvenirs mit fünf Stufen vom Automaten bis zum Großgebäude. Vor Migration vorhandener Mehrfachstände Umgang mit Bauwert und Designs festlegen.
- [x] Kaufwunsch einmal je Person und Kategorie. Warteschlange, Bedienzeit, Abbruch, Umsatz und Wareneinsatz verknüpfen. Nur abgeschlossene Verkäufe abrechnen.
- [x] Freischaltungen über Zoo-Ansehen, Kapazität und Personalkosten so testen, dass sich jede Stufe bei ausreichender Nachfrage lohnt.
- [x] Personal, Futter, Tiermedizin, Instandhaltung, Reinigung und Anlagenunterhalt automatisch abrechnen. Leere Gehege kostenfrei halten. Jungtierfutter zum halben Satz testen.
- [x] Finanzen und Rückkehrbericht mit Einnahmen, laufenden Kosten, Einmalausgaben und tatsächlichem Saldo abgleichen. Online und offline dieselben Regeln verwenden, Doppelbuchungen beim Neuladen ausschließen.

Geprüft mit 30 Tests und zweimal 21 identischen Vergleichsläufen. Alle fünf Stufen steigern bei hoher Nachfrage den Ertrag nach Personal und Wareneinsatz. Mehrfachstände werden wie in der README beschrieben erstattet. Lokaler PWA-Test mit Platzhaltern für bestehende Grafiken inklusive Spendenanzeige und Offline-Neustart.

Für ZG-05 bis ZG-07 beachten. Im Zweitagestest mit 100 Gehegen und voller Forschung bleiben vor Auswilderung 620.306,58 Zoogeld. Nach bisherigen Auswilderungskosten beträgt der Saldo −398.193,42.

## ZG-05 · Zucht, Forschung und Aufzucht

- [x] Testwerte aus der Tabelle übernehmen. Tragzeiten, Erholung und Versuchsintervalle beibehalten. Bereits laufende Trächtigkeiten erhalten.
- [x] Forschung mit +1 Prozentpunkt je Stufe, steigenden Preisen und bestehenden Forschungszeiten prüfen.
- [x] Aufzuchtstation zum Bauen mit einem Platz und neun einzeln kaufbaren Erweiterungen. Bestehende Belegung und freigeschaltete Plätze bei Migration schützen. Im Übergangslager bleibt das Alter pausiert.
- [x] Neue Preise und Regeln in Wiki, Tutorial, FAQ und Kaufdialogen nachführen.

Geprüft mit 34 Tests. Alte Spielstände behalten fünf Aufzuchtplätze und bestehende Trächtigkeiten ihre bisherige Wurfspanne. Das Fuchsgehege bleibt bis zwölf Plätze ausbaubar.

## ZG-06 · Freiwillige Auswilderung und Geldreserve

- [x] Kosten für Jungtiere, Erwachsene und Senioren im Einzel- und Sammeldialog anzeigen. Automatik standardmäßig aus.
- [x] Bei Geburt getrennte Schwellen für normale Tiere und Albinos. Ab der eingestellten Genqualität behalten. Option „Alle Albinos behalten“. Grenzwerte und Vorrang vor anderen Automatiken testen.
- [x] Senioren optional auswildern. Optional nur mit geeignetem Nachfolger. Nachbesetzung mit Verwandtschaftsprüfung auch nach Auswilderung auslösen.
- [x] Globale Geldreserve für Automatiken. Vor jeder Buchung Guthaben prüfen. Bei Geldmangel Jungtiere im Lager vormerken, Senioren vorerst im Gehege lassen. Offene Vorgänge mit Kosten anzeigen und stornierbar machen.
- [x] Bei erneuter Ausführung Tier, Filter, Kosten und Guthaben erneut prüfen. Kein doppelter Abzug. Testfall mit 1.200 Guthaben, 1.000 Reserve und acht Auswilderungen zu 50 ergibt vier erledigte und vier offene Vorgänge.

Geprüft mit 42 Tests. Bei 1.200 Zoogeld und 1.000 Reserve wurden vier von acht Jungtieren zu je 50 ausgewildert und vier vorgemerkt. Beide Automatiken starten ausgeschaltet. Ein erneuter Versuch erfolgt nur auf Wunsch. Die 21 Vergleichsläufe mit ausgeschalteten Automatiken blieben nach ZG-06 identisch.

Für ZG-07 liegt der Zweitagestest mit 100 Gehegen und voller Forschung nach den Preisänderungen bei +477.341,55 Zoogeld nach Auswilderung. 176 Nachkommen warten im Lager, zehn sind in Aufzucht. Die tatsächliche 70/30-Verteilung bleibt zu prüfen.

## ZG-07 · Abnahme vor Veröffentlichung

- [x] Alle 21 Vergleichsfälle mit 70 % sofortiger und 30 % späterer Auswilderung rechnen. Tatsächlich verfügbare Plätze, Wartezeiten und Rückstände separat ausweisen. Auch weniger aktive Spieler und schwache Genetik testen.
- [x] Zielmargen vor Auswilderung und zusätzlichen Aufzuchtkosten für 1–3 / 4–10 / 11–25 / 26–50 / ab 51 Gehege mit 35–40 / 30–35 / 25–30 / 20–25 / 15–20 % vergleichen. Für ab 51 zusätzlich 20–25 % testen. Große Zoos auf dauerhafte Verluste und Geldüberschüsse prüfen.
- [x] Kleine Touchscreens, PWA-Offline-Neustart, Rückkehr nach 24 Stunden, alte Spielstände und Leistung bei 100+ Gehegen prüfen. Desktop danach.
- [ ] Tiermünzen, mögliche Tierfreischaltungen und Aufgabenbelohnungen anschließend separat abstimmen. Veröffentlichung separat freigeben.

[Prüfbericht und 21 Basisfälle](ZG-07-Ergebnisse.md) · 220 Messungen, 42 Logiktests. Die Margen im ursprünglichen Bericht beziehen sich auf die frühere Personalstaffel.

- [ ] Bildrate und Rückkehrzeit großer Zoos verbessern und auf echten Mobilgeräten nachprüfen.
- [x] [Personalstaffel für die 21 Basisfälle anpassen und Zielmargen prüfen](Betriebskosten.md).
- [ ] Aufzuchtrückstand und Margen bei besserer Genetik sowie ausgebauter Gastronomie abstimmen.

## Vorläufige Testwerte, keine endgültigen Preise

| Art | Zuchtchance Basis bis Maximum | Wurf | Bau | Auswilderung erwachsen | Erste Forschung |
|---|---|---|---:|---:|---:|
| Erdmännchen | 10–30 % | 2–4 | 3.000 | 100 | 5.000 |
| Rotfuchs | 10–20 % | 2–4 | 3.500 | 200 | 10.000 |
| Wombat | 20–35 % | 1 | 6.000 | 400 | 15.000 |
| Löwe | 5–15 % | 1–4 | 18.000 | 1.000 | 40.000 |
| Braunbär | 10–25 % | 1–3 | 25.000 | 1.400 | 60.000 |

- Startgeld 8.000. Erster Ausbau 25 % des Baupreises, danach je Stufe 10 Prozentpunkte mehr. Auswilderung jung 50 %, Senior 20 % des Erwachsenenpreises.
- Forschungsstation 100.000. Folgeprojekte je Stufe um 25 % des ersten Artpreises teurer. Aufzuchtstation inklusive erstem Platz 5.000, danach 5.000 / 10.000 / 15.000 / 20.000 / 30.000 / 40.000 / 50.000 / 75.000 / 100.000.
- Je Monat 60 Grundpersonal bei belegten Gehegen. Je belegtem Gehege 130 für Nr. 1–3, 195 für Nr. 4–5, 75 für Nr. 6–10 und 142 ab Nr. 11. Oberhalb von 1.200 Eintritten zusätzlich 0,13 pro weiterem Gast und belegtem Gehege. Reinigung 0,35 pro Gast, Anlagen 0,10 pro Gast und belegtem Gehege. Tierarzt 5 und Instandhaltung 8 je Tier. Futter in Tabellenreihenfolge 3 / 5 / 7 / 18 / 22.
- Spenden je nach relativem Tieransehen unter 50 / 100 / 150 / 200 / 300 % und ab 300 % in den Bereichen 1–2 / 1–3 / 2–4 / 3–5 / 4–7 / 5–10.
- Getränke / Essen / Souvenirs zunächst mit 60 / 35 / 15 % Kaufchance, Verkaufspreis 2 / 4 / 8 und Wareneinsatz 1 / 2 / 3 testen. Ansehensschwellen 0 / 50 / 150 / 400 / 1.000. Kapazitäten und Preise vor Freigabe nachjustieren.

Spätere Live-Ideen bleiben im [Backlog](BACKLOG.md).
