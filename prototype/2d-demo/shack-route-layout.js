import {fixtureFootprints} from './shack-fixture-layout.js';

// Every ladder has a reachable standing point and a separate painted target.
// This lets a player tap the rungs without walking out onto the drop.
function passage(label, points) {
  return { label, navigationHint:label, radius:19, pointerShape:{kind:'polygon',priority:3,points} };
}

// The painted rungs are wider than a single footstep. Keep F active
// between the posts even if the last step faces along the deck.
function ladder(label,points){
  return {...passage(label,points),closeReach:13};
}

// These close views use the door jamb and ladder rungs as scale references.
// Anchor scaling at the boots to keep touch targets on the same floor.
export function shackRouteCharacterScale(room,y) {
  if (!Object.hasOwn(SHACK_ROUTE_LAYOUT,room)) return 1;
  const depth=Math.max(0,Math.min(1,(y-125)/145));
  return 1.72+depth*.42;
}

// A horizontal key follows the slope of the deck. Explicit diagonals and
// pointer paths retain their own direction. The jamb and ladder end are flat.
export function platformSlope(x,dx){
  if((dx<0&&x>170&&x<=350)||(dx>0&&x>=170&&x<350))return -.17*dx;
  return 0;
}

// The two western roads diverge here. Help only on the chosen arm,
// never steer a player at the fork into a particular exit.
export function towerFootSlope(x,y,dx){
  if(x>=84)return 0;
  if(y<159)return .39*dx;
  if(y>166)return -.32*dx;
  return 0;
}

