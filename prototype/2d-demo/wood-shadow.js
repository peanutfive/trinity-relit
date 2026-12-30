import {ferryView} from './ferry-state.js';
import {vertexShadowView} from './islet-shadow.js';
import {missingShade,trailReply} from './sandbar-shadow.js';

// One clock for the whole valley. Coordinates are in the original painting.
// A track records the visible crossing of a trail, not a new walkable road.
const riverSteps=[149,154,159,164];
const aboardTrack=[[149,183,40],[168,205,77]];
const tracks={
  chasms_brink:{points:[[71,45,152],[77,142,164],[83,237,179],[90,335,164],[96,435,153]],steps:[71,76,81,86,91,96]},
  under_cliff:{points:[[97,45,158],[103,228,183],[104,252,189],[113,345,223],[122,423,259]],steps:[97,102,107,112,117,122]},
  north_bog:{points:[[45,240,228],[52,240,178],[59,251,157],[64,269,151],[65,308,150],[70,410,131]],steps:[45,50,55,60,65,70]},
  the_river:{points:[[149,271,49],[155,263,99],[162,236,140],[168,224,164]],steps:riverSteps},
  forest_clearing:{points:[[0,139,172],[5,209,158],[9,241,144],[18,249,54]],steps:[3,8,13,18]},
  south_bog:{points:[[19,237,236],[29,240,165],[38,242,138],[40,285,119],[44,346,73]],steps:[19,24,29,34,39,44]},
  the_bend:{points:[[123,115,64],[126,175,99],[129,231,134],[139,252,190],[148,246,232]],steps:[123,128,133,138,143,148]},
};
const headings={e:['east','东'],w:['west','西'],n:['north','北'],ne:['northeast','东北'],nw:['northwest','西北'],
  s:['south','南'],se:['southeast','东南'],sw:['southwest','西南']};
const at=view=>view.sector*13+view.phase;
const hasBand=s=>Object.hasOwn(tracks,s?.room);
export const inWood=s=>s?.room!=='the_river'&&hasBand(s);
// Both banks have paired exits on a fixed painting. The oak and the hive
// stay put. Only the footprint of the passing shadow changes sides.
const fixedBank=room=>room==='chasms_brink'||room==='under_cliff';
function direction(s,t){
  if(s.room==='under_cliff'&&t>=104)return s.flipped?'sw':'se';
  if(fixedBank(s.room))return s.flipped?'w':'e';
  if(s.room==='north_bog')return t<65?(s.flipped?'nw':'ne'):(s.flipped?'w':'e');
  if(s.room==='the_river')return 's';
  if(s.room==='the_bend')return t<130?(s.flipped?'sw':'se'):'s';
  if(s.room==='south_bog'&&t>=39)return s.flipped?'nw':'ne';
  return 'n';
}
export function woodShadow(s){
  if(!hasBand(s))return null;
  const view=vertexShadowView(s),t=at(view);
  const points=s.room==='the_river'&&ferryView(s).onboard?aboardTrack:tracks[s.room].points;
  if(t<points[0][0]||t>points.at(-1)[0])return null;
  const end=points.findIndex(([turn],i)=>i>0&&turn>=t);
  const [a,x,y]=points[end-1],[b,u,v]=points[end],p=(t-a)/(b-a);
  const bearing=direction(s,t);
  // At the bend the shadow sweeps towards the water. Following it leads
  // along the same strip of land in the opposite direction, to the brink.
  const dir=s.room!=='the_bend'?bearing:bearing==='se'?'nw':bearing==='sw'?'ne':bearing;
  const px=x+p*(u-x);
  return {dir,bearing,moving:view.leverUp,x:fixedBank(s.room)&&s.flipped?480-px:px,y:y+p*(v-y)};
}

// The band runs up the cliff wall after turning. The road below it is
// still open to the moor. Never use this guard for ordinary travel.
export function hitsCliff(s,dir){
  return s.room==='under_cliff'&&(dir==='se'||dir==='sw');
}

export function woodSlope(room,y){
  if(fixedBank(room))return Math.PI/2;
  if(room==='north_bog')return .48+Math.min(1,Math.max(0,(163-y)/18))*.85;
  if(room==='the_river')return -.048;
  if(room==='the_bend')return -.085-.4*Math.max(0,(144-y)/80);
  if(room==='south_bog')return .10+.37*Math.max(0,(143-y)/80);
  return -.105;
}

