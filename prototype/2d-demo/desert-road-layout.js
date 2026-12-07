import { across, along } from './desert-trails-layout.js';

// Asphalt and dirt have separate surveyed edges. The north anchors sit on the
// last usable stretch below the horizon, where both feet still fit on the road.
export const DESERT_ROAD_LAYOUT = {
  paved_road_1: {
    spawn: [235,155], looseAnchor: [232,168],
    walkablePolygons: [
      along([[26,236,245],[42,233,248],[55,229,251],[90,220,257],[120,211,263],
        [165,198,270],[200,190,276],[245,177,285],[288,161,293]]),
      across([[0,65,82],[48,76,92],[114,88,104],[173,97,115],[225,102,127],[241,104,130]]),
      across([[236,153,172],[259,158,179],[313,174,196],[365,188,209],[425,202,225],[480,214,236]]),
    ],
    exitAnchors: { n:[240,46], s:[232,275], nw:[16,76], se:[464,221] },
    unfinishedDirections:['se'],
    exitApproaches: { nw:[-1,0], se:[1,0] }, showUnmadeExits: true,
  },
  paved_road_2: {
    spawn: [160,160], looseAnchor: [165,173],
    walkablePolygons: [
      along([[30,155,166],[42,148,180],[75,139,190],[110,128,213],[145,113,225],
        [195,97,237],[240,84,250],[288,71,267]]),
      across([[180,125,149],[232,125,147],[288,123,146],[354,112,140],[400,96,126],
        [428,84,110],[451,71,93],[480,55,78]]),
    ],
    exitAnchors: { n:[164,45], s:[167,275], e:[465,76] },
    exitApproaches: { e:[1,-0.55] },
  },
  paved_road_3: {
    spawn: [221,161], looseAnchor: [218,173],
    walkablePolygons: [
      along([[41,228,242],[48,214,239],[57,212,246],[70,219,269],[98,231,288],[125,218,280],
        [153,193,264],[183,168,251],[208,161,250],[230,165,255],[250,170,265],[288,177,282]]),
    ],
    exitAnchors: { n:[226,52], s:[224,275] },
  },
  paved_road_4: {
    spawn: [220,159], looseAnchor: [214,171],
    walkablePolygons: [
      along([[30,217,240],[45,211,246],[75,198,257],[110,182,270],[147,168,274],
        [185,155,277],[224,140,287],[288,123,304]]),
      across([[240,130,155],[268,129,154],[302,127,150],[368,125,148],[426,123,146],[480,123,149]]),
    ],
    exitAnchors: { n:[226,47], s:[206,275], e:[464,137] },
  },
  paved_road_5: {
    spawn: [219,159], looseAnchor: [219,169],
    walkablePolygons: [
      along([[37,180,190],[48,183,198],[62,178,204],[78,168,198],[94,162,196],[109,167,207],
        [127,178,228],[146,188,246],[173,195,260],[205,199,280],[243,198,292],[288,188,307]]),
      across([[205,122,146],[251,127,150],[292,126,143],[333,124,139],[367,115,135],
        [394,105,126],[416,91,115],[432,72,103],[440,59,95],[449,53,90],[461,45,68],[480,39,57]]),
    ],
    exitAnchors: { n:[190,56], s:[244,275], e:[464,54] },
    exitApproaches: { e:[1,-0.55] },
  },
  paved_road_6: {
    spawn: [229,158], looseAnchor: [229,171],
    walkablePolygons: [
      along([[43,232,244],[58,224,250],[77,216,255],[101,209,263],[129,199,271],
        [164,187,280],[196,176,290],[231,165,300],[266,153,310],[288,147,317]]),
    ],
    exitAnchors: { n:[236,61], s:[224,275] }, unfinishedDirections:['n'],
  },
};

for (const [id, layout] of Object.entries(DESERT_ROAD_LAYOUT)) {
  layout.chapter = 'desert';
  layout.image = `./assets/desert-road-${id.slice('paved_road_'.length)}-v1.png`;
}
