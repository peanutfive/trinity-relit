import {completedOpenTurn} from './ranch-open-turn.js';
import {roomWindows} from './ranch-windows.js';
import {basinItemPlacements} from './ranch-basin-art.js';
import {RANCH_PERIMETER_LAYOUT} from './ranch-perimeter-layout.js';
import {RANCH_HOUSE_ACCESS_LAYOUT} from './ranch-house-access-layout.js';
import {RANCH_DECK_LAYOUT} from './ranch-deck-layout.js';
import {RANCH_EAST_YARDS_LAYOUT} from './ranch-east-yards-layout.js';
import {RANCH_KITCHEN_LAYOUT} from './ranch-kitchen-layout.js';
import {yardFocusId} from './ranch-yard-observation.js';
import {southeastGateClosed} from './southeast-gate.js';

// Points on the 480 × 288 painting. Feet stay on the trails while the
// pointer can select the wall itself or the water behind it.
const yardViews={
  road:{label:'铺面公路',at:[208,185],center:[211,182],zoom:2.5,
    regions:[[[193,181],[199,181],[194,197],[188,198]]]},
  ground:{label:'沙土地',at:[236,145],bareOnly:true,
    regions:[[[250,142],[264,139],[271,144],[259,150],[249,149]]]},
  deck:{label:'前平台',at:[118,108],center:[84,104],zoom:3.8,
    regions:[[[58,90],[103,88],[104,117],[56,118]]]},
  ramp:{label:'木坡道',at:[177,121],center:[132,113],zoom:3.8,
    regions:[[[110,115],[135,121],[144,123],[144,126],[130,124],[110,119]]]},
  house:{label:'牧场屋',at:[202,92],center:[44,91],zoom:4.4,
    regions:[[[0,52],[52,54],[56,68],[53,117],[0,123]]]},
  wall:{label:'石围墙',at:[192,211],center:[149,187],
    regions:[[[142,0],[151,0],[148,36],[153,76],[157,101],[149,101],[142,66],[139,32]],
      [[152,128],[162,129],[158,173],[146,222],[129,287],[117,287],[137,211],[151,165]]]},
  reservoir:{label:'水泥池壁',at:[345,209],center:[338,149],zoom:3.2,
    regions:[[[330,83],[360,56],[398,48],[479,42],[479,51],[365,63],[341,86],[340,163],[332,166]],
      [[332,159],[363,174],[397,188],[479,192],[479,200],[394,197],[333,172]]]},
  water:{label:'池水',at:[388,230],center:[402,125],zoom:3.1,
    regions:[[[343,88],[367,65],[411,56],[479,53],[479,189],[401,187],[343,160]]]},
};
const deckViews={
  deck:{label:'木平台',at:[198,155],center:[222,172],zoom:4.4,
    regions:[[[226,147],[234,146],[231,206],[224,206]]]},
  path:{label:'小径',at:[167,233],center:[149,249],zoom:4.3,
    regions:[[[144,241],[151,242],[144,261],[137,266]]]},
  house:{label:'土坯外墙',at:[112,135],center:[54,125],zoom:3.5,
    regions:[[[0,84],[67,91],[85,108],[84,150],[69,158],[0,155]]]},
  wall:{label:'石围墙',at:[302,131],center:[345,88],
    regions:[[[317,0],[334,0],[362,106],[364,119],[347,112]]]},
};
// Keep the middle of the road available for walking. The darker paving at
// its outer edge is where the player stops to look down the road.
const cornerViews={
  road:{label:'铺面公路',at:[81,72],center:[75,63],zoom:3.5,
    regions:[[[45,39],[62,50],[95,70],[100,77],[91,74],[58,54],[43,44]]]},
  wall:{label:'石围墙',at:[329,91],center:[334,119],zoom:3.5,
    regions:[[[273,107],[330,102],[468,105],[468,129],[331,128],[274,131]]]},
  house:{label:'牧场屋',at:[157,216],center:[357,201],zoom:3.8,
    regions:[[[311,201],[321,179],[369,175],[479,174],[479,237],[315,232]]]},
};
const northeastCornerViews={
  road:{label:'铺面公路',at:[101,89],center:[100,90],zoom:3,
    regions:[[[54,76],[112,78],[144,80],[143,85],[97,83],[53,81]]]},
  wall:{label:'石围墙',at:[163,94],center:[158,122],zoom:3.5,
    regions:[[[0,104],[100,107],[150,113],[181,125],[194,137],[189,143],[176,134],[149,124],[99,117],[0,114]]]},
  house:{label:'牧场屋',at:[242,205],center:[99,201],zoom:3.1,
    regions:[[[0,174],[144,171],[155,202],[149,205],[149,240],[0,240]]]},
  reservoir:{label:'蓄水池',at:[271,182],center:[321,179],zoom:2.8,
    regions:[[[300,194],[320,161],[374,126],[479,125],[479,141],[382,141],[335,171],[308,200],[302,282],[293,282]]]},
  water:{label:'池水',at:[270,215],center:[378,203],zoom:3.2,
    regions:[[[308,200],[335,171],[382,141],[479,141],[479,287],[305,287]]]},
};
const southeastViews={
  house:{label:'牧场屋',at:[137,146],center:[96,49],zoom:3.3,
    regions:[[[42,45],[53,25],[144,24],[150,46],[144,49],[144,72],[47,73],[47,48]]]},
  wall:{label:'石围墙',at:[64,157],center:[81,119],zoom:3.8,
    regions:[[[0,115],[129,114],[156,109],[182,99],[185,112],[154,122],[121,128],[0,128]]]},
  gate:{label:'铁门',at:[198,145],center:[182,89],zoom:4.2,
    regions:[[[168,69],[197,87],[197,108],[186,102],[168,85]]]},
  path:{label:'土路',at:[308,160],center:[328,144],zoom:4.8,
    regions:[[[283,119],[340,131],[342,137],[292,130]]]},
};
const eastYardViews={
  ground:{label:'沙土地',at:[151,179],bareOnly:true,
    regions:[[[120,180],[143,176],[158,183],[147,194],[119,191]]]},
  house:{label:'土坯屋墙',at:[129,94],center:[71,59],zoom:4,
    regions:[[[40,47],[91,25],[88,77],[69,104],[39,102]]]},
  wall:{label:'石围墙',at:[236,189],center:[239,229],zoom:4.1,
    regions:[[[111,215],[192,225],[264,224],[299,217],[301,232],[264,240],[189,240],[109,228]]]},
  deck:{label:'木平台',at:[226,87],center:[242,42],zoom:4.1,
    regions:[[[253,10],[262,9],[262,65],[252,66]]]},
  path:{label:'小径',at:[108,160],center:[73,143],zoom:4.2,
    regions:[[[44,139],[93,134],[95,139],[71,146],[43,147]]]},
  gate:{label:'铁门',at:[306,166],center:[326,181],zoom:4.2,
    regions:[[[314,160],[340,177],[340,205],[314,188]]]},
};
const northeastDoor=RANCH_EAST_YARDS_LAYOUT.ne_yard.doorPlacement;
const northeastYardViews={
  house:{label:'土坯屋墙',at:[142,119],center:[59,125],zoom:4,
    regions:[[[46,112],[73,95],[72,143],[50,180],[40,178]]]},
  wall:{label:'石围墙',at:[283,104],center:[285,39],zoom:4.1,inspect:'examine stone wall',
    regions:[[[115,25],[210,24],[304,25],[399,23],[408,32],[405,54],[342,52],[268,59],[182,53],[114,58]],
      [[400,33],[414,36],[432,119],[449,194],[469,287],[439,287],[425,210],[414,134],[405,75]]]},
  deck:{label:'木平台',at:[226,234],center:[248,236],zoom:4.2,
    regions:[[[195,205],[254,205],[258,212],[257,244],[249,244],[248,214],[195,213]],
      [[250,210],[257,213],[257,269],[249,264]]]},
  path:{label:'小径',at:[174,165],center:[143,188],zoom:4.2,
    regions:[[[119,176],[133,179],[157,192],[151,196],[135,190],[118,182]]]},
  'outside door':{label:'外门',at:[136,148],center:[90,144],zoom:4.6,requiresGlasses:true,priority:6,
    hotspotId:'outside-door-view',regions:[[[84,141],[93,134],[93,144],[84,151]]]},
};
const openNortheastDoor={center:[100,134],regions:[[[98,130],[101,126],[101,141],[98,144]]]};
const backyard=RANCH_HOUSE_ACCESS_LAYOUT.back_yard;
const backyardViews={
  path:{label:'小径',at:[177,185],center:[181,207],zoom:3.1,
    regions:[[[162,194],[173,198],[187,208],[183,213],[169,203],[161,201]]]},
  house:{label:'土坯屋墙',at:[367,108],center:[413,39],zoom:3.2,
    regions:[[[423,27],[479,27],[479,195],[426,194]]]},
  hallway:{label:'走廊入口',at:[287,211],center:[302,220],zoom:2.35,
    regions:[[[308,207],[317,208],[319,272],[311,272]]]},
};
// Use the existing inspection points so the approach, visible leaf and ordinary
// door controls stay in step when the traveller raises the binoculars.
const opticalSubjects={
  'spare_room:screen-door:inspection':'screen door',
  'back_yard:stone-wall':'wall','back_yard:west-wall':'wall',
  'back_yard:iron-gate:inspection':'gate','back_yard:screen-door:inspection':'screen door',
  'nw_ranch:iron-gate:inspection':'gate',
  'front_deck:left-door:inspection':'left door',
  'se_room:front-door:inspection':'front door',
  'kitchen:outer-door:inspection':'outer door','hallway:outer-door:inspection':'outer door',
  'kitchen:ranch_pipes':'stove pipes','hallway:treads':'stairway','icehouse:daylight':'stairway',
  'icehouse:cold-wall':'wall',
};
export function applyBackyardOptics(state,heldItem,objects){
  if(heldItem!=='binoculars'||
    !(state.carrying('binoculars')||state.wearing('binoculars')))return objects;
  for(const [i,spot] of objects.entries()){
    const subject=opticalSubjects[spot.id];
    if(subject){
      // The hallway keeps its bare stair and daylight observations between frames.
      // Decorate this frame's target only, so stowing the glasses restores them.
      objects[i]={...spot,kind:'ranch_yard_view',physicalHint:'举镜观察',
        actions:[{label:'举镜观察',command:'look at '+subject+' through binoculars'}]};
    }
  }
  return objects;
}
function doorLens(state,door){
  const points=(doorOpen(state,door)?door.openLeafShape:door.pointerShape).points;
  return {center:[0,1].map(axis=>points.reduce((sum,p)=>sum+p[axis],0)/points.length),zoom:4.6};
}
function backyardLens(state,target,player){
  if(target==='wall'){
    const [north,west]=backyard.stoneWallPlacements;
    const distance=wall=>Math.hypot(player.x-wall.approach[0],player.y-wall.approach[1]);
    return distance(west)<distance(north)?{center:[40,102],zoom:4.8}:{center:[237,30],zoom:4.3};
  }
  if(target==='gate'||target==='screen door'){
    const noun=target==='gate'?'iron gate':target;
    const door=backyard.doorPlacements.find(d=>d.noun===noun);
    return doorLens(state,door);
  }
  return backyardViews[target];
}
const southwestViews={
  house:{label:'牧场屋',at:[368,184],center:[377,53],zoom:3.4,
    regions:[[[308,47],[318,28],[447,29],[454,48],[448,50],[448,83],[312,84],[313,50]]]},
  wall:{label:'石围墙',at:[304,187],center:[304,123],zoom:4.4,
    regions:[[[268,109],[320,117],[375,121],[474,116],[477,129],[375,138],[319,134],[268,123]]]},
  gate:{label:'铁门',at:[195,137],center:[243,101],zoom:4.2,requiresGlasses:true,priority:6,
    regions:[[[232,90],[249,97],[249,112],[232,106]]]},
  path:{label:'土路',at:[253,190],center:[251,200],zoom:4,
    regions:[[[229,190],[249,194],[275,198],[276,205],[249,201],[230,197]]]},
};
const southwestYardViews={
  ground:{label:'沙土地',at:[344,167],bareOnly:true,
    regions:[[[342,168],[357,160],[381,159],[384,172],[350,177]]]},
  house:{label:'土坯屋墙',at:[275,91],center:[282,40],zoom:4.3,
    regions:[[[235,19],[451,18],[458,57],[293,64],[235,58]]]},
  wall:{label:'石围墙',at:[260,189],center:[263,226],zoom:4.3,
    regions:[[[141,206],[217,218],[308,219],[445,211],[449,229],[307,236],[217,235],[141,223]]]},
  gate:{label:'铁门',at:[142,161],center:[100,195],zoom:4.2,requiresGlasses:true,priority:6,
    regions:[[[87,184],[107,192],[107,207],[87,200]]]},
  path:{label:'小径',at:[326,135],center:[326,111],zoom:4.4,
    regions:[[[293,107],[361,101],[361,108],[319,114],[293,115]]]},
};
const swungWestGates={
  sw_ranch:{center:[230,83],regions:[[[225,81],[235,71],[235,87],[225,98]]]},
  sw_yard:{center:[86,172],regions:[[[80,167],[90,158],[90,179],[80,190]]]},
};
const westDoors={
  sw_ranch:RANCH_PERIMETER_LAYOUT.sw_ranch.doorPlacement,
  sw_yard:RANCH_HOUSE_ACCESS_LAYOUT.sw_yard.doorPlacement,
};
const northwestGate=RANCH_PERIMETER_LAYOUT.nw_ranch.doorPlacement;
const frontDoors={
  spare_room:RANCH_HOUSE_ACCESS_LAYOUT.spare_room.doorPlacement,
  front_deck:RANCH_DECK_LAYOUT.front_deck.doorPlacements.find(d=>d.noun==='left door'),
  se_room:RANCH_KITCHEN_LAYOUT.se_room.doorPlacement,
  kitchen:RANCH_KITCHEN_LAYOUT.kitchen.doorPlacement,
  hallway:RANCH_HOUSE_ACCESS_LAYOUT.hallway.doorPlacement,
};
const lensDoors={
  spare_room:[frontDoors.spare_room],
  nw_ranch:[northwestGate],sw_ranch:[westDoors.sw_ranch],sw_yard:[westDoors.sw_yard],
  ne_yard:[northeastDoor],front_deck:RANCH_DECK_LAYOUT.front_deck.doorPlacements,back_yard:backyard.doorPlacements,
  se_room:[frontDoors.se_room],kitchen:[frontDoors.kitchen],hallway:[frontDoors.hallway],
};
const doorOpen=(s,door)=>s.hasFlag?.(door.flag)??s.flags?.includes?.(door.flag);
const shutGateViews={
  se_ranch:{center:[206,88],regions:[[[195,83],[214,73],[214,94],[195,104]]]},
  se_yard:{center:[366,191],regions:[[[347,178],[386,177],[386,204],[347,205]]]},
};
const interiorSubjects={
  spare_room:{map:{center:[322,32],zoom:4.5},floor:{center:[311,243],zoom:3.8}},
  bathroom:{sink:{center:[199,78],zoom:5.5},floor:{center:[311,220],zoom:3.8}},
  bedroom:{corner:{center:[121,85],zoom:2.05},floor:{center:[104,255],zoom:3.8},room:{center:[229,146],zoom:1.5}},
  kitchen:{'stove pipes':{center:[111,58],zoom:3.1}},
  hallway:{stairway:{center:[121,154],zoom:3.1}},
  icehouse:{stairway:{center:[390,128],zoom:2.9},wall:{center:[233,51],zoom:3.1}},
};
function floorView(label,at,center,outline){
  return {floor:{label,at,center,zoom:3.8,priority:0,regions:[outline]}};
}
const viewsByRoom={front_yard:yardViews,front_deck:deckViews,nw_ranch:cornerViews,ne_ranch:northeastCornerViews,se_ranch:southeastViews,
  se_room:{
    ...floorView('木地板',[155,226],[155,243],[[130,243],[175,242],[179,249],[129,251]]),
    window:roomWindows.se_room,
  },
  bedroom:{window:roomWindows.bedroom},
  bathroom:{window:roomWindows.bathroom,
    wall:{label:'墙面',at:[331,111],center:[331,51],zoom:3.8,requiresGlasses:true,
      regions:[[[309,31],[352,31],[352,78],[309,78]]]}},
  spare_room:{window:roomWindows.spare_room,
    wall:{label:'墙面',at:[378,78],center:[378,32],zoom:3.3,requiresGlasses:true,
      regions:[[[354,13],[401,13],[401,52],[354,52]]]}},

  nw_room:{window:roomWindows.nw_room,...floorView('木地板',[309,219],[309,237],[[288,234],[330,233],[333,240],[286,242]])},
  kitchen:{window:roomWindows.kitchen,...floorView('木地板',[160,226],[159,248],[[137,244],[180,243],[184,251],[137,253]])},
  hallway:floorView('木地板',[258,208],[260,223],[[246,220],[277,219],[278,226],[246,227]]),
  icehouse:floorView('石地面',[250,202],[253,220],[[236,215],[271,215],[274,223],[237,225]]),
  se_yard:eastYardViews,ne_yard:northeastYardViews,back_yard:backyardViews,sw_ranch:southwestViews,sw_yard:southwestYardViews};
