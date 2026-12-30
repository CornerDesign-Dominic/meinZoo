# Tieranimationen in MeinZoo

> Verbindlicher neuer Produktionsstandard: [GRAFIKREGELWERK.md](GRAFIKREGELWERK.md). Die nachfolgenden historischen Beispiele und Dateipfade sind nicht maßgeblich, sofern sie davon abweichen.

Das Gehege wird von vorn und leicht von oben gezeigt. Im Bild bedeutet unten zur Glasfront und oben weiter nach hinten. Die Blickrichtung eines laufenden Tiers richtet sich nach seiner Bewegung auf dem Bildschirm. Wenn das Tier kurz innehält und sich umsieht, bleibt seine letzte Blickrichtung erhalten.

## Laufansichten für neue Landtiere

| Gezeichnete Ansicht | Richtungen im Spiel |
| --- | --- |
| Seite nach rechts | Rechts und gespiegelt links |
| Schräg auf die Kamera zu, nach rechts | Vorn rechts und gespiegelt vorn links |
| Frontal zur Kamera | Gerade zur Glasfront |
| Schräg von der Kamera weg, nach rechts | Hinten rechts und gespiegelt hinten links |
| Direkt von hinten | Gerade in die Tiefe |

Pro Ansicht braucht es einen vollständigen, wiederholbaren Schrittzyklus. Beim Rotfuchs, bei Löwen und bei Erdmännchen sind es vier Bilder. Die Pfoten wechseln erkennbar zwischen Aufsetzen, Abstoßen und Vorführen. Ein Durchlauf entspricht im Spiel einer zurückgelegten Strecke. Bei charakteristischen asymmetrischen Fellzeichnungen oder Körpermerkmalen braucht die Gegenseite eigene Bilder.

## Posen und Aktionen

| Aktion | Vorgabe |
| --- | --- |
| Stehen und Umschauen | Eine neutrale Standpose für die üblichen Haltewinkel. Für einen kurzen Halt kann ein neutrales Bild aus dem Laufzyklus dienen. Der Rotfuchs hat eigene Standbilder in allen Laufansichten. |
| Sitzen oder Stehen am Ruheplatz | Die Pose soll zur Tierart und zum Platz passen. Eine gut lesbare Ansicht genügt pro fester Ausrichtung. |
| Wach liegen | Kopf oben, Blick offen. Ein kurzes Zwischenbild verbindet Stand und Liegen. |
| Schlafen | Deutlich erkennbare Schlafpose mit abgelegtem Kopf oder geschlossenen Augen. Eine ruhige Atmung kann aus zwei ähnlichen Bildern bestehen. |
| Aufstehen | Die Zwischenbilder führen zur Standpose zurück, bevor das Tier weiterläuft. |
| Typisches Verhalten | Pro Art zuerst ein bis zwei erkennbare Verhaltensweisen. Beim Rotfuchs senkt sich die Nase beim Schnuppern, und der Schwanz schließt sich beim Schlafen um den Körper. |

Das Sitzen ist nur für Arten mit einer passenden natürlichen Pose vorgesehen. Trinken, Fressen, Klettern oder Schwimmen brauchen einen passenden Platz oder Bereich im Gehege. Ein kurzer Halt zum Schnuppern kann auf einem Laufweg stattfinden.

## Sprite-Anker und Einbau

- Alle Einzelbilder einer Art verwenden denselben transparenten Bildrahmen und Maßstab. Bei Stand und Gang liegt die gedachte Mitte der belasteten Pfoten auf dem Bodenanker. In niedrigen Posen bleibt die Auflage des Körpers auf derselben Bodenlinie. Ohren und Schwanz brauchen in allen Ansichten Platz innerhalb des Rahmens.
- Jungtiere verwenden denselben Bodenanker und werden mit ihrem eigenen Größenfaktor dargestellt. Albinos verwenden einen eigenen Atlas und ein eigenes Porträt mit dem Namenszusatz `-albino`. Ihre Dateien übernehmen Transparenz, Bildmaße und Bildreihenfolge aus der normalen Variante. Pro Fellvariante gilt eine gemeinsame Palette für alle Posen, mit sanften rosa Akzenten an Nase und sichtbaren Augen.
- In der Zooübersicht und im Gehegedetail soll der Schritt bei der kleinsten vorgesehenen Anzeige noch erkennbar sein. Bei reduzierter Bewegung wird ein ruhiges Stand-, Sitz- oder Liegebild am Aufenthaltsplatz gezeigt.
- Die Atlanten `assets/pixel-<tier>-animation.webp` haben vier Spalten, zehn Zeilen und 96 × 72 Pixel pro Feld. Die erste bis fünfte Zeile enthält Seite, schräg vorn, hinten, schräg hinten und frontal. Die weiteren Zeilen enthalten Verhaltens- und Übergangsbilder. `animal-animation.js` ordnet Laufwinkel, zurückgelegte Strecke und Ruhezeiten den Feldern zu.
- Jedes Fell und jede Mähne haben eine feste Farbpalette mit mattem Licht. Die Helligkeit des Fells bleibt beim Bildwechsel gleich. Glanzpunkte und wechselnde Lichteffekte gehören in die Umgebungsgrafik. Eine ruhige Spezialpose wird gehalten, wenn zwei Bilder keinen echten Bewegungsunterschied zeigen.
- Junge Löwen gehen vor einem Spielansprung kurz in die Hocke. Junge Erdmännchen laufen eine kleine Runde. Jede Aktion startet auf einem freien Punkt und endet am Ausgangspunkt. Alle Altersvarianten verwenden denselben Bodenanker. Jungtiere bleiben durch den eigenen Größenfaktor erkennbar.

- Porträts unter `assets/portraits` zeigen Kopf und Brust und werden nach Art, Geschlecht, Lebensphase und Fellvariante ausgewählt. `pixelPortrait` verwendet dieselbe Darstellung in Tiertafel, Tierakte, Aufzuchtstation, Übergangslager und Tierverwaltung.
