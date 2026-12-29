import { across, along } from './desert-trails-layout.js';
import {northRanchScrub} from './ranch-foothills-layout.js';

// Coordinates follow the two banks of the dirt paths in each 480 × 288 plate.
// Matching stairs share a single F hotspot per scene; water and ladder stops
// can be approached on foot without introducing chapter commands.
export const RANCH_RESERVOIR_LAYOUT = {
  north_reservoir: {
    objectId:292, spawn:[211,102], looseAnchor:[214,98],
    // The companion can continue above the dialogue along the southwest bend.
    companionExclusion:northRanchScrub.companionExclusion,
    companionApproach:{entrance:'sw',offsets:[[23,-45],[29,-54]]},
    walkablePolygons: [
      across([[0,78,99],[43,82,102],[80,83,103],[121,86,110],[150,88,114],
        [183,91,113],[213,92,116],[252,94,115],[292,94,116],[325,94,118],
        [349,96,122],[375,102,137],[392,117,151]]),
      along([[99,118,159],[111,110,150],[125,94,130],[141,77,110],[160,64,96],
        [179,55,83],[201,45,72],[226,32,61],[246,23,51],[270,10,41],[288,4,34]]),
      along([[111,350,380],[126,361,399],[142,380,414],[161,393,427],
        [185,407,441],[207,419,454],[231,429,466],[253,439,478],[275,449,488],[288,455,492]]),
      ...northRanchScrub.paths,
      across([[340,99,118],[361,96,120],[387,88,110],[411,78,103],[432,74,95],
        [450,70,92],[480,69,91]]),
    ],
    exitPointerPolygons:{
      sw:[[10,269],[41,269],[34,288],[4,288]],
      se:[[445,267],[480,267],[480,288],[455,288]],
      w:[[0,78],[24,80],[24,101],[0,99]],
    },
    exitAnchors:{w:[16,89],sw:[23,275],se:[464,275],e:[465,80],...northRanchScrub.anchors},
    exitApproaches:{w:[-1,0],sw:[-0.6,1],se:[0.6,1],e:[1,-.1],...northRanchScrub.approaches},
    exitLabelAnchors:{...northRanchScrub.labels,e:[427,48]},
    sourceArrivals:{
      ne_ranch:{x:59,y:92,face:'right',entrance:'w'},
      front_yard:{x:45,y:229,face:'up',entrance:'sw'},
      under_windmill:{x:448,y:231,face:'up',entrance:'se'},
      ranch_foothills:{x:242,y:100,face:'down',entrance:'n',byDirection:{
        sw:{x:345,y:108,face:'left',entrance:'ne'},
        se:{x:93,y:71,face:'right',entrance:'nw'},
        w:{x:422,y:84,face:'left',entrance:'e'},
      }},
    },
    hiddenExitDirs:['s'],
    blockedPolygons:[
      [[43,288],[114,161],[159,128],[345,128],[385,163],[452,288]],
    ],
  },
  south_reservoir: {
    objectId:559, spawn:[213,157], looseAnchor:[157,160],
    // The distant windmill overlaps the near path in this perspective.
    companionExclusion:{left:384,right:433,top:66,bottom:138,rest:[440,37]},
    walkablePolygons:[
      across([[0,153,182],[50,155,180],[91,152,181],[125,152,180],[167,154,177],
        [199,149,174],[222,145,172],[251,144,169],[277,142,164],[307,134,157],
        [334,122,148],[356,112,141],[377,102,128],[397,88,113]]),
      along([[0,7,34],[29,22,44],[54,32,59],[78,44,69],[102,58,82],[119,72,96],
        [138,86,108],[153,95,128],[169,107,147]]),
      along([[0,450,478],[21,438,468],[49,421,451],[74,407,434],[95,385,417],
        [113,365,399],[126,338,379],[141,310,358]]),
      [[213,154],[214,132],[217,123],[252,123],[256,149],[257,160]],
      across([[330,118,152],[350,125,158],[375,134,161],[410,137,162],[480,138,164]]),
      along([[142,280,313],[157,277,317],[179,291,333],[204,315,353],[227,335,374],[254,353,394],[266,362,401]]),
      along([[153,204,246],[174,211,245],[189,214,249],[216,223,262],[245,239,274],[282,252,287]]),
      along([[160,139,177],[182,135,166],[193,127,163],[217,111,149],[240,90,129],[270,74,109]]),
    ],
    exitPointerPolygons:{
      nw:[[7,0],[34,0],[43,27],[21,27]],
      ne:[[450,0],[478,0],[467,24],[436,24]],
      w:[[0,153],[22,154],[22,181],[0,182]],
    },
    // Water, the rim and the windmill are all tappable, as is the shore.
    // Use the clear ground beside the three southern trails for a narrow sign.
    exitLabelMaxWidth:70,
    exitLabelClearance:[
      {left:0,right:480,top:0,bottom:184},
      {left:76,right:165,top:184,bottom:206},
      {left:76,right:150,top:206,bottom:275},
      {left:210,right:292,top:184,bottom:206},
      {left:220,right:292,top:206,bottom:285},
      {left:293,right:358,top:184,bottom:220},
      {left:330,right:404,top:220,bottom:270},
    ],
    exitAnchors:{w:[16,167],nw:[29,20],ne:[455,18],u:[235,132],n:[235,132],
      e:[462,152],se:[372,254],s:[267,273],sw:[96,257]},
    exitApproaches:{w:[-1,0],nw:[-0.6,-1],ne:[0.6,-1],e:[1,0],se:[.6,1],s:[.35,1],sw:[-.7,1]},
    sourceArrivals:{
      se_ranch:{x:58,y:168,face:'right',entrance:'w'},
      front_yard:{x:55,y:77,face:'down',entrance:'nw'},
      under_windmill:{x:428,y:62,face:'down',entrance:'ne'},
      edge_reservoir:{x:236,y:166,face:'down',entrance:'u'},
      southern_foothills:{x:248,y:226,face:'up',entrance:'s',byDirection:{
        nw:{x:343,y:215,face:'up',entrance:'se'},
        ne:{x:126,y:218,face:'right',entrance:'sw'},
      }},
    },
    hiddenExitDirs:['n'], interactionExitDirs:['u'],
    passageVisuals:{u:{label:'上台阶',radius:26,pointerShape:{
      kind:'polygon',points:[[217,103],[252,103],[256,136],[213,136]],priority:3,
    }}},
    blockedPolygons:[
      [[79,0],[410,0],[383,57],[330,96],[256,106],[254,119],[217,119],[215,108],
        [144,106],[100,62]],
    ],
  },
  under_windmill: {
    objectId:300, spawn:[223,151], looseAnchor:[220,165],
    walkablePolygons:[
      across([[0,-9,4],[25,1,20],[45,13,30],[69,23,40],[97,32,56],[121,39,65],
        [145,49,76],[165,59,85],[187,72,98],[205,85,113],[217,98,127]]),
      along([[91,180,206],[104,188,219],[121,198,235],[139,201,248],[157,199,252],
        [174,194,253],[189,182,238],[206,163,213],[222,133,188],[241,98,152],
        [259,70,121],[275,49,94],[288,31,80]]),
      [[210,137],[238,132],[254,139],[273,148],[297,148],[307,172],
        [282,186],[255,191],[220,190]],
      // The northern shoulder skirts the left support. The right-hand paths
      // round the front of both feet before branching into open scrub.
      along([[24,219,253],[34,215,251],[62,207,243],[88,200,237],[117,193,231],[142,193,233]]),
      across([[232,168,195],[263,165,194],[300,168,199],[324,154,191],[344,147,182],[366,155,182],
        [393,159,181],[420,158,184],[480,160,187]]),
      along([[28,402,441],[41,398,435],[72,379,414],[99,357,395],[125,336,371],[146,325,356],[169,319,351]]),
      along([[186,177,212],[202,177,216],[221,210,249],[242,231,270],[274,248,286],[288,254,292]]),
      across([[255,167,193],[283,173,204],[307,176,209],[342,197,231],[380,210,242],[415,239,268],[433,248,276]]),
    ],
    exitPointerPolygons:{
      nw:[[0,0],[16,0],[59,19],[43,30],[0,4]],
      sw:[[60,268],[104,268],[80,288],[31,288]],
    },
    exitAnchors:{nw:[36,18],sw:[69,275],u:[269,164],n:[232,34],ne:[415,41],
      e:[462,173],s:[267,274],se:[415,253]},
    exitApproaches:{nw:[-1,-0.6],sw:[-1,0.6],n:[.25,-1],ne:[.65,-1],e:[1,0],s:[.4,1],se:[1,.7]},
    sourceArrivals:{
      north_reservoir:{x:104,y:49,face:'right',entrance:'nw'},
      south_reservoir:{x:110,y:247,face:'right',entrance:'sw'},
      windmill:{x:253,y:180,face:'left',entrance:'u'},
      ranch_foothills:{x:219,y:77,face:'down',entrance:'n',byDirection:{
        sw:{x:385,y:85,face:'down',entrance:'ne'},
        w:{x:420,y:171,face:'left',entrance:'e'},
      }},
      southern_foothills:{x:248,y:237,face:'up',entrance:'s',byDirection:{
        nw:{x:372,y:221,face:'left',entrance:'se'},
      }},
    },
    hiddenExitDirs:['w'], omitSelfExitDirs:['u'], interactionExitDirs:['u'],
    passageVisuals:{u:{label:'上木梯',navigationHint:'攀梯',radius:26,pointerShape:{
      kind:'polygon',points:[[268,73],[284,72],[276,164],[260,165]],priority:3,
    }}},
    blockedPolygons:[
      [[0,1],[33,26],[78,46],[151,74],[173,140],[154,192],[91,232],[0,288]],
      [[243,153],[250,152],[251,162],[244,164]],[[303,155],[311,152],[317,165],[311,170]],
      [[255,132],[278,132],[296,138],[300,148],[292,150],[257,143]],
    ],
    occluders:[
      {depthY:162,points:[[264,71],[269,71],[251,157],[247,163],[242,162]]},
      {depthY:167,points:[[292,71],[298,69],[318,164],[315,168],[310,167]]},
      {depthY:148,points:[[250,119],[305,125],[306,129],[250,123]]},
    ],
  },
  edge_reservoir: {
    objectId:336, spawn:[234,163], looseAnchor:[233,159],
    walkablePolygons:[
      [[98,125],[143,126],[207,126],[260,125],[307,124],[362,123],[357,142],[337,158],
        [313,172],[278,183],[254,204],[250,212],[215,212],[204,202],[190,191],[157,181],
        [131,170],[112,154],[101,143]],
    ],
    exitAnchors:{d:[234,205],s:[234,205],n:[236,134]},
    sourceArrivals:{south_reservoir:{x:252,y:182,face:'up',entrance:'d'},reservoir:{x:237,y:158,face:'down',entrance:'n'}},
    hiddenExitDirs:['s','in','ne','e','se','sw','w','nw'], interactionExitDirs:['d','n'],
    passageVisuals:{n:{label:'入水',navigationHint:'入水',radius:21,pointerShape:{
      kind:'polygon',points:[[208,118],[260,118],[260,135],[208,135]],priority:2,
    }},d:{label:'下台阶',radius:26,pointerShape:{
      kind:'polygon',points:[[211,202],[256,202],[263,255],[205,255]],priority:3,
    }}},
    blockedPolygons:[
      [[0,0],[480,0],[480,114],[367,112],[356,121],[273,123],[201,124],[103,121],[92,114],[0,114]],
    ],
  },
};

for (const [id, scene] of Object.entries(RANCH_RESERVOIR_LAYOUT)) {
  Object.assign(scene, {
    chapter:'ranch', image:`./assets/ranch-reservoir-${id}-v1.png`,
    footprint:{rx:6,ry:3}, pathResolution:0.25, obstacles:[], occluders:scene.occluders || [],
  });
}
