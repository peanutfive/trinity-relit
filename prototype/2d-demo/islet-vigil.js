import {isletDoorView,projectedDoorSector,vertexShadowView} from './islet-shadow.js';
import {reflectedSun} from './river-sun.js';

// A vigil queues ordinary WAITs. Never compute a future door state or
// advance the game by writing its clock. Only suppress an empty repeat.
export const waitNotice='Time passes.\n\n时间流逝。';
export function canKeepWatch(s){
  return s.room==='islet'&&!s.dead&&projectedDoorSector(s.room,s)!==undefined&&
    vertexShadowView(s).leverUp&&!isletDoorView(s).open;
}
export function offerVigil(s,command){
  return ['wait','examine door','examine sun','examine shadow'].includes(command)&&canKeepWatch(s);
}
export function nextVigil(before,after,lines,now){
  if(!canKeepWatch(after)||lines.length!==1||lines[0]!==waitNotice)return null;
  const elapsed=after.turns-before.turns;
  if(elapsed!==4||after.score!==before.score)return null;
  const from=vertexShadowView(before),to=vertexShadowView(after);
  if(to.sector*13+to.phase!==from.sector*13+from.phase+elapsed)return null;
  // Do not skip a visible threshold even if its caption was filtered out.
  if(to.sector===12&&[0,5,6,7,11].includes(to.phase))return null;
  return {next:now+.34,from:reflectedSun(before)?.faceAt};
}

// The only change of bearing during a quiet wait is to the next patch
// of water. The first light after dusk has its own full-scene transition.
export function vigilTrail(spot,vigil,clock){
  if(!spot||!vigil?.from)return spot;
  const t=Math.max(0,Math.min(1,1-(vigil.next-clock)/.34));
  const f=t*t*(3-2*t);
  return {...spot,faceAt:spot.faceAt.map((p,i)=>vigil.from[i]+f*(p-vigil.from[i]))};
}
