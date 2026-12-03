import {CHASM_SCAFFOLD_DOOR_ART} from './chasm-mesa-art.js';

// Apply these two painted floors only to the journey that begins at the mesa.
// The original Pacific demo uses different backgrounds and thresholds.
export const MODERN_SCAFFOLD_LAYOUT={
  image:'./assets/chasm-scaffold-room-v2.webp',spawn:[233,155],
  footprint:{rx:6,ry:3},pathResolution:.25,
  walkablePolygons:[[
    [5,191],[37,154],[75,112],[95,94],[147,91],[178,87],
    [304,85],[387,85],[409,109],[444,149],[475,190],[475,215],[5,215],
  ]],
  blockedPolygons:[[[267,105],[337,105],[351,157],[351,167],[268,167]]],
  obstacles:[],occluders:[],
  exitAnchors:{in:[163,111],d:[310,181]},
  exitApproaches:{in:[0,-1],d:[0,-1]},interactionExitDirs:['d','in'],
  sourceArrivals:{
    wabe_mesa:{x:165,y:119,face:'down',entrance:'in'},
    bottom_scaffold:{x:310,y:185,face:'down',entrance:'d'},
  },
  passageVisuals:{
    in:{label:'白门',command:'enter white door',pointerShape:{kind:'polygon',points:[[148,49],[175,45],[175,87],[150,94]]}},
    d:{label:'下行楼梯',pointerShape:{kind:'polygon',points:[[271,109],[336,109],[350,165],[271,165]]}},
  },
  preloadArt:Object.values(CHASM_SCAFFOLD_DOOR_ART),
};

export const MODERN_LOWER_SCAFFOLD_LAYOUT={
  image:'./assets/chasm-scaffold-lower-v2.webp',spawn:[248,139],
  footprint:{rx:6,ry:3},pathResolution:.25,
  walkablePolygons:[[
    [11,115],[79,98],[137,85],[189,101],[211,109],[219,120],[269,118],
    [275,100],[309,108],[363,120],[415,133],[451,145],[470,150],
    [470,207],[427,231],[419,246],[417,285],[63,285],[62,244],[54,230],[10,209],
  ]],
  blockedPolygons:[],obstacles:[],occluders:[],
  exitAnchors:{u:[244,135]},exitApproaches:{u:[0,-1]},interactionExitDirs:['u'],
  sourceArrivals:{scaffold:{x:244,y:143,face:'down',entrance:'u'}},
  passageVisuals:{
    u:{label:'上行楼梯',pointerShape:{kind:'polygon',points:[[199,2],[249,2],[271,114],[222,119]]}},
  },
};
