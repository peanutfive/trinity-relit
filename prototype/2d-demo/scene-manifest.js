import {reflectedLayout} from './wabe-reflection.js';
import {shoreLight} from './river-sun.js';
import {closedSoutheastLayout} from './southeast-gate.js';
import {blockhouseLayout} from './blockhouse-layout.js';
import {GARLIC_ART,REFUSE_ART} from './cottage-cauldron-layout.js';
import {cottageWallMap} from './cottage-wall-map-art.js';
import {TOME_ART} from './cottage-tome-layout.js';
import {cottagePanels,doorImage,paintedCottageDirection} from './cottage-door-layout.js';
import {BOG_LOG_INTERIOR,initializeBogLog} from './bog-log-story.js';
import { RANCH_KITCHEN_LAYOUT } from './ranch-kitchen-layout.js';
import { RANCH_CLOSET_LAYOUT } from './ranch-closet-layout.js';
import { RANCH_HOUSE_ACCESS_LAYOUT } from './ranch-house-access-layout.js';
import { RANCH_EAST_YARDS_LAYOUT } from './ranch-east-yards-layout.js';
import { RANCH_DECK_LAYOUT } from './ranch-deck-layout.js';
import { RANCH_WATER_LAYOUT } from './ranch-water-layout.js';
import { RANCH_WINDMILL_LANDING_LAYOUT } from './ranch-windmill-landing-layout.js';
import {ROOMS as ORBIT_ROOMS} from './orbit-story.js';
import {ARBOR_ROUTE_LAYOUT} from './arbor-route-layout.js';
import {ORBIT_ROUTE_LAYOUT} from './orbit-route-layout.js';
import {WABE_COMPLETION_LAYOUT} from './wabe-completion-layout.js';
import {WABE_MESA_LAYOUT} from './chasm-mesa-layout.js';
import {CHASM_MESA_ART} from './chasm-mesa-art.js';
import {mesaDoorView} from './chasm-bridge.js';
import {PACIFIC_LAYOUT,projectedScaffoldLayouts} from './pacific-layout.js';
import {TUNDRA_LAYOUT} from './tundra-layout.js';
import {ISLET_LAYOUT} from './islet-layout.js';
import {FERRY_ABOARD_ART, FERRY_PASSENGER_ART, FERRY_BOAT_ART} from './ferry-art-assets.js';
import {DESERT_ARRIVAL_LAYOUT} from './desert-arrival-layout.js';
import {RANCH_PERIMETER_LAYOUT} from './ranch-perimeter-layout.js';
import {RANCH_RESERVOIR_LAYOUT} from './ranch-reservoir-layout.js';
import {ROOMS as RANCH_ROOMS} from './ranch-story.js';
import { ISLET_ROOMS } from './ferry-islet.js';
import { DESERT_ROOMS } from './shack-story.js';
import { ISLET_OPEN_ART, ISLET_NEAR_ART, SHACK_CLOSED_ART } from './shack-route-art.js';
import {ROOMS as TUNDRA_ROOMS} from './tundra-story.js';
import {ROOMS as PACIFIC_ROOMS} from './pacific-mesa-story.js';
import { ROOMS as PROLOGUE_ROOMS } from '../js/data/prologue.js';
import { ROOMS as WABE_ROOMS } from './cemetery-story.js';
import { ROOMS as JAPAN_ROOMS } from './japan-story.js';
import { JAPAN_ROUTE_LAYOUT } from './japan-route-layout.js';
import {ROOMS as UNDERGROUND_ROOMS} from './underground-story.js';
import {UG_ROUTE_LAYOUT} from './underground-route-layout.js';
import { CLIFF_ROUTE_LAYOUT,craterSlopeAlias } from './cliff-route-layout.js';
import { GameState } from '../js/engine.js';
import { ITEMS } from './exploration-items.js';
import { getHotspots } from './interaction-catalog.js';
import { applyRemainingTerrain } from './terrain.js';
import { gardenApproaches } from './garden-approach.js';
export const SCENE_SCHEMA_VERSION = 2;
export { LOGICAL_SIZE } from './world.js';
export const BACKGROUND_ATLAS = './assets/gardens-hd2d.png';
const base = './assets/gardens-hd2d.png';
const extraA = './assets/gardens-extra-a.png';
const extraB = './assets/gardens-extra-b.png';
const wabeA = './assets/wabe-a.png';
const wabeB = './assets/wabe-b.png';
const DEFAULT_ROOMS = { ...PROLOGUE_ROOMS, ...WABE_ROOMS, ...JAPAN_ROOMS,...UNDERGROUND_ROOMS,...ORBIT_ROOMS,...PACIFIC_ROOMS,...TUNDRA_ROOMS,...ISLET_ROOMS,...DESERT_ROOMS,...RANCH_ROOMS };
const sceneSpecs = {
  palace_gate: [base,0,3,236,[238,218]],
  broad_walk: [base,1,3,354,[240,250]],
  flower_walk: [base,2,3,250,[32,162]],
  the_wabe: [extraA,0,4,79,[240,225]],
  round_pond: [extraA,1,4,144,[235,242]],
  black_lion_gate: [extraA,2,4,355,[240,215]],
  inverness_terrace: ['./assets/inverness-terrace-v2.png',0,1,531,[235,101]],
  lancaster_gate: [extraB,0,4,179,[240,215]],
  lancaster_walk: [extraB,1,4,371,[240,220]],
  long_water: [extraB,2,4,121,[205,220]],
  wading: [extraB,3,4,438,[220,220]],
  meadow: [wabeA,0,4,576,[235,225]],
  summit: [wabeA,1,4,323,[240,225]],
  south_bog: [wabeA,2,4,319,[230,225]],
  north_bog: [wabeA,3,4,42,[240,225]],
  bottom_of_stairs: [wabeB,0,4,575,[240,225]],
  vertex: ['./assets/vertex-v2.webp',0,1,316,[240,235]],
  forest_clearing: [wabeB,2,4,426,[240,225]],
  trellises: [wabeB,3,4,317,[240,225]],
};
const anchors = {
  n:[240,16],ne:[449,29],e:[465,162],se:[449,259],s:[240,275],sw:[29,259],w:[16,162],nw:[29,29],
  u:[240,25],d:[240,259],in:[450,145],out:[25,145],
};
const labels = {n:'北',ne:'东北',e:'东',se:'东南',s:'南',sw:'西南',w:'西',nw:'西北',u:'上',d:'下',in:'进入',out:'出去'};
const objectIds={palace_gate:236,broad_walk:354,flower_walk:250,the_wabe:79,round_pond:144,black_lion_gate:355,inverness_terrace:531,lancaster_gate:179,lancaster_walk:371,long_water:121,wading:438,meadow:576,summit:323,south_bog:319,north_bog:42,bottom_of_stairs:575,vertex:316,forest_clearing:426,trellises:317};
export const SCENES = Object.fromEntries(Object.entries(sceneSpecs).map(([id,[image,panelIndex,panels,,spawn]]) => [id, {
  roomId:id, label:DEFAULT_ROOMS[id].cn, chapter:Object.hasOwn(WABE_ROOMS,id)?'wabe':'prologue', spawn,
  background:{image,panelIndex,panels,layout:panels===1?'single-scene':panels===3?'vertical-three-panel-concept':'vertical-four-panel-concept'},
  evidence:{runtimeReferencesChecked:true,originalObjectId:objectIds[id],originalBranchesVerified:false,finalArtApproved:false},
  obstacles:[], objects:[], exits:[],
}]));
for(const [id,layout] of Object.entries(JAPAN_ROUTE_LAYOUT))SCENES[id]={
  ...layout,roomId:id,label:DEFAULT_ROOMS[id].cn,
  background:{image:layout.image,panelIndex:0,panels:1,layout:'single-scene'},
  evidence:{runtimeReferencesChecked:true,originalObjectId:layout.objectId,originalBranchesVerified:false,finalArtApproved:false},
  terrain:{status:'art-ground-trace-v2',sourceImage:layout.image},
  footprint:{rx:6,ry:3},objects:[],exits:[],
};
// One painted entrance can have several original command aliases. Keep every
// command in the catalog without drawing duplicate doors or auto-entering one.
Object.assign(SCENES.moor,{interactionExitDirs:['in']});
Object.assign(SCENES.playground,{interactionExitDirs:['in','out'],exitLabels:{n:'北 · 孩子们',s:'南 · 老师们',e:'东 · 避难所'}});
Object.assign(SCENES.shelter,{interactionExitDirs:['out'],hiddenExitDirs:['d','in']});
Object.assign(SCENES.long_water,{interactionExitDirs:['e','in'],hiddenExitDirs:['n','ne','se','s','sw','w','nw']});
Object.assign(SCENES.wading,{interactionExitDirs:['out']});
// Ground meshes traced against the current background panels, in 480×288 space.
// The first four detailed meshes are complemented by terrain.js below.
const foot = { rx: 6, ry: 3 };
function roadStrip(points){
  const left=[],right=[];
  const normal=(a,b)=>{const length=Math.hypot(b[0]-a[0],b[1]-a[1]);return [-(b[1]-a[1])/length,(b[0]-a[0])/length];};
  points.forEach(([x,y,r],index)=>{
    const a=normal(points[Math.max(0,index-1)],points[index?index:1]),b=normal(points[index===points.length-1?index-1:index],points[Math.min(points.length-1,index+1)]);
    const length=Math.hypot(a[0]+b[0],a[1]+b[1]),nx=(a[0]+b[0])/length,ny=(a[1]+b[1])/length;
    const reach=r/Math.max(.6,nx*a[0]+ny*a[1]);
    left.push([x+nx*reach,y+ny*reach]);right.push([x-nx*reach,y-ny*reach]);
  });
  const cap=([x,y,r])=>Array.from({length:12},(_,index)=>{const angle=index/12*Math.PI*2;return [x+Math.cos(angle)*r,y+Math.sin(angle)*r];});
  return [[...left,...right.reverse()],cap(points[0]),cap(points.at(-1))];
}
Object.assign(SCENES.palace_gate, {
  footprint: { ...foot },
  // Solid silhouettes only: the open iron gates contain visible ground between bars.
  occluders: [
    { depthY:232, points:[[164,117],[168,116],[169,112],[171,112],[172,117],[176,120],[175,132],[172,136],[172,141],[179,142],[179,147],[183,147],[183,151],[187,151],[185,157],[183,160],[183,210],[186,217],[185,232],[156,232],[156,219],[159,214],[159,161],[155,160],[153,154],[157,148],[161,147],[161,143],[168,141],[168,136],[164,132]] },
    { depthY:232, points:[[304,118],[308,116],[309,112],[311,112],[312,117],[316,120],[315,132],[312,136],[312,141],[319,142],[319,147],[323,148],[324,155],[322,160],[321,211],[324,219],[323,232],[294,232],[293,218],[297,211],[297,161],[293,159],[292,153],[296,148],[299,147],[299,143],[307,141],[307,136],[304,132]] },
    { material:'iron-bars', depthY:218, points:[[188,160],[215,140],[216,210],[188,218]] },
    { material:'iron-bars', depthY:218, points:[[270,140],[295,160],[295,218],[270,210]] },
  ],
  walkablePolygons: [
    [[224,0],[270,0],[274,132],[290,196],[309,288],[145,288],[185,222],[207,174],[216,110]],
    [[253,143],[480,143],[480,176],[302,178],[268,190],[247,173]],
  ],
  // Pillars occupy their ground-level bases. Their tall upper silhouettes only
  // occlude actors; they must not wall off the eastbound path behind the gate.
  obstacles: [{ x: 156, y: 216, w: 31, h: 16 }, { x: 293, y: 216, w: 32, h: 16 }],
  exitAnchors: { n:[248,16], e:[465,158], ne:[251,88] },
});
Object.assign(SCENES.broad_walk, {
  footprint: { ...foot },
  // The bench's open space under its seat stays transparent to actors.
  occluders: [
    { role:'bench-back', depthY:165, points:[[103,144],[104,142],[106,142],[107,144],[171,144],[172,142],[174,142],[175,144],[175,156],[172,157],[171,156],[107,156],[106,158],[103,157]] },
    { depthY:172, points:[[102,159],[105,159],[106,160],[172,160],[175,158],[177,160],[178,161],[176,163],[101,163],[100,161]] },
    { depthY:172, points:[[100,154],[102,153],[104,154],[105,157],[104,160],[101,160],[101,158],[100,157]] },
    { depthY:172, points:[[175,155],[179,154],[181,155],[181,157],[178,157],[177,160],[175,159]] },
    { depthY:172, points:[[103,161],[107,162],[107,167],[109,169],[109,171],[103,171],[102,173],[99,173],[100,169],[100,165]] },
    { depthY:172, points:[[133,163],[137,163],[137,168],[139,170],[139,172],[133,172],[132,170]] },
    { depthY:172, points:[[169,162],[173,162],[173,168],[174,170],[177,171],[177,173],[169,173],[168,170]] },
  ],
  walkablePolygons: [
    [[219,0],[263,0],[270,96],[283,190],[299,288],[173,288],[195,183],[207,88]],
    [[104,171],[207,166],[225,190],[196,203],[109,197]],
    [[269,180],[480,180],[480,216],[271,216]],
  ],
  obstacles: [{ x: 339, y: 140, w: 48, h: 34 }, { x: 108, y: 147, w: 65, h: 15 }],
  sourceArrivals:{round_pond:{entrance:'e',x:306,y:198,face:'left'}},
  exitAnchors: { n:[240,16], s:[240,275], e:[463,198], ne:[246,68], se:[267,246] },
});
Object.assign(SCENES.flower_walk, {
  footprint: { ...foot },
  // Use the near bed's dense foliage; sparse flower stalks above stay outside the mask.
  occluders: [
    { depthY:234, points:[[280,222],[278,214],[279,208],[285,207],[287,202],[293,202],[297,200],[303,202],[308,199],[314,200],[320,197],[327,201],[333,199],[340,202],[346,199],[353,201],[359,198],[365,201],[372,201],[379,203],[386,202],[393,204],[400,204],[407,208],[413,207],[419,210],[425,211],[430,217],[431,222],[435,225],[435,230],[280,230]] },
  ],
  walkablePolygons: [
    // Beyond the last sunlit strip are overlapping treetops, not floor.
    [[229,60],[254,60],[267,140],[281,205],[285,288],[215,288],[222,200],[227,117]],
    [[0,145],[240,145],[276,140],[280,179],[0,179]],
    [[265,132],[432,132],[443,182],[270,182]],
  ],
  blockedPolygons: [
    [[280,85],[427,85],[433,126],[277,126]],
    [[278,187],[430,187],[435,235],[278,235]],
  ],
  exitAnchors: { w:[16,162], n:[241,76], nw:[246,132] },
});
Object.assign(SCENES.round_pond, {
  footprint: { ...foot },
  // The former automatic landing sat on the plinth at the bend. Start
  // just past the bowl, where every direction has space for another step.
  sourceArrivals:{broad_walk:{entrance:'w',x:76,y:168,face:'right'}},
  // Flower bowl and stone pedestal at the southern path's left edge.
  occluders: [
    { depthY:270, points:[[194,211],[198,212],[201,210],[204,213],[208,211],[211,215],[214,216],[215,220],[218,221],[217,225],[214,228],[214,232],[211,234],[210,237],[214,238],[215,242],[213,246],[213,261],[215,263],[214,270],[192,270],[191,266],[193,262],[193,246],[191,243],[191,239],[196,237],[198,234],[195,232],[194,228],[190,227],[190,222],[188,220],[191,216],[190,214]] },
  ],
  walkablePolygons: [
    // Broad bank path sweeps around the left and lower edge of the pond.
    [[15,89],[65,76],[100,91],[103,118],[132,145],[175,166],[238,184],[310,195],[379,198],[480,196],[480,224],[379,226],[302,223],[233,212],[172,196],[121,175],[87,152],[56,148],[0,180],[0,151],[45,121],[56,103],[0,82]],
    // Upper approach and narrow path behind the left-hand shore.
    [[214,0],[264,0],[264,39],[233,44],[194,53],[152,66],[121,82],[108,101],[86,88],[115,62],[155,45],[201,35],[218,33]],
    ...roadStrip([[100,160,12],[90,140,12],[76,120,12],[80,99,10],[100,87,10],[122,75,9],[150,63,8],[180,52,8],[211,43,7],[240,35,7]]),
    // A real narrow footpath runs BEHIND the northern stone bank toward the
    // upper-right branch. Keep it above the water polygon, not across the pond.
    [[228,29],[272,29],[315,30],[355,31],[394,33],[414,29],[420,17],[429,11],[438,19],[435,35],[427,45],[417,44],[395,47],[355,45],[315,44],[272,43],[236,43]],
    [[0,51],[59,65],[101,85],[91,111],[48,92],[0,80]],
    // The southern continuation is the only lower-screen opening.
    [[214,200],[270,204],[275,288],[207,288],[212,248]],
    // Avenue approach skirts the southern side of the western stone planter.
    [[0,188],[0,166],[42,154],[67,138],[108,157],[86,180],[75,182],[59,177],[43,178],[22,184]],
  ],
  blockedPolygons: [
    // Water and its planted/railed rim are never walkable in this room.
    [[219,49],[480,43],[480,190],[387,193],[300,187],[220,173],[158,148],[127,125],[126,98],[151,75]],
    [[30,138],[50,138],[54,153],[36,159],[30,155]],
  ],
  obstacles: [],
  exitAnchors: { w:[16,173], n:[240,16], nw:[16,67], ne:[425,22], e:[465,211], s:[240,275] },
});
// Align the raised plinth in the new summit painting with the dial and its
// existing contact points. The bottom of the frame still reaches the stairs.
SCENES.vertex.background.frame=[.027,0,.925,.835];
SCENES.vertex.obstacles=[{x:211,y:143,w:68,h:16}];
// Only geometry is stored here. Conditions and destination truth stay in the engine.
export function activeSceneLayout(roomId,state){
  const scene=SCENES[roomId];
  if(roomId==='desert_blockhouse')return blockhouseLayout(scene,state);
  if(scene?.mesaArrival && mesaDoorView(state).modern)return scene.mesaArrival;
  return closedSoutheastLayout(roomId,scene,state)??reflectedLayout(roomId,scene,state);
}

