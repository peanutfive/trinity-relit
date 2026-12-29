// Looking north from the eastern shoulder, the road approaches the tower left of centre.
const northMouth=[154,117],southMouth=[89,273];
const southwardSlope=(southMouth[0]-northMouth[0])/(southMouth[1]-northMouth[1]);

export function highwaySlope({x,y},dy){
  if(!dy||y<109||y>288)return 0;
  // Paved edges converge below the distant tower. Outside this strip the
  // desert is open, including the routes on both sides of the highway.
  const depth=y-103;
  if(x<157-1.08*depth||x>157+.16*depth)return 0;
  if(dy>0)return dy*southwardSlope;
  // From any position across the pavement, follow its perspective up-frame.
  return -dy*(157-x)/depth;
}

export const SOUTH_HIGHWAY_LAYOUT={
  tower_south_highway:{
    chapter:'desert',objectId:382,image:'./assets/desert-south-highway-v1.webp',
    spawn:[166,180],looseAnchor:[174,194],
    actorPerspective:{backY:112,frontY:273,backScale:.39,frontScale:1},
    walkablePolygons:[[[0,109],[480,109],[480,288],[0,288]]],
    gravel:[307,200],
    blockedPolygons:[[[230,137],[236,137],[236,141],[230,141]]],
    exitPointerPolygons:{
      nw:[[39,109],[74,109],[91,130],[55,130]],
      w:[[0,153],[24,158],[24,194],[0,199]],
      sw:[[17,246],[47,246],[35,287],[0,287]],
      ne:[[338,109],[376,109],[359,132],[324,132]],
      e:[[453,163],[480,163],[480,200],[453,200]],
      se:[[382,255],[405,255],[437,288],[402,288]],
      n:[[149,109],[162,109],[173,131],[142,131]],
      s:[[54,263],[159,263],[163,288],[49,288]],
    },
    exitAnchors:{n:northMouth,ne:[350,121],e:[462,181],se:[394,261],
      s:southMouth,sw:[29,258],w:[16,176],nw:[65,122]},
    // Both shoulders converge here. Even the steepest paved approach must
    // pass the same north sensor as someone walking straight up the screen.
    exitApproaches:{n:[.35,-1],ne:[.8,-1],e:[1,0],se:[.8,1],
      s:[-.12,1],sw:[-.8,1],w:[-1,0],nw:[-.8,-1]},
    // The shoulders on either side of the cable are still walkable.
    // Keep the wide touch sign over the sky, not across the route inland.
    exitLabelAnchors:{n:[155,61],e:[416,78],nw:[95,53],w:[75,63],sw:[76,76]},
    exitLabelClearance:[
      {left:236,right:480,top:157,bottom:207},
      {left:42,right:174,top:208,bottom:288},
    ],
    sourceArrivals:{
      highway_eastern_desert:{x:423,y:181,face:'left',entrance:'e',byDirection:{
        sw:{x:320,y:148,face:'down',entrance:'ne'},
        nw:{x:364,y:234,face:'up',entrance:'se'},
      }},
      highway_western_desert:{x:56,y:176,face:'right',entrance:'w',byDirection:{
        ne:{x:56,y:232,face:'up',entrance:'sw'},
        se:{x:94,y:148,face:'down',entrance:'nw'},
      }},
      south_of_tower:{x:143,y:150,face:'down',entrance:'n'},
      tower_far_south_highway:{x:99,y:238,face:'up',entrance:'s'},
    },
    lookouts:{
      tower:{approach:[163,149],points:[[152,94],[160,94],[161,104],[151,104]]},
      lines:{approach:[253,164],faceAt:[227,130],points:[[206,118],[212,117],[236,125],[236,140],[229,140],[208,130]]},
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
    exitPointerPolygons:{
      ne:[[377,135],[420,132],[406,155],[370,155]],
      w:[[0,142],[28,147],[28,182],[0,187]],
      sw:[[75,251],[112,250],[94,288],[49,288]],
      nw:[[12,100],[50,98],[124,119],[108,134],[33,120]],
      e:[[454,152],[480,152],[480,181],[454,181]],
      se:[[439,183],[480,195],[480,227],[439,211]],
      n:[[231,104],[249,104],[260,124],[221,124]],
      s:[[178,263],[297,263],[310,288],[166,288]],
    },
    exitAnchors:{n:[240,111],ne:[395,145],e:[463,166],se:[459,203],
      s:[235,275],sw:[93,261],w:[16,164],nw:[54,116]},
    exitApproaches:{n:[0,-1],ne:[.9,-.6],e:[1,0],se:[1,.42],
      s:[0,1],sw:[-.8,1],w:[-1,0],nw:[-1,-.4]},
    exitLabelAnchors:{n:[240,56],w:[88,54],sw:[117,54]},
    sourceArrivals:{
      highway_eastern_desert:{x:361,y:166,face:'left',entrance:'ne'},
      southern_dirt_road:{x:424,y:167,face:'left',entrance:'e',byDirection:{
        nw:{x:423,y:190,face:'left',entrance:'se'},
      }},
      tower_south_highway:{x:239,y:147,face:'down',entrance:'n'},
      tower_roadside_shed:{x:236,y:237,face:'up',entrance:'s'},
      tower_crossroads_highway:{x:95,y:126,face:'right',entrance:'nw'},
      junction_western_desert:{x:58,y:164,face:'right',entrance:'w',byDirection:{
        ne:{x:124,y:239,face:'up',entrance:'sw'},
      }},
    },
    lookouts:{
      tower:{approach:[247,137],points:[[238,93],[242,93],[243,99],[237,99]]},
      mountains:{approach:[372,162],faceAt:[397,96],points:[[288,97],[314,94],[344,92],[376,89],[398,90],
        [426,92],[458,87],[479,87],[479,100],[288,100]]},
      'south road':{approach:[254,215],points:[[263,211],[280,210],[288,231],[269,233]]},
      road:{approach:[136,142],points:[[117,127],[140,131],[158,135],[155,141],[133,135],[116,132]]},
      trail:{approach:[343,183],points:[[325,167],[348,173],[359,177],[355,181],[329,174]]},
      lines:{approach:[305,148],points:[[292,127],[296,127],[297,131],[325,131],[345,127],
        [348,127],[348,136],[344,136],[344,131],[325,134],[297,134],[296,137],[292,137]]},
    },
  },
};
