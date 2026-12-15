import {RANCH_PERIMETER_LAYOUT} from './ranch-perimeter-layout.js';
import {RANCH_HOUSE_ACCESS_LAYOUT} from './ranch-house-access-layout.js';
import {yardFocusId} from './ranch-yard-observation.js';
import {southeastGateClosed} from './southeast-gate.js';

// Points on the 480 × 288 painting. Feet stay on the trails while the
// pointer can select the wall itself or the water behind it.
const yardViews={
  house:{label:'牧场屋',at:[202,92],center:[44,91],zoom:4.4,
    regions:[[[0,52],[52,54],[56,68],[53,117],[0,123]]]},
  wall:{label:'石围墙',at:[192,211],center:[149,187],
    regions:[[[142,0],[151,0],[148,36],[153,76],[157,101],[149,101],[142,66],[139,32]],
      [[152,128],[162,129],[158,173],[146,222],[129,287],[117,287],[137,211],[151,165]]]},
  reservoir:{label:'水泥池壁',at:[345,209],center:[347,151],
    regions:[[[330,83],[360,56],[398,48],[479,42],[479,51],[365,63],[341,86],[340,163],[332,166]],
      [[332,159],[363,174],[397,188],[479,192],[479,200],[394,197],[333,172]]]},
  water:{label:'池水',at:[388,230],center:[402,125],
    regions:[[[343,88],[367,65],[411,56],[479,53],[479,189],[401,187],[343,160]]]},
};
const deckViews={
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
  gate:{label:'铁门',at:[306,166],center:[326,181],zoom:4.2,
    regions:[[[314,160],[340,177],[340,205],[314,188]]]},
};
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
const westGateOpen=s=>s.hasFlag?.(westDoors[s.room].flag)??s.flags?.includes?.(westDoors[s.room].flag);
const shutGateViews={
  se_ranch:{center:[206,88],regions:[[[195,83],[214,73],[214,94],[195,104]]]},
  se_yard:{center:[366,191],regions:[[[347,178],[386,177],[386,204],[347,205]]]},
};
const viewsByRoom={front_yard:yardViews,front_deck:deckViews,nw_ranch:cornerViews,se_ranch:southeastViews,
  se_yard:eastYardViews,sw_ranch:southwestViews,sw_yard:southwestYardViews};
const plates={
  front_yard:'./assets/ranch-perimeter-front_yard-v1.png',
  front_deck:'./assets/ranch-front-deck-v1.png',
  nw_ranch:RANCH_PERIMETER_LAYOUT.nw_ranch.image,
  se_ranch:RANCH_PERIMETER_LAYOUT.se_ranch.image,
  se_yard:'./assets/ranch-se_yard-v1.png',
  sw_ranch:RANCH_PERIMETER_LAYOUT.sw_ranch.image,
  sw_yard:RANCH_HOUSE_ACCESS_LAYOUT.sw_yard.image,
};

function positionedView(s,id,view){
  if(id!=='gate')return view;
  const pose=westDoors[s.room]?(westGateOpen(s)&&swungWestGates[s.room]):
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
    const view=positionedView(s,id,spec);
    objects.push({id:s.room+':'+id,kind:'ranch_yard_view',baked:true,label:view.label,
      x:view.at[0],y:view.at[1],radius:17,
      pointerShape:{kind:'polygons',polygons:view.regions,priority:view.priority??1},
      physicalHint:glasses?'举镜观察':'观察',
      actions:[{label:glasses?'举镜观察':'观察',command:glasses?'look at '+id+' through binoculars':'examine '+id}]});
  }
  if(s.room==='front_deck'){
    const open=s.hasFlag('front_deck_right_door_open');
    const points=open?[[107,50],[111,47],[111,55],[107,59]]:[[95,58],[109,47],[109,56],[95,67]];
    objects.push({id:'front_deck:writing',kind:'ranch_door_writing',label:'门上的字迹',baked:true,
      x:133,y:78,radius:16,pointerShape:{kind:'polygon',points,priority:6},
      actions:[{label:'辨认字迹',command:'read right door'}]});
  }
  return objects;
}

export function yardLensMotion(before,after,command){
  const views=viewsByRoom[before.room];
  if(!views || after.room!==before.room || after.turns<=before.turns ||
    !['inventory','worn'].includes(after.itemLoc?.binoculars))return null;
  const target=/^look at (house|wall|reservoir|water|road|gate|path) through binoculars$/.exec(command)?.[1];
  if(!views[target])return null;
  const view=positionedView(after,target,views[target]);
  const focus=yardFocusId(target,before.room);
  if((shutGateViews[before.room]||westDoors[before.room])&&after.counters?.binoculars_shore_target!==focus)return null;
  const retained=before.counters?.binoculars_shore_target===focus &&
    !before.flags?.includes('binoculars_focused_on_roadrunner');
  return {kind:'focus',from:before.room,to:after.room,start:before.visual.player,end:after.visual.player,
    duration:2.25,still:retained||after.visual.effects===false,target,zoom:view.zoom,
    plateURL:plates[before.room],gateClosed:target==='gate'&&shutGateViews[before.room]&&southeastGateClosed(after),
    overlay:westDoors[before.room]&&westGateOpen(after)?'./assets/'+westDoors[before.room].openOverlay+'-v1.png':null,
    focusAt:view.center};
}
