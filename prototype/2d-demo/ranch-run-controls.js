// Screen-pixel tolerance keeps a finger resting on a small marker on the same exit.
export function heldRouteGesture(start,end,dir){
  if(!start?.dir || start.dir!==dir || start.id!==end.pointerId)return null;
  if(end.timeStamp-start.time<500 || Math.hypot(end.clientX-start.x,end.clientY-start.y)>10)return null;
  return dir;
}
