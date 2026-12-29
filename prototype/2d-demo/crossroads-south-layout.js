export const CROSSROADS_SOUTH_LAYOUT={
  crossroads_southern_desert:{
    chapter:'desert',objectId:529,image:'./assets/desert-crossroads-south-v1.webp',
    spawn:[237,185],looseAnchor:[244,194],
    walkablePolygons:[[[0,110],[480,110],[480,288],[0,288]]],
    blockedPolygons:[
      [[4,128],[14,124],[23,127],[27,130],[32,128],[49,127],[58,134],
        [55,139],[33,141],[23,137],[8,135]],
      [[349,246],[367,239],[382,238],[394,234],[409,232],[420,235],[433,228],
        [453,225],[468,229],[479,240],[480,257],[466,263],[457,258],[450,255],
        [437,263],[424,266],[409,260],[395,264],[379,262],[366,254],[351,254]],
    ],
    // The tower and ridge end at y=108. The narrow strip of sand beneath
    // them is still wide enough to inspect the skyline independently.
    exitPointerPolygons:{
      n:[[209,110],[255,110],[250,132],[213,132]],
      ne:[[365,110],[403,110],[388,132],[354,132]],
      e:[[451,150],[480,146],[480,199],[451,194]],
      se:[[311,254],[343,250],[351,288],[325,288]],
      s:[[212,259],[256,259],[261,288],[209,288]],
      sw:[[56,256],[91,256],[74,288],[35,288]],
      w:[[0,152],[27,158],[27,193],[0,201]],
      nw:[[56,110],[93,110],[107,132],[66,131]],
    },
    exitAnchors:{n:[231,118],ne:[378,119],e:[463,173],se:[330,263],
      s:[235,274],sw:[74,273],w:[16,175],nw:[79,118]},
    exitApproaches:{n:[0,-1],ne:[.8,-1],e:[1,0],se:[.85,1],s:[0,1],
      sw:[-.85,.65],w:[-1,0],nw:[-.8,-.7]},
    exitLabels:{se:'东南 · 荒漠',s:'南 · 荒漠',sw:'西南 · 荒漠',
      w:'西 · 荒漠',nw:'西北 · 荒漠'},
    exitLabelAnchors:{n:[232,46],ne:[370,48],e:[391,47],se:[319,45],s:[235,45],
      sw:[101,45],w:[83,45],nw:[105,45]},
    sourceArrivals:{
      desert_blockhouse:{x:231,y:155,face:'down',entrance:'n',byDirection:{
        w:{x:423,y:173,face:'left',entrance:'e'},
      }},
      junction_western_desert:{x:423,y:173,face:'left',entrance:'e'},
      tower_southern_desert:{x:231,y:155,face:'down',entrance:'n'},
    },
    lookouts:{
      tower:{approach:[143,147],points:[[136,97],[140,97],[141,108],[135,108]]},
      mountains:{approach:[389,145],points:[[268,105],[293,102],[316,101],[336,102],
        [354,99],[370,98],[391,96],[407,95],[417,92],[431,93],[443,91],[455,92],[479,96],[479,108],[268,108]]},
    },
  },
};
