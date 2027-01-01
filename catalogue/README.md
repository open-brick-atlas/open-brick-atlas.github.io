# Ein Projekt zum Atlas hinzufügen

Ein öffentliches Pages-Projekt in der Organisation kann unter `https://open-brick-atlas.github.io/<projekt>/atlas.json` eine Modellliste ausliefern. Die Datei muss im veröffentlichten Pages-Verzeichnis liegen. Einträge in einem Feature-Branch oder einer unveröffentlichten Quelldatei erscheinen nicht. Ein Manifest darf mehrere Modelle enthalten. Damit lässt sich auch eine neue Studie innerhalb einer bestehenden Serie eintragen.

## Beispiel für eine Landschaft mit Bauplan

Die Pfade dieses Beispiels beziehen sich auf das veröffentlichte Landforms-Projekt. Die ID bleibt über Änderungen hinweg gleich.

```json
{
  "version": 1,
  "models": [
    {
      "id": "el-capitan",
      "type": "land",
      "name": "El Capitan",
      "pin": "El Capitan",
      "coord": [-119.636257, 37.730986],
      "region": ["Kalifornien", "California"],
      "location": ["Yosemite Valley, USA", "Yosemite Valley, USA"],
      "story": ["Vergleiche das Relief mit dem Geländeschnitt.", "Compare the relief with the terrain cross section."],
      "alt": ["Südwand des El Capitan.", "South face of El Capitan."],
      "image": "preview.png",
      "view": ["?lang=de#viewer", "?lang=en#viewer"],
      "guide": ["?lang=de#files", "?lang=en#files"],
      "plan": "plan.json",
      "lists": ["pick-a-brick.csv"]
    }
  ]
}
```

- Die Modell-ID ist atlasweit eindeutig. Zulässig sind ein Kleinbuchstabe am Anfang und danach Kleinbuchstaben, Ziffern und Bindestriche. Die Maximallänge beträgt 50 Zeichen. Ein bestehender Eintrag darf nur vom selben Projekt übernommen werden.
- `type` ist `land` für Landschaften oder `arch` für Architektur. `coord` enthält Länge und Breite in Grad, Westen und Süden negativ. `region` ist optional und benennt die Auswahl eng benachbarter Orte.
- Textpaare enthalten Deutsch und Englisch in dieser Reihenfolge. Für `view` und `guide` genügt ein einzelner Pfad, wenn beide Sprachen dieselbe URL verwenden. Ein leerer Pfad führt zur Projektstartseite. Alle Ziele müssen unter dem eigenen Projektpfad liegen. Als Vorschaubild eignen sich PNG, JPEG oder WebP mit geklärten Nutzungsrechten.
- `plan` verweist auf das JSON-Format des Skyline Toolsets. `massstab` gibt Meter pro Noppe und pro Platte an. `pages` enthält nummerierte Schritte mit `items` im Format `[elementId, x, y, Breite, Tiefe, Lage]`. Die CI prüft die Belegung gegen `parts` und alle CSV-Teillisten im Format `elementId,quantity`.
- **Andere Bauplanformate** lassen `plan` weg. Stattdessen geben sie `scale` als positiven ganzzahligen Nenner, `cm` als Breite und Tiefe der Grundfläche in Zentimetern und entweder `sheets` oder `steps` als Anzahl an. Die Teilezahl wird aus den CSV-Dateien berechnet. Unterstützt sind die Kopfzeilen `id,color,count`, `part_ldraw,color_ldraw,quantity` und `elementId,quantity`. In diesem Fall stammen Maßstab und Abmessungen aus den Angaben des Projekts.
- Jeder Abruf ist auf 12 MiB beschränkt. Der Build speichert nur geprüfte Felder und Vorschaubilder aus den jeweiligen Projektverzeichnissen.

## Ohne Manifest

Für ein neues öffentliches Pages-Repository ohne Modellliste erscheint zunächst ein geprüfter Link unter „Weitere Projekte“. Das gleiche gilt für direkt verlinkte neue Unterverzeichnisse auf der Projektstartseite. Eine einzelne Seite lässt sich mit einem Textlink wie `<a data-atlas href="studie-04.html">Studie 04</a>` kennzeichnen. Die Erkennung folgt statischen Textlinks auf der ersten Ebene. Unverlinkte oder ausschließlich per JavaScript geladene Studien brauchen das Manifest für die automatische Aufnahme.

Die Projekte bleiben für redaktionelle Angaben und die Veröffentlichung ihrer Daten zuständig. Der Atlas erstellt keine Modellkarte aus einem Seitentitel oder einem unvollständigen Bauplan.
