import {JAPAN_POINTS} from './japan-route-layout.js';
import {legacyJapanPassage,projectedDoorSector,vertexShadowView} from './islet-shadow.js';

// The sand bar occupies the sector immediately before the islet. This is
// an ordinary stretch of ground, not another door in the dial.
const start=11*13;
const signs=new Map([
  [0,'The edge of a shadow inches into view.\n\n一道影子的边缘慢慢移入视野。'],
  [7,'The shadow creeps southward.\n\n影子缓缓向南移去。'],
  [11,"The shadow moves slowly southward. It's almost out of sight.\n\n影子缓缓向南移去，就快看不见了。"],
  [13,'The edge of the shadow disappears southward.\n\n影子的边缘消失在南方。'],
]);
const active=s=>s?.room==='sand_bar'&&projectedDoorSector('islet',s)!==undefined;
const offset=v=>v.sector*13+v.phase-start;
const slot=s=>active(s)&&vertexShadowView(s).sector===11?vertexShadowView(s).phase:null;
export const sandbarShade=s=>slot(s)!==null;
export const missingShade="You can't see any at the moment.\n\n此刻你看不到那道影子。";

export function readSandbarShade(s){
  if(!sandbarShade(s))return missingShade;
  return vertexShadowView(s).leverUp?'Its sharp point is sweeping slowly southward.\n\n尖尖的影子正缓缓向南扫去。':
    'Its sharp point lies motionless across the ground.\n\n影尖静静地落在沙地上。';
}

export function sandbarDescription(s){
  if(!sandbarShade(s))return '';
  return vertexShadowView(s).leverUp?'A triangular shadow creeps across the ground.\n\n一道三角形的影子正在沙地上缓缓移动。':
    'A triangular shadow lies across the ground.\n\n沙地上横着一道三角形的影子。';
}

export function sandbarWaitLimit(s){
  if(!active(s))return 4;
  const v=vertexShadowView(s);
  if(v.leverUp)for(let n=1;n<4;n++)if(signs.has(offset(v)+n))return n;
  return 4;
}

export function reportSandbarShade(s,e,before,moves){
  if(!active(s)||!before.leverUp)return;
  for(let n=1;n<=moves;n++){
    const line=signs.get(offset(before)+n);
    if(line)e.print(line);
  }
}

// Follow the spit from the narrow upstream neck down to the path south.
// Leave the sun, ripples, dory and the exit landing free of overlap.
const tips=[[229,78],[221,92],[211,106],[199,121],[188,137],[178,151],
  [174,165],[177,178],[184,191],[193,205],[200,219],[205,232],[209,245]];
export function sandbarSpot(s){
  const tip=tips[slot(s)];
  if(!tip)return;
  const [x,y]=tip;
  const target={id:'sand_bar:shadow',kind:'islet_shadow',label:'影尖',x:y<120?x-9:x+6,y:Math.min(231,y+8),
    closeReach:13,radius:24,baked:true,faceAt:tip,focusPoint:[x,y-3],inspectionHint:'细看影尖',
    pointerShape:{kind:'polygon',priority:2,touchPadding:3,
      points:[[x-20,y-4],[x+4,y-5],[x+5,y+4],[x-19,y+10]]},
    actions:[{label:'察看影尖',command:'examine shadow'}]};
  target.alternate={...target,id:'sand_bar:point',kind:'tower_view',label:'指向影子',
    physicalHint:'指向影子',actions:[{label:'指向影子',command:'point at shadow'}]};
  return target;
}

export function sandbarMotion(before,after,now){
  if(before?.room!=='sand_bar'||after.room!==before.room||!active(after))return;
  const prev=slot(before),next=slot(after);
  if(prev===next)return;
  return {from:prev??-1,to:next??13,start:now};
}

