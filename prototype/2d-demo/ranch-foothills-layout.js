import {along} from './desert-trails-layout.js';

// Both adjacent ranch views show this rock band and the same dry gaps between shrubs.
export const northRanchScrub={
  // The bird's touch silhouette reaches above its feet into the NW wash.
  companionExclusion:{left:0,right:111,top:52,bottom:101,rest:[136,96]},
  paths:[
    along([[38,39,69],[48,46,75],[60,55,89],[68,71,101],[78,89,128],[92,102,145],[105,112,153]]),
    along([[30,217,251],[41,217,252],[57,220,255],[73,221,257],[91,227,267],[108,225,270],[128,222,265]]),
    along([[43,362,395],[56,354,391],[69,336,377],[79,324,361],[93,314,357],[110,310,358]]),
  ],
  anchors:{nw:[61,48],n:[234,41],ne:[373,56]},
  approaches:{nw:[-.8,-1],n:[0,-1],ne:[.8,-1]},
  labels:{nw:[198,53],n:[237,23],ne:[369,28]},
};

const fromNorthRanch={x:228,y:236,face:'up',entrance:'s',byDirection:{
  ne:{x:111,y:238,face:'up',entrance:'sw'},
  nw:{x:415,y:202,face:'left',entrance:'se'},
}};

// Coordinates are feet in the 480 × 288 game canvas.
export const RANCH_FOOTHILLS_LAYOUT={ranch_foothills:{
  chapter:'desert',objectId:225,image:'./assets/desert-ranch-foothills-v1.webp',
  spawn:[196,205],looseAnchor:[202,212],
  walkablePolygons:[[[0,120],[102,120],[130,133],[177,143],[222,155],
    [289,164],[340,171],[386,176],[425,178],[480,191],[480,288],[0,288]]],
  blockedPolygons:[
    [[346,285],[352,270],[368,256],[377,234],[390,224],[410,220],[434,220],
      [451,214],[480,209],[480,288],[346,288]],
  ],
  exitAnchors:{n:[128,139],ne:[194,156],e:[328,177],se:[453,196],
    s:[228,274],sw:[78,267],w:[18,184],nw:[51,132]},
  exitApproaches:{n:[-.4,-1],ne:[.5,-1],e:[.8,-.6],se:[1,-.15],sw:[-.7,1]},
  // The southwest wash fans out over the sand. Keep the diagonal
  // approach test even when one of the two movement keys lands first.
  exitSpans:{sw:[[50,267],[97,267]]},
  exitPointerPolygons:{
    w:[[0,165],[29,170],[29,198],[0,202]],
    nw:[[32,120],[62,120],[69,140],[42,144]],
    sw:[[50,257],[98,257],[88,288],[27,288]],
    s:[[210,264],[246,264],[251,288],[205,288]],
  },
  forkLabel:'山间岔路',
  lockedExitLabels:{ne:'东北 · 陡坡',e:'东 · 陡坡',se:'东南 · 陡坡'},
  exitLabelAnchors:{n:[197,97],nw:[150,78],ne:[205,124],e:[316,143],se:[423,162]},
  sourceArrivals:{
    nw_ranch:{x:228,y:236,face:'up',entrance:'s',byDirection:{
      ne:{x:111,y:238,face:'up',entrance:'sw'},
    }},
    southern_foothills:{x:228,y:236,face:'up',entrance:'s'},
    ne_ranch:fromNorthRanch,
    under_windmill:{x:228,y:236,face:'up',entrance:'s',byDirection:{
      ne:{x:111,y:238,face:'up',entrance:'sw'},
      e:{x:61,y:185,face:'right',entrance:'w'},
    }},
    north_reservoir:{...fromNorthRanch,byDirection:{...fromNorthRanch.byDirection,
      e:{x:61,y:185,face:'right',entrance:'w'},
    }},
    tower_eastern_foothills:{x:130,y:177,face:'down',entrance:'n'},
    ne_of_tower:{x:61,y:185,face:'right',entrance:'w',byDirection:{
      se:{x:78,y:165,face:'down',entrance:'nw'},
    }},
    shallow_crater:{x:111,y:238,face:'up',entrance:'sw',byDirection:{
      e:{x:61,y:185,face:'right',entrance:'w'},
    }},
    east_of_tower:{x:61,y:185,face:'right',entrance:'w',byDirection:{
      ne:{x:111,y:238,face:'up',entrance:'sw'},
      se:{x:78,y:165,face:'down',entrance:'nw'},
    }},
  },
  lookouts:{
    foothills:{approach:[267,180],points:[[180,124],[207,104],[231,103],[256,85],[276,78],
      [304,78],[339,87],[328,99],[295,100],[276,117],[220,140]]},
    mountains:{approach:[149,155],points:[[112,106],[145,85],[175,83],[195,70],[245,67],[275,70],
      [298,60],[344,58],[354,51],[399,49],[427,53],[408,64],[361,66],[342,76],[291,75],[257,85],[196,95]]},
    tower:{approach:[38,158],points:[[26,104],[30,103],[32,113],[25,113]]},
  },
}};
