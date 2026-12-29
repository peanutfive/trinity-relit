import {CROSSROADS_HIGHWAY_LAYOUT} from './crossroads-highway-layout.js';

// These exposed flats are traversable on foot. The rock and sage clusters
// interrupt the foreground, and the sky begins above the distant ground.
const plain=[[[0,93],[150,90],[315,91],[480,89],[480,288],[0,288]]];
const crossing='tower_desert_crossroads', southern='tower_southern_desert', highway='tower_southwest_road';
export const SOUTH_DESERT_LAYOUT={
  ...CROSSROADS_HIGHWAY_LAYOUT,
  [southern]:{
    chapter:'desert',objectId:497,image:'./assets/desert-southern-track-v1.webp',
    spawn:[254,158],looseAnchor:[264,178],walkablePolygons:plain,
    blockedPolygons:[
      [[87,257],[102,250],[113,253],[118,267],[109,273],[83,271]],
      [[218,239],[236,233],[250,240],[248,251],[226,254],[213,249]],
    ],
    exitPointerPolygons:{se:[[397,226],[439,219],[480,233],[480,288],[407,288],[386,261]]},
    exitSpans:{se:[[424,269],[462,255]]},
    exitLabelAnchors:{se:[391,206],s:[267,239]},
    exitAnchors:{n:[229,105],ne:[386,110],e:[458,173],se:[444,268],
      s:[260,273],sw:[135,270],w:[18,180],nw:[44,108]},
    companionTrail:{se:[[388,231],[336,191]]},
    exitApproaches:{n:[0,-1],ne:[1,-.65],e:[1,0],se:[1,.75],s:[0,1],sw:[-.7,1],w:[-1,0],nw:[-.8,-1]},
    exitLabels:{sw:'西南 · 远沙',w:'西 · 旷野',nw:'西北 · 荒地'},unfinishedDirections:['e','s'],
    sourceArrivals:{
      desert_blockhouse:{x:261,y:235,face:'up',entrance:'s',byDirection:{
        nw:{x:399,y:240,face:'left',entrance:'se'},
      }},
      crossroads_southern_desert:{x:261,y:235,face:'up',entrance:'s'},
      sw_of_tower:{x:416,y:173,face:'left',entrance:'e'},
      west_of_tower:{x:352,y:133,face:'left',entrance:'ne'},
      tower_southwest_desert:{x:231,y:143,face:'down',entrance:'n'},
      [crossing]:{x:399,y:240,face:'left',entrance:'se',byDirection:{
        w:{x:415,y:173,face:'left',entrance:'e'},
        n:{x:261,y:235,face:'up',entrance:'s'},
      }},
      [highway]:{x:399,y:240,face:'left',entrance:'se',byDirection:{
        w:{x:415,y:173,face:'left',entrance:'e'},
        n:{x:261,y:235,face:'up',entrance:'s'},
      }},
    },
    lookouts:{
      'dirt road':{approach:[337,192],closeReach:11,points:[[295,164],[324,172],[371,197],[360,202],[323,181]]},
      tower:{approach:[367,137],points:[[420,58],[427,58],[427,72],[420,72]]},
      mountains:{approach:[299,137],points:[[247,68],[324,64],[357,68],[389,65],[408,68],[408,73],[248,75]]},
    },
  },
  [crossing]:{
    chapter:'desert',objectId:544,image:'./assets/desert-crossroads-v1.webp',
    spawn:[228,151],looseAnchor:[249,167],walkablePolygons:plain,
    blockedPolygons:[
      [[180,228],[205,229],[223,240],[216,250],[183,247]],
      [[278,194],[290,189],[306,193],[313,203],[297,206],[277,201]],
      [[355,240],[373,237],[387,248],[379,262],[352,255]],
    ],
    exitPointerPolygons:{
      s:[[228,261],[267,261],[274,288],[223,288]],
      e:[[452,140],[480,137],[480,181],[452,177]],
      nw:[[25,88],[78,88],[84,108],[41,112]],
      ne:[[411,76],[455,68],[468,75],[415,96],[401,92]],
      se:[[409,249],[475,221],[480,288],[423,288]],
      sw:[[0,201],[48,189],[51,234],[0,277]],
    },
    exitSpans:{sw:[[18,217],[18,246]]},
    // On retry the traveller stands on the west edge. Keep the road just
    // inside that edge free for a tap back towards the crossing.
    exitLabelAnchors:{sw:[96,260],nw:[83,70],ne:[404,116],e:[389,29],s:[245,29],se:[378,33]},
    // The return sign is a travel button. Keep the intersection and both
    // observable stretches of asphalt available after arriving from the bend.
    exitLabelClearance:[
      {left:188,right:277,top:112,bottom:171},
      {left:275,right:351,top:153,bottom:188},{left:92,right:162,top:160,bottom:205},
    ],
    // The north exit is over bare sand beyond the intersection.
    exitLabelRadii:{n:31},
    // Keep the bird's finger-sized touch area clear of the southeast turn.
    companionApproach:{entrance:'se',offsets:[[-32,-22]]},
    companionExclusion:{left:387,right:462,top:213,bottom:273,rest:[386,207]},
    exitAnchors:{nw:[60,103],n:[220,104],w:[16,154],ne:[427,95],e:[461,159],
      se:[439,268],s:[245,275],sw:[18,234]},
    exitApproaches:{nw:[-1,-.35],n:[0,-1],w:[-1,0],ne:[1,-.35],sw:[-1,.45],se:[.6,1]},
    sourceArrivals:{
      desert_blockhouse:{x:60,y:215,face:'right',entrance:'sw'},
      junction_western_desert:{x:245,y:237,face:'up',entrance:'s'},
      highway_western_desert:{x:422,y:159,face:'left',entrance:'e'},
      [highway]:{x:382,y:111,face:'left',entrance:'ne'},
      tower_crossroads_highway:{x:418,y:229,face:'up',entrance:'se'},
      [southern]:{x:105,y:117,face:'right',entrance:'nw',byDirection:{
        e:{x:60,y:153,face:'right',entrance:'w'},
        s:{x:221,y:142,face:'down',entrance:'n'},
      }},
    },
    lookouts:{
      'dirt road':{approach:[143,123],closeReach:11,points:[[100,105],[151,118],[191,132],[182,136],[139,120],[101,112]]},
      'southeast road':{approach:[319,171],closeReach:11,points:[[281,157],[309,161],[347,175],[345,184],[302,169],[279,164]]},
      'southwest road':{approach:[130,181],closeReach:11,points:[[96,187],[143,164],[158,166],[136,182],[96,201]]},
      lines:{approach:[316,137],faceAt:[302,101],points:[[294,95],[310,95],[310,113],[294,113]]},
      tower:{approach:[371,129],points:[[423,56],[430,56],[430,68],[423,68]]},
      mountains:{approach:[276,129],points:[[248,67],[278,65],[309,64],[342,66],[358,64],[376,66],[375,74],[246,74]]},
    },
  },
  [highway]:{
    chapter:'desert',objectId:120,image:'./assets/desert-southwest-highway-v1.webp',
    spawn:[235,167],looseAnchor:[253,161],
    walkablePolygons:[[[0,83],[240,80],[388,83],[480,78],[480,288],[0,288]]],
    blockedPolygons:[
      [[359,230],[368,223],[384,225],[393,218],[414,218],[427,230],[425,242],[415,252],[386,253],[367,245]],
      [[293,259],[308,252],[319,256],[326,265],[315,271],[294,269]],
      [[409,157],[421,151],[435,150],[445,161],[432,168],[415,167]],
    ],
    exitPointerPolygons:{
      e:[[452,154],[480,151],[480,194],[452,190]],
      se:[[429,247],[469,245],[480,288],[442,288]],
      s:[[213,262],[262,262],[268,288],[206,288]],
      ne:[[414,87],[462,69],[480,72],[447,96],[418,104]],
      sw:[[0,218],[41,208],[50,256],[23,288],[0,288]],
    },
    exitLabelAnchors:{ne:[399,128],sw:[91,36],e:[391,32],se:[343,32],s:[222,35]},
    exitLabelClearance:[{left:152,right:215,top:178,bottom:212}],
    exitAnchors:{ne:[442,87],sw:[22,252],n:[225,100],nw:[54,108],w:[18,161],
      e:[461,173],se:[447,267],s:[237,275]},
    // Past the boulder the last steps can be either straight down or diagonal.
    exitApproaches:{ne:[1,-.46],sw:[-1,.42],n:[0,-1],nw:[-.75,-1],w:[-1,0],se:[.5,1]},
    sourceArrivals:{
      highway_western_desert:{x:422,y:180,face:'left',entrance:'e',byDirection:{
        n:{x:237,y:236,face:'up',entrance:'s'},
        nw:{x:434,y:234,face:'up',entrance:'se'},
      }},
      sw_of_tower:{x:399,y:104,face:'left',entrance:'ne'},
      [crossing]:{x:70,y:238,face:'right',entrance:'sw'},
      [southern]:{x:90,y:127,face:'right',entrance:'nw',byDirection:{
        e:{x:61,y:163,face:'right',entrance:'w'},
        s:{x:225,y:138,face:'down',entrance:'n'},
      }},
    },
    lookouts:{
      road:{approach:[191,183],approachSpan:[[168,196],[342,138]],closeReach:15,
        points:[[156,201],[169,189],[195,182],[211,184],[207,195],[188,203],[167,208]]},
      lines:{approach:[276,142],faceAt:[278,129],points:[[272,119],[284,119],[284,139],[272,139]]},
      tower:{approach:[391,113],points:[[427,61],[432,61],[433,74],[426,74]]},
      mountains:{approach:[303,139],points:[[338,68],[361,66],[378,67],[399,65],[418,67],[419,73],[342,74]]},
    },
  },
};
