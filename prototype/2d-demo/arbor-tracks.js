import {closestOnSegment} from './world.js';
import {hedgeLane,paintedFeet} from './wabe-reflection.js';

// Ground at the base of the hedge, measured in the source paintings.
// Both curves run from the top edge to the horizontal garden entrance.
export const alleys={
  arborvitaes_n:[[83,0],[93,19],[109,42],[133,60],[160,76],[192,94],[220,111],[243,130],
    [260,148],[271,164],[263,177],[239,182],[151,182],[70,177],[0,174]],
  arborvitaes_s:[[306,0],[306,25],[299,48],[286,66],[264,84],[234,102],[214,120],
    [212,137],[225,152],[243,163],[278,174],[374,176],[480,174]],
};
export function closestBranch(room,p){
  const line=alleys[room];
  let best;
  for(let i=1;i<line.length;i++){
    const q=closestOnSegment(p,line[i-1],line[i]);
    const distance=Math.hypot(q.x-p.x,q.y-p.y);
    if(!best||distance<best.distance)best={...q,distance,i};
  }
  return best;
}

export function recoverAlley(p){
  if(!hedgeLane(p.room)||!Number.isFinite(p.x)||!Number.isFinite(p.y))return;
  const q=closestBranch(p.room,p);
  if(q.distance<=31 && q.y>=36 && q.x>=36 && q.x<=444)return [q.x,q.y];
}

// Steer into the bend only if the requested direction follows the path.
// A lateral key on the bottom stretch must never turn into a return trip.
export function hedgeStride(state,player,dx,dy){
  const line=alleys[state.room];
  const side=state.flipped?-1:1;
  const p=paintedFeet(state,player);
  const q=closestBranch(state.room,p);
  const [ax,ay]=line[q.i-1],[bx,by]=line[q.i];
  const d=Math.hypot(bx-ax,by-ay),tx=(bx-ax)/d,ty=(by-ay)/d;
  const alignment=tx*dx*side+ty*dy;
  if(!dy && q.y<155 || dy && q.y>170 && Math.abs(ty)<.25 || Math.abs(alignment)<.29)return [dx,dy];
  const step=13*Math.sign(alignment);
  return [side*(q.x-p.x+step*tx),q.y-p.y+step*ty];
}
