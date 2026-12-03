import {coastFloors} from './pacific-coast-layout.js';
import {MODERN_SCAFFOLD_LAYOUT,MODERN_LOWER_SCAFFOLD_LAYOUT} from './chasm-scaffold-layout.js';
// Pacific visual floors are traced from the delivered paintings. The original
// room module remains authoritative for connections; extra adapted aliases are
// consolidated into one physical threshold. F is required for every level change.
export const PACIFIC_LAYOUT={
  mesa:{chapter:'pacific',objectId:76,image:'./assets/pacific-mesa-v1.png',spawn:[255,143],
    walkablePolygons:[[[114,95],[151,78],[198,72],[258,64],[300,78],[342,98],[367,125],[382,139],[368,153],[330,162],[280,167],[250,174],[206,163],[170,161],[132,145],[107,123]],[[229,165],[256,172],[245,202],[228,230],[206,258],[187,288],[167,288],[191,247],[210,208]]],
    blockedPolygons:[[[176,80],[189,73],[218,73],[237,82],[242,96],[238,103],[218,107],[201,102],[188,94]]],
    exitAnchors:{s:[223,124],n:[223,124],u:[223,124],d:[223,124],out:[240,170],in:[240,170]},exitApproaches:{s:[0,-1],n:[0,-1],u:[0,-1],d:[0,-1],out:[-.3,1],in:[-.3,1]},
    hiddenExitDirs:['n','u','d','in'],interactionExitDirs:['s','out'],
    occluders:[{depthY:108,points:[[171,66],[172,59],[185,50],[200,39],[214,33],[231,35],[247,44],[260,55],[263,61],[258,68],[237,73],[235,94],[231,102],[222,107],[210,102],[207,88],[201,75],[187,75]]}],
    passageVisuals:{s:{label:'白门',pointerShape:{kind:'polygon',points:[[214,82],[222,79],[230,83],[230,102],[214,102]]}},out:{label:'倒木桥',pointerShape:{kind:'polygon',points:[[245,155],[261,164],[245,194],[221,233],[201,251],[194,243],[212,200],[232,164]]}}}},
  scaffold:{chapter:'pacific',objectId:394,image:'./assets/pacific-scaffold-v1.png',spawn:[233,155],
    walkablePolygons:[[[87,101],[130,91],[191,91],[214,81],[270,81],[290,85],[329,96],[390,113],[422,119],[432,133],[428,166],[393,195],[289,200],[275,216],[276,288],[203,288],[203,216],[183,199],[102,198],[59,185],[46,159],[49,139],[67,130]],[[14,122],[68,119],[87,140],[68,160],[14,144]],[[400,119],[480,120],[480,144],[434,160]],[[214,70],[270,70],[270,95],[214,95]]],
    blockedPolygons:[[[267,107],[332,107],[348,147],[349,166],[270,166]]],
    exitAnchors:{u:[163,112],d:[310,181],n:[242,81],s:[242,264],w:[35,133],e:[445,133]},exitApproaches:{u:[0,-1],d:[0,-1],n:[0,-1],s:[0,1],w:[-1,0],e:[1,0]},interactionExitDirs:['u','d','n','s','w','e'],
    passageVisuals:{u:{label:'储罐白门',pointerShape:{kind:'polygon',points:[[148,49],[175,45],[175,87],[150,93]]}},d:{label:'下行楼梯',pointerShape:{kind:'polygon',points:[[273,129],[329,129],[342,161],[281,161]]}},n:{label:'北侧通道',pointerShape:{kind:'polygon',points:[[215,9],[275,9],[272,77],[216,77]]}},s:{label:'南侧通道',pointerShape:{kind:'polygon',points:[[207,216],[274,216],[274,267],[207,267]]}},w:{label:'西侧通道',pointerShape:{kind:'polygon',points:[[0,43],[45,45],[45,119],[0,135]]}},e:{label:'东侧通道',pointerShape:{kind:'polygon',points:[[435,43],[480,43],[480,135],[435,119]]}}}},
  bottom_scaffold:{chapter:'pacific',objectId:344,image:'./assets/pacific-bottom-scaffold-v1.png',spawn:[260,179],
    walkablePolygons:[[[31,90],[76,92],[109,100],[181,112],[216,118],[263,118],[297,114],[325,107],[364,111],[399,136],[423,156],[409,215],[367,248],[350,288],[95,288],[93,242],[74,220],[61,194],[61,170],[44,153]],[[14,80],[72,80],[78,105],[34,111]],[[327,100],[364,100],[364,125],[327,125]]],
    exitAnchors:{u:[244,135],nw:[48,89],s:[340,131],out:[340,131]},exitApproaches:{u:[0,-1],nw:[-.6,-1],s:[0,-1],out:[0,-1]},hiddenExitDirs:['out'],interactionExitDirs:['u','nw','s'],
    passageVisuals:{u:{label:'上行楼梯',pointerShape:{kind:'polygon',points:[[203,8],[245,8],[266,107],[225,116]]}},nw:{label:'西北通道',pointerShape:{kind:'polygon',points:[[17,38],[72,36],[72,95],[17,95]]}},s:{label:'滑门',pointerShape:{kind:'polygon',points:[[321,33],[367,35],[366,111],[322,107]]}}}},
  north_beach:{chapter:'pacific',objectId:224,image:'./assets/pacific-north-beach-v1.png',spawn:[248,170],
    walkablePolygons:[[[0,135],[42,134],[91,139],[143,135],[174,143],[210,140],[253,133],[299,132],[339,127],[388,128],[432,122],[480,114],[480,155],[445,156],[414,167],[382,175],[355,184],[328,187],[310,202],[299,230],[301,260],[321,275],[350,288],[92,288],[74,271],[59,250],[54,232],[36,214],[0,214]],[[301,264],[347,264],[350,288],[301,288]]],
    blockedPolygons:[[[66,189],[96,184],[128,192],[145,213],[153,235],[133,249],[100,245],[74,226]],[[253,197],[275,191],[294,203],[291,224],[270,240],[250,227]]],
    exitAnchors:{w:[16,148],e:[464,143],s:[325,280]},exitApproaches:{w:[-1,0],e:[1,-.2],s:[0,-1]},interactionExitDirs:['s'],
    passageVisuals:{s:{label:'北侧厂棚入口',pointerShape:{kind:'polygon',points:[[303,226],[345,225],[347,268],[305,269]]}}}},
  west_beach:{chapter:'pacific',objectId:231,image:'./assets/pacific-west-beach-v1.png',spawn:[293,181],
    walkablePolygons:[[[211,0],[245,0],[245,35],[250,73],[271,95],[300,123],[347,142],[398,141],[447,123],[480,95],[480,288],[455,288],[451,253],[427,226],[392,211],[338,200],[296,191],[267,177],[247,167],[225,175],[213,161],[187,153],[170,133],[169,117],[187,101],[185,87],[162,80],[170,60],[190,51],[191,35],[202,24]]],
    blockedPolygons:[[[264,206],[285,199],[309,209],[335,215],[352,222],[378,229],[400,242],[420,247],[440,262],[451,288],[290,288],[280,257],[254,239]]],
    exitAnchors:{n:[224,16],e:[464,144],se:[466,275]},exitApproaches:{n:[0,-1],e:[1,-.5],se:[.4,1]},interactionExitDirs:['e'],
    passageVisuals:{e:{label:'西侧厂棚通道',pointerShape:{kind:'polygon',points:[[438,66],[451,63],[451,94],[439,106]]}}}},
  east_beach:{chapter:'pacific',objectId:215,image:'./assets/pacific-east-beach-v1.png',spawn:[271,181],
    walkablePolygons:[[[238,0],[271,0],[271,24],[286,44],[287,59],[307,71],[309,82],[292,101],[294,109],[304,117],[307,130],[303,142],[310,160],[323,178],[349,194],[350,204],[327,209],[308,210],[290,219],[284,244],[286,264],[286,288],[174,288],[163,275],[145,266],[136,250],[124,244],[144,224],[157,209],[173,198],[185,178],[194,165],[165,158],[135,153],[114,146],[85,146],[62,132],[41,128],[16,116],[0,105],[0,89],[48,91],[75,105],[117,119],[155,126],[184,115],[212,113],[230,102],[228,88],[235,70],[224,56],[232,37]]],
    exitAnchors:{n:[252,16],s:[239,275],w:[45,121]},exitApproaches:{n:[0,-1],s:[0,1],w:[-1,-.5]},interactionExitDirs:['w'],
    passageVisuals:{w:{label:'东侧厂棚通道',pointerShape:{kind:'polygon',points:[[0,85],[49,94],[75,108],[52,127],[10,112]]}}}},
  south_beach:{chapter:'pacific',objectId:476,image:'./assets/pacific-south-beach-v1.png',spawn:[252,164],
    walkablePolygons:[[[0,150],[36,144],[72,136],[103,118],[146,103],[173,85],[225,83],[255,103],[279,115],[325,126],[356,126],[387,143],[416,147],[438,162],[463,173],[480,180],[480,210],[458,213],[433,207],[398,203],[362,199],[317,194],[273,190],[242,190],[207,185],[170,179],[136,179],[98,176],[70,173],[35,177],[0,177]],[[171,85],[226,85],[226,0],[175,0]]],
    exitAnchors:{n:[197,94],in:[328,131],w:[16,163],e:[464,193]},exitApproaches:{n:[0,-1],in:[0,-1],w:[-1,0],e:[1,.3]},interactionExitDirs:['n','in'],
    passageVisuals:{n:{label:'上层坡道',pointerShape:{kind:'polygon',points:[[183,7],[214,7],[224,78],[171,78]]}},in:{label:'底层滑门',pointerShape:{kind:'polygon',points:[[310,52],[346,53],[345,115],[311,109]]}}}},
};
for(const scene of Object.values(PACIFIC_LAYOUT))Object.assign(scene,{footprint:{rx:6,ry:3},pathResolution:.25,blockedPolygons:scene.blockedPolygons||[],obstacles:scene.obstacles||[],occluders:scene.occluders||[]});

export const projectedScaffoldLayouts={scaffold:MODERN_SCAFFOLD_LAYOUT,...coastFloors(PACIFIC_LAYOUT,MODERN_LOWER_SCAFFOLD_LAYOUT)};
export function pacificFloor(room,state){
  return state.hasFlag?.('mesa_scaffold_crossed') && projectedScaffoldLayouts[room] || PACIFIC_LAYOUT[room];
}