function location(i){
  return tips[i]??(i<0?[235,64]:[211,268]);
}
export function sandbarFrame(s,motion,now){
  const phase=slot(s);
  if(!motion){
    if(phase===null)return;
    const [x,y]=tips[phase];return {x,y,alpha:1};
  }
  const {from,to,start}=motion;
  const t=Math.max(0,Math.min(1,(now-start)/(.26+.085*(to-from))));
  const p=from+(to-from)*t*t*(3-2*t);
  const i=Math.floor(p),[x,y]=location(i),[ex,ey]=location(i+1);
  if(p>=13)return;
  return {x:x+(ex-x)*(p-i),y:y+(ey-y)*(p-i),alpha:Math.min(1,p+1,13-p)};
}

export function drawSandbarShade(c,frame){
  if(!frame)return;
  const {x,y,alpha}=frame;
  c.save();
  c.globalAlpha*=alpha;
  const left=x-181,base=y+42;
  const gradient=c.createLinearGradient(x,y,left,base);
  gradient.addColorStop(0,'#302633cf');gradient.addColorStop(.45,'#31313dad');gradient.addColorStop(1,'#20384400');
  c.fillStyle=gradient;c.beginPath();c.moveTo(x+1,y-1);
  c.lineTo(left-3,base-18);c.lineTo(left+4,base+19);c.lineTo(x+1,y+1);c.closePath();c.fill();
  c.restore();
}

// The tip crosses the foot of the mushroom. Keep the inspection point
// on the inland part of the wedge so that the door remains selectable.
export function moorTip(s){
  if(s?.room!=='moor'||legacyJapanPassage(s))return;
  const {sector,phase,centered,leverUp}=vertexShadowView(s);
  if(sector!==projectedDoorSector('moor'))return;
  const shift=centered?0:phase<5?phase-5:phase-6;
  return {x:JAPAN_POINTS.gate.x,y:JAPAN_POINTS.gate.y+shift*9,
    tailX:161,tailY:130,phase,leverUp,aligned:centered};
}
export function moorShadowSpot(s){
  const tip=moorTip(s);
  if(!tip)return;
  const yAt=x=>Math.round(tip.y+(tip.tailY-tip.y)*(tip.x-x)/(tip.x-tip.tailX));
  return {id:'moor:shadow',kind:'islet_shadow',label:'影尖',baked:true,
    x:284,y:109,closeReach:13,radius:21,faceAt:[tip.x,tip.y],
    focusPoint:[284,yAt(284)],inspectionHint:'细看影尖',
    pointerShape:{kind:'polygon',priority:2,touchPadding:3,
      points:[[246,yAt(246)-11],[322,yAt(322)-4],[322,yAt(322)+4],[246,yAt(246)+11]]},
    actions:[{label:'察看影尖',command:'examine shadow'}]};
}

export function seesRiverShadow(s){
  if(s?.room==='moor')return Boolean(moorTip(s));
  if(s?.room==='islet'&&projectedDoorSector('islet',s)!==undefined)return vertexShadowView(s).sector===12;
  return sandbarShade(s);
}
export function parseShadowTrail(s,text){
  if(s.room==='moor'?legacyJapanPassage(s):!['sand_bar','islet'].includes(s.room)||projectedDoorSector('islet',s)===undefined)return;
  const inspect=/^(?:x|examine|look at) (?:the )?(point|tip)$/.exec(text);
  if(inspect)return seesRiverShadow(s)?{type:'simple',verb:'examine',noun:'shadow'}:
    {type:'simple',verb:'shadow_trail',free:true,noun:inspect[1]};
  const match=/^follow (?:the )?(shadow|tip|point)$/.exec(text);
  if(!match)return;
  const noun=match[1];
  const free=noun!=='shadow'&&!seesRiverShadow(s);
  return {type:'simple',verb:'shadow_trail',free,noun};
}
export function trailReply(s,command){
  if(command.free)return "You can't see any "+command.noun+" here.\n\n这里看不到影尖。";
  if(!seesRiverShadow(s))return '[Which way do you want to go?]\n\n[你想往哪个方向走？]';
  if(!vertexShadowView(s).leverUp)return "The shadow doesn't seem to be moving at the moment.\n\n影子眼下似乎一动也不动。";
  return "You follow the shadow's sweep southward.\n\n你跟着影子向南走去。";
}
