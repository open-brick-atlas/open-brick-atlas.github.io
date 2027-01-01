// Canonical entries. Coordinates are map anchors, not survey points.
// Bilingual fields contain [Deutsch, English]. Dimensions include the base.
const models = [
  {
    id:'ibiza', type:'land', name:'Eivissa · Ibiza', pin:'Ibiza', coord:[1.43,38.91],
    location:['Balearen, Spanien','Balearic Islands, Spain'],
    scale:50000, parts:3113, cm:[86.4,69.6], steps:557,
    alt:['Relief von Ibiza mit Küstentürmen und dem weißen Mosaik EIVISSA.','Ibiza relief with coastal towers and a white EIVISSA mosaic.'],
    story:['Vier Noppen breit ist der dunkelblaue Saum um die Insel. Vom Hafen führt der Blick über die Altstadt Dalt Vila bis zum höchsten Punkt der Insel, sa Talaia. Er ragt drei Platten über das Wasser. Die 19 Bauwerke und Ensembles sind zur Orientierung vergrößert.',
      'A dark blue rim four studs wide follows the coastline. Look past the harbour and Dalt Vila, the old town, to sa Talaia. The highest point on the island rises three plates above the sea. The 19 landmarks are enlarged for orientation.'],
    site:'https://open-brick-atlas.github.io/ibiza-skyline/',
    view:'modell/1x/', guide:'bauhilfe/1x/', lists:['modell/1x/pick-a-brick.csv'],
    repo:'open-brick-atlas/ibiza-skyline'
  },
  {
    id:'cytron', type:'arch', name:'Cytron House', pin:'Cytron House', coord:[-118.431,34.112],
    location:['Los Angeles, USA','Los Angeles, USA'],
    scale:50, parts:1691, cm:[44.8,57.6], sheets:7,
    alt:['Cytron House ohne Dach, mit sichtbaren Holzbalken und einer Brücke über den Bach.','Cytron House with its roof removed, exposed beams and a footbridge over the creek.'],
    story:['Richard Neutras Wohnhaus von 1961 liegt am Benedict Canyon Drive. Zwei versetzte Flügel fassen den Wohnraum ein. Hebe im 3D-Modell das Dach mit seinen 251 Teilen an und vergleiche den Grundriss mit den sieben Planblättern der Rekonstruktion.',
      'Richard Neutra’s 1961 house stands on Benedict Canyon Drive. Two offset wings frame the living area. Lift the 251-piece roof in the 3D viewer and compare the layout with the seven drawings of the reconstruction.'],
    site:'https://open-brick-atlas.github.io/neutra-houses/',
    view:['?lang=de#modell','en.html#modell'],guide:['?lang=de#plaene','en.html#plaene'], lists:['cytron.csv'],
    repo:'open-brick-atlas/neutra-houses'
  },
  {
    id:'vancouver', type:'land', name:'Metro Vancouver', pin:'Vancouver', coord:[-123.12,49.28],
    location:['British Columbia, Kanada','British Columbia, Canada'],
    scale:50000, parts:12857, cm:[192,134.4], steps:1551,
    alt:['Das Fraser-Delta und die bewaldeten Berge von Metro Vancouver auf einer grauen Grundplatte.','The Fraser delta and forested mountains of Metro Vancouver on a grey base.'],
    story:['Vom Delta des Fraser River reicht das Modell bis in die North Shore Mountains. Der Crown Mountain liegt neun Platten über dem Wasser. Blende die Ufer und die Bezirksgrenze einzeln ein. Elf vergrößerte Bauwerke markieren Orte in der Region.',
      'The model extends from the Fraser River delta to the North Shore Mountains. Crown Mountain rises nine plates above the water. Toggle the shoreline and district boundary independently. Eleven enlarged landmarks mark places across the region.'],
    site:'https://open-brick-atlas.github.io/vancouver-skyline/',
    view:'modell/1x/',guide:'bauhilfe/1x/', lists:['modell/1x/pick-a-brick-001.csv','modell/1x/pick-a-brick-002.csv'],
    repo:'open-brick-atlas/vancouver-skyline'
  },
  {
    id:'juist', type:'land', name:'Juist', pin:'Juist', coord:[6.995,53.679],
    location:['Nordsee, Deutschland','North Sea, Germany'],
    scale:22500, parts:314, cm:[78.4,19.2], steps:65,
    alt:['Der schmale Sandstreifen der Insel Juist als flache Karte in dunkelblauem Wasser.','The slender sand strip of Juist on a flat map surrounded by dark blue water.'],
    story:['Warum ist die Insel flach? Erst 36 Meter Geländehöhe würden auf die erste zusätzliche Platte aufgerundet. Selbst die Düne am Wasserturm erreicht nur etwa 22 Meter. Die Karte aus dem Ursprungsprojekt zeigt die Küste und die Landbedeckung.',
      'Why is the island flat? At this scale it takes 36 metres of elevation to round up to one extra plate. Even the dune at the water tower stands only about 22 metres high. This map from the original project shows the coastline and land cover.'],
    site:'https://uwarring82.github.io/juist-skyline/1x/',
    view:'', guide:'#bau', lists:['pick-a-brick.csv'],repo:'uwarring82/juist-skyline'
  }
];
