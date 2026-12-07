// These exposed flats are traversable on foot. The rock and sage clusters
// interrupt the foreground, and the sky begins above the distant ground.
const plain=[[[0,93],[150,90],[315,91],[480,89],[480,288],[0,288]]];
const crossing='tower_desert_crossroads',southern='tower_southern_desert';
export const SOUTH_DESERT_LAYOUT={
  [southern]:{
    chapter:'desert',objectId:497,image:'./assets/desert-southern-track-v1.webp',
    spawn:[254,158],looseAnchor:[264,178],walkablePolygons:plain,
    blockedPolygons:[
      [[87,257],[102,250],[113,253],[118,267],[109,273],[83,271]],
      [[218,239],[236,233],[250,240],[248,251],[226,254],[213,249]],
    ],
    exitAnchors:{n:[229,105],ne:[386,110],e:[458,173],se:[444,268],
      s:[260,273],sw:[135,270],w:[18,180],nw:[44,108]},
    exitApproaches:{n:[0,-1],ne:[1,-.65],e:[1,0],se:[1,.75],s:[0,1],sw:[-.7,1],w:[-1,0],nw:[-.8,-1]},
    exitLabels:{sw:'西南 · 远沙',w:'西 · 旷野',nw:'西北 · 荒地'},unfinishedDirections:['e','s'],
    sourceArrivals:{
      sw_of_tower:{x:416,y:173,face:'left',entrance:'e'},
      west_of_tower:{x:352,y:133,face:'left',entrance:'ne'},
      tower_southwest_desert:{x:231,y:143,face:'down',entrance:'n'},
      [crossing]:{x:399,y:240,face:'left',entrance:'se',byDirection:{
        w:{x:415,y:173,face:'left',entrance:'e'},
        n:{x:261,y:235,face:'up',entrance:'s'},
      }},
    },
    lookouts:{
      'dirt road':{approach:[337,192],points:[[295,164],[324,172],[371,197],[360,202],[323,181]]},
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
    exitAnchors:{nw:[60,103],n:[220,104],w:[16,154],ne:[427,95],e:[461,159],
      se:[439,268],s:[245,275],sw:[18,234]},
    exitApproaches:{nw:[-1,-.35],n:[0,-1],w:[-1,0],ne:[1,-.35],sw:[-1,.45],se:[.6,1]},
    unfinishedDirections:['ne','e','se','s','sw'],
    sourceArrivals:{
      [southern]:{x:105,y:117,face:'right',entrance:'nw',byDirection:{
        e:{x:60,y:153,face:'right',entrance:'w'},
        s:{x:221,y:142,face:'down',entrance:'n'},
      }},
    },
    lookouts:{
      'dirt road':{approach:[143,123],points:[[100,105],[151,118],[191,132],[182,136],[139,120],[101,112]]},
      'southeast road':{approach:[319,171],points:[[281,157],[309,161],[347,175],[345,184],[302,169],[279,164]]},
      'southwest road':{approach:[130,181],points:[[96,187],[143,164],[158,166],[136,182],[96,201]]},
      tower:{approach:[371,129],points:[[423,56],[430,56],[430,68],[423,68]]},
      mountains:{approach:[276,129],points:[[248,67],[278,65],[309,64],[342,66],[358,64],[376,66],[375,74],[246,74]]},
    },
  },
};
