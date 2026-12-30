# Biber – nächster Entwicklungsschritt: echtes Schwimmen

Der aktuelle Entwurf vermeidet das Gewässer bewusst: kein Laufatlas auf Wasser, keine unsichtbaren Füße oder nachträglich erzwungene Bewegung. Vor Gameplay-Freigabe ist ein eigener Schwimmzustand zu ergänzen.

## Kunst und Verhalten
- Pro Variante (m/w/Jungtier, normal/Albino) ein eigenes Alpha-Schwimmblatt produzieren. Vier echte Schwimmschläge je fünf Blickrichtungen, dazu Ein- und Ausstieg an flachem Ufer (mindestens zwei Übergangsbilder pro Richtung). Die Körperproportionen, breiter Schwanz, warme Albino-Schatten und Größenanker aus dem geprüften Landatlas bleiben erhalten.
- Der Rücken und Kopf liegen im Wasser; kein auf dem Wasser laufender Biber. Wasserlinie am Körper, ggf. kleine separate Bugwelle nur während des Schwimmens, keine gemalte Wasserfläche im Tiersprite. Schwimmschatten darf nicht zu quadratischer Fläche werden.
- Im Gehege befindet sich die sichtbare Wasserfläche hinten und rechts. Geeigneter flacher Uferzugang bei ca. x47–58 %, y65–68 %. Zweiter Zugang erst nach überprüfter Grafik, nicht durch Ried oder Fels. Innerhalb des Teichs getrennte Schwimmknoten, außerhalb ausschließlich bestehende Landpfade.

## Opt-in Mechanik
- In `habitat.json` eigenen `waterNodes`-Teil bzw. flache Ein-/Ausstiegsknoten und explizite `swimEdges` registrieren. Bestehende Arten ohne diese optionalen Felder unverändert lassen. Bewegungsplan muss Moduswechsel ausschließlich an zugelassenen Übergängen erlauben.
- Bei Schwimmverbindungen eigener Zustand `swim` statt `pose=0` Landlauf. Eigenen Atlas wählen und Frame über zurückgelegte Schwimmstrecke steuern, in Ruhe leichte sichtbare Kopfbewegung. Separate Schwimmgeschwindigkeit nach Sichttest, nicht pauschal vom Landtempo übernehmen.
- Wasserlinie/Verdeckung im Habitat als eigener maskierter Layer; vor Nässe-Layer/Kollisionen transparente Alpha-Sprites halten. Keine CSS-Weichzeichnung und keine schwarzen Rechtecke.
- Mindestens ein sichtbarer Ausflug ins Wasser während üblichen Beobachtungsfensters; kein permanentes Hin- und Herspringen, Ruheplätze und Nagen weiterhin auf Land.
- Neue optionale Felder im Builder validieren. Simuliere Land→Wasser→Land für Einzeltiere und fünf Tiere, Paarung der richtigen Varianten, Rückkehr aus blockierten Ruhe-/Uferpunkten, Offline-Caches der neuen Atlanten; prüfe bisherige Arten auf Regression.
- Echte Browserprüfung in 390×844, 375×667 und Desktop mit normalem sowie Albino-Tier im Wasser. Danach erst Biber aus Entwurfsstatus in Freigabestatus überführen.
