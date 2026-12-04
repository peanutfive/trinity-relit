import {cottageDoorView} from './cottage-doors.js';

// Door panels, slabs and thresholds are calibrated in the 480 × 288 scene.
// Keep the foot point near the sill distinct from the place a hand touches.
const doors={
  bluff:[{side:'front',foot:[407,144],sill:[416,135],closed:[416,98,19,30],leaf:[431,96,4,28],opening:[412,98,11,24],
    image:'bluff-front-open',bounds:[393,63,47,69],showOpen:true,body:[394,122,45,13]}],
  cottage:[
    {side:'front',foot:[42,141],sill:[16,134],closed:[19,88,18,37],leaf:[37,87,4,32],opening:[16,88,12,27],
      image:'cottage-front-closed',bounds:[0,41,44,101],body:[0,117,28,23]},
    {side:'back',foot:[437,142],sill:[463,134],closed:[458,87,19,35],leaf:[438,87,4,32],opening:[461,91,12,28],
      image:'cottage-back-closed',bounds:[434,43,46,99],body:[454,116,26,24]}],
  herb_garden:[{side:'back',foot:[67,171],sill:[47,169],closed:[41,136,13,31],leaf:[54,134,4,25],opening:[38,137,9,22],
    image:'herbs-back-open',bounds:[20,98,42,73],showOpen:true,body:[21,152,32,17]}],
};
function isOpen(view,side){return side==='front'?view.frontOpen:view.backOpen;}
export const doorImage=d=>'./assets/'+d.image+'-v1.webp';
export const cottagePanels=room=>doors[room]||[];
export function visibleCottagePanels(room,state,fleeing=null){
  const view=cottageDoorView(state);
  return cottagePanels(room).flatMap(door=>{
    if(fleeing?.side!==door.side)return isOpen(view,door.side)===Boolean(door.showOpen)?[door]:[];
    const open=fleeing.doorOpenness ?? (fleeing.doorHeldClosed?0:1);
    const opacity=door.showOpen?open:1-open;
    return opacity>0?[{...door,opacity}]:[];
  });
}
export function closedCottageBodies(room,state){
  const view=cottageDoorView(state);
  return cottagePanels(room).filter(d=>!isOpen(view,d.side)).map(({body:[x,y,w,h]})=>({x,y,w,h}));
}
const shape=([x,y,rx,ry],priority)=>({kind:'ellipse',x,y,rx,ry,priority});
export function cottageHotspots(state){
  const view=cottageDoorView(state);
  return cottagePanels(state.room).flatMap(d=>{
    const open=isOpen(view,d.side),name=d.side==='front'?'前门':'后门',noun=d.side+' door';
    const [x,y]=open?[d.leaf[0],d.foot[1]]:d.foot;
    const door={id:state.room+':'+d.side+'-door',x,y,label:name,kind:'cottage_door',baked:true,radius:19,
      actions:[{label:'观察',command:'examine '+noun},{label:open?'关门':'开门',command:(open?'close ':'open ')+noun}],
      pointerShape:shape(open?d.leaf:d.closed,4)};
    if(!open)return [door];
    return [door,{id:state.room+':'+d.side+'-threshold',x:d.foot[0],y:d.foot[1],label:name+'门口',kind:'cottage_threshold',baked:true,radius:18,
      actions:[{label:'穿过',command:'enter '+noun}],pointerShape:shape(d.opening,3)}];
  });
}

// The painted paths stay in place when the arbor reverses the named directions.
const paintedRoads={
  bluff:{cottage:'e',chasms_brink:'sw',craters_edge:'se'},cottage:{bluff:'w',herb_garden:'e'},
  herb_garden:{cottage:'w'},chasms_brink:{bluff:'ne',promontory:'nw'},
  craters_edge:{bluff:'nw',under_cliff:'w'},promontory:{chasms_brink:'se'},
};
export function paintedCottageDirection(room,dir,target){
  return dir==='in'||dir==='out'?dir:paintedRoads[room]?.[target]||dir;
}
