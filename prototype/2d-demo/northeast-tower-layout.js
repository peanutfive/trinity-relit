// Facing south, the southwest tower is on the right horizon.
export const NORTHEAST_TOWER_LAYOUT={
  ne_of_tower:{
    chapter:'desert',objectId:381,image:'./assets/desert-tower-northeast-v1.webp',northAtBottom:true,
    spawn:[247,207],looseAnchor:[249,219],
    walkablePolygons:[[[0,153],[139,149],[308,148],[480,150],[480,288],[0,288]]],
    blockedPolygons:[[[0,222],[23,221],[46,233],[49,250],[64,256],[69,274],[48,284],[0,285]],
      [[371,266],[387,246],[410,238],[438,237],[454,220],[480,215],[480,288],[380,288]]],
    exitAnchors:{n:[230,275],ne:[108,271],e:[16,202],se:[77,160],s:[231,158],
      sw:[368,159],w:[461,197],nw:[347,272]},
    exitApproaches:{n:[0,1],ne:[-.7,1],e:[-1,0],se:[-.8,-1],s:[0,-1],
      sw:[.75,-1],w:[1,0],nw:[.8,1]},
    exitLabelAnchors:{sw:[369,59]},unfinishedDirections:['se','e'],
    sourceArrivals:{
      base_of_tower:{x:338,y:183,face:'down',entrance:'sw'},
      north_of_tower:{x:415,y:198,face:'left',entrance:'w'},
      east_of_tower:{x:231,y:191,face:'down',entrance:'s'},
      tower_eastern_desert:{x:322,y:238,face:'up',entrance:'nw'},
      tower_eastern_foothills:{x:227,y:234,face:'up',entrance:'n',
        byDirection:{sw:{x:137,y:237,face:'up',entrance:'ne'}}},
    },
    lookouts:{
      tower:{approach:[335,201],points:[[362,74],[377,74],[377,109],[384,144],[355,144],[363,108]]},
      mountains:{approach:[114,181],points:[[0,128],[22,124],[42,126],[66,128],[93,131],[123,135],[152,136],[160,144],[0,145]]},
    },
  },
};
