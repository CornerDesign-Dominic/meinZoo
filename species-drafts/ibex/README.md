# Alpensteinbock – Grafik- und Bewegungsvorschau

Ausgewähltes Gehege 3 (Bergwiese mit Kletterfelsen und Holzunterstand). Die sechs Animationsatlanten besitzen je 40 Frames (4 × 10; Zellformat 96 × 72, Atlas 384 × 720). Die ersten fünf Reihen sind die vier Gehphasen in den jeweiligen Richtungen; Reihen 6–10 enthalten Fressen/Schnüffeln, Ruhen, Schlafen, Sprung und die Stand-/Blickposen in der vorhandenen Frame-Reihenfolge. Senioren nutzen die jeweiligen erwachsenen Sprites. Die 12 bereits abgestimmten Porträts wurden für das bestehende Geschlechtskürzel w (weiblich) passend benannt.

## Vorschau
Vom Repository-Wurzelordner einen lokalen Webserver starten, z. B. `python3 -m http.server 8080`, dann `http://localhost:8080/species-drafts/ibex/preview.html` öffnen. Normal/Albino, Laufwege, 1×/3×/6× Tempo, Gruppe und gezielter Klettertest sind umschaltbar. Der Klettertest benutzt dieselbe Bewegungslogik wie das Spiel. Die drei goldenen Strecken sind beidseitige Sprungverbindungen; übrige Wege sind zu Fuß begehbar.

## Integration
Die Art ist im Entwicklungskatalog registriert. Die verbindlichen Dateien liegen unter `species/ibex/`. Die Vorschau verwendet die gleichen generierten Routen und Bilddateien wie das Spiel. Es gibt keine doppelte Kopie der Artgrafiken. `climbEdges` ist optional; andere Arten nutzen die bisherige Bewegungslogik.

Test: `node --test test/ibex-art.test.js tests/ibex-integration.test.js`
