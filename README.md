# Open Brick Atlas

[Atlas öffnen](https://open-brick-atlas.github.io/) · [English](https://open-brick-atlas.github.io/?lang=en) · [Aktueller Katalog als JSON](https://open-brick-atlas.github.io/catalogue.json) · [Prüfläufe](https://github.com/open-brick-atlas/open-brick-atlas.github.io/actions/workflows/atlas.yml) · [Skyline Toolset](https://github.com/open-brick-atlas/skyline-toolset)

Die Startseite verbindet die veröffentlichten Landschafts- und Architekturmodelle. Nahe Orte teilen sich auf dem Globus eine Auswahl. In der Sammlung behält jedes Modell eine eigene Karte.

## Wann die Übersicht aktualisiert wird

[GitHub Actions](.github/workflows/atlas.yml) prüft den Katalog bei Änderungen an diesem Repository, bei Pull Requests und planmäßig täglich um 00:17, 06:17, 12:17 und 18:17 UTC. Die Startzeiten können sich verschieben. Ein manueller Lauf über **Actions → Atlas → Run workflow → main** prüft und veröffentlicht auf Wunsch sofort neu.

1. Die CI fragt die öffentlichen Pages-Projekte der Organisation ab. Die externe Juister Inselkarte ist ausdrücklich eingebunden.
2. Der Build liest die Live-Daten der Modelle. Ein neues Projekt kann mehrere Modelle mit einer einzigen [atlas.json](catalogue/README.md) veröffentlichen. Die Datei liegt auf der jeweiligen Projektseite. Ein separater Schreibzugriff auf dieses Repository ist dafür unnötig.
3. Der Build prüft Zielseiten, Anker, Bilder, Pläne und Stücklisten. Er erzeugt die Karten, die statischen Links für Browser ohne JavaScript sowie den [maschinenlesbaren Katalog](https://open-brick-atlas.github.io/catalogue.json) zusammen. Die Oberfläche lädt die Daten vom eigenen Server.
4. Eine Prüfsumme über die Ausgabe verhindert unnötige Veröffentlichungen. Neue Fassungen durchlaufen die Browserprüfung bei 390 und 1360 Pixeln. Nur ein erfolgreicher Lauf auf `main` darf die Seite ersetzen. Der Auftrag speichert keine Bot-Commits und benötigt kein persönliches Zugriffstoken.

Wenn der Datenabruf fehlschlägt, eine Stückliste widersprüchlich ist oder ein bisher veröffentlichtes Modell beziehungsweise Manifest verschwindet, bleibt die letzte erfolgreiche Fassung online. Der fehlgeschlagene Schritt ist im Prüflauf zu sehen. Bei absichtlicher Stilllegung muss der Bestandsschutz in [ensureContinuity](catalogue/build.mjs) gezielt angepasst werden.

## Datenquellen

| Projekt | Verfahren |
|---|---|
| [Eivissa](https://open-brick-atlas.github.io/ibiza-skyline/), [Metro Vancouver](https://open-brick-atlas.github.io/vancouver-skyline/), [Juist](https://uwarring82.github.io/juist-skyline/1x/), [El Capitan](https://open-brick-atlas.github.io/landforms/) | Der Bauplan liefert Maßstab, Grundfläche und Schritte. Die CI zählt alle Platzierungen und gleicht die Menge jeder Elementnummer mit den CSV-Dateien ab. Bei Vancouver gehören beide Listen zusammen. |
| [Cytron House](https://open-brick-atlas.github.io/neutra-houses/) | Modellgeometrie mit abnehmbarem Dach, Bericht, CSV nach Teil und Farbe sowie verlinkte Planblätter. |
| [Haus Kemper](https://open-brick-atlas.github.io/neutra-houses/kemper/?lang=de) und [Lovell Health House](https://open-brick-atlas.github.io/neutra-houses/lovell/?lang=de) | Die CI prüft die deutschen und englischen Einzelprojekte anhand von Hausname, Sprache, Modell- und Planankern. Sie zählt die verlinkten Planblätter und vergleicht jedes Paar aus Teil und Farbe in der Stückliste mit den Platzierungen in `model.json`. Die bisherigen CSV-Adressen im Atlas bleiben erhalten. |

Ortsmarken und Beschreibungen der Bestandsprojekte stehen in [legacy.json](catalogue/legacy.json). Bei einem Wechsel des Viewerformats kann das jeweilige Projekt seinen Eintrag mit derselben Modell-ID über das eigene Manifest ersetzen. Die Landschaften verwenden für Grundriss und Höhe denselben Maßstab. Einzelne Bauwerke sind zur Orientierung vergrößert. Die Prüfung umfasst weder Beschaffung noch Belastbarkeit.

## Lokal prüfen

Node.js 22 oder neuer genügt für die Datenprüfung. Der Build benötigt Netz für GitHub und Pages. Die erste Zeile läuft auch offline.

```sh
node --test catalogue/geo.test.mjs tests/verify-source.mjs
node catalogue/build.mjs
node tests/check.mjs
python3 -m http.server 8000 --directory _site
```

Der [Browsertest](tests/browser.py) startet seinen eigenen Testserver. Die Installationsbefehle für Playwright und Chromium stehen im Workflow. Der Ordner `dist/` enthält Vorlagen und statische Inhalte, die komplette auslieferbare Seite entsteht in `_site/`.

## Bildquellen und Reproduktion

- [Ibiza](https://github.com/open-brick-atlas/ibiza-skyline/blob/main/insel/bilder/1x-insel.jpg) und [Vancouver](https://github.com/open-brick-atlas/vancouver-skyline/blob/main/region/bilder/1x-insel.jpg) sind verkleinerte WebP-Fassungen der Renderbilder von Open Brick Atlas / uwarring82, © 2026, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Die projektbezogenen Angaben zu Geodaten gelten weiter ([Ibiza](https://github.com/open-brick-atlas/ibiza-skyline/blob/main/LICENSES.md), [Vancouver](https://github.com/open-brick-atlas/vancouver-skyline/blob/main/LICENSES.md)).
- [Juist](https://github.com/uwarring82/juist-skyline/blob/main/docs/1x/plan.json) und [Cytron House](https://github.com/open-brick-atlas/neutra-houses/blob/main/cytron.json) sind für die Übersicht gerenderte Volumenmodelle mit vereinfachten Bauteilen. Die Quelldateien für Blender 4.3 liegen in [tools](tools). Für Juist den Plan als `tools/juist.json` ablegen und `blender -b -P tools/juist/render.py -- 24 100` ausführen. Für das Haus `cytron.json` in `tools/house/` ablegen, dorthin wechseln und `blender -b -P render.py -- cytron-hq 100 256 -60 36 -1` ausführen.
- [Haus Kemper und Lovell Health House](https://github.com/open-brick-atlas/neutra-houses/tree/main/studies) sowie [El Capitan](https://github.com/open-brick-atlas/landforms) verwenden die veröffentlichten Vorschaubilder der Teilprojekte. El Capitan nutzt USGS Yosemite 2019 (CC0) und ESA WorldCover 2021.
- Der Globus verwendet [Natural Earth](https://www.naturalearthdata.com/) aus dem generalisierten QGIS-Layer countries. Das Raster entsteht mit dem GDAL-Befehl in [coast.mjs](tools/coast.mjs) und `node tools/coast.mjs land.bin`. Das Startbild wird mit `node tools/render.mjs world.rgba` berechnet und als 1200 × 1200 RGBA, 8 Bit je Kanal, eingelesen und auf 1000 × 1000 WebP verkleinert. Die interaktive Ansicht nutzt denselben Renderer.
- DM Sans ist lokal als lateinischer Zeichensatz unter der [SIL Open Font License](dist/assets/OFL.txt) eingebunden. Weitere Datenhinweise stehen unter „Quellen und Lizenzen“ auf der Seite.

Open Brick Atlas ist ein unabhängiges Projekt. LEGO® ist eine Marke der LEGO Gruppe.
