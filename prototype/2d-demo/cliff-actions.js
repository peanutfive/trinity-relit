import {CLIFF_POINTS as P} from './cliff-route-layout.js';
import {craterMetalView} from './crater-metal.js';
import {paintedFeet} from './wabe-reflection.js';
import {nearbyDrop} from './ranch-floor-items.js';
const action=(label,command)=>({label,command});
const prop=(id,point,label,kind,eventId,actions,extra={})=>({id,...point,label,kind,eventId,actions,radius:37,...extra});
export const CLIFF_ROOMS=Object.freeze(['under_cliff','ice_cavern','craters_edge','crater']);
export function rememberMetalDrop(before,state,scene){
  if(!state.inRoom('lump') || !['inventory','pocket','worn'].includes(before.itemLoc.lump))return;
  const occupied=before.visual.hotspots.filter(object=>object.itemId && state.inRoom(object.itemId));
  const point=nearbyDrop(before.visual.player,scene,occupied) || before.visual.player;
  // Ground-item coordinates are saved in the original plate orientation.
  state.setCnt('lump_floor_x',Math.round(paintedFeet(state,point).x));
  state.setCnt('lump_floor_y',Math.round(point.y));
}

export function placedMetal(state,object){
  const metal=craterMetalView(state);
  const loose=metal.taken && state.counters?.lump_floor_x;
  const x=loose?state.counters.lump_floor_x:object.x, y=loose?state.counters.lump_floor_y:object.y;
  const actions=[action('观察金属块','examine lump')];
  if(metal.cooled)actions.push(action('拿起','take lump'));
  else {
    actions.push(action('触摸','touch lump'));
    if(state.itemLoc.icicle==='inventory')actions.push(action('用冰锥触碰','put icicle on lump'));
  }
  return {...object,x,y,kind:'cliff_metal',actions,visualOptions:{cooled:metal.cooled,embedded:metal.embedded},
    baked:false,pointerShape:{kind:'ellipse',x,y:y-5,rx:11,ry:7,priority:2}};
}
export function getCliffHotspots(state){
  switch(state.room){
    case 'under_cliff':return [
      prop('under_cliff:hive',P.hive,'蜂巢','cliff_hive','examine_beehive',[action('观察蜂巢','examine hive'),action('找找蜜蜂','examine bees'),action('往巢口里看','look in opening'),action('伸手探进洞里','reach into hive')],{
        radius:48,visualOptions:{drawAt:P.hiveArt},pointerShape:{kind:'ellipse',x:340,y:69,rx:19,ry:25,priority:1}}),
    ];
    case 'ice_cavern':return [
      prop('ice_cavern:icicles',P.icicles,'冰锥','cliff_icicles','examine_icicles',[action('观察冰锥','examine icicles'),
        ...(state.itemLoc?.umbrella==='inventory'?[action('用伞拨动','hit icicles with umbrella')]:[]),
        ...['spade','gnomon','splinter'].filter(id=>state.itemLoc?.[id]==='inventory').map(id=>action('抛向洞顶',`throw ${id} at icicles`))],{
        radius:20,baked:true,pointerShape:{kind:'polygon',points:[[215,30],[315,30],[315,109],[215,109]],priority:1}}),
      prop('ice_cavern:exit',P.iceExit,'洞外的光','passage',undefined,[action('返回洞外','out')],{
        radius:30,baked:true,pointerShape:{kind:'ellipse',x:47,y:103,rx:22,ry:30,priority:1}}),
    ];
    case 'craters_edge':return [
      prop('craters_edge:rim',P.rim,'陨石坑','cliff_rim','examine_crater_edge',[action('观察坑沿','examine crater')],{
        radius:36,baked:true,pointerShape:{kind:'ellipse',x:297,y:189,rx:22,ry:12,priority:1}}),
      prop('craters_edge:descent',P.descent,'下行缓坡','passage',undefined,[action('沿缓坡下去','d')],{
        radius:31,baked:true,pointerShape:{kind:'ellipse',x:332,y:143,rx:14,ry:15,priority:1}}),
    ];
    case 'crater':return [
      prop('crater:ascent',P.ascent,'通往坑沿的缓坡','passage',undefined,[action('爬回坑沿','u')],{
        radius:30,baked:true,pointerShape:{kind:'ellipse',x:64,y:40,rx:17,ry:18,priority:1}}),
      ...(state.inRoom('lump')?[prop('crater:metal',P.metal,'金属块','cliff_metal','examine_lump',
        [action('观察金属块','examine lump')],{itemId:'lump'})]:[]),
    ];
    default:return [];
  }
}
