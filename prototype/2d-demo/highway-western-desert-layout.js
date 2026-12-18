// Opposite sides of the painting stay distinct even when their routes lead
// to the same place. Each arrival stands inside the edge actually crossed.
const landings={
  n:{x:239,y:154,face:'down',entrance:'n'},
  ne:{x:348,y:153,face:'left',entrance:'ne'},
  e:{x:424,y:176,face:'left',entrance:'e'},
  se:{x:346,y:235,face:'up',entrance:'se'},
  s:{x:240,y:239,face:'up',entrance:'s'},
  sw:{x:139,y:236,face:'up',entrance:'sw'},
  w:{x:57,y:176,face:'right',entrance:'w'},
  nw:{x:114,y:152,face:'down',entrance:'nw'},
};

export const HIGHWAY_WESTERN_DESERT_LAYOUT={
  highway_western_desert:{
    chapter:'desert',objectId:510,image:'./assets/desert-highway-western-flat-v1.webp',
    spawn:[239,181],looseAnchor:[248,191],gravel:[306,211],
    walkablePolygons:[[[0,108],[480,108],[480,288],[0,288]]],
    blockedPolygons:[[[11,241],[24,229],[35,230],[48,241],[44,252],[14,251]],
      [[411,220],[422,211],[438,210],[445,220],[439,227],[418,228]]],
    exitAnchors:{n:[239,119],ne:[379,123],e:[463,176],se:[378,261],s:[240,274],
      sw:[108,263],w:[17,176],nw:[83,122]},
    sourceArrivals:{
      south_of_tower:landings.ne,
      tower_south_highway:{...landings.e,byDirection:{sw:landings.ne,nw:landings.se}},
      tower_crossroads_highway:{...landings.s,byDirection:{ne:landings.sw,e:landings.w}},
      sw_of_tower:{...landings.n,byDirection:{se:landings.nw}},
      tower_southwest_road:{...landings.w,byDirection:{se:landings.nw,s:landings.n}},
      tower_desert_crossroads:landings.w,
    },
    lookouts:{
      path:{label:'小径',approach:[207,207],closeReach:11,points:[[166,204],[195,191],[229,181],[244,182],[222,193],[196,202],[172,213]]},
      tower:{approach:[351,145],points:[[349,92],[357,92],[358,103],[348,103]]},
      mountains:{approach:[400,145],points:[[374,100],[405,97],[431,95],[463,92],[479,93],[479,105],[374,105]]},
    },
  },
};