const plates={
  front_yard:'./assets/ranch-perimeter-front_yard-v1.png',
  front_deck:'./assets/ranch-front-deck-v1.png',
  spare_room:'./assets/ranch-spare_room-v1.png',
  bathroom:RANCH_KITCHEN_LAYOUT.bathroom.image,
  se_room:RANCH_KITCHEN_LAYOUT.se_room.image,bedroom:'./assets/ranch-bedroom-v1.png',
  nw_room:RANCH_KITCHEN_LAYOUT.nw_room.image,kitchen:RANCH_KITCHEN_LAYOUT.kitchen.image,
  hallway:RANCH_HOUSE_ACCESS_LAYOUT.hallway.image,icehouse:RANCH_KITCHEN_LAYOUT.icehouse.image,
  nw_ranch:RANCH_PERIMETER_LAYOUT.nw_ranch.image,
  ne_ranch:RANCH_PERIMETER_LAYOUT.ne_ranch.image,
  se_ranch:RANCH_PERIMETER_LAYOUT.se_ranch.image,
  se_yard:'./assets/ranch-se_yard-v1.png',
  ne_yard:RANCH_EAST_YARDS_LAYOUT.ne_yard.image,
  back_yard:backyard.image,
  sw_ranch:RANCH_PERIMETER_LAYOUT.sw_ranch.image,
  sw_yard:RANCH_HOUSE_ACCESS_LAYOUT.sw_yard.image,
};

