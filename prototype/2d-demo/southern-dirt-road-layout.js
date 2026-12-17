const northwest={x:78,y:139,face:'right',entrance:'nw'};
export const SOUTHERN_DIRT_ROAD_LAYOUT={
  southern_dirt_road:{
    chapter:'desert',objectId:577,image:'./assets/desert-southern-dirt-road-v1.webp',
    spawn:[235,198],looseAnchor:[220,208],
    walkablePolygons:[[[0,109],[480,109],[480,288],[0,288]]],
    blockedPolygons:[
      [[23,192],[31,188],[43,186],[55,191],[56,196],[49,202],[29,201]],
      [[391,223],[398,215],[407,212],[418,215],[428,221],[420,229],[398,230]],
    ],
    exitAnchors:{n:[234,119],nw:[48,121],w:[19,166],e:[459,171],ne:[391,118],
      sw:[100,263],s:[240,274],se:[381,262]},
    exitApproaches:{nw:[-1,-.51],sw:[-.8,1],s:[0,1],se:[.8,1]},
    exitLabelAnchors:{nw:[216,66],ne:[376,65],w:[96,148]},
    exitLabels:{sw:'西南 · 旷野',s:'南 · 旷野',se:'东南 · 旷野'},
    sourceArrivals:{
      tower_far_south_highway:{x:56,y:166,face:'right',entrance:'w',byDirection:{se:northwest}},
      tower_roadside_shed:{...northwest,byDirection:{e:{x:56,y:166,face:'right',entrance:'w'}}},
      highway_eastern_desert:{x:234,y:154,face:'down',entrance:'n'},
      southern_foothills:{x:359,y:147,face:'down',entrance:'ne',byDirection:{
        w:{x:421,y:171,face:'left',entrance:'e'},
      }},
    },
    lookouts:{
      road:{label:'土路',approach:[131,167],faceAt:[76,136],
        points:[[53,128],[67,128],[96,139],[119,155],[124,163],[117,169],[93,150],[68,137]]},
      tower:{approach:[57,144],points:[[22,95],[26,95],[27,103],[21,103]]},
      mountains:{approach:[408,149],points:[[313,100],[344,98],[372,94],[394,97],[420,94],
        [441,91],[451,94],[467,93],[479,94],[479,105],[313,105]]},
    },
  },
};
