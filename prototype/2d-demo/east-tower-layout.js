// Facing north, with the distant tower on the western horizon and mountains to the east.
export const EAST_TOWER_LAYOUT={
  east_of_tower:{
    chapter:'desert',objectId:290,image:'./assets/desert-east-of-tower-v1.webp',
    spawn:[240,183],looseAnchor:[245,195],
    walkablePolygons:[[[0,117],[480,117],[480,288],[0,288]]],
    blockedPolygons:[[[387,288],[390,278],[412,270],[433,263],[454,252],[480,244],[480,288]]],
    exitAnchors:{w:[17,174],nw:[77,130],n:[240,128],ne:[406,131],
      e:[461,176],se:[385,253],s:[236,273],sw:[79,257]},
    exitApproaches:{w:[-1,0],nw:[-.8,-1],n:[0,-1],ne:[.8,-1],e:[1,0],
      se:[.8,1],s:[0,1],sw:[-.8,1]},
    exitLabelAnchors:{nw:[103,70]},unfinishedDirections:['ne','e','se'],
    sourceArrivals:{
      base_of_tower:{x:58,y:175,face:'right',entrance:'w'},
      north_of_tower:{x:103,y:153,face:'right',entrance:'nw'},
      ne_of_tower:{x:239,y:159,face:'down',entrance:'n'},
      shallow_crater:{x:237,y:235,face:'up',entrance:'s'},
      south_of_tower:{x:108,y:234,face:'up',entrance:'sw'},
    },
    lookouts:{
      tower:{approach:[105,167],points:[[69,107],[74,107],[75,114],[68,114]]},
      mountains:{approach:[390,163],points:[[255,112],[286,109],[321,108],[345,106],[369,105],
        [392,103],[425,101],[448,97],[461,98],[479,96],[479,114],[255,114]]},
    },
  },
};