function positionedView(s,id,view){
  if(id==='outside door'&&doorOpen(s,northeastDoor))return {...view,...openNortheastDoor};
  if(id!=='gate')return view;
  const west=westDoors[s.room];
  const pose=west?(doorOpen(s,west)&&swungWestGates[s.room]):
    (southeastGateClosed(s)&&shutGateViews[s.room]);
  return pose?{...view,...pose}:view;
}

export function yardViewHotspots(s,heldItem){
  const views=viewsByRoom[s.room];
  if(!views)return [];
  const glasses=heldItem==='binoculars' && (s.carrying('binoculars')||s.wearing('binoculars'));
  const objects=[];
  for(const [id,spec] of Object.entries(views)){
    if(spec.requiresGlasses&&!glasses)continue;
    if(spec.bareOnly&&glasses)continue;
    const view=positionedView(s,id,spec);
    objects.push({id:s.room+':'+(view.hotspotId??id),kind:'ranch_yard_view',baked:true,label:view.label,
      x:view.at[0],y:view.at[1],radius:17,
      ...(s.room==='front_yard'&&['water','reservoir','ramp','deck'].includes(id)?{faceAt:view.center}:{}),
      pointerShape:{kind:'polygons',polygons:view.regions,priority:view.priority??1},
      physicalHint:glasses?'举镜观察':'观察',
      actions:[{label:glasses?'举镜观察':'观察',command:glasses?'look at '+id+' through binoculars':(view.inspect??'examine '+id)}]});
  }
  if(s.room==='front_deck'){
    const open=s.hasFlag('front_deck_right_door_open');
    const points=open?[[107,50],[111,47],[111,55],[107,59]]:[[95,58],[109,47],[109,56],[95,67]];
    objects.push({id:'front_deck:writing',kind:'ranch_door_writing',label:'门上的字迹',baked:true,
      x:133,y:78,radius:16,faceAt:open?[109,53]:[102,57],pointerShape:{kind:'polygon',points,priority:6},
      actions:[{label:'辨认字迹',command:'read right door'}]});
  }
  return objects;
}