export function sceneExits(roomId,state,rooms=DEFAULT_ROOMS) {
  const scene=activeSceneLayout(roomId,state);
  const room=rooms[roomId];
  const exits=typeof room?.exits==='function'?room.exits(state):room?.exits||{};
  return Object.entries(exits).flatMap(([dir,value])=>{
    const target=typeof value==='string'?value:value?.to;
    // The horizon direction, IN/OUT and the vertical command can all use
    // this same slope. Only its foot-level approach belongs on the painting.
    if(((roomId==='scaffold' && dir==='s') || (roomId==='bottom_scaffold' && dir==='n')) && mesaDoorView(state).modern)return [];
    if(craterSlopeAlias(roomId,target,dir))return [];
    if(target===roomId&&scene.omitSelfExitDirs?.includes(dir)||!anchors[dir]||!SCENES[target]||scene.hiddenExitDirs?.includes(dir))return [];
    const artDir=paintedCottageDirection(roomId,dir,target);
    const [x,y]=scene.exitAnchors?.[artDir]||anchors[dir];
    const locked=typeof value==='object'&&value.when?!value.when(state):false;
    const approach=scene.exitApproaches?.[artDir];
    const alternateApproach=scene.alternateApproaches?.[artDir];
    const span=scene.exitSpans?.[artDir];
    const place = value?.possibleTargets?.length>1||value?.mayRefuse
      ? (scene.forkLabel || '荒漠深处')
      : SCENES[target].chapter === 'desert' ? desertLabels[target] : null;
    const command=scene.passageVisuals?.[artDir]?.command || (roomId==='herb_garden' && dir==='in'?'enter white door':null);
    // The same slope can be impassable or a return path, depending on the approach.
    const label=(locked && scene.lockedExitLabels?.[artDir]) || scene.exitLabels?.[artDir]
      || `${labels[dir]} · ${place||rooms[target]?.cn||SCENES[target].label}`;
    // Read the declared cost, never resolve a random destination to draw a sign.
    const duration=value?.walkTurns ? {walkTurns:value.walkTurns} : {};
    return [{dir,x,y,target,...duration,...(value?.mayRefuse?{mayRefuse:true}:{}),...(alternateApproach?{alternateApproach}:{}),...(artDir!==dir?{paintedDir:artDir}:{}),...(value?.possibleTargets?{possibleTargets:value.possibleTargets}:{}),...(command?{command}:{}),radius:scene.exitRadii?.[artDir]??17,label,locked,spawn:activeSceneLayout(target,state).spawn,interactionOnly:!!scene.interactionExitDirs?.includes(artDir),...(approach?{approach:[...approach]}:{}),...(span?{span}:{})}];
  });
}
// Production boundaries remain visible roads, rather than fake traversable
// exits. They never submit a command, change the graph or advance a turn.
export function sceneBoundaries(roomId,state,rooms=DEFAULT_ROOMS){
  const scene=activeSceneLayout(roomId,state);if(!scene?.showUnmadeExits && !scene?.unfinishedDirections)return [];
  const room=rooms[roomId],exits=typeof room.exits==='function'?room.exits(state):room.exits||{};
  const unfinished=(scene.unfinishedDirections||[]).filter(dir=>!exits[dir]).map(dir=>{
    const [x,y]=scene.exitAnchors[dir];
    return {dir,x,y};
  });
  if(!scene.showUnmadeExits)return unfinished;
  return unfinished.concat(Object.entries(exits).flatMap(([dir,value])=>{
    const target=typeof value==='string'?value:value?.to,anchor=scene.exitAnchors?.[dir];
    if(!target||SCENES[target]||!anchor||scene.hiddenExitDirs?.includes(dir))return [];
    if(value?.when===false||(typeof value?.when==='function'&&!value.when(state)))return [];
    return [{dir,target,x:anchor[0],y:anchor[1]}];
  }));
}
applyRemainingTerrain(SCENES);
for(const [room,outlines] of Object.entries(gardenApproaches))SCENES[room].exitPointerPolygons=outlines;
for(const [id,layout] of Object.entries({...CLIFF_ROUTE_LAYOUT,...UG_ROUTE_LAYOUT,...ARBOR_ROUTE_LAYOUT,...ORBIT_ROUTE_LAYOUT,...WABE_COMPLETION_LAYOUT,...WABE_MESA_LAYOUT,...PACIFIC_LAYOUT,...TUNDRA_LAYOUT,...ISLET_LAYOUT,...DESERT_ARRIVAL_LAYOUT,...RANCH_PERIMETER_LAYOUT,...RANCH_RESERVOIR_LAYOUT,...RANCH_WINDMILL_LANDING_LAYOUT,...RANCH_WATER_LAYOUT,...RANCH_DECK_LAYOUT,...RANCH_EAST_YARDS_LAYOUT,...RANCH_HOUSE_ACCESS_LAYOUT,...RANCH_KITCHEN_LAYOUT,...RANCH_CLOSET_LAYOUT}))SCENES[id]={
  ...SCENES[id],...layout,roomId:id,label:DEFAULT_ROOMS[id].cn,
  background:{image:layout.image,panelIndex:0,panels:1,layout:'single-scene'},
  evidence:{runtimeReferencesChecked:true,originalObjectId:layout.objectId,originalBranchesVerified:false,finalArtApproved:false},
  terrain:{status:'art-ground-trace-v2',sourceImage:layout.image},
  footprint:{rx:6,ry:3},objects:[],exits:[],
};
SCENES.wabe_mesa.propOnlyExitDirs=['in'];
for(const [room,layout] of Object.entries(projectedScaffoldLayouts)){
  const scene=SCENES[room];
  scene.background.variant={image:layout.image,preloadArt:layout.preloadArt,flag:'mesa_scaffold_crossed'};
  scene.mesaArrival={...scene,...layout};
}
SCENES.chasms_brink.preloadArt.push(...Object.values(CHASM_MESA_ART));
for(const room of ['bluff','cottage','herb_garden'])
  SCENES[room].preloadArt=cottagePanels(room).map(doorImage);
