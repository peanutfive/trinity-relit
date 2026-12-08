// Looking north from the eastern shoulder, the road approaches the tower left of centre.
export const SOUTH_HIGHWAY_LAYOUT={
  tower_south_highway:{
    chapter:'desert',objectId:382,image:'./assets/desert-south-highway-v1.webp',
    spawn:[166,180],looseAnchor:[174,194],
    walkablePolygons:[[[0,109],[480,109],[480,288],[0,288]]],
    exitAnchors:{n:[154,117],ne:[350,121],e:[462,181],se:[394,261],
      s:[89,273],sw:[29,258],w:[16,176],nw:[65,122]},
    exitApproaches:{n:[0,-1],ne:[.8,-1],e:[1,0],se:[.8,1],
      s:[-.12,1],sw:[-.8,1],w:[-1,0],nw:[-.8,-1]},
    exitLabelAnchors:{n:[155,61]},unfinishedDirections:['ne','e','se','sw','w','nw'],
    sourceArrivals:{
      south_of_tower:{x:143,y:150,face:'down',entrance:'n'},
      tower_far_south_highway:{x:99,y:238,face:'up',entrance:'s'},
    },
    lookouts:{
      tower:{approach:[163,149],points:[[152,94],[160,94],[161,104],[151,104]]},
      mountains:{approach:[385,152],points:[[341,99],[370,92],[392,96],[444,92],[479,92],[479,105],[341,105]]},
      road:{approach:[146,230],points:[[136,216],[163,218],[166,242],[137,242]]},
    },
  },
  tower_far_south_highway:{
    chapter:'desert',objectId:226,image:'./assets/desert-far-south-highway-v1.webp',
    spawn:[237,169],looseAnchor:[248,176],
    // Follow the near side of the low cable. Both paved arms and the dirt trail
    // run clear of it; the northern arm narrows as it recedes into the distance.
    walkablePolygons:[[[0,102],[45,104],[87,112],[124,116],[161,122],[198,127],
      [211,118],[230,103],[249,103],[263,117],[276,126],[297,134],
      [346,136],[393,133],[433,131],[480,130],[480,288],[0,288]]],
    blockedPolygons:[
      [[72,206],[77,202],[92,202],[106,207],[102,214],[82,216],[71,213]],
      [[407,269],[416,263],[430,263],[438,273],[433,283],[414,284],[405,279]],
    ],
    exitAnchors:{n:[240,111],ne:[395,145],e:[463,166],se:[459,203],
      s:[235,275],sw:[93,261],w:[16,164],nw:[54,116]},
    exitApproaches:{n:[0,-1],ne:[.9,-.6],e:[1,0],se:[1,.42],
      s:[0,1],sw:[-.8,1],w:[-1,0],nw:[-1,-.4]},
    exitLabelAnchors:{n:[240,56]},unfinishedDirections:['ne','e','se','sw','w'],
    sourceArrivals:{
      tower_south_highway:{x:239,y:147,face:'down',entrance:'n'},
      tower_roadside_shed:{x:236,y:237,face:'up',entrance:'s'},
      tower_crossroads_highway:{x:95,y:126,face:'right',entrance:'nw'},
    },
    lookouts:{
      tower:{approach:[247,137],points:[[238,93],[242,93],[243,99],[237,99]]},
      mountains:{approach:[390,153],points:[[288,97],[314,94],[344,92],[376,89],[398,90],
        [426,92],[458,87],[479,87],[479,100],[288,100]]},
      'south road':{approach:[254,215],points:[[263,211],[280,210],[288,231],[269,233]]},
      road:{approach:[136,142],points:[[117,127],[140,131],[158,135],[155,141],[133,135],[116,132]]},
      trail:{approach:[343,183],points:[[325,167],[348,173],[359,177],[355,181],[329,174]]},
      lines:{approach:[305,148],points:[[292,127],[296,127],[297,131],[325,131],[345,127],
        [348,127],[348,136],[344,136],[344,131],[325,134],[297,134],[296,137],[292,137]]},
    },
  },
};
