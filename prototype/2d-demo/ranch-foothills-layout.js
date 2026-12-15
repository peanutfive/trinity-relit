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
  exitLabels:{ne:'东北 · 陡坡',e:'东 · 陡坡',se:'东南 · 陡坡'},
  exitLabelAnchors:{n:[197,97],nw:[150,78],ne:[205,124],e:[316,143],se:[423,162]},
  sourceArrivals:{
    nw_ranch:{x:228,y:236,face:'up',entrance:'s'},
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
