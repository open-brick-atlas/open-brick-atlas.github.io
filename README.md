# Open Brick Atlas

[Atlas öffnen](https://open-brick-atlas.github.io/) · [English](https://open-brick-atlas.github.io/?lang=en) · [Skyline Toolset](https://github.com/open-brick-atlas/skyline-toolset)

Die Startseite führt über einen drehbaren Klemmbausteinglobus und eine filterbare Sammlung zu den Modellen. Die Projektseiten liefern die interaktiven Ansichten, Bauhilfen oder Planblätter und Stücklisten.

| Modell | Maßstab | Teile | Entwurf |
|---|---:|---:|---|
| [Eivissa · Ibiza](https://open-brick-atlas.github.io/ibiza-skyline/) | 1 ∶ 50.000 | 3.113 | [ibiza-skyline](https://github.com/open-brick-atlas/ibiza-skyline) |
| [Cytron House](https://open-brick-atlas.github.io/neutra-houses/) | 1 ∶ 50 | 1.691 | [neutra-houses](https://github.com/open-brick-atlas/neutra-houses) |
| [Metro Vancouver](https://open-brick-atlas.github.io/vancouver-skyline/) | 1 ∶ 50.000 | 12.857 | [vancouver-skyline](https://github.com/open-brick-atlas/vancouver-skyline) |
| [Juist 1×](https://uwarring82.github.io/juist-skyline/1x/) | 1 ∶ 22.500 | 314 | [Ursprungsprojekt](https://github.com/uwarring82/juist-skyline) |

Die drei Landschaften haben in der Höhe und im Grundriss denselben Maßstab. Einzelne Bauwerke auf Ibiza und in Vancouver sind vergrößert. Die Ansicht von Cytron House lässt das abnehmbare Dach weg, die Stückliste schließt es ein. Der Globus dient zur Orientierung. Er ist eine schematische Darstellung mit gerasterten Küsten, stilisierten Oberflächenfarben und ungefähren Ortsmarken.

## Pflege und Prüfung

Die statische Seite in `dist/` hat keine Laufzeitabhängigkeiten von externen Diensten. Ein lokaler HTTP-Server genügt. Die Skripte für die Validierung benötigen Node.js 22 oder neuer.

```sh
python3 -m http.server 8000 --directory dist
```

```sh
node tests/check.mjs
node tests/check.mjs --live
node tests/verify-source.mjs
```

Die erste Prüfung arbeitet offline. Die zweite ruft die Projektlinks, Anker und CSV-Downloads ab. Die dritte liest die Originalstücklisten, prüft die Kennungen und summiert die Mengen. Vancouver braucht beide Teillisten. Referenzmaßstäbe sind explizite Sollwerte. Die Prüfung umfasst weder Beschaffung noch Belastbarkeit. Die CI veröffentlicht ausschließlich den Inhalt von `dist/` nach erfolgreichen Prüfungen auf `main`.

Für ein neues Modell einen Eintrag in [models.js](dist/models.js) und eine WebP-Ansicht im Ordner [assets](dist/assets) ergänzen. Die Position wird als Länge und Breite in Grad angegeben. Bilder, Texte, Projektlinks und Stücklistenquellen im Test sowie die Tabelle oben pflegen. Bei nahe beieinanderliegenden Modellen die Lesbarkeit der Ortsmarken auch auf schmalen Bildschirmen prüfen.

## Bildquellen und Reproduktion

- [Ibiza](https://github.com/open-brick-atlas/ibiza-skyline/blob/main/insel/bilder/1x-insel.jpg) und [Vancouver](https://github.com/open-brick-atlas/vancouver-skyline/blob/main/region/bilder/1x-insel.jpg) sind verkleinerte WebP-Fassungen der Renderbilder von Open Brick Atlas / uwarring82, © 2026, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Die projektbezogenen Angaben zu Geodaten gelten weiter ([Ibiza](https://github.com/open-brick-atlas/ibiza-skyline/blob/main/LICENSES.md), [Vancouver](https://github.com/open-brick-atlas/vancouver-skyline/blob/main/LICENSES.md)).
- [Juist](https://github.com/uwarring82/juist-skyline/blob/main/docs/1x/plan.json) und [Cytron House](https://github.com/open-brick-atlas/neutra-houses/blob/main/cytron.json) sind für die Übersicht gerenderte Volumenmodelle mit vereinfachten Bauteilen. Die Quelldateien für Blender 4.3 liegen in [tools](tools). Für Juist den Plan als `tools/juist.json` ablegen und `blender -b -P tools/juist/render.py -- 24 100` ausführen. Für das Haus `cytron.json` in `tools/house/` ablegen, dorthin wechseln und `blender -b -P render.py -- cytron-hq 100 256 -60 36 -1` ausführen.
- Der Globus verwendet [Natural Earth](https://www.naturalearthdata.com/) aus dem generalisierten QGIS-Layer countries. Das Raster entsteht mit dem GDAL-Befehl in [coast.mjs](tools/coast.mjs) und `node tools/coast.mjs land.bin`. Das Startbild wird mit `node tools/render.mjs world.rgba` berechnet und als 1200 × 1200 RGBA, 8 Bit je Kanal, eingelesen und auf 1000 × 1000 WebP verkleinert. Die interaktive Ansicht nutzt denselben Renderer.
- DM Sans ist lokal als lateinischer Zeichensatz unter der [SIL Open Font License](dist/assets/OFL.txt) eingebunden. Weitere Datenhinweise stehen unter „Quellen und Lizenzen“ auf der Seite.

Open Brick Atlas ist ein unabhängiges Projekt. LEGO® ist eine Marke der LEGO Gruppe.
