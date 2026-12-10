import {RANCH_PERIMETER_LAYOUT} from './ranch-perimeter-layout.js';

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
const viewsByRoom={front_yard:yardViews,front_deck:deckViews,nw_ranch:cornerViews};
const plates={
  front_yard:'./assets/ranch-perimeter-front_yard-v1.png',
  front_deck:'./assets/ranch-front-deck-v1.png',
  nw_ranch:RANCH_PERIMETER_LAYOUT.nw_ranch.image,
};

export function yardViewHotspots(s,heldItem){
  const views=viewsByRoom[s.room];
  if(!views)return [];
  const glasses=heldItem==='binoculars' && (s.carrying('binoculars')||s.wearing('binoculars'));
  const objects=Object.entries(views).map(([id,view])=>({
    id:s.room+':'+id,kind:'ranch_yard_view',baked:true,label:view.label,
    x:view.at[0],y:view.at[1],radius:17,pointerShape:{kind:'polygons',polygons:view.regions,priority:1},
    physicalHint:glasses?'举镜观察':'观察',
    actions:[{label:glasses?'举镜观察':'观察',command:glasses?'look at '+id+' through binoculars':'examine '+id}],
  }));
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
  const target=/^look at (house|wall|reservoir|water|road) through binoculars$/.exec(command)?.[1];
  const view=views[target];
  if(!view)return null;
  return {kind:'focus',from:before.room,to:after.room,start:before.visual.player,end:after.visual.player,
    duration:2.25,still:after.visual.effects===false,target,zoom:view.zoom,
    plateURL:plates[before.room],focusAt:view.center};
}