SCENES.herb_garden.preloadArt.push(REFUSE_ART,GARLIC_ART);
SCENES.cottage.preloadArt.push(TOME_ART,cottageWallMap,...['cage-wall','cage-full','cage-open','cage-closed','magpie-flight']
  .map(name=>'./assets/cottage-'+name+'-v1.webp'));
const liveCageArt=['open','closed','lemming-open','lemming-closed'].map(name=>'./assets/cottage-cage-'+name+'-v1.webp');
SCENES.cliff_edge.preloadArt=liveCageArt;
for(const room of ['herb_garden','cottage'])
  SCENES[room].preloadArt.push(...liveCageArt.slice(2));
SCENES.platform.preloadArt=['./assets/tundra-platform-open-v1.webp','./assets/tundra-platform-wall-v1.webp'];
SCENES.orbit_space.background.variant={...SCENES.orbit_satellite.background,flag:'orbit_film_attached'};
SCENES.orbit_space.preloadArt=[SCENES.orbit_satellite.background.image];
SCENES.ice_cavern.preloadArt=['./assets/ice-cavern-icicle-v1.webp'];
SCENES.barrow.background.variant={flag:'barrow_open_slope',image:'./assets/barrow-chute-v1.webp'};
SCENES.barrow.preloadArt=[SCENES.barrow.background.variant.image,'./assets/barrow-gate-v1.webp','./assets/barrow-wight-v1.webp','./assets/ossuary-key-v1.webp'];
SCENES.south_bog.background.variant = {
  itemOutside: {id:'splinter',location:BOG_LOG_INTERIOR}, image:'./assets/south-bog-decayed-v1.webp',
};
SCENES.south_bog.preloadArt=[SCENES.south_bog.background.variant.image];
SCENES.underground_1.preloadArt=[...(SCENES.underground_1.preloadArt||[]),'./assets/skink-hand-pocket-v1.webp'];
SCENES.underground_3.background.variant={
  projectedTunnelDoor:true, image:'./assets/ug-inner-v1.png',
  closed:{image:'./assets/ug-inner-closed-v1.webp'},
};
SCENES.underground_3.preloadArt=['./assets/ug-inner-v1.png','./assets/ug-inner-closed-v1.webp'];
SCENES.under_windmill.background.variant = {
  flag: 'binoculars_broken', image: './assets/ranch-reservoir-under_windmill-damaged-v1.png',
};
SCENES.the_river.preloadArt = [FERRY_ABOARD_ART, FERRY_PASSENGER_ART, FERRY_BOAT_ART];
SCENES.sand_bar.preloadArt = [FERRY_PASSENGER_ART, FERRY_BOAT_ART];
SCENES.islet.preloadArt = [ISLET_OPEN_ART, ISLET_NEAR_ART];
for(const room of ['islet','sand_bar','the_river','vertex','bottom_of_stairs']){
  const scene=SCENES[room];
  scene.preloadArt=[...(scene.preloadArt||[]),shoreLight];
}
SCENES.shack.preloadArt = [SHACK_CLOSED_ART,'./assets/desert-shack-paperback-v1.png',
  './assets/desert-shack-paperback-open-v1.png','./assets/desert-shack-verse-card-v1.png'];
