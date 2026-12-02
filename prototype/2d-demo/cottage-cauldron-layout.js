import {nearbyDrop} from './ranch-floor-items.js';

export const REFUSE_ART='./assets/cottage-refuse-v1.webp';
export const GARLIC_ART='./assets/cottage-garlic-v1.webp';
const ellipse=(x,y,rx,ry,priority)=>({kind:'ellipse',x,y,rx,ry,priority});
const action=(label,command)=>({label,command});

export function cauldronHotspots(){
  const foot={x:239,y:183,radius:32,baked:true};
  return [
    {...foot,id:'cottage:cauldron',kind:'ug_cauldron',label:'铁锅',
      actions:[action('观察','examine cauldron'),action('往锅里看','look in cauldron')],
      pointerShape:ellipse(239,140,32,28,1)},
    {...foot,id:'cottage:cauldron-rim',kind:'cauldron_rim',label:'锅沿',pointerOnly:true,
      actions:[action('往锅里看','look in cauldron')],pointerShape:ellipse(240,111,25,6,3)},
    {...foot,id:'cottage:steam',kind:'cauldron_steam',label:'蒸汽',pointerOnly:true,
      actions:[action('观察蒸汽','examine steam')],pointerShape:ellipse(240,90,9,13,2)},
  ];
}

export function refuseHotspot(onPile){
  return {id:'herb_garden:refuse',kind:'garden_refuse',label:'枯枝堆',x:430,y:147,radius:26,
    depthY:129,pointerOnly:onPile,visualOptions:{drawAt:{x:411,y:129}},
    actions:[action('观察','examine refuse'),action('翻找','search refuse')],
    pointerShape:ellipse(414,123,15,6,1)};
}

export const pileClove={x:428,y:145,drawAt:{x:406,y:128},depthY:130,
  pointerShape:ellipse(406,124,5,4,4)};

export function rememberGarlicDrop(before,state,scene){
  if(!['herb_garden','cottage'].includes(state.room) || !state.inRoom('garlic') ||
      state.hasFlag('garden_garlic_on_pile') || !['inventory','worn','pocket'].includes(before.itemLoc.garlic))return;
  const occupied=before.visual.hotspots.filter(object=>object.itemId && state.inRoom(object.itemId));
  const point=nearbyDrop(before.visual.player,scene,occupied)||before.visual.player;
  state.setCnt('garlic_floor_x_'+state.room,Math.round(point.x));
  state.setCnt('garlic_floor_y_'+state.room,Math.round(point.y));
}

export function placedGarlic(state,object){
  if(object.visualOptions?.onPile || !['herb_garden','cottage'].includes(state.room))return object;
  const x=state.cnt('garlic_floor_x_'+state.room),y=state.cnt('garlic_floor_y_'+state.room);
  if(!x||!y)return object;
  return {...object,x,y,depthY:y,visualOptions:{drawAt:{x,y}},pointerShape:ellipse(x,y-4,6,5,3)};
}

export function drawCauldronSurface(c,time,surge){
  c.save();
  c.beginPath();c.ellipse(240,111,25,6,0,0,Math.PI*2);c.clip();
  c.fillStyle='rgba(35,28,15,.45)';c.fillRect(214,105,52,12);
  c.lineWidth=.6;
  for(let i=0;i<7;i++){
    const phase=(time*.87+i*.37)%1;
    c.strokeStyle='rgba(202,180,132,'+((1-phase)*.62)+')';
    c.beginPath();c.ellipse(219+(i*13)%40,109+(i*5)%6,1.1+phase*2,.5+phase,0,0,Math.PI*2);c.stroke();
  }
  c.restore();
  c.save();
  for(let i=0;i<9;i++){
    const phase=(time*.33+i/9)%1;
    const x=239+Math.sin(i*4.3)*4+Math.sin(time*2+phase*8)*phase*8;
    const y=111-phase*(41+surge*7);
    const width=3+phase*6+surge*3;
    const mist=c.createRadialGradient(x,y,0,x,y,width);
    mist.addColorStop(0,'rgba(234,231,210,'+((.14+surge*.38)*Math.sin(phase*Math.PI))+')');
    mist.addColorStop(1,'rgba(235,231,216,0)');
    c.fillStyle=mist;c.fillRect(x-width,y-width,width*2,width*2);
  }
  c.restore();
}
