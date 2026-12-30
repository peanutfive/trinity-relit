export function objectHoldLabel(id){
  if(id?.startsWith('vault:'))return '翻过石墙';
  if(id?.startsWith('pair:'))return '一起拾起';
  if(id==='study:slip')return '细看书签';
  if(id==='study:paperback')return '看书封';
  if(id==='east:inspect')return '细看白门';
  if(id==='leaf:open')return '翻开书';
  if(id==='leaf:paperback')return '拿起书';
  if(id==='leaf:slip')return '拾起纸片';
  if(id==='release:paperback')return '让它放下平装书';
  if(id==='release:slip')return '让它放下书签';
  if(id==='key:release')return '让它放下钢钥匙';
  if(id==='key:fetch')return '让它叼来钢钥匙';
  if(id?.startsWith('ground:'))return '俯身查看';
  if(id==='shore:inspect')return '观察渡船';
  if(id==='sand_bar:point')return '指向影子';
  if(id==='islet:watch')return '守候';
  if(id==='perch:ask')return '向它伸手讨要';
  if(id==='perch:point')return '指向红宝石';
  if(id==='perch:reach')return '伸手去够';
  if(id==='perch:survey')return '仰看菌盖顶';
  if(id==='fetch:lid')return '叫它去叼红宝石';
  if(id?.startsWith('grasp:'))return '拿起红宝石';
  if(id?.startsWith('gather:'))return '打捞散物';
}

// Screen-pixel tolerance keeps a finger resting on a small marker on the same exit.
export function heldRouteGesture(start,end,dir){
  if(!start?.dir || start.dir!==dir || start.id!==end.pointerId)return null;
  if(end.timeStamp-start.time<500 || Math.hypot(end.clientX-start.x,end.clientY-start.y)>10)return null;
  return dir;
}