SCENES.sand_bar.background.variant = {
  ...ISLET_LAYOUT.sand_bar.legacyBackground,
  anyFlags: ['ferry_paid','wabe_to_islet_used'],
  unlessFlag: 'river_ferry_crossed',
};
// The shared story calls these places simply Desert or Foothills. Use the
// landmarks on the delivered plates for the explorer's map and signposts.
const desertLabels = {
  desert_1:'沙丘弯', desert_2:'灌木沙地', desert_3:'紫岩坡', desert_4:'斜岩岔口',
  desert_5:'西侧沙地', desert_6:'东侧沙地', desert_7:'双丘岔口', desert_8:'金岩廊',
  desert_9:'东端岩壁', foothills_1:'北麓', foothills_2:'中麓', foothills_3:'南麓',
  paved_road_1:'公路岔口', paved_road_2:'红土路堑', paved_road_3:'荒原弯道',
  paved_road_4:'干沟路口', paved_road_5:'山口弯道', paved_road_6:'山脊公路',
};
for(const [id,scene] of Object.entries(SCENES)){
  if (desertLabels[id]) scene.mapLabel = desertLabels[id];
  if(scene.chapter==='tundra')scene.mapLabel=({tundra_1:'冻原 · 西南',tundra_2:'冻原 · 东',tundra_3:'冻原 · 西',tundra_4:'冻原 · 东北',tundra_5:'冻原 · 北',tundra_6:'冻原 · 西北',tundra_7:'冻原 · 东南',tundra_8:'冻原 · 南'})[id]||scene.label;
  const state=new GameState();state.room=id;state.chapter=scene.chapter;
  state.itemLoc=Object.fromEntries(Object.entries(ITEMS).filter(([,item])=>item.start).map(([key,item])=>[key,item.start]));
  initializeBogLog(state);
  scene.objects=getHotspots(state);
  scene.exits=sceneExits(id,state);
}
