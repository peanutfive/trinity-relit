import {hedgeLane,paintedFeet} from './wabe-reflection.js';
import {alleys,closestBranch} from './arbor-tracks.js';
import {marks as tokens} from './arbor-ground.js';

// A traveller can leave a familiar belonging in a bend and check the same
// tree after crossing the pergola. No extra flag or puzzle score is needed.
export function canLeaveTrace(s,id){
  return hedgeLane(s.room)&&tokens.includes(id)&&s.carrying(id);
}
const prefix=id=>'arbor_spot_'+id+'_';
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export function treeSpot(state,id){
  if(!hedgeLane(state.room)||!state.inRoom(id)||!tokens.includes(id))return null;
  const key=prefix(id),x=state.cnt(key+'x'),y=state.cnt(key+'y');
  if(!x||!y)return null;
  const q=closestBranch(state.room,{x,y});
  if(q.distance>10||x<=12||x>=468||y<=12)return null;
  const p=paintedFeet(state,{x,y});
  return {x:p.x,y:p.y};
}

// Leave enough of the silhouette clear of the traveller's boots to tap it.
// Keep the object at the same distance along the path, even on the far side.
export function recordTrace(before,state,scene){
  const p=before.visual.player;
  for(const id of tokens){
    if(!state.inRoom(id)||before.itemLoc[id]===state.room)continue;
    const taken=tokens.filter(other=>other!==id).map(other=>treeSpot(state,other)).filter(Boolean);
    const doors=Object.values(scene.exitAnchors);
    let best,cost=Infinity;
    const path=alleys[state.room];
    for(let i=1;i<path.length;i++){
      const [ax,ay]=path[i-1],[bx,by]=path[i];
      const steps=Math.ceil(Math.hypot(bx-ax,by-ay)/3);
      for(let j=1;j<=steps;j++){
        const q=paintedFeet(state,{x:Math.round(ax+(bx-ax)*j/steps),y:Math.round(ay+(by-ay)*j/steps)});
        const gap=distance(p,q),dx=q.x-p.x,dy=q.y-p.y;
        if(gap<16||doors.some(([x,y])=>Math.hypot(q.x-x,q.y-y)<41)||
          taken.some(o=>distance(o,q)<24))continue;
        const value=gap+Math.max(0,-dy)*.4+(Math.abs(dx)<14&&dy<20?30:0)
          +((p.face==='left'&&dx>0||p.face==='right'&&dx<0)?6:0);
        if(value<cost){best=q;cost=value;}
      }
    }
    const base=best&&paintedFeet(state,best);
    state.setCnt(prefix(id)+'x',base?.x??0);
    state.setCnt(prefix(id)+'y',base?.y??0);
  }
}

export function trailBelonging(state,object){
  const id=object.itemId;
  if(!hedgeLane(state.room)||!tokens.includes(id))return object;
  const p=treeSpot(state,id)??paintedFeet(state,object);
  const wide=id==='spade',coin=id==='silver_coin';
  const label='拾起'+object.label;
  const alternate={id:'ground:'+id,kind:'alley_search',label:'俯身查看',physicalHint:'俯身查看',
    x:p.x,y:p.y,radius:29,focusPoint:[p.x,p.y-5],baked:true,actions:[{label:'俯身查看',command:'look down'}]};
  return {...object,x:p.x,y:p.y,trace:true,radius:29,physicalHint:label,alternate,
    focusPoint:[p.x,p.y-5],pointerShape:{kind:'ellipse',x:p.x,y:p.y-5,rx:wide?13:coin?7:10,ry:wide?12:8,priority:3,maxPadding:wide?1:coin?6:3}};
}