export function yardLensMotion(before,after,command){
  const views=viewsByRoom[before.room];
  const completedPendingView=completedOpenTurn(before,after);
  if(!views || after.room!==before.room || (after.turns<=before.turns&&!completedPendingView) ||
    !['inventory','worn'].includes(after.itemLoc?.binoculars))return null;
  const opticalCommand=before.room==='back_yard'?command.replace(/^look at (?:the )?(?:screen|door) through /,'look at screen door through '):command;
  const requested=/^look at (house|wall|reservoir|water|road|gate|path|ramp|deck|floor|outside door|hallway|screen door|left door|front door|outer door|stove pipes|stairway|window|sink|corner|room|map|drain|mildew|bandage) through binoculars$/.exec(opticalCommand)?.[1];
  const target=requested==='drain'||requested==='mildew'?'sink':requested;
  if(!target)return null;
  const northwestGateView=after.room==='nw_ranch'&&target==='gate';
  const frontDoor=frontDoors[after.room];
  const strip=target==='bandage'&&after.room==='bathroom'&&basinItemPlacements(after).find(p=>p.id==='bandage');
  const view=strip?{center:[strip.x,strip.y],zoom:8}:frontDoor?.noun===target?doorLens(after,frontDoor):northwestGateView?doorLens(after,northwestGate):
    after.room==='back_yard'?backyardLens(after,target,before.visual.player):
    interiorSubjects[after.room]?.[target]??(views[target]&&positionedView(after,target,views[target]));
  if(!view)return null;
  const focus=yardFocusId(target==='left door'?'left':target,before.room);
  if((shutGateViews[before.room]||westDoors[before.room]||before.room==='ne_yard'||before.room==='back_yard'||
    before.room==='ne_ranch'||before.room==='se_room'||before.room==='nw_room'||interiorSubjects[before.room]||
    frontDoor?.noun===target||northwestGateView)&&
    (!focus||after.counters?.binoculars_shore_target!==focus))return null;
  const retained=before.counters?.binoculars_shore_target===focus &&
    !before.flags?.includes('binoculars_focused_on_roadrunner');
  const doors=lensDoors[after.room]??[];
  return {kind:'focus',from:before.room,to:after.room,start:before.visual.player,end:after.visual.player,
    duration:2.25,still:retained||after.visual.effects===false,target,zoom:view.zoom,
    plateURL:plates[before.room],gateClosed:target==='gate'&&shutGateViews[before.room]&&southeastGateClosed(after),
    overlays:doors.filter(door=>doorOpen(after,door)).map(door=>'./assets/'+door.openOverlay+'-v1.png'),
    focusAt:view.center};
}