export function woodShape(room,{x,y}){
  const span=fixedBank(room)?34:64;
  const angle=woodSlope(room,y),dx=Math.cos(angle)*span,dy=Math.sin(angle)*span;
  const height=12*(.58+y/370);
  const u=Math.sin(angle)*height,v=Math.cos(angle)*height;
  const points=[[x-dx+u,y-dy-v],[x+dx+u,y+dy-v],[x+dx-u,y+dy+v],[x-dx-u,y-dy+v]];
  return {kind:'polygon',points,priority:-1,backdrop:true,touchPadding:4};
}
export function woodShadeSpot(s){
  const shadow=woodShadow(s);
  if(!shadow)return;
  const {x,y}=shadow;
  return {id:s.room+':shadow',kind:'islet_shadow',label:'长影',baked:true,x,y,radius:24,
    pointerShape:woodShape(s.room,shadow),
    faceAt:[x,y-5],focusPoint:[x,y],inspectionHint:'细看长影',
    actions:[{label:'细看长影',command:'examine shadow'}]};
}

const sight=(reply,free=false,trailDir)=>({type:'simple',verb:'wood_shadow',reply,free,trailDir});
export function parseWoodShade(s,text){
  if(!hasBand(s))return;
  const tip=/^follow (?:the )?(tip|point)$/.exec(text);
  if(tip)return sight(trailReply(s,{free:true,noun:tip[1]}),true);
  const follow=/^(?:follow (?:the )?shadow|追随影子|跟上影子)$/.test(text);
  if(!follow){
    const hit=/^(?:(?:examine|look at|x) (?:the )?|(?:观察|查看|看))(shadow|影子|长影|point|tip|影尖)$/.exec(text);
    if(!hit)return;
    if(['point','tip','影尖'].includes(hit[1]))
      return sight(trailReply(s,{free:true,noun:hit[1]==='point'?'point':'tip'}),true);
  }
  const shade=woodShadow(s);
  if(!shade)return follow?sight(trailReply(s,{})):sight(missingShade,true);
  if(!shade.moving)return sight(follow?
    "The shadow doesn't seem to be moving at the moment.\n\n影子眼下似乎一动也不动。":
    'The shadow lies motionless across the ground.\n\n影子静静地横在地上。');
  const [en,cn]=headings[shade.bearing];
  const pursuit=shade.dir===shade.bearing?'你跟着影子向'+cn+'走去。':'你沿着扫向'+cn+'的长影前行。';
  return follow?sight("You follow the shadow's sweep "+en+"ward.\n\n"+pursuit,false,shade.dir):
    sight('The shadow is sweeping slowly '+en+'ward.\n\n影子正缓缓向'+cn+'扫去。');
}

function notices(s,t){
  const {points,steps}=tracks[s.room];
  const first=points[0][0],last=points.at(-1)[0];
  const [en,cn]=headings[direction(s,t)];
  const lines=[];
  if(t===first)lines.push('The edge of a shadow inches into view.\n\n一道影子的边缘慢慢移入视野。');
  if(steps.includes(t))lines.push('The shadow moves slowly '+en+'ward.\n\n影子缓缓向'+cn+'移去。');
  if(t===last-2&&s.room!=='the_river')lines.push("The shadow inches "+en+"ward. It's almost out of sight.\n\n影子一点点向"+cn+"挪动，就快看不见了。");
  if(t===last+1)lines.push('The edge of the shadow disappears '+en+'ward.\n\n影子的边缘消失在'+cn+'方。');
  return lines;
}
export function woodWait(s){
  if(!hasBand(s))return Infinity;
  const view=vertexShadowView(s);
  if(view.leverUp)for(let i=1;i<=4;i++)if(notices(s,(at(view)+i)%169).length)return i;
  return Infinity;
}
export function reportWoodShade(s,e,before,moves){
  if(!hasBand(s)||!before.leverUp)return;
  for(let i=1;i<=moves;i++)for(const line of notices(s,(at(before)+i)%169))e.print(line);
}
