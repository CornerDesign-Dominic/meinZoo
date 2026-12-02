# Tiergrafiken in MeinZoo

Diese Doku beschreibt, wie Gehege, Tieranimationen und Porträts zusammenspielen. Erdmännchen, Rotfuchs und Löwe sind die vorhandenen Beispiele für den Einbau neuer Tierarten.

## Gehege und Maßstab

- **Vorne** schließt die Glasfront das Gehege ab. **In der Mitte** bleibt über möglichst die ganze Breite Platz zum Laufen, Spielen und Ruhen. **Dahinter** liegen Unterschlupf, Bäume, größere Felsen und der Großteil der Deko.
- Oberhalb der Silhouette und entlang der Außenkanten bleibt die Grafik transparent. Schmale, zur Art passende Seitenabschlüsse fassen das Gehege ein. Beim Löwen zieht sich rechts eine höhere Felswand mit Höhle bis zur hinteren Mitte. Links spendet ein Baum Schatten. Büsche und Steine bilden dort den Abschluss.
- Gehege und Tiere haben einen artspezifischen Maßstab. Das kompakte Erdmännchengehege lässt Spielraum für später deutlich größere Arten. Tiergrößen in der Zooübersicht und im Gehegedetail prüfen. Jungtiere und weiter hinten stehende Tiere erscheinen kleiner.
- Die Gehegegrafik liegt hinter den Tieren, die Glasfront wird vorne darüber angezeigt. Laufwege und Aufenthaltsplätze mit der tatsächlichen Grafik prüfen, damit die Tiere auch an den Rändern vor Felsen, Stämmen und Deko sichtbar bleiben.

## Laufwege und Aufenthaltsplätze

In [`habitat-layouts.js`](habitat-layouts.js) werden Wegpunkte, Verbindungen und feste Plätze je Gehege in Prozent der Bildmaße festgelegt. [`habitat-motion.js`](habitat-motion.js) steuert Bewegung und Platzwahl.

- Verzweigte Hauptwege führen durch die freie Fläche und an den festen Plätzen vorbei. Jeder Platz bekommt einen kurzen Zuweg. Tiere verlassen den Hauptweg über diesen Abzweig, wenn sie den Platz ansteuern. Auf dem Rückweg nutzen sie denselben Anschluss.
- Beim Erdmännchengehege gibt es acht feste Plätze für bis zu acht Tiere. Andere Gehege orientieren sich an ihrer eigenen Kapazität. Die Plätze verteilen sich über die Fläche und können auf dem Sand, unter einem Baum, auf einem Felsen oder auf einem Holzstumpf liegen.
- Tiere können gleichzeitig laufen, sitzen, liegen oder schlafen. Unterschiedliche Startzeiten, wechselnde Wegabschnitte, leicht gebogene Pfade und unterschiedliche Geschwindigkeiten lassen die Gruppe unabhängig voneinander wirken. Ein Tier reserviert einen freien festen Platz bereits auf dem Weg dorthin.
- Kurze Halte auf dem Laufweg dauern im aktuellen System etwa eine bis drei Sekunden. An festen Plätzen bleiben die Tiere je nach Art und Pose rund 12 bis 65 Sekunden.

## Animationen und Fellfarben

Die [`TIERANIMATIONEN.md`](TIERANIMATIONEN.md) enthält die Details zu Laufrichtungen, Bildreihenfolge und Sprite-Ankern. Für neue Arten gelten diese Grundregeln:

- Fünf gezeichnete Laufansichten decken acht Richtungen im Spiel ab. Sie zeigen Seite, schräg vorne, frontal, schräg hinten und hinten. Seitliche und schräge Ansichten lassen sich bei symmetrischen Merkmalen spiegeln. Die Laufrichtung folgt der Bewegung auf dem Bildschirm.
- Stehen, wach liegen, schlafen und passende Übergänge bilden die Ruhephasen. Sitzen und typische Aktionen richten sich nach der Art. Beispiele sind Schnuppern beim Rotfuchs, Fellpflege beim Löwen und Scharren beim Erdmännchen.
- Jungtiere spielen an dafür freigegebenen Wegpunkten. Junge Rotfüchse springen oder laufen im kleinen Kreis, junge Löwen hocken sich vor einem Spielsprung kurz hin, und junge Erdmännchen laufen eine kleine Runde. Jede Aktion endet am Ausgangspunkt.
- Alle Frames einer Fellvariante verwenden eine einheitliche Palette. Helligkeit und Glanz bleiben beim Wechsel zwischen Bildern stabil, auch beim Schnuppern. Normale und Albino-Tiere nutzen dieselben Bewegungen. Die Albino-Atlanten verwenden dieselben Bildmaße, Bodenanker und Framepositionen mit eigener Fellpalette. Das Merkmal `animal.albino` wählt die Darstellung.
- Bei aktivierter Einstellung für reduzierte Bewegung bleibt das Tier in einer ruhigen Pose am Aufenthaltsplatz.

## Porträts und Einbau

Pro Tierart gibt es zwölf Porträts aus zwei Geschlechtern, drei Lebensphasen und zwei Fellvarianten. Die transparenten WebP-Dateien sind 192 × 192 Pixel groß und zeigen Kopf und Brust. Die Lebensphase ist an den Gesichtszügen erkennbar, etwa an runderen Jungtiergesichtern oder einer graueren Schnauze bei Senioren. Albinos haben elfenbeinfarbenes Fell. Ein Geschlechtssymbol hält die Unterscheidung auch bei kleinen Karten eindeutig.

Die Dateinamen unter [`assets/portraits/`](assets/portraits/) folgen dem Muster `<art>-<w|m>-<juvenile|adult|senior>[-albino].webp`. `pixelPortrait` in [`pixel-zoo.js`](pixel-zoo.js) wählt das Bild anhand des Tierdatensatzes und der aktuellen Lebensphase. Derselbe Helfer versorgt die Tiertafel im Gehege, die Tierakte, die Aufzuchtstation, das Übergangslager, die Tierverwaltung sowie die Auswahl für Gehegebau, Einzug, Umzug und Zucht. Neue Porträts gehören in die Offline-Liste in [`sw.js`](sw.js).

## Prüfung für neue Arten oder Gehege

- Einzeltier und voll belegtes Gehege prüfen. Sind alle Plätze erreichbar, und bleiben Tiere in Ruhe, beim Laufen und an den Randzonen sichtbar?
- Laufzyklen und Übergänge in der kleinsten vorgesehenen Ansicht prüfen. Stimmen Bodenanker und Schrittfolge, und bleibt das Fell beim Bildwechsel gleich hell?
- Alle zwölf Porträtvarianten in den kleinen Listen und in der Tierakte prüfen. Das Porträt muss beim Wechsel der Lebensphase folgen und offline laden.
