# Betriebskosten · 29.12.2026

Die Vorschau verwendet eine neue Personalstaffel. Der ursprüngliche ZG-07-Bericht dokumentiert die Rechnung davor. Die Vergleichszoos behalten die bisherigen Eintrittspreise, Spenden, Verkaufsstände, Zuchtregeln und Auswilderungskosten.

Je Zoo-Monat fallen ab dem ersten belegten Gehege 60 Zoogeld Grundkosten für Personal an. Die ersten drei belegten Gehege kosten je 130, das vierte und fünfte je 195, das sechste bis zehnte je 75 und jedes weitere 142 Zoogeld. Bei zehn Gehegen sind das 1.215 inklusive Grundkosten. Der Besuchszuschlag oberhalb von 1.200 Eintritten und Standpersonal kommen unverändert hinzu. Leere Gehege bleiben kostenfrei.

## Pro realem Tag

Mittelwerte aus 48 Stunden, ganze Zoogeldbeträge gerundet. Die Marge gilt vor Auswilderung, der Saldo danach. Die 70/30-Strategie bezahlt nur abgeschlossene Auswilderungen. Einmalige Bau- und Forschungsinvestitionen sind nicht enthalten. Die Ergebnisse lassen sich mit `node scripts/acceptance.js base` wiederholen.

| Gehege | Forschung | Einnahmen | Betriebskosten | Ziel-Marge | Ist-Marge | Nachwuchs | Auswilderung | Übrig/Tag |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 1 | 0 % | 16.307 | 10.047 | 35–40 % | 38,39 % | 3,5 | 350 | **5.910** |
| 1 | 50 % | 16.307 | 10.047 | 35–40 % | 38,39 % | 3,5 | 350 | **5.910** |
| 1 | 100 % | 16.307 | 10.047 | 35–40 % | 38,39 % | 3,5 | 350 | **5.910** |
| 3 | 0 % | 36.757 | 22.918 | 35–40 % | 37,65 % | 9 | 650 | **13.188** |
| 3 | 50 % | 37.008 | 23.277 | 35–40 % | 37,10 % | 17 | 1.150 | **12.580** |
| 3 | 100 % | 36.977 | 23.209 | 35–40 % | 37,23 % | 16 | 975 | **12.793** |
| 5 | 0 % | 50.366 | 33.789 | 30–35 % | 32,91 % | 6,5 | 1.100 | **15.477** |
| 5 | 50 % | 51.055 | 34.443 | 30–35 % | 32,54 % | 19 | 2.625 | **13.986** |
| 5 | 100 % | 50.823 | 34.201 | 30–35 % | 32,71 % | 22,5 | 2.350 | **14.272** |
| 10 | 0 % | 85.151 | 56.995 | 30–35 % | 33,07 % | 41,5 | 2.425 | **25.731** |
| 10 | 50 % | 86.568 | 58.510 | 30–35 % | 32,41 % | 58,5 | 5.325 | **22.733** |
| 10 | 100 % | 87.068 | 58.825 | 30–35 % | 32,44 % | 81,5 | 7.100 | **21.143** |
| 20 | 0 % | 164.107 | 119.040 | 25–30 % | 27,46 % | 86 | 8.200 | **36.866** |
| 20 | 50 % | 165.689 | 120.827 | 25–30 % | 27,08 % | 128,5 | 12.625 | **32.237** |
| 20 | 100 % | 166.900 | 121.932 | 25–30 % | 26,94 % | 160 | 14.075 | **30.893** |
| 50 | 0 % | 452.197 | 348.431 | 20–25 % | 22,95 % | 197,5 | 21.775 | **81.991** |
| 50 | 50 % | 462.418 | 358.307 | 20–25 % | 22,51 % | 345 | 34.000 | **70.111** |
| 50 | 100 % | 464.680 | 362.428 | 20–25 % | 22,00 % | 401 | 38.100 | **64.152** |
| 100 | 0 % | 1.012.125 | 833.109 | 15–20 % | 17,69 % | 423 | 40.475 | **138.541** |
| 100 | 50 % | 1.036.191 | 856.133 | 15–20 % | 17,38 % | 640,5 | 60.700 | **119.358** |
| 100 | 100 % | 1.042.479 | 861.830 | 15–20 % | 17,33 % | 776,5 | 71.800 | **108.849** |

## Grenzen der Ergebnisse

Alle 21 Basisfälle treffen den Zielbereich. Auch die 21 Fälle mit schwacher Genetik und die 21 mit seltener Betreuung liegen darin. Die Zahl der Geburten ist bei kleinen Stichproben zufallsabhängig. Das Modell nutzt sieben Zoogrößen, keine lückenlose Prüfung aller Zwischenstufen.

Bei 100 Gehegen und voller Forschung liegen gewachsene Zoos mit 75 % Startgenqualität und 10 % Albinos bei 20,91 % Marge. Mit voll ausgebauten Verkaufsstellen erreichen sie 22,87 %. Das Extremprofil mit 90 % Startgenqualität und 50 % Albinos bei einfachen Verkaufsstellen erreicht 21,46 %. Der Test prüft die Betriebskosten bei vorhandener Infrastruktur und enthält keine Ausbauinvestitionen.