export const SHACK_ROUTE_LAYOUT = {
  shack: {
    chapter:'desert',objectId:507,image:'./assets/desert-shack-v1.webp',
    spawn:[230,236],looseAnchor:[255,221],
    obstacles:[{x:105,y:146,w:54,h:11},...fixtureFootprints],
    walkablePolygons:[[[0,222],[26,192],[69,155],[85,138],[396,136],
      [415,154],[453,190],[480,221],[480,288],[0,288]]],
    sourceArrivals:{
      islet:{x:392,y:181,face:'left',entrance:'door'},
      tower_platform:{x:94,y:182,face:'right',entrance:'w'},
    },
    exitAnchors:{w:[57,172]},
    interactionExitDirs:['w'],propOnlyExitDirs:['w'],
    passageVisuals:{w:passage('走出棚屋',[[25,97],[65,82],[65,153],[25,188]])},
    eastDoor:{at:[399,183],points:[[416,84],[455,97],[455,188],[417,156]]},
    book:{at:[326,156],sides:[[326,156],[385,156]],x:355,y:145},
  },
  tower_platform: {
    chapter:'desert',objectId:158,image:'./assets/desert-shack-platform-v1.webp',
    spawn:[249,151],looseAnchor:[255,153],
    walkablePolygons:[[[133,155],[248,132],[327,116],[357,113],[377,124],
      [414,136],[419,142],[201,181],[135,164]]],
    sourceArrivals:{
      shack:{x:347,y:137,face:'left',entrance:'e'},
      tower_landing:{x:203,y:159,face:'right',entrance:'d'},
    },
    exitAnchors:{e:[389,135],d:[170,164]},
    lowerRung:[165,235],
    interactionExitDirs:['e','d'],propOnlyExitDirs:['e','d'],
    passageVisuals:{
      e:passage('走进棚屋',[[375,36],[415,41],[415,133],[375,123]]),
      // A restore can leave the boots over the right post, facing the rail.
      d:{...ladder('下梯',[[151,157],[182,160],[178,287],[150,287]]),closeReach:16},
    },
  },
  tower_landing: {
    chapter:'desert',objectId:247,image:'./assets/desert-ladder-landing-v1.webp',
    spawn:[285,197],looseAnchor:[278,194],
    walkablePolygons:[[[132,193],[158,186],[158,179],[279,156],[357,149],[385,156],
      [450,168],[439,242],[438,288],[337,288],[205,226],[134,202]]],
    sourceArrivals:{
      tower_platform:{x:355,y:182,face:'left',entrance:'u'},
      base_of_tower:{x:198,y:200,face:'right',entrance:'d'},
    },
    exitAnchors:{u:[395,170],d:[152,197]},
    lowerRung:[150,261],
    interactionExitDirs:['u','d'],propOnlyExitDirs:['u','d'],
    passageVisuals:{
      u:ladder('上梯',[[423,0],[451,0],[412,176],[379,170]]),
      d:ladder('下梯',[[135,184],[176,193],[171,287],[130,287]]),
    },
  },
  base_of_tower: {
    chapter:'desert',objectId:146,image:'./assets/desert-ladder-foot-v6.webp',
    spawn:[238,202],looseAnchor:[240,207],
    obstacles:[{x:171,y:165,w:28,h:6}],
    walkablePolygons:[[[82,153],[106,145],[144,143],[176,151],[187,164],[227,175],
      [265,186],[309,202],[348,215],[388,228],[416,245],[462,259],[480,266],
      [480,288],[349,288],[302,263],[258,246],[225,225],[190,210],[155,198],
      [109,184],[82,172]],
      [[0,120],[18,123],[42,134],[65,143],[86,148],[108,152],[115,166],[86,169],
        [64,157],[39,149],[17,139],[0,133]],
      [[0,183],[22,178],[46,170],[65,165],[85,157],[107,156],[112,171],[87,177],
        [66,181],[48,186],[27,194],[0,200]],
      [[199,186],[232,194],[210,204],[177,213],[153,222],[150,227],[163,234],
        [171,245],[157,258],[134,268],[115,288],[61,288],[91,264],[117,251],
        [138,242],[123,232],[120,222],[133,213],[154,206],[180,198]],
      [[143,171],[151,155],[163,145],[173,132],[176,119],[188,119],[196,131],[190,147],
        [182,159],[174,169],[167,181],[150,181]],
      [[198,178],[221,166],[254,151],[289,138],[321,127],[344,118],[364,115],
        [371,123],[351,133],[322,143],[285,154],[251,171],[227,184],[212,192]],
      [[231,197],[264,194],[294,191],[323,191],[353,194],[387,193],[418,189],[448,182],[480,171],
        [480,186],[459,194],[446,198],[428,201],[420,202],[387,207],[352,208],[323,204],[295,205],[267,213],[242,217]],
      [[200,197],[226,197],[239,218],[252,236],[272,257],[299,280],[310,288],
        [133,288],[151,270],[167,249],[182,230],[194,212]]],
    sourceArrivals:{
      tower_landing:{x:152,y:178,face:'down',entrance:'u'},
      shallow_crater:{x:382,y:250,face:'left',entrance:'se'},
      sw_of_tower:{x:146,y:243,face:'up',entrance:'sw'},
      west_of_tower:{x:54,y:176,face:'right',entrance:'w'},
      nw_of_tower:{x:56,y:146,face:'right',entrance:'nw'},
      north_of_tower:{x:171,y:151,face:'down',entrance:'n'},
      ne_of_tower:{x:293,y:145,face:'left',entrance:'ne'},
      east_of_tower:{x:425,y:194,face:'left',entrance:'e'},
      south_of_tower:{x:218,y:238,face:'up',entrance:'s'},
    },
    exitAnchors:{u:[119,164],se:[438,275],w:[16,187],nw:[16,131],sw:[100,275],n:[184,126],ne:[344,126],e:[464,184],s:[218,275]},
    exitSpans:{e:[[451,188],[464,184]]},
    exitPointerPolygons:{
      sw:[[62,288],[94,261],[131,253],[138,266],[113,288]],
      nw:[[0,120],[19,123],[44,133],[49,148],[35,147],[0,134]],
    },
    // The southeast arrival is farther inside the scene than other entrances.
    // Show the way back, but keep the central crossroads and ladder clear.
    exitLabelRadii:{se:64},
    exitLabelMaxWidth:158,
    exitLabelAnchors:{nw:[51,94],w:[204,54],sw:[180,241],s:[271,145],se:[392,143]},
    exitLabelClearance:[
      {left:37,right:161,top:0,bottom:171},{left:142,right:210,top:148,bottom:188},
      {left:24,right:138,top:184,bottom:221},
      // Keep the sand below the poles free. The west journey sign can
      // otherwise turn a step onto the southwest bend into a long trip.
      {left:102,right:177,top:207,bottom:260},
      {left:194,right:286,top:177,bottom:227},{left:60,right:137,top:251,bottom:288},
    ],
    exitApproaches:{sw:[-.8,1],se:[1,.6],w:[-1,.27],nw:[-1,-.45],n:[0,-1],ne:[1,-.46],e:[1,-.25]},
    interactionExitDirs:['u'],propOnlyExitDirs:['u'],
    passageVisuals:{u:ladder('上梯',[[104,0],[133,0],[134,162],[104,166]])},
  },
};
